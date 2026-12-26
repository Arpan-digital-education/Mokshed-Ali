const crypto = require('node:crypto');

function createBatch(db, { tenantId, name, subject, academicYear, startDate, endDate }) {
  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO batches (id, tenant_id, name, subject, academic_year, start_date, end_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, tenantId, name, subject, academicYear, startDate, endDate);
  return db.prepare('SELECT * FROM batches WHERE id = ?').get(id);
}

function enrollStudent(db, { batchId, userId, rollNumber }) {
  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO batch_enrollments (id, batch_id, user_id, roll_number)
    VALUES (?, ?, ?, ?)
  `).run(id, batchId, userId, rollNumber);
  return { id, batchId, userId, rollNumber };
}

function markAttendance(db, { tenantId, batchId, studentId, date, status = 'PRESENT', source = 'MANUAL', joinDurationSeconds = 0 }) {
  const id = crypto.randomUUID();
  
  // Upsert attendance
  const existing = db.prepare('SELECT id FROM attendance_records WHERE batch_id = ? AND student_id = ? AND date = ?')
    .get(batchId, studentId, date);

  if (existing) {
    db.prepare(`
      UPDATE attendance_records 
      SET status = ?, source = ?, join_duration_seconds = ?
      WHERE id = ?
    `).run(status, source, joinDurationSeconds, existing.id);
    return db.prepare('SELECT * FROM attendance_records WHERE id = ?').get(existing.id);
  } else {
    db.prepare(`
      INSERT INTO attendance_records (id, tenant_id, batch_id, student_id, date, status, source, join_duration_seconds)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, tenantId, batchId, studentId, date, status, source, joinDurationSeconds);
    return db.prepare('SELECT * FROM attendance_records WHERE id = ?').get(id);
  }
}

function getBatchRoster(db, batchId) {
  return db.prepare(`
    SELECT u.id as user_id, u.full_name, u.phone_number, be.roll_number, be.enrolled_at
    FROM batch_enrollments be
    JOIN users u ON be.user_id = u.id
    WHERE be.batch_id = ?
    ORDER BY be.roll_number ASC, u.full_name ASC
  `).all(batchId);
}

function getStudentAttendanceHistory(db, studentId, batchId = null) {
  let query = `
    SELECT ar.*, b.name as batch_name, b.subject
    FROM attendance_records ar
    JOIN batches b ON ar.batch_id = b.id
    WHERE ar.student_id = ?
  `;
  const params = [studentId];
  if (batchId) {
    query += ' AND ar.batch_id = ?';
    params.push(batchId);
  }
  query += ' ORDER BY ar.date DESC';
  return db.prepare(query).all(...params);
}

function bulkMarkAttendance(db, { tenantId, batchId, date, entries = [], source = 'MANUAL' }) {
  const results = [];
  for (const entry of entries) {
    if (!entry.studentId) continue;
    const rec = markAttendance(db, {
      tenantId,
      batchId,
      studentId: entry.studentId,
      date,
      status: entry.status || 'PRESENT',
      source,
      joinDurationSeconds: entry.joinDurationSeconds || 0
    });
    results.push(rec);
  }
  return results;
}

function getBatchAttendanceByDate(db, batchId, date) {
  return db.prepare(`
    SELECT u.id as user_id, u.full_name, u.phone_number, be.roll_number,
           ar.status, ar.source, ar.join_duration_seconds
    FROM batch_enrollments be
    JOIN users u ON be.user_id = u.id
    LEFT JOIN attendance_records ar
      ON ar.batch_id = be.batch_id AND ar.student_id = be.user_id AND ar.date = ?
    WHERE be.batch_id = ?
    ORDER BY be.roll_number ASC, u.full_name ASC
  `).all(date, batchId);
}

function getAttendanceSummary(db, tenantId, batchId = null) {
  let query = `
    SELECT u.id as student_id, u.full_name, u.phone_number,
           COUNT(ar.id) as total_classes,
           SUM(CASE WHEN ar.status = 'PRESENT' THEN 1 ELSE 0 END) as present_count,
           SUM(CASE WHEN ar.status = 'ABSENT' THEN 1 ELSE 0 END) as absent_count,
           SUM(CASE WHEN ar.status = 'LATE' THEN 1 ELSE 0 END) as late_count,
           SUM(CASE WHEN ar.status = 'EXCUSED' THEN 1 ELSE 0 END) as excused_count
    FROM users u
    JOIN user_tenants ut ON u.id = ut.user_id
    LEFT JOIN attendance_records ar ON ar.student_id = u.id AND ar.tenant_id = ut.tenant_id
  `;
  if (batchId) {
    query += ' AND ar.batch_id = ?';
  }
  query += `
    WHERE ut.tenant_id = ? AND ut.role = 'STUDENT' AND ut.is_active = 1
    GROUP BY u.id, u.full_name, u.phone_number
    ORDER BY u.full_name ASC
  `;
  const orderedParams = batchId ? [batchId, tenantId] : [tenantId];
  return db.prepare(query).all(...orderedParams).map(row => ({
    ...row,
    total_classes: row.total_classes || 0,
    present_count: row.present_count || 0,
    absent_count: row.absent_count || 0,
    late_count: row.late_count || 0,
    excused_count: row.excused_count || 0,
    attendance_pct: row.total_classes > 0
      ? Number((((row.present_count || 0) + (row.late_count || 0)) / row.total_classes * 100).toFixed(1))
      : 0
  }));
}

