const crypto = require('node:crypto');
const { getDb } = require('./db');

const SECRET_KEY = process.env.JWT_SECRET || 'classplus_platform_secret_key_2026';

function signToken(payload, expiresInSeconds = 86400) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const claims = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SECRET_KEY)
    .update(`${header}.${claims}`)
    .digest('base64url');
  return `${header}.${claims}.${signature}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, claims, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SECRET_KEY)
    .update(`${header}.${claims}`)
    .digest('base64url');
  if (signature !== expectedSig) return null;

  try {
    const payload = JSON.parse(Buffer.from(claims, 'base64url').toString('utf8'));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return null; // Expired
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Single-device hardware lock authentication
 */
function handleDeviceLogin(db, { phoneNumber, hardwareId, deviceModel = 'Generic Device', osVersion = 'Android 14', tenantSlug }) {
  if (!phoneNumber || !hardwareId) {
    throw new Error('Phone number and hardware fingerprint are required');
  }

  // 1. Resolve tenant
  const tenant = db.prepare('SELECT * FROM tenants WHERE slug = ?').get(tenantSlug);
  if (!tenant) {
    throw new Error(`Institute with slug '${tenantSlug}' not found`);
  }

  // 2. Resolve user
  const user = db.prepare('SELECT * FROM users WHERE phone_number = ?').get(phoneNumber);
  if (!user) {
    throw new Error('User account not registered');
  }

  // 3. Resolve user role for this tenant
  const userTenant = db.prepare(`
    SELECT * FROM user_tenants 
    WHERE tenant_id = ? AND user_id = ? AND is_active = 1
  `).get(tenant.id, user.id);

  if (!userTenant) {
    throw new Error('User has no active role in this institute');
  }

  // 4. ATOMIC SESSION ENFORCEMENT:
  // Terminate any previous active hardware sessions for this user
  db.prepare(`
    UPDATE user_device_sessions 
    SET is_active = 0 
    WHERE user_id = ? AND is_active = 1
  `).run(user.id);

  // 5. Create new single active session
  const sessionId = crypto.randomUUID();
  const sessionDbId = crypto.randomUUID();

  db.prepare(`
    INSERT INTO user_device_sessions (id, user_id, hardware_id, device_model, os_version, jwt_session_id, is_active, last_active_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
  `).run(sessionDbId, user.id, hardwareId, deviceModel, osVersion, sessionId);

  // 6. Sign JWT with hardware fingerprint & session claims
  const token = signToken({
    sub: user.id,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    role: userTenant.role,
    sid: sessionId,
    hfp: hardwareId
  });

  return {
    token,
    user: {
      id: user.id,
      fullName: user.full_name,
      phoneNumber: user.phone_number,
      role: userTenant.role
    },
    tenant: {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      primaryColor: tenant.primary_color
    },
    sessionId
  };
}

/**
 * Validate incoming request session & single-device lock
 */
function validateSession(db, token, clientHardwareId = null) {
  const claims = verifyToken(token);
  if (!claims) return { valid: false, error: 'Invalid or expired token' };

  // If this is a student/faculty session with hardware enforcement
  if (claims.sid) {
    const activeSession = db.prepare(`
      SELECT * FROM user_device_sessions 
      WHERE jwt_session_id = ? AND user_id = ? AND is_active = 1
    `).get(claims.sid, claims.sub);

    if (!activeSession) {
      return { 
        valid: false, 
        error: 'SESSION_TERMINATED_ON_ANOTHER_DEVICE', 
        message: 'Your account was logged in on another device. Playback and access terminated.' 
      };
    }

    if (clientHardwareId && activeSession.hardware_id !== clientHardwareId) {
      return { 
        valid: false, 
        error: 'HARDWARE_MISMATCH', 
        message: 'Security violation: Device fingerprint does not match session hardware binding.' 
      };
    }
  }

  return { valid: true, user: claims };
}

// ----------------------------------------------------
// Admin Dashboard Password Auth (scrypt + signed token)
// ----------------------------------------------------
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!password || !storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function ensureDefaultAdmin(db) {
  const count = db.prepare('SELECT COUNT(*) as c FROM admin_accounts').get().c;
  if (count === 0) {
    const username = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || 'admin123';
    db.prepare(`
      INSERT INTO admin_accounts (id, username, password_hash)
      VALUES (?, ?, ?)
    `).run('adm-root-01', username, hashPassword(password));
  }
}

function authenticateAdmin(db, { username, password }) {
  ensureDefaultAdmin(db);
  const cleanUser = String(username || '').trim().toLowerCase();
  const row = db.prepare('SELECT * FROM admin_accounts WHERE username = ?').get(cleanUser);
  if (!row || !verifyPassword(password, row.password_hash)) {
    return { valid: false, error: 'Invalid username or password' };
  }
  const token = signToken({
    sub: row.id,
    username: row.username,
    purpose: 'ADMIN_PANEL'
  }, 7 * 86400); // 7 days
  return { valid: true, token, username: row.username };
}

function verifyAdminToken(token) {
  const claims = verifyToken(token);
  if (!claims || claims.purpose !== 'ADMIN_PANEL') return null;
  return claims;
}

function changeAdminPassword(db, { adminId, currentPassword, newPassword }) {
  if (!newPassword || String(newPassword).length < 6) {
    return { success: false, error: 'New password must be at least 6 characters long.' };
  }
  const row = db.prepare('SELECT * FROM admin_accounts WHERE id = ?').get(adminId);
  if (!row) return { success: false, error: 'Admin account not found.' };
  if (!verifyPassword(currentPassword, row.password_hash)) {
    return { success: false, error: 'Current password is incorrect.' };
  }
  db.prepare(`
    UPDATE admin_accounts
    SET password_hash = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(hashPassword(newPassword), adminId);
  return { success: true };
}

