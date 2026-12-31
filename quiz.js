// Public Student Exam / Quiz Portal Controller

const PORTAL_BRAND = {
  en: {
    name: 'Arpan Digital Education',
    footer: 'Powered by Arpan Digital Education'
  },
  as: {
    name: 'অৰ্পণ ডিজিটেল এডুকেশ্বন',
    footer: 'অৰ্পণ ডিজিটেল এডুকেশ্বনৰ দ্বাৰা পৰিচালিত'
  }
};

function getPortalBrand(lang) {
  return PORTAL_BRAND[lang] || PORTAL_BRAND.en;
}

function getDisplayInstituteName(rawName, lang) {
  if (!rawName || rawName === 'Zenith IIT-JEE Academy' || rawName === 'EduManage Lite' || rawName === 'Arpan Digital Education') {
    return getPortalBrand(lang).name;
  }
  return rawName;
}

function applyPortalLanguage(lang) {
  const safeLang = PORTAL_BRAND[lang] ? lang : 'en';
  pState.lang = safeLang;
  try { localStorage.setItem('ade_lang', safeLang); } catch {}
  document.documentElement.lang = safeLang === 'as' ? 'as' : 'en';
  const brand = getPortalBrand(safeLang);
  const instEl = document.getElementById('portalInstitute');
  const footerEl = document.getElementById('portalFooter');
  if (instEl && pState.rawInstituteName !== undefined) {
    instEl.textContent = getDisplayInstituteName(pState.rawInstituteName, safeLang);
  }
  if (footerEl) footerEl.textContent = brand.footer;
  if (pState.test) {
    document.title = `${pState.test.title} | ${getDisplayInstituteName(pState.rawInstituteName, safeLang)}`;
  } else {
    document.title = `Online Exam & Quiz | ${brand.name}`;
  }
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-lang') === safeLang);
  });
}

const pState = {
  lang: 'en',
  rawInstituteName: undefined,
  shareCode: '',
  test: null,
  studentName: '',
  phoneNumber: '',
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

function getShareCodeFromUrl() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  // Expects /quiz/<code> or /exam/<code>
  if (parts.length >= 2) return decodeURIComponent(parts[1]);
  const params = new URLSearchParams(window.location.search);
  return params.get('code') || '';
}

function showStatusCard(icon, title, subtitle) {
  const card = document.getElementById('portalStatusCard');
  card.classList.remove('hidden');
  card.innerHTML = `
    <div style="font-size:2.3rem; margin-bottom:0.5rem;">${icon}</div>
    <h2 style="margin-bottom:0.35rem;">${esc(title)}</h2>
    <p style="font-size:0.88rem; color:#64748b;">${esc(subtitle)}</p>
  `;
}

async function loadPublicTest() {
  pState.shareCode = getShareCodeFromUrl();
  if (!pState.shareCode) {
    return showStatusCard('⚠️', 'Invalid Link', 'No exam or quiz code found in this URL.');
  }

  try {
    const res = await fetch(`/api/v1/public/quiz/${encodeURIComponent(pState.shareCode)}`);
    const data = await res.json();

    if (!res.ok || !data.success) {
      return showStatusCard('❌', 'Link Not Found', data.error || 'This exam/quiz link does not exist.');
    }

    const t = data.test;
    pState.rawInstituteName = t.tenant_name || 'Arpan Digital Education';
    const displayInst = getDisplayInstituteName(pState.rawInstituteName, pState.lang);
    if (t.closed) {
      document.getElementById('portalInstitute').textContent = displayInst;
      document.getElementById('portalTitle').textContent = t.title;
      return showStatusCard('🔒', 'Link Currently Closed', 'The teacher has closed submissions for this exam/quiz.');
    }

    pState.test = t;
    document.title = `${t.title} | ${displayInst}`;
    document.getElementById('portalInstitute').textContent = displayInst;
    document.getElementById('portalTitle').textContent = t.title;
    if (t.primary_color) {
      document.getElementById('portalInstitute').style.color = t.primary_color;
    }

    document.getElementById('startKindBadge').textContent = t.kind === 'QUIZ' ? 'QUICK QUIZ' : 'ONLINE EXAM';
    const batchBadge = document.getElementById('startBatchBadge');
    if (t.batch_name) {
      batchBadge.textContent = t.batch_name;
      batchBadge.classList.remove('hidden');
    } else {
      batchBadge.classList.add('hidden');
    }

    document.getElementById('startTitle').textContent = t.title;
    document.getElementById('startInstructions').textContent =
      t.instructions || `Read each question carefully. +${t.positive_marks} for correct, -${t.negative_marks} for wrong.`;

    document.getElementById('startMetaChips').innerHTML = `
      <span class="meta-chip">❓ ${t.question_count} Questions</span>
      <span class="meta-chip">⏱ ${t.duration_minutes} Minutes</span>
      <span class="meta-chip">🏆 ${t.total_marks} Total Marks</span>
      <span class="meta-chip">📊 +${t.positive_marks} / -${t.negative_marks}</span>
      <span class="meta-chip">${t.allow_retake ? '🔄 Retake Allowed' : '🔒 Single Attempt'}</span>
    `;

    document.getElementById('portalStatusCard').classList.add('hidden');

    if (!t.questions || t.questions.length === 0) {
      return showStatusCard('📭', 'No Questions Yet', 'Your teacher has not added questions to this test yet.');
    }

    document.getElementById('portalStartCard').classList.remove('hidden');
  } catch (err) {
    showStatusCard('⚠️', 'Connection Error', err.message || 'Could not reach the server.');
  }
}

