// Arpan Digital Education — Separate Student Portal Controller

const SI18N = {
  en: {
    pageTitle: 'Student Portal | Arpan Digital Education',
    brandTitle: 'Arpan Digital Education',
    portalSub: 'Student Learning Portal',
    tabLogin: 'Student Login',
    tabRegister: 'New Student',
    lblPhone: 'Phone Number',
    lblPwd: 'Password / 4-Digit PIN',
    lblFullName: 'Full Name *',
    lblEmail: 'Email (Optional)',
    lblCreatePwd: 'Create Password / PIN (min 4 chars) *',
    btnSignIn: 'Login to Portal →',
    btnRegister: 'Create Student Account →',
    btnLogout: 'Logout',
    defaultPinNote: 'First time logging in? If your teacher already added you, use the last 4 digits of your phone number as your PIN, then change it inside.',
    teacherLink: 'Teacher / Admin Login →',
    navHome: 'Home',
    navCourses: 'Courses',
    navTests: 'Exams & Quizzes',
    navAtt: 'Attendance',
    navFees: 'Fees',
    pinReminder: 'Security tip: You are using your default PIN (last 4 digits of phone). Please set a new password.',
    btnSetPwd: 'Change Password',
    btnOpenTests: 'Take Quiz / Exam',
    btnOpenCourses: 'Open Courses',
    myBatchesTitle: 'My Batches',
    noticesTitle: 'Notices & Announcements',
    coursesSub: 'Study materials, class notes, and recorded video lectures.',
    testsSub: 'Attempt mock exams and daily quizzes directly from your account.',
    attSub: 'Your personal class attendance summary and daily log.',
    attHistoryTitle: 'Recent Records',
    feesSub: 'Track your fee invoices, paid amounts, and payment receipts.'
  },
  as: {
    pageTitle: 'ছাত্ৰ-ছাত্ৰী প’ৰ্টেল | অৰ্পণ ডিজিটেল এডুকেশ্বন',
    brandTitle: 'অৰ্পণ ডিজিটেল এডুকেশ্বন',
    portalSub: 'ছাত্ৰ-ছাত্ৰী লগইন প’ৰ্টেল',
    tabLogin: 'ছাত্ৰ লগইন',
    tabRegister: 'নতুন নামভৰ্তি',
    lblPhone: 'ফোন নম্বৰ',
    lblPwd: 'পাছৱৰ্ড / ৪-অংকৰ PIN',
    lblFullName: 'সম্পূৰ্ণ নাম *',
    lblEmail: 'ইমেইল (ঐচ্ছিক)',
    lblCreatePwd: 'পাছৱৰ্ড / PIN বনাওক (কমপক্ষে ৪ আখৰ) *',
    btnSignIn: 'প’ৰ্টেলত সোমাওক →',
    btnRegister: 'নতুন একাউণ্ট বনাওক →',
    btnLogout: 'লগআউট',
    defaultPinNote: 'প্ৰথমবাৰ লগইন কৰিছে নেকি? শিক্ষকে যদি আগতেই আপোনাৰ নাম যোগ কৰিছে, তেন্তে আপোনাৰ ফোন নম্বৰৰ শেষৰ ৪ টা অংক PIN হিচাপে ব্যৱহাৰ কৰক।',
    teacherLink: 'শিক্ষক / এডমিন লগইন →',
    navHome: 'হোম',
    navCourses: 'কোৰ্চসমূহ',
    navTests: 'পৰীক্ষা আৰু কুইজ',
    navAtt: 'উপস্থিতি',
    navFees: 'ফিছ',
    pinReminder: 'সুৰক্ষা জাননী: আপুনি বৰ্তমান ডিফল্ট PIN (ফোনৰ শেষৰ ৪ অংক) ব্যৱহাৰ কৰি আছে। অনুগ্ৰহ কৰি নতুন পাছৱৰ্ড ছেট কৰক।',
    btnSetPwd: 'পাছৱৰ্ড সলনি কৰক',
    btnOpenTests: 'পৰীক্ষা / কুইজ দিয়ক',
    btnOpenCourses: 'কোৰ্চ চাওক',
    myBatchesTitle: 'মোৰ বেচসমূহ',
    noticesTitle: 'জাননী আৰু ঘোষণা',
    coursesSub: 'অধ্যয়ন সামগ্ৰী, নোটছ আৰু ভিডিঅ’ লেকচাৰসমূহ।',
    testsSub: 'পোনপটীয়াকৈ আপোনাৰ একাউণ্টৰ পৰা পৰীক্ষা আৰু কুইজ দিয়ক।',
    attSub: 'আপোনাৰ ব্যক্তিগত উপস্থিতিৰ সাৰাংশ আৰু দৈনিক তথ্য।',
    attHistoryTitle: 'শেহতীয়া উপস্থিতি',
    feesSub: 'আপোনাৰ ফিছৰ বিৱৰণ, পৰিশোধ কৰা ধন আৰু ৰছিদ চাওক।'
  }
};

