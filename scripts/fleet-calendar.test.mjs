import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chartCalendar } from '../fleet/chart.js';

test('the chart reuses its two formatters while scrubbing across UTC days and years', t => {
  const Real = Intl.DateTimeFormat, start = Date.UTC(2026, 4, 1);
  const expectedDay = new Real('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const expectedMonth = new Real('en-GB', { month: 'short', timeZone: 'UTC' });
  const spy = t.mock.method(Intl, 'DateTimeFormat', function (...args) { return new Real(...args); });
  const calendar = chartCalendar(start);
  for (const day of [-1, 0, 30, 31, 150, 215, 245, 366, 670, 0]) {
    for (const minute of [0, .5, 840, 1439.99]) {
      const min = day * 1440 + minute, time = start + min * 60000;
      assert.equal(calendar.day(min), expectedDay.format(time));
      assert.equal(calendar.month(min), expectedMonth.format(time));
    }
  }
  assert.equal(spy.mock.callCount(), 2, 'construct formatters once, not on every frame');
});
