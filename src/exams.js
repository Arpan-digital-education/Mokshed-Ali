const crypto = require('node:crypto');

function createTest(db, { tenantId, batchId = null, title, kind = 'EXAM', durationMinutes = 30, totalMarks = 0, positiveMarks = 4.0, negativeMarks = 1.0, instructions = '' }) {
  const id = (kind === 'QUIZ' ? 'quiz-' : 'test-') + crypto.randomBytes(4).toString('hex');
  db.prepare(`
    INSERT INTO tests (id, tenant_id, batch_id, title, kind, duration_minutes, total_marks, positive_marks, negative_marks, instructions)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, tenantId, batchId || null, title, kind === 'QUIZ' ? 'QUIZ' : 'EXAM', Number(durationMinutes) || 30, Number(totalMarks) || 0, Number(positiveMarks) || 4.0, Number(negativeMarks) || 0.0, instructions || '');
  return db.prepare('SELECT * FROM tests WHERE id = ?').get(id);
}

function recalculateTestTotalMarks(db, testId) {
  const row = db.prepare('SELECT COALESCE(SUM(marks), 0) as sum_marks FROM test_questions WHERE test_id = ?').get(testId);
  db.prepare('UPDATE tests SET total_marks = ? WHERE id = ?').run(row.sum_marks || 0, testId);
  return row.sum_marks || 0;
}

function addQuestion(db, { testId, questionText, questionType = 'SINGLE_CHOICE', options, correctAnswer, marks = 4.0, negativeMarks = 1.0, solutionText = '', orderIndex = null }) {
  const id = 'q-' + crypto.randomBytes(4).toString('hex');
  let nextIdx = orderIndex;
  if (nextIdx === null || nextIdx === undefined) {
    const maxRow = db.prepare('SELECT COALESCE(MAX(order_index), 0) as max_idx FROM test_questions WHERE test_id = ?').get(testId);
    nextIdx = (maxRow.max_idx || 0) + 1;
  }
  db.prepare(`
    INSERT INTO test_questions (id, test_id, question_text, question_type, options_json, correct_answer, solution_text, marks, negative_marks, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    testId,
    questionText,
    questionType,
    JSON.stringify(options),
    String(correctAnswer).trim().toUpperCase(),
    solutionText,
    Number(marks) || 1.0,
    Number(negativeMarks) || 0.0,
    nextIdx
  );
  recalculateTestTotalMarks(db, testId);
  return { id, testId, questionText, questionType, orderIndex: nextIdx };
}

function bulkAddQuestions(db, testId, items = []) {
  let imported = 0;
  let skipped = 0;
  for (const item of items) {
    if (!item || !item.valid || !item.questionText || !Array.isArray(item.options) || item.options.length < 2) {
      skipped++;
      continue;
    }
    addQuestion(db, {
      testId,
      questionText: item.questionText,
      questionType: item.questionType || 'SINGLE_CHOICE',
      options: item.options,
      correctAnswer: item.correctAnswer,
      marks: item.marks,
      negativeMarks: item.negativeMarks,
      solutionText: item.solutionText || ''
    });
    imported++;
  }
  return { imported, skipped, totalMarks: recalculateTestTotalMarks(db, testId) };
}

function deleteQuestion(db, questionId) {
  const q = db.prepare('SELECT test_id FROM test_questions WHERE id = ?').get(questionId);
  if (q) {
    db.prepare('DELETE FROM test_questions WHERE id = ?').run(questionId);
    recalculateTestTotalMarks(db, q.test_id);
  }
  return { deleted: true, questionId };
}

function deleteTest(db, testId) {
  db.prepare('DELETE FROM tests WHERE id = ?').run(testId);
  return { deleted: true, testId };
}

function getTestDetails(db, testId, includeAnswers = false) {
  const test = db.prepare('SELECT * FROM tests WHERE id = ?').get(testId);
  if (!test) return null;

  const questions = db.prepare('SELECT * FROM test_questions WHERE test_id = ? ORDER BY order_index ASC').all(testId);
  
  const sanitizedQuestions = questions.map(q => {
    const item = {
      id: q.id,
      questionText: q.question_text,
      questionType: q.question_type,
      options: JSON.parse(q.options_json),
      marks: q.marks,
      negativeMarks: q.negative_marks
    };
    if (includeAnswers) {
      item.correctAnswer = q.correct_answer;
      item.solutionText = q.solution_text;
    }
    return item;
  });

  return { ...test, questions: sanitizedQuestions };
}

function submitTest(db, { testId, studentId, answers = {} }) {
  const test = db.prepare('SELECT * FROM tests WHERE id = ?').get(testId);
  if (!test) throw new Error('Test not found');

  const questions = db.prepare('SELECT * FROM test_questions WHERE test_id = ?').all(testId);

  let totalScore = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;
  const analysis = [];

  for (const q of questions) {
    const studentAnswer = answers[q.id];
    if (studentAnswer === undefined || studentAnswer === null || studentAnswer === '') {
      unattemptedCount++;
      analysis.push({ questionId: q.id, status: 'UNATTEMPTED', scoreEarned: 0 });
    } else if (String(studentAnswer).trim().toLowerCase() === String(q.correct_answer).trim().toLowerCase()) {
      correctCount++;
      totalScore += q.marks;
      analysis.push({ questionId: q.id, status: 'CORRECT', scoreEarned: q.marks });
    } else {
      incorrectCount++;
      totalScore -= q.negative_marks;
      analysis.push({ questionId: q.id, status: 'INCORRECT', scoreEarned: -q.negative_marks });
    }
  }

  const existing = db.prepare('SELECT id FROM test_submissions WHERE test_id = ? AND student_id = ?').get(testId, studentId);
  const submissionId = existing ? existing.id : crypto.randomUUID();

  if (existing) {
    db.prepare(`
      UPDATE test_submissions
      SET status = 'SUBMITTED', submitted_at = CURRENT_TIMESTAMP, total_score = ?, answers_json = ?
      WHERE id = ?
    `).run(totalScore, JSON.stringify({ answers, analysis, correctCount, incorrectCount, unattemptedCount }), submissionId);
  } else {
    db.prepare(`
      INSERT INTO test_submissions (id, test_id, student_id, status, submitted_at, total_score, answers_json)
      VALUES (?, ?, ?, 'SUBMITTED', CURRENT_TIMESTAMP, ?, ?)
    `).run(submissionId, testId, studentId, totalScore, JSON.stringify({ answers, analysis, correctCount, incorrectCount, unattemptedCount }));
  }

  // Recalculate ranks and percentiles for this test
  recalculateTestRankings(db, testId);

  return db.prepare('SELECT * FROM test_submissions WHERE id = ?').get(submissionId);
}

function recalculateTestRankings(db, testId) {
  const submissions = db.prepare(`
    SELECT id, student_id, total_score 
    FROM test_submissions 
    WHERE test_id = ? AND status = 'SUBMITTED' 
    ORDER BY total_score DESC
  `).all(testId);

  const N = submissions.length;
  if (N === 0) return;

  for (let i = 0; i < N; i++) {
    const rank = i + 1;
    const currentScore = submissions[i].total_score;
    
    // Count how many students scored <= this student's score
    const countLessOrEqual = submissions.filter(s => s.total_score <= currentScore).length;
    const percentile = parseFloat(((countLessOrEqual / N) * 100).toFixed(2));

    db.prepare(`
      UPDATE test_submissions 
      SET rank = ?, percentile = ?
      WHERE id = ?
    `).run(rank, percentile, submissions[i].id);
  }
}

function getLeaderboard(db, testId) {
  return db.prepare(`
    SELECT ts.rank, ts.percentile, ts.total_score, u.full_name, u.phone_number
    FROM test_submissions ts
    JOIN users u ON ts.student_id = u.id
    WHERE ts.test_id = ? AND ts.status = 'SUBMITTED'
    ORDER BY ts.rank ASC
    LIMIT 20
  `).all(testId);
}

function generateUniqueShareCode(db) {
  for (let i = 0; i < 10; i++) {
    const code = crypto.randomBytes(5).toString('base64url').replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 7);
    if (code.length < 5) continue;
    const exists = db.prepare('SELECT id FROM tests WHERE share_code = ?').get(code);
    if (!exists) return code;
  }
  return crypto.randomBytes(6).toString('hex').slice(0, 10);
}

