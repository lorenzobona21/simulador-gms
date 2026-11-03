import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readMonthlyReportPeriod } from './monthly-report-period.ts';
const item = (text: string, y = 26) => ({ text, x: 320, y });

test('October closing uploaded in November keeps October and actual position', () => {
  assert.deepEqual(readMonthlyReportPeriod([[item('Outubro 2026'), item('Porto Alegre - RS, 03/11/2026', 575), item('02/06/2026',454.48), item('30/10/2026',454.48), item('31/10/2026',15.98)]]), {referenceMonth:'2026-10',positionDate:'2026-10-30'});
});
test('historical months and accents are supported', () => {
  assert.equal(readMonthlyReportPeriod([[item('Março 2025'),item('31/03/2025',454.48)]]).referenceMonth,'2025-03');
});
test('mixed months are rejected', () => {
  assert.throws(() => readMonthlyReportPeriod([[item('Outubro 2026'),item('Novembro 2026'),item('30/10/2026',454.48)]]));
});
test('missing dates, invalid dates and missing period never use today', () => {
  for (const page of [[item('Outubro 2026')],[item('30/10/2026',454.48)],[item('Fevereiro 2026'),item('31/02/2026',454.48)]]) assert.throws(() => readMonthlyReportPeriod([page]));
});
