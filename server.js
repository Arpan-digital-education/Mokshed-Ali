const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const { getDb } = require('./src/db');
const { seedDatabase } = require('./src/seed');
const {
  handleDeviceLogin,
  validateSession,
  ensureDefaultAdmin,
  authenticateAdmin,
  verifyAdminToken,
  changeAdminPassword,
  authenticateStudent,
  registerStudentAccount,
  verifyStudentToken,
  changeStudentPassword
} = require('./src/auth');
const {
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
} = require('./src/erp');
const {
  generatePlaybackSession,
  deliverHlsKey,
  createCourse,
  updateCourse,
  deleteCourse,
  addLesson,
  deleteLesson
} = require('./src/lms');
const {
  createTest,
  deleteTest,
  addQuestion,
  bulkAddQuestions,
  deleteQuestion,
  getTestDetails,
  submitTest,
  getLeaderboard,
  configureShareLink,
  getPublicTestByShareCode,
  submitPublicTest
} = require('./src/exams');
const {
  generateInvoice,
  processPaymentWebhook,
  recordManualPayment,
  listTransactions,
  getFeeSummary,
  WEBHOOK_SECRET
} = require('./src/billing');
const {
  parseBulkUploadBuffer,
  buildSampleDocx
} = require('./src/docx');
const {
  listFolders,
  createFolder,
  updateFolder,
  deleteFolder,
  assignItemToFolder,
  getFolderContents,
  addFolderMaterial,
  deleteFolderMaterial
} = require('./src/folders');

const PORT = process.env.PORT || 3000;
const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10 MB for base64 .docx uploads
const db = getDb();

// Seed database on launch if empty
const tenantCount = db.prepare('SELECT count(*) as count FROM tenants').get().count;
if (tenantCount === 0) {
  seedDatabase(db);
}

// Ensure default admin account exists (admin / admin123 unless env vars set)
ensureDefaultAdmin(db);

const ADMIN_COOKIE_NAME = 'edumanage_admin_token';
const STUDENT_COOKIE_NAME = 'ade_student_token';

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function getAuthenticatedAdmin(req) {
  const authHeader = req.headers['authorization'] || '';
  if (authHeader.startsWith('Bearer ')) {
    const claims = verifyAdminToken(authHeader.slice(7).trim());
    if (claims) return claims;
  }
  const cookies = parseCookies(req);
  if (cookies[ADMIN_COOKIE_NAME]) {
    const claims = verifyAdminToken(cookies[ADMIN_COOKIE_NAME]);
    if (claims) return claims;
  }
  return null;
}

function getAuthenticatedStudent(req) {
  const authHeader = req.headers['authorization'] || '';
  if (authHeader.startsWith('Bearer ')) {
    const claims = verifyStudentToken(authHeader.slice(7).trim());
    if (claims) return claims;
  }
  const cookies = parseCookies(req);
  if (cookies[STUDENT_COOKIE_NAME]) {
    const claims = verifyStudentToken(cookies[STUDENT_COOKIE_NAME]);
    if (claims) return claims;
  }
  return null;
}

function buildCookie(req, name, token, maxAgeSeconds = 7 * 86400) {
  const isHttps = req.headers['x-forwarded-proto'] === 'https';
  return `${name}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAgeSeconds}${isHttps ? '; Secure' : ''}`;
}

function buildAdminCookie(req, token, maxAgeSeconds = 7 * 86400) {
  return buildCookie(req, ADMIN_COOKIE_NAME, token, maxAgeSeconds);
}

function buildStudentCookie(req, token, maxAgeSeconds = 14 * 86400) {
  return buildCookie(req, STUDENT_COOKIE_NAME, token, maxAgeSeconds);
}

function sendJsonWithCookie(res, statusCode, data, cookieValue) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Set-Cookie': cookieValue,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-tenant-slug, x-device-fingerprint',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
  });
  res.end(JSON.stringify(data));
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Payload too large (max 10 MB)'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      try {
        resolve({ parsed: raw ? JSON.parse(raw) : {}, raw });
      } catch (err) {
        reject(new Error('Invalid JSON request body'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-tenant-slug, x-device-fingerprint',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
  });
  res.end(JSON.stringify(data));
}

function sendFile(res, filePath, contentType) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
}