const sState = {
  lang: 'en',
  student: null,
  activeTest: null,
  answers: {},
  currentIndex: 0,
  timerInterval: null,
  secondsLeft: 0,
  submitted: false
};

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtMoney(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}

function showToast(msg, type = 'info') {
  const c = document.getElementById('toastContainer');
  if (!c) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function applyStudentLanguage(lang) {
  const safe = SI18N[lang] ? lang : 'en';
  sState.lang = safe;
  try { localStorage.setItem('ade_lang', safe); } catch {}
  const dict = SI18N[safe];
  document.documentElement.lang = safe === 'as' ? 'as' : 'en';
  document.title = dict.pageTitle;
  document.querySelectorAll('[data-si18n]').forEach(el => {
    const key = el.getAttribute('data-si18n');
    if (dict[key]) el.textContent = dict[key];
  });
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-lang') === safe);
  });
}

async function sApi(path, options = {}) {
  const res = await fetch(path, {
    method: options.method || 'GET',
    credentials: 'same-origin',
    headers: options.body ? { 'Content-Type': 'application/json' } : {},
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }
  return data;
}

function showAuthView() {
  stopTestTimer();
  sState.student = null;
  document.getElementById('stuAuthView').classList.remove('hidden');
  document.getElementById('stuAppView').classList.add('hidden');
}

function showAppView(student) {
  sState.student = student;
  document.getElementById('stuAuthView').classList.add('hidden');
  document.getElementById('stuAppView').classList.remove('hidden');
  document.getElementById('stuWelcomeHeading').textContent =
    sState.lang === 'as' ? `নমস্কাৰ, ${student.fullName}!` : `Welcome, ${student.fullName}!`;
  document.getElementById('stuWelcomeSub').textContent = `📱 ${student.phoneNumber}`;
  document.getElementById('defaultPinBanner').classList.toggle('hidden', !student.usingDefaultPin);
  switchStudentTab('home');
}

function switchStudentTab(tab) {
  document.querySelectorAll('.stu-nav-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-stab') === tab));
  document.querySelectorAll('.stu-tab-pane').forEach(p => p.classList.toggle('active', p.id === `stab-${tab}`));
  if (tab === 'home') loadOverview();
  if (tab === 'courses') loadCourses();
  if (tab === 'tests') {
    showTestsList();
    loadTests();
  }
  if (tab === 'attendance') loadAttendance();
  if (tab === 'fees') loadFees();
}

