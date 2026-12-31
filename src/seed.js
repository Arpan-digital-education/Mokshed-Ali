const crypto = require('node:crypto');
const { getDb } = require('./db');
const { registerMediaKey } = require('./lms');

function seedDatabase(db) {
  console.log('🌱 Seeding Arpan Digital Education Multi-Tenant Platform Database...');

  // Clear existing data in correct FK order
  const tables = [
    'import_logs', 'notices', 'transactions', 'invoices', 'fee_structures', 'test_submissions', 'test_questions',
    'tests', 'lessons', 'courses', 'assignment_submissions', 'assignments',
    'attendance_records', 'batch_enrollments', 'batches', 'parent_student_mappings',
    'user_device_sessions', 'user_tenants', 'users', 'tenants'
  ];

  for (const table of tables) {
    db.prepare(`DELETE FROM ${table}`).run();
  }

  // 1. TENANTS
  const tenantZenithId = 'ten-zenith-001';
  const tenantApexId = 'ten-apex-002';

  db.prepare(`
    INSERT INTO tenants (id, name, slug, custom_domain, logo_url, primary_color, contact_email, contact_phone, settings_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    tenantZenithId,
    'Arpan Digital Education',
    'zenith',
    'courses.arpandigital.in',
    'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=120&auto=format&fit=crop&q=80',
    '#2563EB',
    'contact@arpandigital.in',
    '+91-11-2659-1000',
    JSON.stringify({ watermarkOpacity: 0.35, defaultVideoResolution: '720p' })
  );

  db.prepare(`
    INSERT INTO tenants (id, name, slug, custom_domain, logo_url, primary_color, contact_email, contact_phone, settings_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    tenantApexId,
    'Apex NEET Medical Institute',
    'apex',
    'portal.apexneet.edu',
    'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=120&auto=format&fit=crop&q=80',
    '#059669',
    'contact@apexneet.edu',
    '+91-80-4122-3344',
    JSON.stringify({ watermarkOpacity: 0.30, defaultVideoResolution: '720p' })
  );

  // 2. USERS
  const users = [
    { id: 'usr-admin-01', phone: '+919876500001', name: 'Prof. Rajesh Verma', email: 'rajesh@zenithacademy.in' },
    { id: 'usr-fac-01', phone: '+919876500002', name: 'Dr. H. C. Mehta (Physics Lead)', email: 'hcmehta@zenithacademy.in' },
    { id: 'usr-stu-01', phone: '+919876543210', name: 'Aryan Sharma', email: 'aryan.sharma@gmail.com' },
    { id: 'usr-stu-02', phone: '+919876543211', name: 'Priya Nair', email: 'priya.nair@gmail.com' },
    { id: 'usr-stu-03', phone: '+919876543212', name: 'Rohan Gupta', email: 'rohan.gupta@gmail.com' },
    { id: 'usr-stu-04', phone: '+919876543213', name: 'Ananya Patel', email: 'ananya.patel@gmail.com' },
    { id: 'usr-par-01', phone: '+919876543299', name: 'Mr. Suresh Sharma (Parent)', email: 'suresh.sharma@gmail.com' }
  ];

  for (const u of users) {
    db.prepare(`
      INSERT INTO users (id, phone_number, email, full_name)
      VALUES (?, ?, ?, ?)
    `).run(u.id, u.phone, u.email, u.name);
  }

  // 3. USER TENANT ROLES
  const roles = [
    { tenantId: tenantZenithId, userId: 'usr-admin-01', role: 'INSTITUTE_ADMIN' },
    { tenantId: tenantZenithId, userId: 'usr-fac-01', role: 'FACULTY' },
    { tenantId: tenantZenithId, userId: 'usr-stu-01', role: 'STUDENT' },
    { tenantId: tenantZenithId, userId: 'usr-stu-02', role: 'STUDENT' },
    { tenantId: tenantZenithId, userId: 'usr-stu-03', role: 'STUDENT' },
    { tenantId: tenantZenithId, userId: 'usr-stu-04', role: 'STUDENT' },
    { tenantId: tenantZenithId, userId: 'usr-par-01', role: 'PARENT' }
  ];

  for (const r of roles) {
    db.prepare(`
      INSERT INTO user_tenants (id, tenant_id, user_id, role)
      VALUES (?, ?, ?, ?)
    `).run(crypto.randomUUID(), r.tenantId, r.userId, r.role);
  }

  // 4. PARENT-STUDENT MAPPING
  db.prepare(`
    INSERT INTO parent_student_mappings (id, parent_id, student_id)
    VALUES (?, ?, ?)
  `).run(crypto.randomUUID(), 'usr-par-01', 'usr-stu-01');

  // 5. BATCHES & ENROLLMENTS
  const batchJeeId = 'batch-jee-2026';
  db.prepare(`
    INSERT INTO batches (id, tenant_id, name, subject, academic_year, start_date, end_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    batchJeeId,
    tenantZenithId,
    'JEE Advanced 2026 - Pinnacle Batch',
    'Physics, Chemistry, Maths',
    '2025-2026',
    '2025-04-01',
    '2026-05-30'
  );

  const students = [
    { id: 'usr-stu-01', roll: 'ZN-2026-001' },
    { id: 'usr-stu-02', roll: 'ZN-2026-002' },
    { id: 'usr-stu-03', roll: 'ZN-2026-003' },
    { id: 'usr-stu-04', roll: 'ZN-2026-004' }
  ];

  for (const s of students) {
    db.prepare(`
      INSERT INTO batch_enrollments (id, batch_id, user_id, roll_number)
      VALUES (?, ?, ?, ?)
    `).run(crypto.randomUUID(), batchJeeId, s.id, s.roll);
  }

  // 6. ATTENDANCE SEEDING
  db.prepare(`
    INSERT INTO attendance_records (id, tenant_id, batch_id, student_id, date, status, source, join_duration_seconds)
    VALUES (?, ?, ?, ?, date('now', '-1 day'), 'PRESENT', 'LIVE_STREAM_SYNC', 5400)
  `).run(crypto.randomUUID(), tenantZenithId, batchJeeId, 'usr-stu-01');

  db.prepare(`
    INSERT INTO attendance_records (id, tenant_id, batch_id, student_id, date, status, source, join_duration_seconds)
    VALUES (?, ?, ?, ?, date('now', '-2 day'), 'PRESENT', 'MANUAL', 5400)
  `).run(crypto.randomUUID(), tenantZenithId, batchJeeId, 'usr-stu-01');

  // 7. COURSES, LESSONS & MEDIA ASSETS (DRM)
  const courseId = 'crs-physics-adv-01';
  db.prepare(`
    INSERT INTO courses (id, tenant_id, title, description, price, is_published)
    VALUES (?, ?, ?, ?, ?, 1)
  `).run(
    courseId,
    tenantZenithId,
    'Mastering Advanced Mechanics & Rotational Dynamics',
    'Complete conceptual mastery for IIT JEE Advanced with 3D problem visualization and solved mock discussions.',
    24999.00
  );

  const key1 = 'key-drm-lesson-01';
  registerMediaKey(key1, 'a1b2c3d4e5f60718293a4b5c6d7e8f90');

  db.prepare(`
    INSERT INTO lessons (id, course_id, title, order_index, is_free_trial, video_url, encryption_key_id, duration_seconds)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'lsn-rot-01',
    courseId,
    'Lecture 01: Moment of Inertia of Continuous Bodies & Parallel Axis Theorem',
    1,
    0,
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    key1,
    3720
  );

  // 8. TESTS, QUESTIONS & EXAM ENGINE
  const testId = 'test-jee-mock-01';
  db.prepare(`
    INSERT INTO tests (id, tenant_id, batch_id, title, duration_minutes, total_marks, positive_marks, negative_marks, instructions)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    testId,
    tenantZenithId,
    batchJeeId,
    'All India Mock Test: Rotational Mechanics (JEE Adv Pattern)',
    45,
    12.0,
    4.0,
    1.0,
    'Marking Scheme: +4 for correct answer, -1 for wrong answer, 0 for unattempted. Calculators prohibited.'
  );

  // 3 sample questions
  const q1Id = 'q-rot-01';
  db.prepare(`
    INSERT INTO test_questions (id, test_id, question_text, question_type, options_json, correct_answer, solution_text, marks, negative_marks, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    q1Id,
    testId,
    'A solid sphere of mass M and radius R rolls without slipping down an inclined plane of inclination θ. What is the acceleration of its center of mass?',
    'SINGLE_CHOICE',
    JSON.stringify([
      { id: 'A', text: '(5/7) g sin θ' },
      { id: 'B', text: '(3/5) g sin θ' },
      { id: 'C', text: '(2/3) g sin θ' },
      { id: 'D', text: '(1/2) g sin θ' }
    ]),
    'A',
    'Using a = (g sin θ) / (1 + I / (M R^2)). For solid sphere, I = 2/5 M R^2. Thus a = (g sin θ) / (1 + 2/5) = (5/7) g sin θ.',
    4.0,
    1.0,
    1
  );

  const q2Id = 'q-rot-02';
  db.prepare(`
    INSERT INTO test_questions (id, test_id, question_text, question_type, options_json, correct_answer, solution_text, marks, negative_marks, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    q2Id,
    testId,
    'A uniform thin rod of length L and mass M is free to rotate in a vertical plane about a smooth horizontal axis through its one end. If it is released from the horizontal position, the angular acceleration of the rod at the instant of release is:',
    'SINGLE_CHOICE',
    JSON.stringify([
      { id: 'A', text: '2g / 3L' },
      { id: 'B', text: '3g / 2L' },
      { id: 'C', text: 'g / L' },
      { id: 'D', text: '3g / 4L' }
    ]),
    'B',
    'Torque about hinge: τ = Mg * (L/2). Moment of Inertia I = (1/3) M L^2. α = τ / I = (Mg L / 2) / (M L^2 / 3) = 3g / 2L.',
    4.0,
    1.0,
    2
  );

  const q3Id = 'q-rot-03';
  db.prepare(`
    INSERT INTO test_questions (id, test_id, question_text, question_type, options_json, correct_answer, solution_text, marks, negative_marks, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    q3Id,
    testId,
    'When a spinning wheel on a frictionless axle has its mass redistributed further from the rotation axis without external torque, which quantity remains strictly conserved?',
    'SINGLE_CHOICE',
    JSON.stringify([
      { id: 'A', text: 'Rotational Kinetic Energy' },
      { id: 'B', text: 'Angular Momentum' },
      { id: 'C', text: 'Angular Velocity' },
      { id: 'D', text: 'Moment of Inertia' }
    ]),
    'B',
    'Since net external torque is zero (τ_ext = 0), angular momentum L = Iω is strictly conserved.',
    4.0,
    1.0,
    3
  );

  // 9. SEED SUBMISSIONS FOR OTHER STUDENTS (so we get real rank & percentiles!)
  // Student 2: 12 marks (all 3 correct)
  db.prepare(`
    INSERT INTO test_submissions (id, test_id, student_id, status, submitted_at, total_score, rank, percentile, answers_json)
    VALUES (?, ?, ?, 'SUBMITTED', CURRENT_TIMESTAMP, 12.0, 1, 100.0, ?)
  `).run(crypto.randomUUID(), testId, 'usr-stu-02', JSON.stringify({ answers: { [q1Id]: 'A', [q2Id]: 'B', [q3Id]: 'B' } }));

  // Student 3: 7 marks (2 correct, 1 wrong)
  db.prepare(`
    INSERT INTO test_submissions (id, test_id, student_id, status, submitted_at, total_score, rank, percentile, answers_json)
    VALUES (?, ?, ?, 'SUBMITTED', CURRENT_TIMESTAMP, 7.0, 2, 66.6, ?)
  `).run(crypto.randomUUID(), testId, 'usr-stu-03', JSON.stringify({ answers: { [q1Id]: 'A', [q2Id]: 'B', [q3Id]: 'A' } }));

  // Student 4: 3 marks (1 correct, 1 wrong, 1 unattempted)
  db.prepare(`
    INSERT INTO test_submissions (id, test_id, student_id, status, submitted_at, total_score, rank, percentile, answers_json)
    VALUES (?, ?, ?, 'SUBMITTED', CURRENT_TIMESTAMP, 3.0, 3, 33.3, ?)
  `).run(crypto.randomUUID(), testId, 'usr-stu-04', JSON.stringify({ answers: { [q1Id]: 'A', [q2Id]: 'C' } }));

  // 10. FEE STRUCTURE & INVOICE
  const feeStructureId = 'fee-jee-annual-01';
  db.prepare(`
    INSERT INTO fee_structures (id, tenant_id, batch_id, title, total_amount, plan_type, installments_json)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    feeStructureId,
    tenantZenithId,
    batchJeeId,
    'Annual Pinnacle JEE Batch Tuition Fee',
    75000.00,
    'INSTALLMENT_SCHEDULE',
    JSON.stringify([
      { milestone: 'Installment 1 (Enrollment)', amount: 35000.00 },
      { milestone: 'Installment 2 (Mid Term)', amount: 40000.00 }
    ])
  );

  const invoiceId = 'inv-aryan-001';
  db.prepare(`
    INSERT INTO invoices (id, tenant_id, student_id, fee_structure_id, invoice_number, total_amount, paid_amount, due_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, date('now', '+15 day'), ?)
  `).run(
    invoiceId,
    tenantZenithId,
    'usr-stu-01',
    feeStructureId,
    'INV-ZENITH-2026-00412',
    75000.00,
    35000.00,
    'PARTIALLY_PAID'
  );

  db.prepare(`
    INSERT INTO transactions (id, invoice_id, gateway_ref_id, idempotency_key, amount, payment_provider, status, payload_json)
    VALUES (?, ?, ?, ?, ?, ?, 'SUCCESS', ?)
  `).run(
    crypto.randomUUID(),
    invoiceId,
    'pay_initial_downpayment_001',
    'idemp_init_001',
    35000.00,
    'RAZORPAY',
    JSON.stringify({ notes: 'Initial installment paid via UPI' })
  );

  // Additional sample invoices for richer Fees Collection dashboard
  db.prepare(`
    INSERT INTO invoices (id, tenant_id, student_id, fee_structure_id, invoice_number, total_amount, paid_amount, due_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, date('now', '+10 day'), ?)
  `).run('inv-priya-001', tenantZenithId, 'usr-stu-02', feeStructureId, 'INV-ZENITH-2026-00413', 75000.00, 75000.00, 'PAID');

  db.prepare(`
    INSERT INTO invoices (id, tenant_id, student_id, fee_structure_id, invoice_number, total_amount, paid_amount, due_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, date('now', '-5 day'), ?)
  `).run('inv-rohan-001', tenantZenithId, 'usr-stu-03', feeStructureId, 'INV-ZENITH-2026-00414', 75000.00, 0.00, 'OVERDUE');

  // 11. SAMPLE DAILY QUIZ (kind = 'QUIZ')
  const quizId = 'quiz-phy-daily-01';
  db.prepare(`
    INSERT INTO tests (id, tenant_id, batch_id, title, kind, duration_minutes, total_marks, positive_marks, negative_marks, instructions)
    VALUES (?, ?, ?, ?, 'QUIZ', ?, ?, ?, ?, ?)
  `).run(
    quizId,
    tenantZenithId,
    batchJeeId,
    'Daily Practice Quiz: Kinematics & Laws of Motion',
    10,
    6.0,
    2.0,
    0.0,
    'Quick concept check quiz. +2 for correct answer, no negative marking.'
  );

  db.prepare(`
    INSERT INTO test_questions (id, test_id, question_text, question_type, options_json, correct_answer, solution_text, marks, negative_marks, order_index)
    VALUES (?, ?, ?, 'SINGLE_CHOICE', ?, ?, ?, 2.0, 0.0, ?)
  `).run(
    'q-quiz-01', quizId,
    'The slope of a velocity-time graph represents:',
    JSON.stringify([
      { id: 'A', text: 'Displacement' },
      { id: 'B', text: 'Acceleration' },
      { id: 'C', text: 'Speed' },
      { id: 'D', text: 'Momentum' }
    ]),
    'B', 'dv/dt is acceleration.', 1
  );

  db.prepare(`
    INSERT INTO test_questions (id, test_id, question_text, question_type, options_json, correct_answer, solution_text, marks, negative_marks, order_index)
    VALUES (?, ?, ?, 'SINGLE_CHOICE', ?, ?, ?, 2.0, 0.0, ?)
  `).run(
    'q-quiz-02', quizId,
    'SI unit of impulse is equivalent to the SI unit of:',
    JSON.stringify([
      { id: 'A', text: 'Force' },
      { id: 'B', text: 'Energy' },
      { id: 'C', text: 'Linear Momentum' },
      { id: 'D', text: 'Power' }
    ]),
    'C', 'Impulse = F·Δt = Δp (change in momentum).', 2
  );

  db.prepare(`
    INSERT INTO test_questions (id, test_id, question_text, question_type, options_json, correct_answer, solution_text, marks, negative_marks, order_index)
    VALUES (?, ?, ?, 'SINGLE_CHOICE', ?, ?, ?, 2.0, 0.0, ?)
  `).run(
    'q-quiz-03', quizId,
    'A body thrown vertically upwards has zero velocity at its highest point. Its acceleration at that point is:',
    JSON.stringify([
      { id: 'A', text: 'Zero' },
      { id: 'B', text: '9.8 m/s² downwards' },
      { id: 'C', text: '9.8 m/s² upwards' },
      { id: 'D', text: 'Infinite' }
    ]),
    'B', 'Gravity always acts downwards at g ≈ 9.8 m/s².', 3
  );

  // 12. SAMPLE NOTICES
  db.prepare(`
    INSERT INTO notices (id, tenant_id, batch_id, title, body, priority)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    'not-01', tenantZenithId, batchJeeId,
    'Sunday Full-Syllabus Mock Test',
    'All Pinnacle Batch students must report by 9:30 AM for the rotational mechanics mock exam.',
    'IMPORTANT'
  );

  db.prepare(`
    INSERT INTO notices (id, tenant_id, batch_id, title, body, priority)
    VALUES (?, ?, NULL, ?, ?, ?)
  `).run(
    'not-02', tenantZenithId,
    'Mid-Term Fee Installment Reminder',
    'Second fee installment is due within 15 days. Cash, UPI, and online receipts are available at the office.',
    'NORMAL'
  );

  console.log('✅ Seeding completed successfully!');
}

if (require.main === module) {
  const db = getDb();
  seedDatabase(db);
}

module.exports = { seedDatabase };