function configureShareLink(db, testId, { regenerate = false, isEnabled, allowRetake } = {}) {
  const test = db.prepare('SELECT * FROM tests WHERE id = ?').get(testId);
  if (!test) {
    const err = new Error('Test/Quiz not found');
    err.statusCode = 404;
    throw err;
  }

  let shareCode = test.share_code;
  if (!shareCode || regenerate) {
    shareCode = generateUniqueShareCode(db);
  }

  const nextEnabled = isEnabled !== undefined
    ? (isEnabled ? 1 : 0)
    : (test.share_code ? (test.is_share_enabled ? 1 : 0) : 1);

  const nextRetake = allowRetake !== undefined
    ? (allowRetake ? 1 : 0)
    : (test.allow_retake ? 1 : 0);

  db.prepare(`
    UPDATE tests
    SET share_code = ?, is_share_enabled = ?, allow_retake = ?
    WHERE id = ?
  `).run(shareCode, nextEnabled, nextRetake, testId);

  return db.prepare('SELECT * FROM tests WHERE id = ?').get(testId);
}

function normalizeStudentPhone(rawPhone) {
  const cleaned = String(rawPhone || '').trim().replace(/\s+/g, '');
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 10) {
    const err = new Error('Please enter a valid 10-digit phone number.');
    err.statusCode = 400;
    throw err;
  }
  if (cleaned.startsWith('+')) return cleaned;
  return digits.length === 10 ? `+91${digits}` : `+${digits}`;
}

