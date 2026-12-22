// Runs the exhaustive search off the main thread: every state of the whole gate, then each planted fault.
// Posts { kind: 'progress', states, points } while it runs. points is an Int8Array of (depth, phase index) pairs, one
// pair for each state in the batch, for a page that draws them.
import { AUTHORITIES, MUTANTS, PHASES, SIZES, explore, hasLoop, mutantSize } from './model.js';

onmessage = ({ data }) => {
  if (data === 'all') {
    const sum = { states: 0, merges: 0, illegal: 0 };
    let points = [];
    const flush = extra => {
      const batch = Int8Array.from(points);
      points = [];
      postMessage({ kind: 'progress', states: sum.states + extra, points: batch }, [batch.buffer]);
    };
    for (const authority of AUTHORITIES) for (const size of SIZES) {
      const search = explore(authority, size, [], { chunk: 5000, onState: (s, o, depth) => points.push(depth, PHASES.indexOf(s.phase)) });
      let r;
      while (!(r = search.next()).done) flush(r.value.states);
      sum.states += r.value.states; sum.merges += r.value.merges; sum.illegal += r.value.illegal + r.value.broken;
      flush(0);
    }
    postMessage({ kind: 'done', ...sum });
  }
  if (data === 'faults') {
    for (const fault of Object.keys(MUTANTS)) {
      const authority = fault === 'gated_merges' ? 'gated' : 'free', size = mutantSize(fault);
      let caught = fault === 'unbounded_fixes' && hasLoop(authority, size, [fault]);
      if (!caught) {
        const search = explore(authority, size, [fault], { chunk: 500 });
        // The first unlawful step is enough to convict; there is no need to finish the search.
        for (let r = search.next(); !caught; r = search.next()) { caught = r.value.illegal + r.value.broken > 0; if (r.done) break; }
      }
      postMessage({ kind: 'fault', fault, caught });
    }
    postMessage({ kind: 'faults-done' });
  }
};