function startTimer(minutes) {
  pState.secondsLeft = Math.max(1, Number(minutes) || 10) * 60;
  const el = document.getElementById('portalTimer');
  el.classList.remove('hidden');

  const tick = () => {
    const m = Math.floor(pState.secondsLeft / 60).toString().padStart(2, '0');
    const s = (pState.secondsLeft % 60).toString().padStart(2, '0');
    el.textContent = `⏱ ${m}:${s}`;
    el.classList.toggle('urgent', pState.secondsLeft <= 60);

    if (pState.secondsLeft <= 0) {
      clearInterval(pState.timerInterval);
      if (!pState.submitted) submitAnswers(true);
      return;
    }
    pState.secondsLeft--;
  };

  tick();
  pState.timerInterval = setInterval(tick, 1000);
}

function renderRunner() {
  const qs = pState.test.questions;
  const q = qs[pState.currentIndex];
  if (!q) return;

  const answeredCount = Object.keys(pState.answers).filter(k => pState.answers[k]).length;
  document.getElementById('runnerProgress').textContent = `${answeredCount} / ${qs.length} answered`;

  // Palette
  document.getElementById('questionPalette').innerHTML = qs.map((item, idx) => {
    const cls = idx === pState.currentIndex ? 'current' : (pState.answers[item.id] ? 'answered' : '');
    return `<button type="button" class="palette-btn ${cls}" onclick="jumpToQuestion(${idx})">${idx + 1}</button>`;
  }).join('');

  document.getElementById('runnerQNum').textContent = `Question ${pState.currentIndex + 1} of ${qs.length}`;
  document.getElementById('runnerQMarks').textContent = `+${q.marks} / -${q.negativeMarks}`;
  document.getElementById('runnerQText').textContent = q.questionText;

  document.getElementById('runnerOptions').innerHTML = q.options.map(opt => `
    <div class="option-item ${pState.answers[q.id] === opt.id ? 'selected' : ''}" onclick="selectOption('${esc(q.id)}', '${esc(opt.id)}')">
      <div class="option-letter">${esc(opt.id)}</div>
      <div>${esc(opt.text)}</div>
    </div>
  `).join('');

  document.getElementById('prevBtn').disabled = pState.currentIndex === 0;
  document.getElementById('nextBtn').disabled = pState.currentIndex === qs.length - 1;
}

window.jumpToQuestion = (idx) => {
  pState.currentIndex = idx;
  renderRunner();
};

window.selectOption = (qId, optId) => {
  pState.answers[qId] = optId;
  renderRunner();
};

