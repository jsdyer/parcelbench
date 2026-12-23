import test from 'node:test';
import assert from 'node:assert/strict';
import {pickupEvents, scanAdvice} from '../web/tracking/pickup.mjs';

test('a card, a transfer and a pickup confirmation are distinct', () => {
  for (const code of ['1435','1436','1437','1438','1479','1488']) {
    assert.match(scanAdvice(code), /notice gives pickup instructions/);
  }
  assert.match(scanAdvice('1703'), /Wait for a scan/);
  assert.match(scanAdvice('1701'), /ready at the listed post office/);
  assert.match(scanAdvice('1407'), /does not identify/);
  assert.match(scanAdvice('630'), /could not deliver/);
  assert.match(scanAdvice('1705'), /Wait for a locker/);
});

test('unique codes, an extensible dictionary and a safe fallback', () => {
  const codes = pickupEvents.flatMap(row => row.codes);
  assert.equal(codes.length, new Set(codes).size);
  for (const code of codes) assert.ok(scanAdvice(code).includes(code));
  assert.equal(scanAdvice('1234567890123456'), scanAdvice(''));
  assert.match(scanAdvice('9999', [...pickupEvents,{label:'Test', codes:['9999'], advice:'Example.'}]), /^Example/);
});
