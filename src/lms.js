const crypto = require('node:crypto');
const { signToken, verifyToken } = require('./auth');

// Store simulated master encryption keys in memory/vault
const KEY_VAULT = new Map();

function registerMediaKey(keyId, raw16ByteKeyHex = null) {
  const key = raw16ByteKeyHex ? Buffer.from(raw16ByteKeyHex, 'hex') : crypto.randomBytes(16);
  KEY_VAULT.set(keyId, key);
  return key;
}

function generatePlaybackSession(db, { studentId, lessonId, hardwareId, sessionId }) {
  // 1. Fetch lesson & course
  const lesson = db.prepare(`
    SELECT l.*, c.tenant_id, c.price 
    FROM lessons l 
    JOIN courses c ON l.course_id = c.id 
    WHERE l.id = ?
  `).get(lessonId);

  if (!lesson) throw new Error('Lesson not found');

  // 2. Fetch student details
  const student = db.prepare('SELECT * FROM users WHERE id = ?').get(studentId);
  if (!student) throw new Error('Student not found');

  // 3. Ensure key exists in vault
  if (!KEY_VAULT.has(lesson.encryption_key_id)) {
    registerMediaKey(lesson.encryption_key_id);
  }

  // 4. Generate short-lived ephemeral DRM token (valid for 60 seconds)
  const drmToken = signToken({
    sub: student.id,
    phone: student.phone_number,
    lid: lesson.id,
    kid: lesson.encryption_key_id,
    sid: sessionId,
    hfp: hardwareId,
    purpose: 'DRM_HLS_KEY'
  }, 60);

  // 5. Generate Dynamic Floating Watermark config
  const watermarkConfig = {
    studentId: student.id.slice(0, 8),
    rollNumber: student.phone_number.slice(-4),
    phoneNumber: student.phone_number,
    displayOpacity: 0.35,
    repositionIntervalMs: 4000,
    timestamp: new Date().toISOString()
  };

  return {
    streamUrl: lesson.video_url,
    keyExchangeUrl: `/api/v1/media/hls-key?keyId=${lesson.encryption_key_id}&token=${drmToken}`,
    drmToken,
    watermark: watermarkConfig
  };
}

function deliverHlsKey(db, { keyId, token, clientHardwareId }) {
  const claims = verifyToken(token);
  if (!claims || claims.purpose !== 'DRM_HLS_KEY') {
    return { success: false, status: 403, error: 'DRM_TOKEN_INVALID', message: 'DRM token invalid or expired' };
  }

  if (claims.kid !== keyId) {
    return { success: false, status: 403, error: 'KEY_ID_MISMATCH', message: 'Token not issued for this media key' };
  }

  if (clientHardwareId && claims.hfp !== clientHardwareId) {
    return { success: false, status: 403, error: 'FINGERPRINT_MISMATCH', message: 'Hardware fingerprint mismatch' };
  }

  // Check that student's session is still active
  const activeSession = db.prepare(`
    SELECT * FROM user_device_sessions 
    WHERE jwt_session_id = ? AND user_id = ? AND is_active = 1
  `).get(claims.sid, claims.sub);

  if (!activeSession) {
    return { 
      success: false, 
      status: 403, 
      error: 'CONCURRENT_DEVICE_LOCKOUT', 
      message: 'Account logged in from another device. Video playback terminated.' 
    };
  }

  const rawKey = KEY_VAULT.get(keyId);
  if (!rawKey) {
    return { success: false, status: 404, error: 'KEY_NOT_FOUND', message: 'Encryption key not found in vault' };
  }

  return {
    success: true,
    keyBuffer: rawKey
  };
}

function createCourse(db, { tenantId, title, description = '', category = 'General', instructor = '', price = 0, isPublished = 1 }) {
  const id = 'crs-' + crypto.randomBytes(4).toString('hex');
  db.prepare(`
    INSERT INTO courses (id, tenant_id, title, description, category, instructor, price, is_published)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, tenantId, title, description, category, instructor, Number(price) || 0, isPublished ? 1 : 0);
  return db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
}

function updateCourse(db, courseId, { title, description, category, instructor, price, isPublished }) {
  const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
  if (!existing) throw new Error('Course not found');
  db.prepare(`
    UPDATE courses
    SET title = ?, description = ?, category = ?, instructor = ?, price = ?, is_published = ?
    WHERE id = ?
  `).run(
    title !== undefined ? title : existing.title,
    description !== undefined ? description : existing.description,
    category !== undefined ? category : existing.category,
    instructor !== undefined ? instructor : existing.instructor,
    price !== undefined ? Number(price) : existing.price,
    isPublished !== undefined ? (isPublished ? 1 : 0) : existing.is_published,
    courseId
  );
  return db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
}

function deleteCourse(db, courseId) {
  db.prepare('DELETE FROM courses WHERE id = ?').run(courseId);
  return { deleted: true, courseId };
}

function addLesson(db, { courseId, title, videoUrl = '', contentNotes = '', durationSeconds = 0, isFreeTrial = 0 }) {
  const id = 'lsn-' + crypto.randomBytes(4).toString('hex');
  const maxRow = db.prepare('SELECT COALESCE(MAX(order_index), 0) as max_idx FROM lessons WHERE course_id = ?').get(courseId);
  const keyId = 'key-' + id;
  registerMediaKey(keyId);

  db.prepare(`
    INSERT INTO lessons (id, course_id, title, order_index, is_free_trial, video_url, encryption_key_id, duration_seconds, content_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    courseId,
    title,
    (maxRow.max_idx || 0) + 1,
    isFreeTrial ? 1 : 0,
    videoUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    keyId,
    Number(durationSeconds) || 0,
    contentNotes || ''
  );
  return db.prepare('SELECT * FROM lessons WHERE id = ?').get(id);
}

function deleteLesson(db, lessonId) {
  db.prepare('DELETE FROM lessons WHERE id = ?').run(lessonId);
  return { deleted: true, lessonId };
}

module.exports = {
  registerMediaKey,
  generatePlaybackSession,
  deliverHlsKey,
  createCourse,
  updateCourse,
  deleteCourse,
  addLesson,
  deleteLesson
};