async function submitAnswers(autoSubmitted = false) {
  if (pState.submitted) return;
  const submitBtn = document.getElementById('submitBtn');
  const errBox = document.getElementById('submitErrorBox');
  errBox.classList.add('hidden');

  if (!autoSubmitted) {
    const answered = Object.keys(pState.answers).filter(k => pState.answers[k]).length;
    const total = pState.test.questions.length;
    const msg = answered < total
      ? `You answered ${answered} of ${total} questions. Submit now?`
      : 'Submit your final answers now?';
    if (!confirm(msg)) return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';

  try {
    const res = await fetch(`/api/v1/public/quiz/${encodeURIComponent(pState.shareCode)}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: pState.studentName,
        phoneNumber: pState.phoneNumber,
        answers: pState.answers
      })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Submission failed');
    }

    pState.submitted = true;
    if (pState.timerInterval) clearInterval(pState.timerInterval);
    document.getElementById('portalTimer').classList.add('hidden');
    document.getElementById('portalRunnerCard').classList.add('hidden');
    renderResults(data.result, autoSubmitted);
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
    submitBtn.disabled = false;
    submitBtn.textContent = '✅ Submit Test';
  }
}

function renderResults(r, autoSubmitted) {
  document.getElementById('portalResultCard').classList.remove('hidden');
  document.getElementById('resultStudentLine').textContent =
    `${r.studentName}${autoSubmitted ? ' (Auto-submitted when time ended)' : ''}`;
  document.getElementById('resScore').textContent = `${r.totalScore} / ${r.totalMarks}`;
  document.getElementById('resRank').textContent = `#${r.rank}`;
  document.getElementById('resPct').textContent = `${r.percentile}%`;
  document.getElementById('resBreakdown').textContent = `${r.correctCount} / ${r.incorrectCount} / ${r.unattemptedCount}`;

  document.getElementById('reviewContainer').innerHTML = (r.review || []).map((q, idx) => {
    const badge = q.status === 'CORRECT'
      ? '<span class="badge badge-success">Correct</span>'
      : (q.status === 'INCORRECT' ? '<span class="badge badge-danger">Wrong</span>' : '<span class="badge badge-neutral">Skipped</span>');
    return `
      <div class="review-item ${esc(q.status)}">
        <div style="display:flex; justify-content:space-between; gap:0.5rem; margin-bottom:0.35rem;">
          <strong>Q${idx + 1}. ${esc(q.questionText)}</strong>
          ${badge}
        </div>
        <div style="font-size:0.81rem; color:#475569;">
          Your answer: <strong>${esc(q.selectedAnswer || '—')}</strong> ·
          Correct answer: <strong style="color:#166534;">${esc(q.correctAnswer)}</strong>
        </div>
        ${q.solutionText ? `<div style="font-size:0.79rem; color:#334155; background:#f8fafc; padding:0.45rem 0.6rem; border-radius:6px; margin-top:0.4rem;">💡 ${esc(q.solutionText)}</div>` : ''}
      </div>
    `;
  }).join('');

  document.getElementById('publicLeaderboardBody').innerHTML = (r.leaderboard || []).map(row => `
    <tr>
      <td><strong>#${row.rank}</strong></td>
      <td>${esc(row.full_name)}</td>
      <td><strong>${row.total_score}</strong></td>
      <td>${row.percentile}%</td>
    </tr>
  `).join('') || '<tr><td colspan="4" class="empty-state">No leaderboard entries yet.</td></tr>';
}

document.addEventListener('DOMContentLoaded', () => {
  let savedLang = 'en';
  try { savedLang = localStorage.getItem('ade_lang') || 'en'; } catch {}
  applyPortalLanguage(savedLang);
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => applyPortalLanguage(btn.getAttribute('data-lang')));
  });

  loadPublicTest();

  document.getElementById('startForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('stuFullName').value.trim();
    const phone = document.getElementById('stuPhoneNumber').value.trim();
    const errBox = document.getElementById('startErrorBox');
    errBox.classList.add('hidden');

    if (name.length < 2) {
      errBox.textContent = 'Please enter your full name.';
      errBox.classList.remove('hidden');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      errBox.textContent = 'Please enter a valid 10-digit phone number.';
      errBox.classList.remove('hidden');
      return;
    }

    pState.studentName = name;
    pState.phoneNumber = phone;
    document.getElementById('runnerStudentName').textContent = name;
    document.getElementById('portalStartCard').classList.add('hidden');
    document.getElementById('portalRunnerCard').classList.remove('hidden');
    renderRunner();
    startTimer(pState.test.duration_minutes);
  });

  document.getElementById('prevBtn').addEventListener('click', () => {
    if (pState.currentIndex > 0) { pState.currentIndex--; renderRunner(); }
  });

  document.getElementById('nextBtn').addEventListener('click', () => {
    if (pState.currentIndex < pState.test.questions.length - 1) { pState.currentIndex++; renderRunner(); }
  });

  document.getElementById('clearAnsBtn').addEventListener('click', () => {
    const q = pState.test.questions[pState.currentIndex];
    if (q) { delete pState.answers[q.id]; renderRunner(); }
  });

  document.getElementById('submitBtn').addEventListener('click', () => submitAnswers(false));
});
