const test = require('node:test');
const assert = require('node:assert');
const { getDb } = require('../src/db');
const { seedDatabase } = require('../src/seed');
const {
  authenticateAdmin,
  verifyAdminToken,
  authenticateStudent,
  registerStudentAccount,
  verifyStudentToken,
  changeStudentPassword,
  normalizePhoneDigits
} = require('../src/auth');

test('Student Portal Auth & Role Isolation Module', async (t) => {
  const db = getDb(true);
  seedDatabase(db);

  await t.test('1. Existing student logs in with phone + default last-4-digit PIN', () => {
    assert.strictEqual(normalizePhoneDigits('+91 98765-43210'), '9876543210');

    const bad = authenticateStudent(db, {
      phoneNumber: '9876543210',
      password: '0000',
      tenantSlug: 'zenith'
    });
    assert.strictEqual(bad.valid, false);

    const ok = authenticateStudent(db, {
      phoneNumber: '9876543210',
      password: '3210',
      tenantSlug: 'zenith'
    });
    assert.strictEqual(ok.valid, true);
    assert.strictEqual(ok.usingDefaultPin, true);
    assert.strictEqual(ok.student.fullName, 'Aryan Sharma');
    assert.ok(verifyStudentToken(ok.token));
  });

  await t.test('2. New student can self-register and duplicate phone is rejected', () => {
    const reg = registerStudentAccount(db, {
      fullName: 'Bikash Kalita',
      phoneNumber: '9864012345',
      email: 'bikash@example.com',
      password: 'myPin123',
      tenantSlug: 'zenith'
    });
    assert.strictEqual(reg.success, true);
    assert.strictEqual(reg.student.fullName, 'Bikash Kalita');
    assert.strictEqual(reg.student.usingDefaultPin, false);

    const dup = registerStudentAccount(db, {
      fullName: 'Bikash Duplicate',
      phoneNumber: '+919864012345',
      password: 'otherPassword',
      tenantSlug: 'zenith'
    });
    assert.strictEqual(dup.success, false);
  });

  await t.test('3. Student password change rejects old default PIN and accepts new password', () => {
    const login1 = authenticateStudent(db, {
      phoneNumber: '9876543210',
      password: '3210',
      tenantSlug: 'zenith'
    });
    assert.strictEqual(login1.valid, true);

    const ch = changeStudentPassword(db, {
      userId: login1.student.id,
      currentPassword: '3210',
      newPassword: 'newSecret99'
    });
    assert.strictEqual(ch.success, true);

    const oldTry = authenticateStudent(db, {
      phoneNumber: '9876543210',
      password: '3210',
      tenantSlug: 'zenith'
    });
    assert.strictEqual(oldTry.valid, false);

    const newTry = authenticateStudent(db, {
      phoneNumber: '9876543210',
      password: 'newSecret99',
      tenantSlug: 'zenith'
    });
    assert.strictEqual(newTry.valid, true);
    assert.strictEqual(newTry.usingDefaultPin, false);
  });

  await t.test('4. Strict role isolation: student token cannot pass admin check & vice versa', () => {
    const stuAuth = authenticateStudent(db, {
      phoneNumber: '9864012345',
      password: 'myPin123',
      tenantSlug: 'zenith'
    });
    assert.strictEqual(stuAuth.valid, true);
    assert.strictEqual(verifyAdminToken(stuAuth.token), null);

    const admAuth = authenticateAdmin(db, { username: 'admin', password: process.env.ADMIN_PASSWORD || 'admin123' });
    assert.strictEqual(admAuth.valid, true);
    assert.strictEqual(verifyStudentToken(admAuth.token), null);
  });
});
