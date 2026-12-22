"""Record walks through the original merge-gate model for scripts/gate-model.test.mjs to replay.

Run: python scripts/gate-walks.py <checkout of github.com/Chris0Jeky/agent-harness> > scripts/fixtures/gate-walks.json
"""
import json
import sys

sys.path.insert(0, sys.argv[1] + "/scripts")
import merge_gate_model as m  # noqa: E402

FIELDS = [f for f in m.State._fields]
walks = []
for number, fault in enumerate([None] * 6 + sorted(m.MUTANTS)):
    faults = frozenset({fault} if fault else ())
    for walk in m.random_traces(8 if fault else 20, 1000 + number, mutants=faults):
        masks = [sum(1 << i for i, e in enumerate(m.EVENTS) if e in set(r)) for r in walk["refused"]]
        walks.append([walk["authority"], walk["size"], fault, [m.EVENTS.index(e) for e in walk["events"]], walk["phases"], masks,
                      [walk["final"][f] for f in FIELDS]])
rows = ",\n".join(json.dumps(w, separators=(",", ":")) for w in walks)
print('{"events":%s,"fields":%s,"walks":[\n%s\n]}' % (json.dumps(m.EVENTS), json.dumps(FIELDS), rows))