function createStudent(db, { tenantId, fullName, phoneNumber, email = '', batchId = null, rollNumber = '', guardianPhone = '' }) {
  if (!fullName || !phoneNumber) {
    throw new Error('Student name and phone number are required');
  }
  const cleanPhone = String(phoneNumber).trim();
  const cleanEmail = email ? String(email).trim() : null;

  let user = db.prepare('SELECT * FROM users WHERE phone_number = ?').get(cleanPhone);
  let isNewUser = false;

  if (!user) {
    const userId = 'usr-stu-' + crypto.randomBytes(4).toString('hex');
    try {
      db.prepare(`
        INSERT INTO users (id, phone_number, email, full_name, guardian_phone)
        VALUES (?, ?, ?, ?, ?)
      `).run(userId, cleanPhone, cleanEmail || null, String(fullName).trim(), String(guardianPhone || '').trim());
    } catch (err) {
      // Fallback if email collides with another user
      if (cleanEmail && String(err.message).includes('UNIQUE constraint failed: users.email')) {
        db.prepare(`
          INSERT INTO users (id, phone_number, email, full_name, guardian_phone)
          VALUES (?, ?, NULL, ?, ?)
        `).run(userId, cleanPhone, String(fullName).trim(), String(guardianPhone || '').trim());
      } else {
        throw err;
      }
    }
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    isNewUser = true;
  }

  // Ensure active STUDENT role in tenant
  const existingRole = db.prepare(`
    SELECT id, is_active FROM user_tenants WHERE tenant_id = ? AND user_id = ? AND role = 'STUDENT'
  `).get(tenantId, user.id);

  if (!existingRole) {
    db.prepare(`
      INSERT INTO user_tenants (id, tenant_id, user_id, role, is_active)
      VALUES (?, ?, ?, 'STUDENT', 1)
    `).run(crypto.randomUUID(), tenantId, user.id);
  } else if (!existingRole.is_active) {
    db.prepare('UPDATE user_tenants SET is_active = 1 WHERE id = ?').run(existingRole.id);
  }

  // Optional batch enrollment
  if (batchId) {
    const existingEnroll = db.prepare(`
      SELECT id FROM batch_enrollments WHERE batch_id = ? AND user_id = ?
    `).get(batchId, user.id);
    if (!existingEnroll) {
      enrollStudent(db, {
        batchId,
        userId: user.id,
        rollNumber: rollNumber || `STU-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
      });
    }
  }

  return { ...user, isNewUser };
}

function listStudents(db, tenantId) {
  const students = db.prepare(`
    SELECT u.id, u.full_name, u.phone_number, u.email, u.guardian_phone, u.created_at
    FROM users u
    JOIN user_tenants ut ON u.id = ut.user_id
    WHERE ut.tenant_id = ? AND ut.role = 'STUDENT' AND ut.is_active = 1
    ORDER BY u.full_name ASC
  `).all(tenantId);

  return students.map(stu => {
    const batches = db.prepare(`
      SELECT b.id, b.name, be.roll_number
      FROM batch_enrollments be
      JOIN batches b ON be.batch_id = b.id
      WHERE be.user_id = ? AND b.tenant_id = ?
    `).all(stu.id, tenantId);

    const feeRow = db.prepare(`
      SELECT COALESCE(SUM(total_amount), 0) as total_fee,
             COALESCE(SUM(paid_amount), 0) as paid_fee
      FROM invoices
      WHERE student_id = ? AND tenant_id = ? AND status != 'CANCELLED'
    `).get(stu.id, tenantId);

    return {
      ...stu,
      batches,
      total_fee: feeRow.total_fee || 0,
      paid_fee: feeRow.paid_fee || 0,
      due_fee: Math.max(0, (feeRow.total_fee || 0) - (feeRow.paid_fee || 0))
    };
  });
}

function removeStudentFromTenant(db, tenantId, studentId) {
  db.prepare(`
    UPDATE user_tenants SET is_active = 0 WHERE tenant_id = ? AND user_id = ? AND role = 'STUDENT'
  `).run(tenantId, studentId);
  return { removed: true, studentId };
}

function deleteBatch(db, batchId) {
  db.prepare('DELETE FROM batches WHERE id = ?').run(batchId);
  return { deleted: true, batchId };
}

function createNotice(db, { tenantId, batchId = null, title, body, priority = 'NORMAL' }) {
  const id = 'not-' + crypto.randomBytes(4).toString('hex');
  db.prepare(`
    INSERT INTO notices (id, tenant_id, batch_id, title, body, priority)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, tenantId, batchId || null, title, body, priority);
  return db.prepare('SELECT * FROM notices WHERE id = ?').get(id);
}

function listNotices(db, tenantId) {
  return db.prepare(`
    SELECT n.*, b.name as batch_name
    FROM notices n
    LEFT JOIN batches b ON n.batch_id = b.id
    WHERE n.tenant_id = ?
    ORDER BY n.created_at DESC
  `).all(tenantId);
}

function deleteNotice(db, noticeId) {
  db.prepare('DELETE FROM notices WHERE id = ?').run(noticeId);
  return { deleted: true, noticeId };
}

module.exports = {
  createBatch,
  deleteBatch,
  enrollStudent,
  markAttendance,
  bulkMarkAttendance,
  getBatchRoster,
  getBatchAttendanceByDate,
  getAttendanceSummary,
  getStudentAttendanceHistory,
  createStudent,
  listStudents,
  removeStudentFromTenant,
  createNotice,
  listNotices,
  deleteNotice
};
