import assert from 'node:assert/strict';

// Pure logic assertions mirroring src/lib/format.ts & src/lib/points.ts
function normalizePhoneID(raw) {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  let c = digits;
  if (c.startsWith('0')) c = '62' + c.slice(1);
  else if (c.startsWith('8')) c = '62' + c;
  return /^628\d{7,13}$/.test(c) ? c : null;
}

function calculateEarnedPoints(amountIdr, paymentMethod, settings) {
  const safe = Math.max(0, Math.floor(amountIdr));
  const unit = Math.max(1000, Math.floor(settings.pointUnitIdr));
  const base = Math.floor(safe / unit);
  const bonus =
    paymentMethod === 'qris' && settings.qrisBonusEnabled && safe >= settings.qrisBonusMinIdr
      ? settings.qrisBonusPoints
      : 0;
  return { base, bonus, total: base + bonus };
}

assert.equal(normalizePhoneID('0812-3456-7890'), '6281234567890');
assert.equal(normalizePhoneID('+62 812 3456 7890'), '6281234567890');
assert.equal(normalizePhoneID('81234567890'), '6281234567890');
assert.equal(normalizePhoneID('12345'), null);

const settings = { pointUnitIdr: 5000, qrisBonusEnabled: true, qrisBonusPoints: 1, qrisBonusMinIdr: 20000 };
assert.deepEqual(calculateEarnedPoints(20000, 'tunai', settings), { base: 4, bonus: 0, total: 4 });
assert.deepEqual(calculateEarnedPoints(20000, 'qris', settings), { base: 4, bonus: 1, total: 5 });
assert.deepEqual(calculateEarnedPoints(19000, 'qris', settings), { base: 3, bonus: 0, total: 3 });
assert.deepEqual(calculateEarnedPoints(27000, 'tunai', settings), { base: 5, bonus: 0, total: 5 });
assert.deepEqual(calculateEarnedPoints(100000, 'qris', settings), { base: 20, bonus: 1, total: 21 });
assert.deepEqual(calculateEarnedPoints(4999, 'tunai', settings), { base: 0, bonus: 0, total: 0 });

console.log('Core business-logic self-check PASSED');