function resolveTenant(req, url, parsedBody = {}) {
  const slug = req.headers['x-tenant-slug'] || url.searchParams.get('tenant') || parsedBody.tenantSlug || 'zenith';
  const tenant = db.prepare('SELECT * FROM tenants WHERE slug = ?').get(slug);
  if (!tenant) {
    const err = new Error(`Tenant '${slug}' not found`);
    err.statusCode = 404;
    throw err;
  }
  return tenant;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-tenant-slug, x-device-fingerprint',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
    });
    return res.end();
  }

  try {
    // ----------------------------------------------------
    // STATIC ASSETS (UTF-8 for Assamese & English)
    // ----------------------------------------------------
    if (pathname === '/' || pathname === '/index.html' || pathname === '/admin' || pathname === '/admin/') {
      return sendFile(res, path.join(__dirname, 'public', 'index.html'), 'text/html; charset=utf-8');
    }
    if (pathname === '/student' || pathname === '/student/' || pathname === '/student.html') {
      return sendFile(res, path.join(__dirname, 'public', 'student.html'), 'text/html; charset=utf-8');
    }
    if (pathname === '/student.js') {
      return sendFile(res, path.join(__dirname, 'public', 'student.js'), 'application/javascript; charset=utf-8');
    }
    if (pathname === '/styles.css') {
      return sendFile(res, path.join(__dirname, 'public', 'styles.css'), 'text/css; charset=utf-8');
    }
    if (pathname === '/app.js') {
      return sendFile(res, path.join(__dirname, 'public', 'app.js'), 'application/javascript; charset=utf-8');
    }
    if (pathname === '/quiz.js') {
      return sendFile(res, path.join(__dirname, 'public', 'quiz.js'), 'application/javascript; charset=utf-8');
    }
    if (/^\/(?:quiz|exam)\/[^/]+\/?$/.test(pathname)) {
      return sendFile(res, path.join(__dirname, 'public', 'quiz.html'), 'text/html; charset=utf-8');
    }

    // ----------------------------------------------------
    // API 0: ADMIN PANEL AUTHENTICATION
    // ----------------------------------------------------
    if (pathname === '/api/v1/admin/login' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const result = authenticateAdmin(db, {
        username: parsed.username,
        password: parsed.password
      });
      if (!result.valid) {
        return sendJson(res, 401, { success: false, error: result.error });
      }
      return sendJsonWithCookie(
        res,
        200,
        { success: true, username: result.username, token: result.token },
        buildAdminCookie(req, result.token)
      );
    }

    if (pathname === '/api/v1/admin/logout' && req.method === 'POST') {
      return sendJsonWithCookie(
        res,
        200,
        { success: true },
        buildAdminCookie(req, '', 0)
      );
    }

    if (pathname === '/api/v1/admin/me' && req.method === 'GET') {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        return sendJson(res, 200, { success: true, authenticated: false });
      }
      return sendJson(res, 200, { success: true, authenticated: true, username: admin.username });
    }

    // ----------------------------------------------------
    // API 0B: STUDENT PORTAL AUTH & SELF-SERVICE ENDPOINTS
    // (Strictly isolated from Admin auth & scoped to student.sub)
    // ----------------------------------------------------
    if (pathname === '/api/v1/student/login' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const result = authenticateStudent(db, {
        phoneNumber: parsed.phoneNumber,
        password: parsed.password,
        tenantSlug: parsed.tenantSlug || 'zenith'
      });
      if (!result.valid) {
        return sendJson(res, 401, { success: false, error: result.error });
      }
      return sendJsonWithCookie(
        res,
        200,
        { success: true, student: result.student, usingDefaultPin: result.usingDefaultPin, token: result.token },
        buildStudentCookie(req, result.token)
      );
    }

    if (pathname === '/api/v1/student/register' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const result = registerStudentAccount(db, {
        fullName: parsed.fullName,
        phoneNumber: parsed.phoneNumber,
        email: parsed.email,
        password: parsed.password,
        tenantSlug: parsed.tenantSlug || 'zenith'
      });
      if (!result.success) {
        return sendJson(res, 400, result);
      }
      return sendJsonWithCookie(
        res,
        201,
        { success: true, student: result.student, token: result.token },
        buildStudentCookie(req, result.token)
      );
    }

    if (pathname === '/api/v1/student/logout' && req.method === 'POST') {
      return sendJsonWithCookie(
        res,
        200,
        { success: true },
        buildStudentCookie(req, '', 0)
      );
    }

    if (pathname === '/api/v1/student/me' && req.method === 'GET') {
      const claims = getAuthenticatedStudent(req);
      if (!claims) return sendJson(res, 200, { success: true, authenticated: false });
      const user = db.prepare('SELECT id, full_name, phone_number, email, guardian_phone, password_hash FROM users WHERE id = ?').get(claims.sub);
      const tenant = db.prepare('SELECT id, name, slug, primary_color FROM tenants WHERE id = ?').get(claims.tenantId);
      const activeRole = db.prepare("SELECT id FROM user_tenants WHERE tenant_id = ? AND user_id = ? AND role = 'STUDENT' AND is_active = 1").get(claims.tenantId, claims.sub);
      if (!user || !tenant || !activeRole) {
        return sendJson(res, 200, { success: true, authenticated: false });
      }
      return sendJson(res, 200, {
        success: true,
        authenticated: true,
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
          usingDefaultPin: !user.password_hash
        }
      });
    }

    if (pathname.startsWith('/api/v1/student/')) {
      const stuClaims = getAuthenticatedStudent(req);
      if (!stuClaims) {
        return sendJson(res, 401, {
          success: false,
          error: 'STUDENT_AUTH_REQUIRED',
          message: 'Please log in as a student to access this resource.'
        });
      }
      const studentId = stuClaims.sub;
      const tenantId = stuClaims.tenantId;

      if (pathname === '/api/v1/student/change-password' && req.method === 'POST') {
        const { parsed } = await parseJsonBody(req);
        const result = changeStudentPassword(db, {
          userId: studentId,
          currentPassword: parsed.currentPassword,
          newPassword: parsed.newPassword
        });
        if (!result.success) return sendJson(res, 400, result);
        return sendJson(res, 200, { success: true, message: 'Password / PIN updated successfully.' });
      }

      if (pathname === '/api/v1/student/overview' && req.method === 'GET') {
        const batches = db.prepare(`
          SELECT b.id, b.name, b.subject, b.academic_year, be.roll_number
          FROM batch_enrollments be
          JOIN batches b ON be.batch_id = b.id
          WHERE be.user_id = ? AND b.tenant_id = ?
          ORDER BY b.name ASC
        `).all(studentId, tenantId);
        const batchIds = batches.map(b => b.id);

        const attRow = db.prepare(`
          SELECT COUNT(*) as total,
                 SUM(CASE WHEN status IN ('PRESENT', 'LATE') THEN 1 ELSE 0 END) as present
          FROM attendance_records
          WHERE student_id = ? AND tenant_id = ?
        `).get(studentId, tenantId);

        const feeRow = db.prepare(`
          SELECT COALESCE(SUM(total_amount), 0) as total_fee,
                 COALESCE(SUM(paid_amount), 0) as paid_fee
          FROM invoices
          WHERE student_id = ? AND tenant_id = ? AND status != 'CANCELLED'
        `).get(studentId, tenantId);

        const coursesCount = db.prepare('SELECT COUNT(*) as c FROM courses WHERE tenant_id = ? AND is_published = 1').get(tenantId).c;
        const testsCount = db.prepare('SELECT COUNT(*) as c FROM tests WHERE tenant_id = ? AND is_published = 1').get(tenantId).c;

        const allNotices = listNotices(db, tenantId);
        const notices = allNotices.filter(n => !n.batch_id || batchIds.includes(n.batch_id)).slice(0, 10);

        return sendJson(res, 200, {
          success: true,
          overview: {
            batches,
            attendance: {
              total: attRow.total || 0,
              present: attRow.present || 0,
              percentage: attRow.total > 0 ? Number(((attRow.present || 0) / attRow.total * 100).toFixed(1)) : 0
            },
            fees: {
              total: feeRow.total_fee || 0,
              paid: feeRow.paid_fee || 0,
              due: Math.max(0, (feeRow.total_fee || 0) - (feeRow.paid_fee || 0))
            },
            coursesCount,
            testsCount,
            notices
          }
        });
      }

      if (pathname === '/api/v1/student/courses' && req.method === 'GET') {
        const courses = db.prepare('SELECT id, title, description, category, instructor, price, thumbnail_url FROM courses WHERE tenant_id = ? AND is_published = 1 ORDER BY created_at DESC').all(tenantId);
        for (const c of courses) {
          c.lessons = db.prepare('SELECT id, title, order_index, is_free_trial, video_url, duration_seconds, content_notes FROM lessons WHERE course_id = ? ORDER BY order_index ASC').all(c.id);
        }
        return sendJson(res, 200, { success: true, courses });
      }

      if (pathname === '/api/v1/student/tests' && req.method === 'GET') {
        const tests = db.prepare(`
          SELECT t.id, t.title, COALESCE(t.kind, 'EXAM') as kind, t.duration_minutes,
                 t.total_marks, t.positive_marks, t.negative_marks, t.instructions,
                 t.batch_id, b.name as batch_name,
                 (SELECT COUNT(*) FROM test_questions q WHERE q.test_id = t.id) as question_count
          FROM tests t
          LEFT JOIN batches b ON t.batch_id = b.id
          WHERE t.tenant_id = ? AND t.is_published = 1
          ORDER BY t.rowid DESC
        `).all(tenantId);

        const subs = db.prepare(`
          SELECT test_id, total_score, rank, percentile, submitted_at
          FROM test_submissions
          WHERE student_id = ? AND status = 'SUBMITTED'
        `).all(studentId);
        const subMap = Object.fromEntries(subs.map(s => [s.test_id, s]));

        return sendJson(res, 200, {
          success: true,
          tests: tests.map(t => ({ ...t, my_submission: subMap[t.id] || null }))
        });
      }

      if (pathname.match(/^\/api\/v1\/student\/tests\/[^/]+\/take$/) && req.method === 'GET') {
        const testId = decodeURIComponent(pathname.split('/')[5]);
        const row = db.prepare('SELECT id FROM tests WHERE id = ? AND tenant_id = ? AND is_published = 1').get(testId, tenantId);
        if (!row) return sendJson(res, 404, { success: false, error: 'Exam / Quiz not found.' });
        const test = getTestDetails(db, testId);
        return sendJson(res, 200, { success: true, test });
      }

      if (pathname.match(/^\/api\/v1\/student\/tests\/[^/]+\/submit$/) && req.method === 'POST') {
        const testId = decodeURIComponent(pathname.split('/')[5]);
        const row = db.prepare('SELECT id FROM tests WHERE id = ? AND tenant_id = ? AND is_published = 1').get(testId, tenantId);
        if (!row) return sendJson(res, 404, { success: false, error: 'Exam / Quiz not found.' });
        const { parsed } = await parseJsonBody(req);
        const submission = submitTest(db, {
          testId,
          studentId,
          answers: parsed.answers || {}
        });
        const details = JSON.parse(submission.answers_json || '{}');
        const leaderboard = getLeaderboard(db, testId).map(r => ({
          rank: r.rank,
          full_name: r.full_name,
          total_score: r.total_score,
          percentile: r.percentile
        }));
        return sendJson(res, 200, {
          success: true,
          result: {
            totalScore: submission.total_score,
            rank: submission.rank,
            percentile: submission.percentile,
            correctCount: details.correctCount || 0,
            incorrectCount: details.incorrectCount || 0,
            unattemptedCount: details.unattemptedCount || 0,
            analysis: details.analysis || [],
            leaderboard
          }
        });
      }

      if (pathname === '/api/v1/student/attendance' && req.method === 'GET') {
        const records = db.prepare(`
          SELECT ar.date, ar.status, ar.source, b.name as batch_name
          FROM attendance_records ar
          JOIN batches b ON ar.batch_id = b.id
          WHERE ar.student_id = ? AND ar.tenant_id = ?
          ORDER BY ar.date DESC
          LIMIT 60
        `).all(studentId, tenantId);
        const total = records.length;
        const present = records.filter(r => r.status === 'PRESENT').length;
        const absent = records.filter(r => r.status === 'ABSENT').length;
        const late = records.filter(r => r.status === 'LATE').length;
        const excused = records.filter(r => r.status === 'EXCUSED').length;
        const percentage = total > 0 ? Number(((present + late) / total * 100).toFixed(1)) : 0;
        return sendJson(res, 200, {
          success: true,
          summary: { total, present, absent, late, excused, percentage },
          records
        });
      }

      if (pathname === '/api/v1/student/fees' && req.method === 'GET') {
        const invoices = db.prepare(`
          SELECT i.id, i.invoice_number, i.total_amount, i.paid_amount, i.due_date, i.status, i.created_at,
                 t.name as tenant_name, fs.title as fee_title
          FROM invoices i
          JOIN tenants t ON i.tenant_id = t.id
          LEFT JOIN fee_structures fs ON i.fee_structure_id = fs.id
          WHERE i.student_id = ? AND i.tenant_id = ?
          ORDER BY i.created_at DESC
        `).all(studentId, tenantId);
        const transactions = db.prepare(`
          SELECT tx.id, tx.amount, tx.payment_mode, tx.gateway_ref_id, tx.created_at, i.invoice_number
          FROM transactions tx
          JOIN invoices i ON tx.invoice_id = i.id
          WHERE i.student_id = ? AND i.tenant_id = ?
          ORDER BY tx.created_at DESC
          LIMIT 30
        `).all(studentId, tenantId);
        const total = invoices.filter(i => i.status !== 'CANCELLED').reduce((s, i) => s + (i.total_amount || 0), 0);
        const paid = invoices.filter(i => i.status !== 'CANCELLED').reduce((s, i) => s + (i.paid_amount || 0), 0);
        return sendJson(res, 200, {
          success: true,
          summary: { total, paid, due: Math.max(0, total - paid) },
          invoices,
          transactions
        });
      }

      return sendJson(res, 404, { success: false, error: 'Student endpoint not found' });
    }

    // Protect all admin APIs except public student quiz routes & DRM key endpoint
    const isProtectedApi = pathname.startsWith('/api/v1/') &&
      !pathname.startsWith('/api/v1/public/') &&
      !pathname.startsWith('/api/v1/student/') &&
      pathname !== '/api/v1/media/hls-key';

    let currentAdmin = null;
    if (isProtectedApi) {
      currentAdmin = getAuthenticatedAdmin(req);
      if (!currentAdmin) {
        return sendJson(res, 401, {
          success: false,
          error: 'ADMIN_AUTH_REQUIRED',
          message: 'Please log in as admin to access this resource.'
        });
      }
    }

    if (pathname === '/api/v1/admin/change-password' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const result = changeAdminPassword(db, {
        adminId: currentAdmin.sub,
        currentPassword: parsed.currentPassword,
        newPassword: parsed.newPassword
      });
      if (!result.success) {
        return sendJson(res, 400, result);
      }
      return sendJson(res, 200, { success: true, message: 'Password updated successfully.' });
    }

    // ----------------------------------------------------
    // API 1: TENANTS & DASHBOARD OVERVIEW
    // ----------------------------------------------------
    if (pathname === '/api/v1/tenants' && req.method === 'GET') {
      const tenants = db.prepare('SELECT id, name, slug, custom_domain, logo_url, primary_color, contact_email, contact_phone FROM tenants').all();
      return sendJson(res, 200, { success: true, tenants });
    }

    if (pathname === '/api/v1/dashboard/summary' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      const today = new Date().toISOString().split('T')[0];

      const studentsCount = db.prepare("SELECT COUNT(*) as c FROM user_tenants WHERE tenant_id = ? AND role = 'STUDENT' AND is_active = 1").get(tenant.id).c;
      const batchesCount = db.prepare('SELECT COUNT(*) as c FROM batches WHERE tenant_id = ?').get(tenant.id).c;
      const coursesCount = db.prepare('SELECT COUNT(*) as c FROM courses WHERE tenant_id = ?').get(tenant.id).c;
      const examsCount = db.prepare("SELECT COUNT(*) as c FROM tests WHERE tenant_id = ? AND COALESCE(kind, 'EXAM') = 'EXAM'").get(tenant.id).c;
      const quizzesCount = db.prepare("SELECT COUNT(*) as c FROM tests WHERE tenant_id = ? AND kind = 'QUIZ'").get(tenant.id).c;
      const questionsCount = db.prepare(`
        SELECT COUNT(*) as c FROM test_questions tq
        JOIN tests t ON tq.test_id = t.id
        WHERE t.tenant_id = ?
      `).get(tenant.id).c;

      const attToday = db.prepare(`
        SELECT COUNT(*) as total,
               SUM(CASE WHEN status IN ('PRESENT', 'LATE') THEN 1 ELSE 0 END) as present
        FROM attendance_records
        WHERE tenant_id = ? AND date = ?
      `).get(tenant.id, today);

      const feeSummary = getFeeSummary(db, tenant.id);
      const notices = listNotices(db, tenant.id).slice(0, 5);
      const recentImports = db.prepare('SELECT * FROM import_logs WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 5').all(tenant.id);

      return sendJson(res, 200, {
        success: true,
        summary: {
          studentsCount,
          batchesCount,
          coursesCount,
          examsCount,
          quizzesCount,
          questionsCount,
          todayAttendance: {
            date: today,
            marked: attToday.total || 0,
            present: attToday.present || 0
          },
          fees: feeSummary,
          notices,
          recentImports
        }
      });
    }

    // ----------------------------------------------------
    // API 2: AUTH & SINGLE-DEVICE LOGIN
    // ----------------------------------------------------
    if (pathname === '/api/v1/auth/device-login' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const tenantSlug = req.headers['x-tenant-slug'] || parsed.tenantSlug || 'zenith';

      const authResult = handleDeviceLogin(db, {
        phoneNumber: parsed.phoneNumber,
        hardwareId: parsed.hardwareId || 'hw-web-client-' + crypto.randomBytes(4).toString('hex'),
        deviceModel: parsed.deviceModel || 'Web Browser',
        osVersion: parsed.osVersion || 'Chrome 128',
        tenantSlug
      });

      return sendJson(res, 200, { success: true, ...authResult });
    }

    // ----------------------------------------------------
    // API 3: USERS (DEMO SWITCHER + STUDENTS CRUD)
    // ----------------------------------------------------
    if (pathname === '/api/v1/demo/users' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      const users = db.prepare(`
        SELECT u.id, u.full_name, u.phone_number, u.email, ut.role
        FROM users u
        JOIN user_tenants ut ON u.id = ut.user_id
        WHERE ut.tenant_id = ? AND ut.is_active = 1
        ORDER BY ut.role ASC, u.full_name ASC
      `).all(tenant.id);

      return sendJson(res, 200, { success: true, users });
    }

    if (pathname === '/api/v1/students' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      const students = listStudents(db, tenant.id);
      return sendJson(res, 200, { success: true, students });
    }

    if (pathname === '/api/v1/students' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      const student = createStudent(db, {
        tenantId: tenant.id,
        fullName: parsed.fullName,
        phoneNumber: parsed.phoneNumber,
        email: parsed.email,
        batchId: parsed.batchId || null,
        rollNumber: parsed.rollNumber || '',
        guardianPhone: parsed.guardianPhone || ''
      });
      return sendJson(res, 201, { success: true, student });
    }

    if (pathname.startsWith('/api/v1/students/') && req.method === 'DELETE') {
      const studentId = pathname.split('/')[4];
      const tenant = resolveTenant(req, url);
      const result = removeStudentFromTenant(db, tenant.id, studentId);
      return sendJson(res, 200, { success: true, ...result });
    }

    // ----------------------------------------------------
    // API 4: BATCHES & ATTENDANCE
    // ----------------------------------------------------
    if (pathname === '/api/v1/batches' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      const batches = db.prepare('SELECT * FROM batches WHERE tenant_id = ? ORDER BY created_at DESC').all(tenant.id);
      for (const b of batches) {
        b.roster = getBatchRoster(db, b.id);
      }
      return sendJson(res, 200, { success: true, batches });
    }

    if (pathname === '/api/v1/batches' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      const batch = createBatch(db, {
        tenantId: tenant.id,
        name: parsed.name,
        subject: parsed.subject || 'General',
        academicYear: parsed.academicYear || '2026-2027',
        startDate: parsed.startDate || new Date().toISOString().split('T')[0],
        endDate: parsed.endDate || '2027-03-31'
      });
      return sendJson(res, 201, { success: true, batch });
    }

    if (pathname.match(/^\/api\/v1\/batches\/[^/]+\/enroll$/) && req.method === 'POST') {
      const batchId = pathname.split('/')[4];
      const { parsed } = await parseJsonBody(req);
      const enrollment = enrollStudent(db, {
        batchId,
        userId: parsed.userId || parsed.studentId,
        rollNumber: parsed.rollNumber || `RL-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
      });
      return sendJson(res, 201, { success: true, enrollment });
    }

    if (pathname.match(/^\/api\/v1\/batches\/[^/]+$/) && req.method === 'DELETE') {
      const batchId = pathname.split('/')[4];
      const result = deleteBatch(db, batchId);
      return sendJson(res, 200, { success: true, ...result });
    }

    if (pathname === '/api/v1/attendance/mark' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      const record = markAttendance(db, {
        tenantId: tenant.id,
        batchId: parsed.batchId,
        studentId: parsed.studentId,
        date: parsed.date || new Date().toISOString().split('T')[0],
        status: parsed.status || 'PRESENT',
        source: parsed.source || 'MANUAL',
        joinDurationSeconds: parsed.joinDurationSeconds || 0
      });
      return sendJson(res, 200, { success: true, record });
    }

    if (pathname === '/api/v1/attendance/sheet' && req.method === 'GET') {
      const batchId = url.searchParams.get('batchId');
      const date = url.searchParams.get('date') || new Date().toISOString().split('T')[0];
      if (!batchId) return sendJson(res, 400, { success: false, error: 'batchId required' });
      const sheet = getBatchAttendanceByDate(db, batchId, date);
      return sendJson(res, 200, { success: true, batchId, date, sheet });
    }

    if (pathname === '/api/v1/attendance/bulk' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      const date = parsed.date || new Date().toISOString().split('T')[0];
      const records = bulkMarkAttendance(db, {
        tenantId: tenant.id,
        batchId: parsed.batchId,
        date,
        entries: parsed.entries || [],
        source: parsed.source || 'MANUAL'
      });
      return sendJson(res, 200, { success: true, count: records.length, records });
    }

    if (pathname === '/api/v1/attendance/summary' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      const batchId = url.searchParams.get('batchId') || null;
      const summary = getAttendanceSummary(db, tenant.id, batchId);
      return sendJson(res, 200, { success: true, summary });
    }

    if (pathname === '/api/v1/attendance/history' && req.method === 'GET') {
      const studentId = url.searchParams.get('studentId');
      if (!studentId) return sendJson(res, 400, { success: false, error: 'studentId required' });
      const history = getStudentAttendanceHistory(db, studentId);
      return sendJson(res, 200, { success: true, history });
    }

    // ----------------------------------------------------
    // API 5: LMS / COURSE MANAGEMENT & DRM PLAYBACK
    // ----------------------------------------------------
    if (pathname === '/api/v1/courses' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      const courses = db.prepare('SELECT * FROM courses WHERE tenant_id = ? ORDER BY created_at DESC').all(tenant.id);
      for (const c of courses) {
        c.lessons = db.prepare('SELECT id, title, order_index, is_free_trial, video_url, duration_seconds, content_notes FROM lessons WHERE course_id = ? ORDER BY order_index ASC').all(c.id);
      }
      return sendJson(res, 200, { success: true, courses });
    }

    if (pathname === '/api/v1/courses' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      if (!parsed.title) return sendJson(res, 400, { success: false, error: 'Course title is required' });
      const course = createCourse(db, {
        tenantId: tenant.id,
        title: parsed.title,
        description: parsed.description || '',
        category: parsed.category || 'General',
        instructor: parsed.instructor || '',
        price: parsed.price || 0,
        isPublished: parsed.isPublished !== undefined ? parsed.isPublished : 1
      });
      return sendJson(res, 201, { success: true, course });
    }

    if (pathname.match(/^\/api\/v1\/courses\/[^/]+$/) && req.method === 'PUT') {
      const courseId = pathname.split('/')[4];
      const { parsed } = await parseJsonBody(req);
      const course = updateCourse(db, courseId, parsed);
      return sendJson(res, 200, { success: true, course });
    }

    if (pathname.match(/^\/api\/v1\/courses\/[^/]+$/) && req.method === 'DELETE') {
      const courseId = pathname.split('/')[4];
      const result = deleteCourse(db, courseId);
      return sendJson(res, 200, { success: true, ...result });
    }

    if (pathname.match(/^\/api\/v1\/courses\/[^/]+\/lessons$/) && req.method === 'POST') {
      const courseId = pathname.split('/')[4];
      const { parsed } = await parseJsonBody(req);
      if (!parsed.title) return sendJson(res, 400, { success: false, error: 'Lesson title is required' });
      const lesson = addLesson(db, {
        courseId,
        title: parsed.title,
        videoUrl: parsed.videoUrl || '',
        contentNotes: parsed.contentNotes || '',
        durationSeconds: parsed.durationSeconds || 0,
        isFreeTrial: parsed.isFreeTrial || 0
      });
      return sendJson(res, 201, { success: true, lesson });
    }

    if (pathname.match(/^\/api\/v1\/lessons\/[^/]+$/) && req.method === 'DELETE') {
      const lessonId = pathname.split('/')[4];
      const result = deleteLesson(db, lessonId);
      return sendJson(res, 200, { success: true, ...result });
    }

    if (pathname === '/api/v1/media/playback-session' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const authHeader = req.headers['authorization'] || '';
      const token = authHeader.replace('Bearer ', '');
      const clientHardwareId = req.headers['x-device-fingerprint'] || parsed.hardwareId;

      const sessionValidation = validateSession(db, token, clientHardwareId);
      if (!sessionValidation.valid) {
        return sendJson(res, 401, { success: false, error: sessionValidation.error, message: sessionValidation.message });
      }

      const playback = generatePlaybackSession(db, {
        studentId: sessionValidation.user.sub,
        lessonId: parsed.lessonId,
        hardwareId: clientHardwareId,
        sessionId: sessionValidation.user.sid
      });

      return sendJson(res, 200, { success: true, ...playback });
    }

    if (pathname === '/api/v1/media/hls-key' && req.method === 'GET') {
      const keyId = url.searchParams.get('keyId');
      const token = url.searchParams.get('token');
      const clientHardwareId = req.headers['x-device-fingerprint'] || url.searchParams.get('hfp');

      const result = deliverHlsKey(db, { keyId, token, clientHardwareId });
      if (!result.success) {
        return sendJson(res, result.status, { success: false, error: result.error, message: result.message });
      }

      res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Cache-Control': 'no-store, no-cache, private'
      });
      return res.end(result.keyBuffer);
    }

    // ----------------------------------------------------
    // API 6: EXAMS, QUIZZES & REAL-TIME LEADERBOARD
    // ----------------------------------------------------
    if (pathname === '/api/v1/tests' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      const kindFilter = url.searchParams.get('kind');
      let query = `
        SELECT t.*, b.name as batch_name,
               (SELECT COUNT(*) FROM test_questions WHERE test_id = t.id) as question_count,
               (SELECT COUNT(*) FROM test_submissions WHERE test_id = t.id AND status = 'SUBMITTED') as submission_count
        FROM tests t
        LEFT JOIN batches b ON t.batch_id = b.id
        WHERE t.tenant_id = ?
      `;
      const params = [tenant.id];
      if (kindFilter === 'EXAM' || kindFilter === 'QUIZ') {
        query += " AND COALESCE(t.kind, 'EXAM') = ?";
        params.push(kindFilter);
      }
      query += ' ORDER BY t.rowid DESC';
      const tests = db.prepare(query).all(...params);
      return sendJson(res, 200, { success: true, tests });
    }

    if (pathname === '/api/v1/tests' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      if (!parsed.title) return sendJson(res, 400, { success: false, error: 'Title is required' });
      const created = createTest(db, {
        tenantId: tenant.id,
        batchId: parsed.batchId || null,
        title: parsed.title,
        kind: parsed.kind || 'EXAM',
        durationMinutes: parsed.durationMinutes || (parsed.kind === 'QUIZ' ? 10 : 45),
        totalMarks: parsed.totalMarks || 0,
        positiveMarks: parsed.positiveMarks !== undefined ? parsed.positiveMarks : 4,
        negativeMarks: parsed.negativeMarks !== undefined ? parsed.negativeMarks : (parsed.kind === 'QUIZ' ? 0 : 1),
        instructions: parsed.instructions || ''
      });
      return sendJson(res, 201, { success: true, test: created });
    }

    if (pathname.match(/^\/api\/v1\/tests\/[^/]+$/) && req.method === 'DELETE') {
      const testId = pathname.split('/')[4];
      const result = deleteTest(db, testId);
      return sendJson(res, 200, { success: true, ...result });
    }

    if (pathname.match(/^\/api\/v1\/tests\/[^/]+\/details$/) && req.method === 'GET') {
      const testId = pathname.split('/')[4];
      const includeAnswers = url.searchParams.get('includeAnswers') === 'true';
      const details = getTestDetails(db, testId, includeAnswers);
      if (!details) return sendJson(res, 404, { success: false, error: 'Test not found' });
      return sendJson(res, 200, { success: true, test: details });
    }

    if (pathname.match(/^\/api\/v1\/tests\/[^/]+\/questions$/) && req.method === 'POST') {
      const testId = pathname.split('/')[4];
      const { parsed } = await parseJsonBody(req);
      if (!parsed.questionText || !Array.isArray(parsed.options) || parsed.options.length < 2) {
        return sendJson(res, 400, { success: false, error: 'Question text and at least 2 options are required' });
      }
      const q = addQuestion(db, {
        testId,
        questionText: parsed.questionText,
        questionType: parsed.questionType || 'SINGLE_CHOICE',
        options: parsed.options,
        correctAnswer: parsed.correctAnswer || 'A',
        marks: parsed.marks !== undefined ? parsed.marks : 4,
        negativeMarks: parsed.negativeMarks !== undefined ? parsed.negativeMarks : 1,
        solutionText: parsed.solutionText || ''
      });
      return sendJson(res, 201, { success: true, question: q });
    }

    if (pathname.match(/^\/api\/v1\/questions\/[^/]+$/) && req.method === 'DELETE') {
      const questionId = pathname.split('/')[4];
      const result = deleteQuestion(db, questionId);
      return sendJson(res, 200, { success: true, ...result });
    }

    if (pathname.match(/^\/api\/v1\/tests\/[^/]+\/submit$/) && req.method === 'POST') {
      const testId = pathname.split('/')[4];
      const { parsed } = await parseJsonBody(req);
      const submission = submitTest(db, {
        testId,
        studentId: parsed.studentId,
        answers: parsed.answers || {}
      });
      return sendJson(res, 200, { success: true, submission });
    }

    if (pathname.match(/^\/api\/v1\/tests\/[^/]+\/leaderboard$/) && req.method === 'GET') {
      const testId = pathname.split('/')[4];
      const leaderboard = getLeaderboard(db, testId);
      return sendJson(res, 200, { success: true, leaderboard });
    }

    if (pathname.match(/^\/api\/v1\/tests\/[^/]+\/share$/) && req.method === 'POST') {
      const testId = pathname.split('/')[4];
      const { parsed } = await parseJsonBody(req);
      const updated = configureShareLink(db, testId, {
        regenerate: Boolean(parsed.regenerate),
        isEnabled: parsed.isEnabled,
        allowRetake: parsed.allowRetake
      });
      const proto = req.headers['x-forwarded-proto'] || 'http';
      const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
      const routePrefix = updated.kind === 'QUIZ' ? 'quiz' : 'exam';
      const sharePath = `/${routePrefix}/${updated.share_code}`;
      const shareUrl = `${proto}://${host}${sharePath}`;
      return sendJson(res, 200, {
        success: true,
        testId: updated.id,
        title: updated.title,
        kind: updated.kind || 'EXAM',
        shareCode: updated.share_code,
        sharePath,
        shareUrl,
        isShareEnabled: Boolean(updated.is_share_enabled),
        allowRetake: Boolean(updated.allow_retake)
      });
    }

    // ----------------------------------------------------
    // API 6B: PUBLIC SHAREABLE EXAM / QUIZ PORTAL (NO AUTH)
    // ----------------------------------------------------
    if (pathname.match(/^\/api\/v1\/public\/quiz\/[^/]+$/) && req.method === 'GET') {
      const shareCode = decodeURIComponent(pathname.split('/')[5]);
      const test = getPublicTestByShareCode(db, shareCode);
      if (!test) return sendJson(res, 404, { success: false, error: 'Exam/Quiz link not found or expired.' });
      return sendJson(res, 200, { success: true, test });
    }

    if (pathname.match(/^\/api\/v1\/public\/quiz\/[^/]+\/submit$/) && req.method === 'POST') {
      const shareCode = decodeURIComponent(pathname.split('/')[5]);
      const { parsed } = await parseJsonBody(req);
      const result = submitPublicTest(db, {
        shareCode,
        fullName: parsed.fullName,
        phoneNumber: parsed.phoneNumber,
        answers: parsed.answers || {}
      });
      return sendJson(res, 200, { success: true, result });
    }

    if (pathname.match(/^\/api\/v1\/public\/quiz\/[^/]+\/leaderboard$/) && req.method === 'GET') {
      const shareCode = decodeURIComponent(pathname.split('/')[5]);
      const test = db.prepare('SELECT id, is_share_enabled FROM tests WHERE share_code = ?').get(String(shareCode).toLowerCase());
      if (!test || !test.is_share_enabled) return sendJson(res, 404, { success: false, error: 'Not found' });
      const leaderboard = getLeaderboard(db, test.id).map(r => ({
        rank: r.rank,
        full_name: r.full_name,
        total_score: r.total_score,
        percentile: r.percentile
      }));
      return sendJson(res, 200, { success: true, leaderboard });
    }

    // ----------------------------------------------------
    // API 7: FEES COLLECTION, INVOICES & TRANSACTIONS
    // ----------------------------------------------------
    if (pathname === '/api/v1/billing/summary' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      return sendJson(res, 200, { success: true, summary: getFeeSummary(db, tenant.id) });
    }

    if (pathname === '/api/v1/billing/transactions' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      const invoiceId = url.searchParams.get('invoiceId') || null;
      return sendJson(res, 200, { success: true, transactions: listTransactions(db, tenant.id, invoiceId) });
    }

    if (pathname === '/api/v1/invoices' && req.method === 'GET') {
      const studentId = url.searchParams.get('studentId');
      const statusFilter = url.searchParams.get('status');
      const tenantSlug = req.headers['x-tenant-slug'] || url.searchParams.get('tenant');

      let query = `
        SELECT i.*, t.name as tenant_name, fs.title as fee_title,
               u.full_name as student_name, u.phone_number as student_phone
        FROM invoices i
        JOIN tenants t ON i.tenant_id = t.id
        JOIN users u ON i.student_id = u.id
        LEFT JOIN fee_structures fs ON i.fee_structure_id = fs.id
        WHERE 1=1
      `;
      const params = [];
      if (tenantSlug) {
        query += ' AND t.slug = ?';
        params.push(tenantSlug);
      }
      if (studentId) {
        query += ' AND i.student_id = ?';
        params.push(studentId);
      }
      if (statusFilter && statusFilter !== 'ALL') {
        query += ' AND i.status = ?';
        params.push(statusFilter);
      }
      query += ' ORDER BY i.created_at DESC';
      const invoices = db.prepare(query).all(...params);
      return sendJson(res, 200, { success: true, invoices });
    }

    if (pathname === '/api/v1/invoices' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      if (!parsed.studentId || !parsed.totalAmount) {
        return sendJson(res, 400, { success: false, error: 'studentId and totalAmount are required' });
      }
      const invoice = generateInvoice(db, {
        tenantId: tenant.id,
        studentId: parsed.studentId,
        feeStructureId: parsed.feeStructureId || null,
        totalAmount: parseFloat(parsed.totalAmount),
        dueDate: parsed.dueDate || new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
        invoicePrefix: (tenant.slug || 'INV').toUpperCase()
      });
      return sendJson(res, 201, { success: true, invoice });
    }

    if (pathname === '/api/v1/billing/manual-pay' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const result = recordManualPayment(db, {
        invoiceId: parsed.invoiceId,
        amount: parsed.amount,
        paymentMode: parsed.paymentMode || 'CASH',
        notes: parsed.notes || ''
      });
      return sendJson(res, 200, result);
    }

    if (pathname === '/api/v1/billing/pay' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const paymentId = 'pay_' + crypto.randomBytes(8).toString('hex');
      const payloadString = JSON.stringify({
        event: 'payment.captured',
        paymentId,
        invoiceId: parsed.invoiceId,
        amount: parseFloat(parsed.amount)
      });

      const signature = crypto
        .createHmac('sha256', WEBHOOK_SECRET)
        .update(payloadString)
        .digest('hex');

      const webhookResult = processPaymentWebhook(db, {
        rawBodyString: payloadString,
        signature,
        eventData: {
          paymentId,
          invoiceId: parsed.invoiceId,
          amount: parseFloat(parsed.amount),
          provider: parsed.provider || 'RAZORPAY'
        }
      });

      return sendJson(res, 200, webhookResult);
    }

    // ----------------------------------------------------
    // API 8: NOTICES / ANNOUNCEMENTS
    // ----------------------------------------------------
    if (pathname === '/api/v1/notices' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      return sendJson(res, 200, { success: true, notices: listNotices(db, tenant.id) });
    }

    if (pathname === '/api/v1/notices' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      if (!parsed.title || !parsed.body) {
        return sendJson(res, 400, { success: false, error: 'Title and message are required' });
      }
      const notice = createNotice(db, {
        tenantId: tenant.id,
        batchId: parsed.batchId || null,
        title: parsed.title,
        body: parsed.body,
        priority: parsed.priority || 'NORMAL'
      });
      return sendJson(res, 201, { success: true, notice });
    }

    if (pathname.match(/^\/api\/v1\/notices\/[^/]+$/) && req.method === 'DELETE') {
      const noticeId = pathname.split('/')[4];
      const result = deleteNotice(db, noticeId);
      return sendJson(res, 200, { success: true, ...result });
    }

    // ----------------------------------------------------
    // API 9: WORD (.DOCX) BULK UPLOAD & TEMPLATE DOWNLOAD
    // ----------------------------------------------------
    if (pathname === '/api/v1/bulk-upload/template' && req.method === 'GET') {
      const type = (url.searchParams.get('type') || 'QUESTIONS').toUpperCase();
      const buffer = buildSampleDocx(type === 'STUDENTS' ? 'STUDENTS' : 'QUESTIONS');
      const fileName = type === 'STUDENTS' ? 'sample-students-template.docx' : 'sample-questions-template.docx';

      res.writeHead(200, {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': buffer.length
      });
      return res.end(buffer);
    }

    if (pathname === '/api/v1/bulk-upload/preview' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      if (!parsed.fileDataBase64) {
        return sendJson(res, 400, { success: false, error: 'fileDataBase64 is required' });
      }
      const base64Clean = String(parsed.fileDataBase64).replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(base64Clean, 'base64');
      const preview = parseBulkUploadBuffer(buffer, {
        fileName: parsed.fileName || 'upload.docx',
        uploadType: (parsed.uploadType || 'QUESTIONS').toUpperCase(),
        defaults: {
          marks: parsed.defaultMarks !== undefined ? parsed.defaultMarks : 4,
          negativeMarks: parsed.defaultNegativeMarks !== undefined ? parsed.defaultNegativeMarks : 1
        }
      });
      return sendJson(res, 200, { success: true, ...preview });
    }

    if (pathname === '/api/v1/bulk-upload/commit' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      const uploadType = (parsed.uploadType || 'QUESTIONS').toUpperCase();
      const items = Array.isArray(parsed.items) ? parsed.items : [];
      const fileName = parsed.fileName || 'upload.docx';

      let imported = 0;
      let skipped = 0;
      let targetId = parsed.targetId || null;

      if (uploadType === 'QUESTIONS') {
        if (!targetId) {
          return sendJson(res, 400, { success: false, error: 'Please select a target Exam or Quiz.' });
        }
        const result = bulkAddQuestions(db, targetId, items);
        imported = result.imported;
        skipped = result.skipped;
      } else if (uploadType === 'STUDENTS') {
        for (const item of items) {
          if (!item || !item.valid || !item.fullName || !item.phoneNumber) {
            skipped++;
            continue;
          }
          try {
            createStudent(db, {
              tenantId: tenant.id,
              fullName: item.fullName,
              phoneNumber: item.phoneNumber,
              email: item.email || '',
              batchId: targetId || null,
              rollNumber: item.rollNumber || '',
              guardianPhone: item.guardianPhone || ''
            });
            imported++;
          } catch {
            skipped++;
          }
        }
      } else {
        return sendJson(res, 400, { success: false, error: 'Invalid uploadType' });
      }

      db.prepare(`
        INSERT INTO import_logs (id, tenant_id, import_type, file_name, target_id, imported_count, skipped_count)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run('imp-' + crypto.randomBytes(4).toString('hex'), tenant.id, uploadType, fileName, targetId, imported, skipped);

      return sendJson(res, 200, { success: true, uploadType, imported, skipped, targetId });
    }

    if (pathname === '/api/v1/bulk-upload/logs' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      const logs = db.prepare('SELECT * FROM import_logs WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 20').all(tenant.id);
      return sendJson(res, 200, { success: true, logs });
    }

    // ----------------------------------------------------
    // API 9: ADMIN-ONLY FOLDERS & MATERIAL VAULT
    // (Protected by Admin Auth — NOT exposed to Students)
    // ----------------------------------------------------
    if (pathname === '/api/v1/folders' && req.method === 'GET') {
      const tenant = resolveTenant(req, url);
      const type = url.searchParams.get('type') || null;
      return sendJson(res, 200, { success: true, folders: listFolders(db, tenant.id, type) });
    }

    if (pathname === '/api/v1/folders' && req.method === 'POST') {
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      const folder = createFolder(db, {
        tenantId: tenant.id,
        name: parsed.name,
        folderType: parsed.folderType,
        description: parsed.description,
        color: parsed.color,
        parentId: parsed.parentId
      });
      return sendJson(res, 201, { success: true, folder });
    }

    if (pathname.match(/^\/api\/v1\/folders\/[^/]+$/) && req.method === 'PUT') {
      const folderId = decodeURIComponent(pathname.split('/')[4]);
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      const folder = updateFolder(db, tenant.id, folderId, parsed);
      return sendJson(res, 200, { success: true, folder });
    }

    if (pathname.match(/^\/api\/v1\/folders\/[^/]+$/) && req.method === 'DELETE') {
      const folderId = decodeURIComponent(pathname.split('/')[4]);
      const tenant = resolveTenant(req, url);
      return sendJson(res, 200, { success: true, ...deleteFolder(db, tenant.id, folderId) });
    }

    if (pathname.match(/^\/api\/v1\/folders\/[^/]+\/contents$/) && req.method === 'GET') {
      const folderId = decodeURIComponent(pathname.split('/')[4]);
      const tenant = resolveTenant(req, url);
      return sendJson(res, 200, { success: true, ...getFolderContents(db, tenant.id, folderId) });
    }

    if (pathname.match(/^\/api\/v1\/folders\/[^/]+\/assign$/) && req.method === 'POST') {
      const folderId = decodeURIComponent(pathname.split('/')[4]);
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      const targetFolder = parsed.folderId === null ? null : (parsed.folderId || folderId);
      const result = assignItemToFolder(db, {
        tenantId: tenant.id,
        folderId: targetFolder,
        itemType: parsed.itemType,
        itemId: parsed.itemId
      });
      return sendJson(res, 200, { success: true, ...result });
    }

    if (pathname.match(/^\/api\/v1\/folders\/[^/]+\/materials$/) && req.method === 'POST') {
      const folderId = decodeURIComponent(pathname.split('/')[4]);
      const { parsed } = await parseJsonBody(req);
      const tenant = resolveTenant(req, url, parsed);
      const material = addFolderMaterial(db, {
        tenantId: tenant.id,
        folderId,
        title: parsed.title,
        itemType: parsed.itemType,
        content: parsed.content
      });
      return sendJson(res, 201, { success: true, material });
    }

    if (pathname.match(/^\/api\/v1\/folder-materials\/[^/]+$/) && req.method === 'DELETE') {
      const materialId = decodeURIComponent(pathname.split('/')[4]);
      const tenant = resolveTenant(req, url);
      return sendJson(res, 200, { success: true, ...deleteFolderMaterial(db, tenant.id, materialId) });
    }

    // 404 for unknown endpoints
    return sendJson(res, 404, { success: false, error: 'Endpoint not found' });

  } catch (err) {
    console.error('API Error:', err);
    return sendJson(res, err.statusCode || 500, { success: false, error: err.message });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`=======================================================`);
  console.log(`🚀 Arpan Digital Education Platform Running!`);
  console.log(`📍 Web Dashboard: http://localhost:${PORT}`);
  console.log(`🔒 Admin Password Protection Enabled (default: admin / admin123)`);
  console.log(`=======================================================`);
});

module.exports = server;