function getPublicTestByShareCode(db, shareCode) {
  if (!shareCode) return null;
  const test = db.prepare(`
    SELECT t.*, ten.name as tenant_name, ten.slug as tenant_slug, ten.primary_color,
           b.name as batch_name
    FROM tests t
    JOIN tenants ten ON t.tenant_id = ten.id
    LEFT JOIN batches b ON t.batch_id = b.id
    WHERE t.share_code = ?
  `).get(String(shareCode).trim().toLowerCase());

  if (!test) return null;

  if (!test.is_share_enabled) {
    return {
      closed: true,
      id: test.id,
      title: test.title,
      kind: test.kind || 'EXAM',
      tenant_name: test.tenant_name
    };
  }

  const questions = db.prepare(`
    SELECT id, question_text, question_type, options_json, marks, negative_marks, order_index
    FROM test_questions
    WHERE test_id = ?
    ORDER BY order_index ASC
  `).all(test.id).map(q => ({
    id: q.id,
    questionText: q.question_text,
    questionType: q.question_type,
    options: JSON.parse(q.options_json),
    marks: q.marks,
    negativeMarks: q.negative_marks
  }));

  return {
    closed: false,
    id: test.id,
    title: test.title,
    kind: test.kind || 'EXAM',
    duration_minutes: test.duration_minutes,
    total_marks: test.total_marks,
    positive_marks: test.positive_marks,
    negative_marks: test.negative_marks,
    instructions: test.instructions || '',
    allow_retake: Boolean(test.allow_retake),
    share_code: test.share_code,
    tenant_name: test.tenant_name,
    primary_color: test.primary_color || '#2563eb',
    batch_name: test.batch_name || null,
    question_count: questions.length,
    questions
  };
}