// ----------------------------------------------------
// Student Portal Auth (Phone + Password/PIN, isolated JWT)
// ----------------------------------------------------
function normalizePhoneDigits(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function formatCanonicalPhone(phone) {
  const trimmed = String(phone || '').trim();
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length > 10 && trimmed.startsWith('+')) return `+${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return trimmed;
}

function findStudentByPhone(db, tenantId, phoneNumber) {
  const last10 = normalizePhoneDigits(phoneNumber);
  if (last10.length < 10) return null;
  const rows = db.prepare(`
    SELECT u.*, ut.role, ut.tenant_id
    FROM users u
    JOIN user_tenants ut ON u.id = ut.user_id
    WHERE ut.tenant_id = ? AND ut.role = 'STUDENT' AND ut.is_active = 1
  `).all(tenantId);
  return rows.find(r => normalizePhoneDigits(r.phone_number) === last10) || null;
}

function signStudentToken(user, tenant) {
  return signToken({
    sub: user.id,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    fullName: user.full_name,
    phoneNumber: user.phone_number,
    role: 'STUDENT',
    purpose: 'STUDENT_PORTAL'
  }, 14 * 86400); // 14 days
}

function authenticateStudent(db, { phoneNumber, password, tenantSlug = 'zenith' }) {
  const tenant = db.prepare('SELECT * FROM tenants WHERE slug = ?').get(tenantSlug);
  if (!tenant) {
    return { valid: false, error: 'Institute not found.' };
  }
  const last10 = normalizePhoneDigits(phoneNumber);
  if (last10.length < 10) {
    return { valid: false, error: 'Please enter a valid 10-digit phone number.' };
  }
  if (!password || String(password).length < 4) {
    return { valid: false, error: 'Please enter your password or 4-digit PIN.' };
  }

  const user = findStudentByPhone(db, tenant.id, phoneNumber);
  if (!user) {
    return {
      valid: false,
      error: 'Phone number not registered. Please use "New Student Register" or contact your teacher.'
    };
  }

  let usingDefaultPin = false;
  if (user.password_hash) {
    if (!verifyPassword(password, user.password_hash)) {
      return { valid: false, error: 'Incorrect password / PIN.' };
    }
  } else {
    // Existing / teacher-added students without a password set yet use the last 4 digits of their phone
    const defaultPin = last10.slice(-4);
    if (String(password).trim() !== defaultPin) {
      return {
        valid: false,
        error: 'Incorrect PIN. First-time login uses the last 4 digits of your registered phone number.'
      };
    }
    usingDefaultPin = true;
  }

  const token = signStudentToken(user, tenant);
  return {
    valid: true,
    token,
    usingDefaultPin,
    student: {
      id: user.id,
      fullName: user.full_name,
      phoneNumber: user.phone_number,
      email: user.email || '',
      guardianPhone: user.guardian_phone || '',
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      tenantName: tenant.name,
      primaryColor: tenant.primary_color,
      usingDefaultPin
    }
  };
}

function registerStudentAccount(db, { fullName, phoneNumber, email = '', password, tenantSlug = 'zenith' }) {
  const cleanName = String(fullName || '').trim();
  const last10 = normalizePhoneDigits(phoneNumber);
  const cleanEmail = String(email || '').trim() || null;

  if (cleanName.length < 2) {
    return { success: false, error: 'Please enter your full name.' };
  }
  if (last10.length < 10) {
    return { success: false, error: 'Please enter a valid 10-digit phone number.' };
  }
  if (!password || String(password).length < 4) {
    return { success: false, error: 'Password / PIN must be at least 4 characters.' };
  }

  const tenant = db.prepare('SELECT * FROM tenants WHERE slug = ?').get(tenantSlug);
  if (!tenant) {
    return { success: false, error: 'Institute not found.' };
  }

  const existingInTenant = findStudentByPhone(db, tenant.id, phoneNumber);
  if (existingInTenant) {
    return {
      success: false,
      error: 'This phone number is already registered. Please switch to the Login tab.'
    };
  }

  const canonicalPhone = formatCanonicalPhone(phoneNumber);
  const passwordHash = hashPassword(password);

  // Check if user row exists globally (e.g., from another tenant or inactive enrollment)
  const existingUsers = db.prepare('SELECT * FROM users').all();
  let user = existingUsers.find(u => normalizePhoneDigits(u.phone_number) === last10) || null;

  if (!user) {
    const userId = 'usr-stu-' + crypto.randomBytes(4).toString('hex');
    try {
      db.prepare(`
        INSERT INTO users (id, phone_number, email, full_name, guardian_phone, password_hash)
        VALUES (?, ?, ?, ?, '', ?)
      `).run(userId, canonicalPhone, cleanEmail, cleanName, passwordHash);
    } catch (err) {
      if (cleanEmail && String(err.message).includes('UNIQUE constraint failed: users.email')) {
        db.prepare(`
          INSERT INTO users (id, phone_number, email, full_name, guardian_phone, password_hash)
          VALUES (?, ?, NULL, ?, '', ?)
        `).run(userId, canonicalPhone, cleanName, passwordHash);
      } else {
        throw err;
      }
    }
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  } else {
    db.prepare('UPDATE users SET full_name = ?, password_hash = COALESCE(password_hash, ?) WHERE id = ?')
      .run(cleanName, passwordHash, user.id);
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  }

  const existingRole = db.prepare(`
    SELECT id FROM user_tenants WHERE tenant_id = ? AND user_id = ? AND role = 'STUDENT'
  `).get(tenant.id, user.id);

  if (existingRole) {
    db.prepare('UPDATE user_tenants SET is_active = 1 WHERE id = ?').run(existingRole.id);
  } else {
    db.prepare(`
      INSERT INTO user_tenants (id, tenant_id, user_id, role, is_active)
      VALUES (?, ?, ?, 'STUDENT', 1)
    `).run(crypto.randomUUID(), tenant.id, user.id);
  }

  const token = signStudentToken(user, tenant);
  return {
    success: true,
    token,
    student: {
      id: user.id,
      fullName: user.full_name,
      phoneNumber: user.phone_number,
      email: user.email || '',
      guardianPhone: user.guardian_phone || '',
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      tenantName: tenant.name,
      primaryColor: tenant.primary_color,
      usingDefaultPin: false
    }
  };
}

function verifyStudentToken(token) {
  const claims = verifyToken(token);
  if (!claims || claims.purpose !== 'STUDENT_PORTAL' || claims.role !== 'STUDENT') return null;
  return claims;
}

function changeStudentPassword(db, { userId, currentPassword, newPassword }) {
  if (!newPassword || String(newPassword).length < 4) {
    return { success: false, error: 'New password / PIN must be at least 4 characters long.' };
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) return { success: false, error: 'Student account not found.' };

  if (user.password_hash) {
    if (!verifyPassword(currentPassword, user.password_hash)) {
      return { success: false, error: 'Current password / PIN is incorrect.' };
    }
  } else {
    const defaultPin = normalizePhoneDigits(user.phone_number).slice(-4);
    if (String(currentPassword || '').trim() !== defaultPin) {
      return { success: false, error: 'Current PIN is incorrect (default is the last 4 digits of your phone).' };
    }
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .run(hashPassword(newPassword), userId);
  return { success: true };
}

module.exports = {
  signToken,
  verifyToken,
  handleDeviceLogin,
  validateSession,
  hashPassword,
  verifyPassword,
  ensureDefaultAdmin,
  authenticateAdmin,
  verifyAdminToken,
  changeAdminPassword,
  normalizePhoneDigits,
  findStudentByPhone,
  authenticateStudent,
  registerStudentAccount,
  verifyStudentToken,
  changeStudentPassword
};