async function loadOverview() {
  try {
    const data = await sApi('/api/v1/student/overview');
    const o = data.overview;
    document.getElementById('stuOverviewKpis').innerHTML = `
      <div class="kpi-card"><div class="kpi-label">My Batches</div><div class="kpi-value">${o.batches.length}</div></div>
      <div class="kpi-card"><div class="kpi-label">Attendance</div><div class="kpi-value" style="color:${o.attendance.percentage >= 75 ? '#166534' : '#b45309'};">${o.attendance.percentage}%</div></div>
      <div class="kpi-card"><div class="kpi-label">Pending Fees</div><div class="kpi-value" style="color:${o.fees.due > 0 ? '#991b1b' : '#166534'};">${fmtMoney(o.fees.due)}</div></div>
      <div class="kpi-card"><div class="kpi-label">Courses / Tests</div><div class="kpi-value">${o.coursesCount} / ${o.testsCount}</div></div>
    `;

    const batchesEl = document.getElementById('stuBatchesList');
    if (!o.batches.length) {
      batchesEl.innerHTML = '<div class="empty-state">Not enrolled in any batch yet. Contact your teacher.</div>';
    } else {
      batchesEl.innerHTML = o.batches.map(b => `
        <div class="notice-item" style="margin-bottom:0.55rem;">
          <div style="font-weight:700;">${esc(b.name)}</div>
          <div style="font-size:0.8rem; color:#64748b;">${esc(b.subject)} · ${esc(b.academic_year)} ${b.roll_number ? `· Roll: ${esc(b.roll_number)}` : ''}</div>
        </div>
      `).join('');
    }

    const noticesEl = document.getElementById('stuNoticesList');
    if (!o.notices.length) {
      noticesEl.innerHTML = '<div class="empty-state">No announcements yet.</div>';
    } else {
      noticesEl.innerHTML = o.notices.map(n => `
        <div class="notice-item" style="margin-bottom:0.55rem;">
          <div style="display:flex; justify-content:space-between; gap:0.5rem;">
            <strong>${esc(n.title)}</strong>
            <span class="badge ${n.priority === 'URGENT' ? 'badge-danger' : n.priority === 'IMPORTANT' ? 'badge-warning' : 'badge-neutral'}">${esc(n.priority)}</span>
          </div>
          <p style="font-size:0.84rem; color:#334155; margin-top:0.25rem;">${esc(n.body)}</p>
        </div>
      `).join('');
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function loadCourses() {
  const el = document.getElementById('stuCoursesContainer');
  try {
    const data = await sApi('/api/v1/student/courses');
    if (!data.courses.length) {
      el.innerHTML = '<div class="card empty-state">No courses published yet.</div>';
      return;
    }
    el.innerHTML = data.courses.map(c => `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem; margin-bottom:0.35rem;">
          <span class="badge badge-info">${esc(c.category || 'Course')}</span>
          <span class="badge badge-neutral">${c.price > 0 ? fmtMoney(c.price) : 'Free'}</span>
        </div>
        <h3 class="card-title">${esc(c.title)}</h3>
        ${c.instructor ? `<div style="font-size:0.78rem; color:#64748b; margin-top:0.15rem;">👨‍🏫 ${esc(c.instructor)}</div>` : ''}
        <p style="font-size:0.84rem; color:#475569; margin:0.45rem 0 0.75rem;">${esc(c.description || '')}</p>
        ${c.lessons.length ? c.lessons.map((l, idx) => `
          <div class="lesson-row">
            <div>
              <div style="font-weight:700; font-size:0.85rem;">${idx + 1}. ${esc(l.title)}</div>
              ${l.content_notes ? `<div style="font-size:0.76rem; color:#64748b;">Notes included</div>` : ''}
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-play-url="${esc(l.video_url)}" data-play-title="${esc(l.title)}" data-play-notes="${esc(l.content_notes || '')}">▶ Watch</button>
          </div>
        `).join('') : '<div style="font-size:0.8rem; color:#94a3b8;">Lessons coming soon.</div>'}
      </div>
    `).join('');

    el.querySelectorAll('[data-play-url]').forEach(btn => {
      btn.addEventListener('click', () => {
        const video = document.getElementById('stuVideoPlayer');
        video.src = btn.getAttribute('data-play-url');
        document.getElementById('stuVideoTitle').textContent = btn.getAttribute('data-play-title');
        document.getElementById('stuVideoNotes').textContent = btn.getAttribute('data-play-notes');
        document.getElementById('stuVideoModal').classList.remove('hidden');
      });
    });
  } catch (err) {
    el.innerHTML = `<div class="alert-box danger">${esc(err.message)}</div>`;
  }
}

function showTestsList() {
  stopTestTimer();
  document.getElementById('stuTestsListView').classList.remove('hidden');
  document.getElementById('stuTestRunnerView').classList.add('hidden');
  document.getElementById('stuTestResultView').classList.add('hidden');
}

async function loadTests() {
  const el = document.getElementById('stuTestsContainer');
  try {
    const data = await sApi('/api/v1/student/tests');
    if (!data.tests.length) {
      el.innerHTML = '<div class="card empty-state">No exams or quizzes available yet.</div>';
      return;
    }
    el.innerHTML = data.tests.map(t => {
      const sub = t.my_submission;
      return `
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.4rem;">
            <span class="badge ${t.kind === 'QUIZ' ? 'badge-success' : 'badge-info'}">${esc(t.kind)}</span>
            ${sub ? `<span class="badge badge-warning">Score: ${sub.total_score} · Rank #${sub.rank || '-'}</span>` : ''}
          </div>
          <h3 class="card-title">${esc(t.title)}</h3>
          <div style="font-size:0.8rem; color:#64748b; margin:0.4rem 0 0.85rem;">
            ${t.question_count} Questions · ${t.duration_minutes} min · +${t.positive_marks}/-${t.negative_marks}
            ${t.batch_name ? ` · ${esc(t.batch_name)}` : ''}
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-start-test="${esc(t.id)}" ${t.question_count === 0 ? 'disabled' : ''}>
            ${sub ? '🔄 Retake / View' : '▶ Start Now'}
          </button>
        </div>
      `;
    }).join('');

    el.querySelectorAll('[data-start-test]').forEach(btn => {
      btn.addEventListener('click', () => startStudentTest(btn.getAttribute('data-start-test')));
    });
  } catch (err) {
    el.innerHTML = `<div class="alert-box danger">${esc(err.message)}</div>`;
  }
}

function stopTestTimer() {
  if (sState.timerInterval) {
    clearInterval(sState.timerInterval);
    sState.timerInterval = null;
  }
}

function updateTimerDisplay() {
  const m = Math.floor(sState.secondsLeft / 60);
  const s = sState.secondsLeft % 60;
  document.getElementById('stTimer').textContent = `⏱ ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

async function startStudentTest(testId) {
  try {
    const data = await sApi(`/api/v1/student/tests/${encodeURIComponent(testId)}/take`);
    const t = data.test;
    if (!t.questions || !t.questions.length) {
      return showToast('This test has no questions yet.', 'info');
    }
    sState.activeTest = t;
    sState.answers = {};
    sState.currentIndex = 0;
    sState.submitted = false;
    sState.secondsLeft = Math.max(60, (t.duration_minutes || 15) * 60);

    document.getElementById('stuTestsListView').classList.add('hidden');
    document.getElementById('stuTestResultView').classList.add('hidden');
    document.getElementById('stuTestRunnerView').classList.remove('hidden');
    document.getElementById('stRunnerTitle').textContent = t.title;
    document.getElementById('stRunnerMeta').textContent = `${t.questions.length} Questions · ${t.duration_minutes} Minutes`;
    document.getElementById('stErrorBox').classList.add('hidden');

    renderTestRunner();
    updateTimerDisplay();
    stopTestTimer();
    sState.timerInterval = setInterval(() => {
      sState.secondsLeft--;
      updateTimerDisplay();
      if (sState.secondsLeft <= 0) {
        stopTestTimer();
        submitStudentTest(true);
      }
    }, 1000);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderTestRunner() {
  const t = sState.activeTest;
  const q = t.questions[sState.currentIndex];
  document.getElementById('stQNum').textContent = `Question ${sState.currentIndex + 1} of ${t.questions.length}`;
  document.getElementById('stQMarks').textContent = `+${q.marks} / -${q.negative_marks}`;
  document.getElementById('stQText').textContent = q.question_text;

  document.getElementById('stPalette').innerHTML = t.questions.map((item, idx) => {
    const cls = idx === sState.currentIndex ? 'current' : sState.answers[item.id] ? 'answered' : '';
    return `<button type="button" class="palette-btn ${cls}" data-qidx="${idx}">${idx + 1}</button>`;
  }).join('');
  document.querySelectorAll('#stPalette [data-qidx]').forEach(btn => {
    btn.addEventListener('click', () => {
      sState.currentIndex = Number(btn.getAttribute('data-qidx'));
      renderTestRunner();
    });
  });

  const opts = Array.isArray(q.options) ? q.options : [];
  document.getElementById('stOptions').innerHTML = opts.map((opt, idx) => {
    const key = ['A', 'B', 'C', 'D', 'E'][idx] || String(idx + 1);
    const val = typeof opt === 'object' ? (opt.key || opt.label || key) : key;
    const label = typeof opt === 'object' ? (opt.text || opt.label || JSON.stringify(opt)) : opt;
    const selected = sState.answers[q.id] === val;
    return `
      <label class="option-card ${selected ? 'selected' : ''}">
        <input type="radio" name="stOpt" value="${esc(val)}" ${selected ? 'checked' : ''}>
        <span><strong>${esc(val)}.</strong> ${esc(label)}</span>
      </label>
    `;
  }).join('');

  document.querySelectorAll('input[name="stOpt"]').forEach(inp => {
    inp.addEventListener('change', () => {
      sState.answers[q.id] = inp.value;
      renderTestRunner();
    });
  });

  document.getElementById('stPrevBtn').disabled = sState.currentIndex === 0;
  document.getElementById('stNextBtn').disabled = sState.currentIndex >= t.questions.length - 1;
}

async function submitStudentTest(auto = false) {
  if (sState.submitted || !sState.activeTest) return;
  if (!auto && !confirm('Submit your answers now?')) return;
  sState.submitted = true;
  stopTestTimer();
  const btn = document.getElementById('stSubmitBtn');
  btn.disabled = true;

  try {
    const data = await sApi(`/api/v1/student/tests/${encodeURIComponent(sState.activeTest.id)}/submit`, {
      method: 'POST',
      body: { answers: sState.answers }
    });
    const r = data.result;
    document.getElementById('stuTestRunnerView').classList.add('hidden');
    document.getElementById('stuTestResultView').classList.remove('hidden');
    document.getElementById('stResTitle').textContent = sState.activeTest.title;
    document.getElementById('stResScore').textContent = r.totalScore;
    document.getElementById('stResRank').textContent = `#${r.rank || 1}`;
    document.getElementById('stResPct').textContent = `${r.percentile || 100}%`;
    document.getElementById('stResBreak').textContent = `${r.correctCount}/${r.incorrectCount}/${r.unattemptedCount}`;

    document.getElementById('stReviewList').innerHTML = (r.analysis || []).map((item, idx) => `
      <div class="review-item ${esc(item.status)}">
        <div style="font-weight:700; font-size:0.88rem;">Q${idx + 1}. ${esc(item.questionText)}</div>
        <div style="font-size:0.8rem; color:#475569; margin-top:0.25rem;">
          Your answer: <strong>${esc(item.selected || 'Skipped')}</strong> · Correct: <strong>${esc(item.correctAnswer)}</strong> · Marks: <strong>${item.marksAwarded}</strong>
        </div>
        ${item.solution ? `<div style="font-size:0.78rem; color:#1e40af; margin-top:0.25rem;">💡 ${esc(item.solution)}</div>` : ''}
      </div>
    `).join('');

    document.getElementById('stLeaderboardBody').innerHTML = (r.leaderboard || []).map(row => `
      <tr>
        <td><strong>#${row.rank}</strong></td>
        <td>${esc(row.full_name)}</td>
        <td>${row.total_score}</td>
        <td>${row.percentile}%</td>
      </tr>
    `).join('');
  } catch (err) {
    sState.submitted = false;
    const errBox = document.getElementById('stErrorBox');
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
  } finally {
    btn.disabled = false;
  }
}

async function loadAttendance() {
  try {
    const data = await sApi('/api/v1/student/attendance');
    const s = data.summary;
    document.getElementById('stuAttSummaryCard').innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <div>
          <div style="font-size:0.82rem; color:#64748b; font-weight:700;">Overall Attendance</div>
          <div style="font-size:1.85rem; font-weight:800; color:${s.percentage >= 75 ? '#166534' : '#b45309'};">${s.percentage}%</div>
        </div>
        <div style="display:flex; gap:0.65rem; flex-wrap:wrap; font-size:0.84rem;">
          <span class="badge badge-success">Present: ${s.present}</span>
          <span class="badge badge-danger">Absent: ${s.absent}</span>
          <span class="badge badge-warning">Late: ${s.late}</span>
          <span class="badge badge-neutral">Total: ${s.total}</span>
        </div>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, s.percentage)}%;"></div></div>
    `;

    const body = document.getElementById('stuAttBody');
    if (!data.records.length) {
      body.innerHTML = '<tr><td colspan="3" style="text-align:center; color:#64748b;">No attendance records yet.</td></tr>';
      return;
    }
    body.innerHTML = data.records.map(r => `
      <tr>
        <td>${esc(r.date)}</td>
        <td>${esc(r.batch_name)}</td>
        <td><span class="badge ${r.status === 'PRESENT' ? 'badge-success' : r.status === 'ABSENT' ? 'badge-danger' : 'badge-warning'}">${esc(r.status)}</span></td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function loadFees() {
  try {
    const data = await sApi('/api/v1/student/fees');
    const s = data.summary;
    document.getElementById('stuFeeKpis').innerHTML = `
      <div class="kpi-card"><div class="kpi-label">Total Fees</div><div class="kpi-value">${fmtMoney(s.total)}</div></div>
      <div class="kpi-card"><div class="kpi-label">Paid</div><div class="kpi-value" style="color:#166534;">${fmtMoney(s.paid)}</div></div>
      <div class="kpi-card"><div class="kpi-label">Pending Due</div><div class="kpi-value" style="color:${s.due > 0 ? '#991b1b' : '#166534'};">${fmtMoney(s.due)}</div></div>
    `;

    const invBody = document.getElementById('stuInvoicesBody');
    if (!data.invoices.length) {
      invBody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#64748b;">No fee invoices yet.</td></tr>';
    } else {
      invBody.innerHTML = data.invoices.map(i => `
        <tr>
          <td><strong>${esc(i.invoice_number)}</strong></td>
          <td>${fmtMoney(i.total_amount)}</td>
          <td>${fmtMoney(i.paid_amount)}</td>
          <td>${fmtMoney(Math.max(0, i.total_amount - i.paid_amount))}</td>
          <td>${esc(i.due_date)}</td>
          <td><span class="badge ${i.status === 'PAID' ? 'badge-success' : i.status === 'PARTIALLY_PAID' ? 'badge-warning' : 'badge-danger'}">${esc(i.status)}</span></td>
        </tr>
      `).join('');
    }

    const txBody = document.getElementById('stuTxBody');
    if (!data.transactions.length) {
      txBody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#64748b;">No payments recorded yet.</td></tr>';
    } else {
      txBody.innerHTML = data.transactions.map((tx, idx) => `
        <tr>
          <td>${esc(String(tx.created_at || '').slice(0, 10))}</td>
          <td>${esc(tx.invoice_number)}</td>
          <td>${esc(tx.payment_mode || 'ONLINE')}</td>
          <td><strong>${fmtMoney(tx.amount)}</strong></td>
          <td><button type="button" class="btn btn-outline btn-sm" data-tx-idx="${idx}">🧾 View</button></td>
        </tr>
      `).join('');
      txBody.querySelectorAll('[data-tx-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const tx = data.transactions[Number(btn.getAttribute('data-tx-idx'))];
          const instName = sState.lang === 'as' ? 'অৰ্পণ ডিজিটেল এডুকেশ্বন' : 'Arpan Digital Education';
          document.getElementById('stuReceiptBody').innerHTML = `
            <div style="text-align:center; border-bottom:2px dashed #cbd5e1; padding-bottom:0.85rem; margin-bottom:0.85rem;">
              <h2 style="color:#1e40af;">${esc(instName)}</h2>
              <div style="font-size:0.8rem; color:#64748b;">Official Student Payment Receipt</div>
            </div>
            <div class="inv-row"><span>Ref ID:</span><strong>${esc(tx.gateway_ref_id)}</strong></div>
            <div class="inv-row"><span>Invoice #:</span><strong>${esc(tx.invoice_number)}</strong></div>
            <div class="inv-row"><span>Student:</span><strong>${esc(sState.student.fullName)}</strong></div>
            <div class="inv-row"><span>Mode:</span><span>${esc(tx.payment_mode || 'ONLINE')}</span></div>
            <div class="inv-row"><span>Date:</span><span>${esc(String(tx.created_at || '').slice(0, 10))}</span></div>
            <div class="inv-row" style="font-size:1.05rem; color:#166534;"><strong>Amount Paid:</strong><strong>${fmtMoney(tx.amount)}</strong></div>
          `;
          document.getElementById('stuReceiptModal').classList.remove('hidden');
        });
      });
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  let savedLang = 'en';
  try { savedLang = localStorage.getItem('ade_lang') || 'en'; } catch {}
  applyStudentLanguage(savedLang);

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      applyStudentLanguage(btn.getAttribute('data-lang'));
      if (sState.student) {
        document.getElementById('stuWelcomeHeading').textContent =
          sState.lang === 'as' ? `নমস্কাৰ, ${sState.student.fullName}!` : `Welcome, ${sState.student.fullName}!`;
      }
    });
  });

  // Auth tab toggle
  const setAuthMode = (mode) => {
    document.getElementById('modeLoginBtn').classList.toggle('active', mode === 'login');
    document.getElementById('modeRegisterBtn').classList.toggle('active', mode === 'register');
    document.getElementById('stuLoginForm').classList.toggle('hidden', mode !== 'login');
    document.getElementById('stuRegisterForm').classList.toggle('hidden', mode !== 'register');
  };
  document.getElementById('modeLoginBtn').addEventListener('click', () => setAuthMode('login'));
  document.getElementById('modeRegisterBtn').addEventListener('click', () => setAuthMode('register'));

  // Login submit
  document.getElementById('stuLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('stuLoginError');
    errEl.classList.add('hidden');
    try {
      const data = await sApi('/api/v1/student/login', {
        method: 'POST',
        body: {
          phoneNumber: document.getElementById('stuLoginPhone').value.trim(),
          password: document.getElementById('stuLoginPwd').value
        }
      });
      document.getElementById('stuLoginPwd').value = '';
      showAppView(data.student);
      showToast('Welcome back!', 'success');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });

  // Register submit
  document.getElementById('stuRegisterForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('stuRegError');
    errEl.classList.add('hidden');
    try {
      const data = await sApi('/api/v1/student/register', {
        method: 'POST',
        body: {
          fullName: document.getElementById('stuRegName').value.trim(),
          phoneNumber: document.getElementById('stuRegPhone').value.trim(),
          email: document.getElementById('stuRegEmail').value.trim(),
          password: document.getElementById('stuRegPwd').value
        }
      });
      document.getElementById('stuRegPwd').value = '';
      showAppView(data.student);
      showToast('Account created successfully!', 'success');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });

  // Logout
  document.getElementById('stuLogoutBtn').addEventListener('click', async () => {
    try { await sApi('/api/v1/student/logout', { method: 'POST' }); } catch {}
    showAuthView();
  });

  // Navigation
  document.querySelectorAll('.stu-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchStudentTab(btn.getAttribute('data-stab')));
  });
  document.querySelectorAll('[data-sgoto]').forEach(btn => {
    btn.addEventListener('click', () => switchStudentTab(btn.getAttribute('data-sgoto')));
  });

  // Test runner buttons
  document.getElementById('stBackBtn').addEventListener('click', showTestsList);
  document.getElementById('stResBackBtn').addEventListener('click', () => { showTestsList(); loadTests(); });
  document.getElementById('stPrevBtn').addEventListener('click', () => { if (sState.currentIndex > 0) { sState.currentIndex--; renderTestRunner(); } });
  document.getElementById('stNextBtn').addEventListener('click', () => { if (sState.activeTest && sState.currentIndex < sState.activeTest.questions.length - 1) { sState.currentIndex++; renderTestRunner(); } });
  document.getElementById('stClearBtn').addEventListener('click', () => { const q = sState.activeTest?.questions[sState.currentIndex]; if (q) { delete sState.answers[q.id]; renderTestRunner(); } });
  document.getElementById('stSubmitBtn').addEventListener('click', () => submitStudentTest(false));

  // Change password modal
  const openPwd = () => {
    document.getElementById('stuPwdErr').classList.add('hidden');
    document.getElementById('stuPwdForm').reset();
    document.getElementById('stuPwdModal').classList.remove('hidden');
  };
  const closePwd = () => document.getElementById('stuPwdModal').classList.add('hidden');
  document.getElementById('stuPwdBtn').addEventListener('click', openPwd);
  document.getElementById('bannerChangePwdBtn').addEventListener('click', openPwd);
  document.getElementById('closeStuPwdBtn').addEventListener('click', closePwd);
  document.getElementById('cancelStuPwdBtn').addEventListener('click', closePwd);

  document.getElementById('stuPwdForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('stuPwdErr');
    errEl.classList.add('hidden');
    const np = document.getElementById('stuNewPwd').value;
    const cp = document.getElementById('stuConfirmPwd').value;
    if (np !== cp) {
      errEl.textContent = 'New passwords do not match.';
      errEl.classList.remove('hidden');
      return;
    }
    try {
      await sApi('/api/v1/student/change-password', {
        method: 'POST',
        body: { currentPassword: document.getElementById('stuCurPwd').value, newPassword: np }
      });
      closePwd();
      if (sState.student) sState.student.usingDefaultPin = false;
      document.getElementById('defaultPinBanner').classList.add('hidden');
      showToast('Password updated successfully!', 'success');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });

  // Modals close
  document.getElementById('closeStuVideoBtn').addEventListener('click', () => {
    const v = document.getElementById('stuVideoPlayer');
    v.pause();
    v.removeAttribute('src');
    document.getElementById('stuVideoModal').classList.add('hidden');
  });
  document.getElementById('closeStuReceiptBtn').addEventListener('click', () => {
    document.getElementById('stuReceiptModal').classList.add('hidden');
  });

  // Check existing student session
  try {
    const me = await sApi('/api/v1/student/me');
    if (me.authenticated && me.student) {
      showAppView(me.student);
    } else {
      showAuthView();
    }
  } catch {
    showAuthView();
  }
});