function submitPublicTest(db, { shareCode, fullName, phoneNumber, answers = {} }) {
  const cleanName = String(fullName || '').trim();
  if (cleanName.length < 2) {
    const err = new Error('Please enter your full name.');
    err.statusCode = 400;
    throw err;
  }

  const test = db.prepare(`
    SELECT t.*, ten.name as tenant_name
    FROM tests t
    JOIN tenants ten ON t.tenant_id = ten.id
    WHERE t.share_code = ?
  `).get(String(shareCode || '').trim().toLowerCase());

  if (!test) {
    const err = new Error('Exam/Quiz link not found.');
    err.statusCode = 404;
    throw err;
  }
  if (!test.is_share_enabled) {
    const err = new Error('This Exam/Quiz link is currently closed by the teacher.');
    err.statusCode = 403;
    throw err;
  }

  const phone = normalizeStudentPhone(phoneNumber);

  // Find or register student under this tenant
  let user = db.prepare('SELECT * FROM users WHERE phone_number = ?').get(phone);
  if (!user) {
    const userId = 'usr-stu-' + crypto.randomBytes(4).toString('hex');
    db.prepare(`
      INSERT INTO users (id, phone_number, email, full_name)
      VALUES (?, ?, NULL, ?)
    `).run(userId, phone, cleanName);
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  }

  const existingRole = db.prepare(`
    SELECT id, is_active FROM user_tenants WHERE tenant_id = ? AND user_id = ? AND role = 'STUDENT'
  `).get(test.tenant_id, user.id);

  if (!existingRole) {
    db.prepare(`
      INSERT INTO user_tenants (id, tenant_id, user_id, role, is_active)
      VALUES (?, ?, ?, 'STUDENT', 1)
    `).run(crypto.randomUUID(), test.tenant_id, user.id);
  } else if (!existingRole.is_active) {
    db.prepare('UPDATE user_tenants SET is_active = 1 WHERE id = ?').run(existingRole.id);
  }

  // Enforce single attempt per phone if allow_retake is disabled
  if (!test.allow_retake) {
    const prev = db.prepare(`
      SELECT id, total_score, rank, percentile FROM test_submissions
      WHERE test_id = ? AND student_id = ? AND status = 'SUBMITTED'
    `).get(test.id, user.id);
    if (prev) {
      const err = new Error(`You have already submitted this ${test.kind === 'QUIZ' ? 'quiz' : 'exam'} (Score: ${prev.total_score}, Rank: #${prev.rank}).`);
      err.statusCode = 409;
      throw err;
    }
  }

  const submission = submitTest(db, {
    testId: test.id,
    studentId: user.id,
    answers
  });

  const parsedMeta = JSON.parse(submission.answers_json || '{}');
  const fullQuestions = db.prepare('SELECT * FROM test_questions WHERE test_id = ? ORDER BY order_index ASC').all(test.id);
  const review = fullQuestions.map(q => {
    const given = answers[q.id] || null;
    const isCorrect = given !== null && String(given).trim().toLowerCase() === String(q.correct_answer).trim().toLowerCase();
    return {
      id: q.id,
      questionText: q.question_text,
      options: JSON.parse(q.options_json),
      selectedAnswer: given,
      correctAnswer: q.correct_answer,
      status: given === null || given === '' ? 'UNATTEMPTED' : (isCorrect ? 'CORRECT' : 'INCORRECT'),
      solutionText: q.solution_text || '',
      marks: q.marks,
      negativeMarks: q.negative_marks
    };
  });

  // Mask phone numbers on public leaderboard for student privacy
  const leaderboard = getLeaderboard(db, test.id).map(r => ({
    rank: r.rank,
    full_name: r.full_name,
    total_score: r.total_score,
    percentile: r.percentile
  }));

  return {
    studentName: user.full_name,
    totalScore: submission.total_score,
    totalMarks: test.total_marks,
    rank: submission.rank,
    percentile: submission.percentile,
    correctCount: parsedMeta.correctCount || 0,
    incorrectCount: parsedMeta.incorrectCount || 0,
    unattemptedCount: parsedMeta.unattemptedCount || 0,
    review,
    leaderboard
  };
}

module.exports = {
  createTest,
  deleteTest,
  addQuestion,
  bulkAddQuestions,
  deleteQuestion,
  recalculateTestTotalMarks,
  getTestDetails,
  submitTest,
  recalculateTestRankings,
  getLeaderboard,
  configureShareLink,
  getPublicTestByShareCode,
  submitPublicTest
};
