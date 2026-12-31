// Arpan Digital Education — Zero-Dependency Frontend Controller

const I18N = {
  en: {
    pageTitle: 'Arpan Digital Education | Online Coaching Portal',
    brandTitle: 'Arpan Digital Education',
    brandSub: 'Digital Learning & Coaching',
    tenantMain: 'Arpan Digital Education',
    footerInfo: 'Arpan Digital Education · Cloud Ready',
    loginTitle: 'Arpan Digital Education',
    loginSub: 'Admin Login — Sign in to manage students, exams & courses.',
    navCore: 'Overview',
    navCoaching: 'Coaching',
    navAcademics: 'Academics',
    navSecurity: 'Media & Security',
    tabDashboard: 'Dashboard',
    tabStudents: 'Students & Batches',
    tabAttendance: 'Attendance',
    tabFees: 'Fees Collection',
    tabCourses: 'Courses',
    tabExams: 'Exams',
    tabQuiz: 'Quizzes',
    tabBulk: 'Word Bulk Upload',
    tabFolders: 'Folders (Admin)',
    tabDrm: 'DRM Video Player',
    lblInstitute: 'Institute:',
    lblPersona: 'User:',
    dashTitle: 'Coaching Dashboard',
    dashSub: 'Quick snapshot of students, attendance, fees, courses, exams, quizzes & notices.',
    btnTakeAtt: 'Take Attendance',
    btnBulkUpload: 'Upload .docx',
    btnCollectFee: 'Collect Fee',
    noticeBoard: 'Notice Board',
    recentImports: 'Recent Word (.docx) Imports',
    stuTitle: 'Students & Batches',
    attTitle: 'Student Attendance',
    feesTitle: 'Fees Collection & Receipts',
    coursesTitle: 'Course Management',
    examsTitle: 'Exam Management',
    quizTitle: 'Quick Quizzes',
    bulkTitle: 'Word (.docx) Bulk Upload',
    foldersTitle: 'Folders & Material Vault (Admin Only)',
    drmTitle: 'Anti-Piracy DRM Video Player'
  },
  as: {
    pageTitle: 'অৰ্পণ ডিজিটেল এডুকেশ্বন | অনলাইন কোচিং প’ৰ্টেল',
    brandTitle: 'অৰ্পণ ডিজিটেল এডুকেশ্বন',
    brandSub: 'ডিজিটেল শিক্ষা আৰু কোচিং প’ৰ্টেল',
    tenantMain: 'অৰ্পণ ডিজিটেল এডুকেশ্বন',
    footerInfo: 'অৰ্পণ ডিজিটেল এডুকেশ্বন · ক্লাউড ৰেডী',
    loginTitle: 'অৰ্পণ ডিজিটেল এডুকেশ্বন',
    loginSub: 'এডমিন লগইন — আপোনাৰ কোচিং ডেটা সুৰক্ষিত ৰাখিবলৈ লগইন কৰক।',
    navCore: 'সাৰাংশ',
    navCoaching: 'কোচিং',
    navAcademics: 'শিক্ষা',
    navSecurity: 'মিডিয়া আৰু সুৰক্ষা',
    tabDashboard: 'ড্যাশবোৰ্ড',
    tabStudents: 'ছাত্ৰ-ছাত্ৰী আৰু বেচ',
    tabAttendance: 'উপস্থিতি',
    tabFees: 'ফিছ সংগ্ৰহ',
    tabCourses: 'কোৰ্চ মেনেজমেন্ট',
    tabExams: 'পৰীক্ষা',
    tabQuiz: 'কুইজ',
    tabBulk: 'ৱাৰ্ড বাল্ক আপলোড',
    tabFolders: 'ফোল্ডাৰ (এডমিন)',
    tabDrm: 'DRM ভিডিঅ’ প্লেয়াৰ',
    lblInstitute: 'প্ৰতিষ্ঠান:',
    lblPersona: 'ব্যৱহাৰকাৰী:',
    dashTitle: 'কোচিং ড্যাশবোৰ্ড',
    dashSub: 'ছাত্ৰ-ছাত্ৰী, উপস্থিতি, ফিছ, কোৰ্চ, পৰীক্ষা, কুইজ আৰু জাননীৰ সম্পূৰ্ণ তথ্য।',
    btnTakeAtt: 'উপস্থিতি লওক',
    btnBulkUpload: '.docx আপলোড',
    btnCollectFee: 'ফিছ সংগ্ৰহ',
    noticeBoard: 'জাননী ফলক',
    recentImports: 'শেহতীয়া ৱাৰ্ড (.docx) আপলোড',
    stuTitle: 'ছাত্ৰ-ছাত্ৰী আৰু বেচ মেনেজমেন্ট',
    attTitle: 'ছাত্ৰ-ছাত্ৰীৰ উপস্থিতি',
    feesTitle: 'ফিছ সংগ্ৰহ আৰু ৰছিদ',
    coursesTitle: 'কোৰ্চ মেনেজমেন্ট',
    examsTitle: 'পৰীক্ষা মেনেজমেন্ট',
    quizTitle: 'কুইজ মেনেজমেন্ট',
    bulkTitle: 'ৱাৰ্ড ডকুমেন্ট (.docx) বাল্ক আপলোড',
    foldersTitle: 'ফোল্ডাৰ আৰু মেটেৰিয়েল ভল্ট (কেৱল এডমিনৰ বাবে)',
    drmTitle: 'Anti-Piracy DRM ভিডিঅ’ প্লেয়াৰ'
  }
};

const state = {
  lang: 'en',
  currentTenant: 'zenith',
  currentUser: null,
  hardwareFingerprint: 'hw-pixel8-' + Math.random().toString(36).substring(2, 8),
  authToken: null,
  watermarkInterval: null,
  batches: [],
  students: [],
  courses: [],
  allTests: [],
  attendanceDraft: {},
  activeExam: { id: null, questions: [], currentIndex: 0, answers: {}, manageMode: false, timer: null, secondsLeft: 0 },
  activeQuiz: { id: null, questions: [], currentIndex: 0, answers: {}, manageMode: false },
  bulkPreview: null,
  collectInvoice: null,
  shareTargetTestId: null,
  activeFolderId: null,
  folders: []
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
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

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

async function api(url, options = {}) {
  const headers = {
    'x-tenant-slug': state.currentTenant,
    ...(options.headers || {})
  };
  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(url, { credentials: 'same-origin', ...options, headers });
  const data = await res.json().catch(() => ({ success: false, error: `HTTP ${res.status}` }));
  if (res.status === 401 && data.error === 'ADMIN_AUTH_REQUIRED') {
    showAdminLogin();
    throw new Error(data.message || 'Please log in as admin.');
  }
  if (!res.ok || data.success === false) {
    throw new Error(data.message || data.error || `Request failed (${res.status})`);
  }
  return data;
}

function showAdminLogin(errorMsg = '') {
  const overlay = document.getElementById('adminLoginOverlay');
  if (!overlay) return;
  overlay.classList.remove('hidden');
  const errBox = document.getElementById('loginErrorBox');
  if (errorMsg) {
    errBox.textContent = errorMsg;
    errBox.classList.remove('hidden');
  } else {
    errBox.classList.add('hidden');
  }
}

function hideAdminLogin(username) {
  document.getElementById('adminLoginOverlay')?.classList.add('hidden');
  const label = document.getElementById('currentAdminUserLabel');
  if (label && username) label.textContent = username;
}

function applyLanguage(lang) {
  const safeLang = I18N[lang] ? lang : 'en';
  state.lang = safeLang;
  try { localStorage.setItem('ade_lang', safeLang); } catch {}
  const dict = I18N[safeLang];
  document.documentElement.lang = safeLang === 'as' ? 'as' : 'en';
  if (dict.pageTitle) document.title = dict.pageTitle;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  const tenantSelect = document.getElementById('tenantSelect');
  const mainOpt = tenantSelect?.querySelector('option[value="zenith"]');
  if (mainOpt && dict.tenantMain) mainOpt.textContent = dict.tenantMain;
  const tenantDisplay = document.getElementById('tenantNameDisplay');
  if (tenantDisplay && state.currentTenant === 'zenith' && dict.tenantMain) {
    tenantDisplay.textContent = dict.tenantMain;
  }
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-lang') === safeLang);
  });
}

function switchTab(tabId) {
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.toggle('active', t.getAttribute('data-tab') === tabId));
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === tabId));
  document.getElementById('sidebar').classList.remove('open');

  if (tabId === 'dashboard-tab') loadDashboard();
  if (tabId === 'students-tab') loadStudentsAndBatches();
  if (tabId === 'attendance-tab') loadAttendanceModule();
  if (tabId === 'fees-tab') loadFeesModule();
  if (tabId === 'courses-tab') loadCoursesModule();
  if (tabId === 'exams-tab') loadTestsModule('EXAM');
  if (tabId === 'quiz-tab') loadTestsModule('QUIZ');
  if (tabId === 'bulk-tab') loadBulkUploadModule();
  if (tabId === 'folders-tab') loadFoldersModule();
  if (tabId === 'drm-tab') initializeDrmPlayer();
}

function fillSelectOptions(selectEl, items, placeholder, valueKey = 'id', labelFn = item => item.name) {
  if (!selectEl) return;
  const prev = selectEl.value;
  let html = placeholder !== null ? `<option value="">${esc(placeholder)}</option>` : '';
  html += items.map(item => `<option value="${esc(item[valueKey])}">${esc(labelFn(item))}</option>`).join('');
  selectEl.innerHTML = html;
  if (prev && items.some(i => String(i[valueKey]) === String(prev))) {
    selectEl.value = prev;
  }
}

// ---------------------------------------------------------------------------
// Initialization
// ---------------------------------------------------------------------------
async function initApp() {
  document.getElementById('attDateInput').value = todayStr();
  document.getElementById('invDueDate').value = new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0];

  bindGlobalEvents();

  let savedLang = 'en';
  try { savedLang = localStorage.getItem('ade_lang') || 'en'; } catch {}
  applyLanguage(savedLang);

  // Check admin authentication first so dashboard never fires unauthenticated API calls
  try {
    const res = await fetch('/api/v1/admin/me', { credentials: 'same-origin' });
    const me = await res.json();
    if (!me.authenticated) {
      showAdminLogin();
      return;
    }
    hideAdminLogin(me.username);
    await reloadAllForTenant();
  } catch {
    showAdminLogin('Could not verify login status. Please try again.');
  }
}

async function reloadAllForTenant() {
  try {
    await loadTenantsAndUsers();
    await authenticateActiveUser();
    await Promise.all([
      loadBatchesCache(),
      loadStudentsCache(),
      loadAllTestsCache()
    ]);
    populateSharedDropdowns();
    await loadDashboard();
  } catch (err) {
    showToast(`Failed to load institute data: ${err.message}`, 'error');
  }
}

function bindGlobalEvents() {
  // Admin Login / Logout / Change Password
  document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errBox = document.getElementById('loginErrorBox');
    errBox.classList.add('hidden');
    try {
      const res = await fetch('/api/v1/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        errBox.textContent = data.error || 'Invalid username or password';
        errBox.classList.remove('hidden');
        return;
      }
      document.getElementById('loginPassword').value = '';
      hideAdminLogin(data.username);
      showToast('Logged in successfully!', 'success');
      await reloadAllForTenant();
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    }
  });

  document.getElementById('adminLogoutBtn').addEventListener('click', async () => {
    try {
      await fetch('/api/v1/admin/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {}
    showAdminLogin();
    showToast('Logged out', 'info');
  });

  const openPwdModal = () => {
    document.getElementById('changePwdErrorBox').classList.add('hidden');
    document.getElementById('changePasswordForm').reset();
    document.getElementById('changePasswordModal').classList.remove('hidden');
  };
  const closePwdModal = () => {
    document.getElementById('changePasswordModal').classList.add('hidden');
  };
  document.getElementById('openChangePwdBtn').addEventListener('click', openPwdModal);
  document.getElementById('copyStudentPortalBtn')?.addEventListener('click', async () => {
    const portalUrl = `${window.location.origin}/student`;
    try {
      await navigator.clipboard.writeText(portalUrl);
      showToast(`Student Portal link copied: ${portalUrl}`, 'success');
    } catch {
      window.prompt('Copy this Student Portal link to share with students:', portalUrl);
    }
  });
  document.getElementById('closeChangePwdBtn').addEventListener('click', closePwdModal);
  document.getElementById('cancelChangePwdBtn').addEventListener('click', closePwdModal);

  document.getElementById('changePasswordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = document.getElementById('curPwdInput').value;
    const newPassword = document.getElementById('newPwdInput').value;
    const confirmPassword = document.getElementById('confirmPwdInput').value;
    const errBox = document.getElementById('changePwdErrorBox');
    errBox.classList.add('hidden');

    if (newPassword !== confirmPassword) {
      errBox.textContent = 'New passwords do not match.';
      errBox.classList.remove('hidden');
      return;
    }

    try {
      await api('/api/v1/admin/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword }
      });
      closePwdModal();
      showToast('Admin password updated successfully! 🔒', 'success');
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    }
  });

  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.getAttribute('data-tab')));
  });

  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-goto')));
  });

  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => applyLanguage(btn.getAttribute('data-lang')));
  });

  document.querySelectorAll('.pill-tabs').forEach(group => {
    group.querySelectorAll('.pill-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        group.querySelectorAll('.pill-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const target = btn.getAttribute('data-pill');
        group.querySelectorAll('.pill-tab').forEach(b => {
          const panel = document.getElementById(b.getAttribute('data-pill'));
          if (panel) panel.classList.toggle('hidden', b.getAttribute('data-pill') !== target);
        });
      });
    });
  });

  document.getElementById('tenantSelect').addEventListener('change', async (e) => {
    state.currentTenant = e.target.value;
    state.currentUser = null;
    document.getElementById('tenantNameDisplay').textContent = e.target.options[e.target.selectedIndex].text;
    await reloadAllForTenant();
    const activeTab = document.querySelector('.nav-tab.active')?.getAttribute('data-tab');
    if (activeTab && activeTab !== 'dashboard-tab') switchTab(activeTab);
    showToast(`Switched to ${e.target.options[e.target.selectedIndex].text}`, 'success');
  });

  document.getElementById('userSelect').addEventListener('change', async () => {
    await authenticateActiveUser();
  });

  // Admin-only Folders & Material Vault events
  document.getElementById('createFolderForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await api('/api/v1/folders', {
        method: 'POST',
        body: {
          name: document.getElementById('folderNameInput').value.trim(),
          folderType: document.getElementById('folderTypeSelect').value,
          color: document.getElementById('folderColorSelect').value,
          description: document.getElementById('folderDescInput').value.trim()
        }
      });
      e.target.reset();
      state.activeFolderId = data.folder.id;
      showToast('Folder created!', 'success');
      await loadFoldersModule();
    } catch (err) { showToast(err.message, 'error'); }
  });

  document.getElementById('folderFilterType')?.addEventListener('change', loadFoldersModule);

  document.getElementById('deleteActiveFolderBtn')?.addEventListener('click', async () => {
    if (!state.activeFolderId) return;
    if (!confirm('Delete this folder? (Your quizzes, exams & courses will be kept safely outside the folder.)')) return;
    try {
      await api(`/api/v1/folders/${encodeURIComponent(state.activeFolderId)}`, { method: 'DELETE' });
      state.activeFolderId = null;
      showToast('Folder deleted (items kept safely).', 'info');
      await loadFoldersModule();
    } catch (err) { showToast(err.message, 'error'); }
  });

  document.getElementById('assignFolderItemForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeFolderId) return;
    const raw = document.getElementById('assignItemSelect').value;
    if (!raw) return;
    const [itemType, itemId] = raw.split('::');
    try {
      await api(`/api/v1/folders/${encodeURIComponent(state.activeFolderId)}/assign`, {
        method: 'POST',
        body: { itemType, itemId }
      });
      showToast('Added to folder!', 'success');
      await loadFoldersModule();
    } catch (err) { showToast(err.message, 'error'); }
  });

  document.getElementById('addFolderMaterialForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeFolderId) return;
    try {
      await api(`/api/v1/folders/${encodeURIComponent(state.activeFolderId)}/materials`, {
        method: 'POST',
        body: {
          title: document.getElementById('matTitleInput').value.trim(),
          itemType: document.getElementById('matTypeSelect').value,
          content: document.getElementById('matContentInput').value.trim()
        }
      });
      e.target.reset();
      showToast('Material saved to folder!', 'success');
      await loadFoldersModule();
    } catch (err) { showToast(err.message, 'error'); }
  });

  // Notice form
  document.getElementById('noticeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/v1/notices', {
        method: 'POST',
        body: {
          title: document.getElementById('noticeTitle').value.trim(),
          body: document.getElementById('noticeBody').value.trim(),
          priority: document.getElementById('noticePriority').value,
          batchId: document.getElementById('noticeBatch').value || null
        }
      });
      e.target.reset();
      showToast('Notice posted!', 'success');
      await loadDashboard();
    } catch (err) { showToast(err.message, 'error'); }
  });

  // Add Student
  document.getElementById('addStudentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/v1/students', {
        method: 'POST',
        body: {
          fullName: document.getElementById('stuName').value.trim(),
          phoneNumber: document.getElementById('stuPhone').value.trim(),
          email: document.getElementById('stuEmail').value.trim(),
          batchId: document.getElementById('stuBatch').value || null,
          rollNumber: document.getElementById('stuRoll').value.trim(),
          guardianPhone: document.getElementById('stuGuardian').value.trim()
        }
      });
      e.target.reset();
      showToast('Student added successfully!', 'success');
      await Promise.all([loadStudentsCache(), loadBatchesCache(), loadTenantsAndUsers()]);
      populateSharedDropdowns();
      renderStudentsTable();
      renderBatchesList();
    } catch (err) { showToast(err.message, 'error'); }
  });

  document.getElementById('studentSearch').addEventListener('input', renderStudentsTable);

  // Add Batch
  document.getElementById('addBatchForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/v1/batches', {
        method: 'POST',
        body: {
          name: document.getElementById('batchName').value.trim(),
          subject: document.getElementById('batchSubject').value.trim(),
          academicYear: document.getElementById('batchYear').value.trim(),
          startDate: document.getElementById('batchStart').value || todayStr(),
          endDate: document.getElementById('batchEnd').value || '2027-03-31'
        }
      });
      e.target.reset();
      showToast('Batch created!', 'success');
      await loadBatchesCache();
      populateSharedDropdowns();
      renderBatchesList();
    } catch (err) { showToast(err.message, 'error'); }
  });

  // Attendance
  document.getElementById('attBatchSelect').addEventListener('change', loadAttendanceSheet);
  document.getElementById('attDateInput').addEventListener('change', loadAttendanceSheet);
  document.getElementById('markAllPresentBtn').addEventListener('click', () => {
    Object.keys(state.attendanceDraft).forEach(id => { state.attendanceDraft[id] = 'PRESENT'; });
    renderAttendanceSheetRows();
  });
  document.getElementById('saveAttendanceBtn').addEventListener('click', saveAttendanceBulk);

  // Fees
  document.getElementById('createInvoiceForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/v1/invoices', {
        method: 'POST',
        body: {
          studentId: document.getElementById('invStudentSelect').value,
          totalAmount: parseFloat(document.getElementById('invAmountInput').value),
          dueDate: document.getElementById('invDueDate').value
        }
      });
      document.getElementById('invAmountInput').value = '';
      showToast('Invoice generated!', 'success');
      await loadFeesModule();
    } catch (err) { showToast(err.message, 'error'); }
  });

  document.getElementById('invoiceStatusFilter').addEventListener('change', loadFeesModule);
  document.getElementById('closeCollectModalBtn').addEventListener('click', closeCollectModal);
  document.getElementById('cancelCollectModalBtn').addEventListener('click', closeCollectModal);
  document.getElementById('collectFeeForm').addEventListener('submit', submitCollectFee);
  document.getElementById('closeReceiptModalBtn').addEventListener('click', () => {
    document.getElementById('receiptModal').classList.add('hidden');
  });

  // Courses
  document.getElementById('addCourseForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/v1/courses', {
        method: 'POST',
        body: {
          title: document.getElementById('courseTitle').value.trim(),
          category: document.getElementById('courseCategory').value.trim() || 'General',
          instructor: document.getElementById('courseInstructor').value.trim(),
          price: parseFloat(document.getElementById('coursePrice').value) || 0,
          description: document.getElementById('courseDesc').value.trim()
        }
      });
      e.target.reset();
      showToast('Course created!', 'success');
      await loadCoursesModule();
    } catch (err) { showToast(err.message, 'error'); }
  });

  // Exams
  document.getElementById('createExamForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await api('/api/v1/tests', {
        method: 'POST',
        body: {
          title: document.getElementById('examTitleInput').value.trim(),
          batchId: document.getElementById('examBatchSelect').value || null,
          kind: 'EXAM',
          durationMinutes: parseInt(document.getElementById('examDurationInput').value, 10) || 45,
          positiveMarks: parseFloat(document.getElementById('examPosInput').value) || 4,
          negativeMarks: parseFloat(document.getElementById('examNegInput').value) || 0
        }
      });
      e.target.reset();
      state.activeExam.id = data.test.id;
      showToast('Exam created!', 'success');
      await loadTestsModule('EXAM');
    } catch (err) { showToast(err.message, 'error'); }
  });

  document.getElementById('examToggleManageBtn').addEventListener('click', () => {
    state.activeExam.manageMode = !state.activeExam.manageMode;
    renderTestWorkspace('EXAM');
  });

  document.getElementById('examShareLinkBtn').addEventListener('click', () => {
    if (!state.activeExam.id) return showToast('Select an exam first', 'error');
    openShareModal(state.activeExam.id);
  });

  document.getElementById('addExamQuestionForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeExam.id) return showToast('Select an exam first', 'error');
    try {
      await api(`/api/v1/tests/${state.activeExam.id}/questions`, {
        method: 'POST',
        body: {
          questionText: document.getElementById('eqText').value.trim(),
          options: [
            { id: 'A', text: document.getElementById('eqA').value.trim() },
            { id: 'B', text: document.getElementById('eqB').value.trim() },
            { id: 'C', text: document.getElementById('eqC').value.trim() },
            { id: 'D', text: document.getElementById('eqD').value.trim() }
          ],
          correctAnswer: document.getElementById('eqAns').value,
          marks: parseFloat(document.getElementById('eqMarks').value) || 4,
          negativeMarks: parseFloat(document.getElementById('eqNeg').value) || 0,
          solutionText: document.getElementById('eqSol').value.trim()
        }
      });
      e.target.reset();
      showToast('Question added to exam!', 'success');
      await selectTest('EXAM', state.activeExam.id);
    } catch (err) { showToast(err.message, 'error'); }
  });

  // Quizzes
  document.getElementById('createQuizForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await api('/api/v1/tests', {
        method: 'POST',
        body: {
          title: document.getElementById('quizTitleInput').value.trim(),
          batchId: document.getElementById('quizBatchSelect').value || null,
          kind: 'QUIZ',
          durationMinutes: parseInt(document.getElementById('quizDurationInput').value, 10) || 10,
          positiveMarks: parseFloat(document.getElementById('quizPosInput').value) || 2,
          negativeMarks: 0
        }
      });
      e.target.reset();
      state.activeQuiz.id = data.test.id;
      showToast('Quiz created!', 'success');
      await loadTestsModule('QUIZ');
    } catch (err) { showToast(err.message, 'error'); }
  });

  document.getElementById('quizToggleManageBtn').addEventListener('click', () => {
    state.activeQuiz.manageMode = !state.activeQuiz.manageMode;
    renderTestWorkspace('QUIZ');
  });

  document.getElementById('quizShareLinkBtn').addEventListener('click', () => {
    if (!state.activeQuiz.id) return showToast('Select a quiz first', 'error');
    openShareModal(state.activeQuiz.id);
  });

  // Share link modal actions
  document.getElementById('closeShareModalBtn').addEventListener('click', () => {
    document.getElementById('shareLinkModal').classList.add('hidden');
    state.shareTargetTestId = null;
  });

  document.getElementById('copyShareUrlBtn').addEventListener('click', async () => {
    const input = document.getElementById('shareUrlInput');
    try {
      await navigator.clipboard.writeText(input.value);
      showToast('Share link copied! 📋', 'success');
    } catch {
      input.select();
      document.execCommand('copy');
      showToast('Share link copied!', 'success');
    }
  });

  document.getElementById('regenerateShareBtn').addEventListener('click', async () => {
    if (!state.shareTargetTestId) return;
    if (!confirm('Generate a new link? The previous link will stop working.')) return;
    await syncShareSettings({ regenerate: true });
    showToast('New share link generated!', 'success');
  });

  document.getElementById('shareEnabledToggle').addEventListener('change', async (e) => {
    await syncShareSettings({ isEnabled: e.target.checked });
    showToast(e.target.checked ? 'Link is now ACTIVE' : 'Link CLOSED for submissions', 'info');
  });

  document.getElementById('shareRetakeToggle').addEventListener('change', async (e) => {
    await syncShareSettings({ allowRetake: e.target.checked });
    showToast(e.target.checked ? 'Retakes allowed' : 'Limited to 1 attempt per phone', 'info');
  });

  document.getElementById('addQuizQuestionForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeQuiz.id) return showToast('Select a quiz first', 'error');
    try {
      await api(`/api/v1/tests/${state.activeQuiz.id}/questions`, {
        method: 'POST',
        body: {
          questionText: document.getElementById('qqText').value.trim(),
          options: [
            { id: 'A', text: document.getElementById('qqA').value.trim() },
            { id: 'B', text: document.getElementById('qqB').value.trim() },
            { id: 'C', text: document.getElementById('qqC').value.trim() },
            { id: 'D', text: document.getElementById('qqD').value.trim() }
          ],
          correctAnswer: document.getElementById('qqAns').value,
          marks: parseFloat(document.getElementById('qqMarks').value) || 2,
          negativeMarks: 0,
          solutionText: document.getElementById('qqSol').value.trim()
        }
      });
      e.target.reset();
      showToast('Question added to quiz!', 'success');
      await selectTest('QUIZ', state.activeQuiz.id);
    } catch (err) { showToast(err.message, 'error'); }
  });

  // Bulk Word (.docx) Upload
  const dropzone = document.getElementById('docxDropzone');
  const fileInput = document.getElementById('docxFileInput');
  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files[0]) handleBulkFileSelected(e.dataTransfer.files[0]);
  });
  fileInput.addEventListener('change', (e) => {
    if (e.target.files[0]) handleBulkFileSelected(e.target.files[0]);
  });

  document.getElementById('bulkTypeSelect').addEventListener('change', () => {
    updateBulkTargetDropdown();
    clearBulkPreview();
  });
  document.getElementById('clearBulkPreviewBtn').addEventListener('click', clearBulkPreview);
  document.getElementById('commitBulkUploadBtn').addEventListener('click', commitBulkUpload);

  // DRM
  document.getElementById('simulatePiracyLoginBtn').addEventListener('click', simulateSecondDeviceLogin);
  document.getElementById('reloginBtn').addEventListener('click', async () => {
    await authenticateActiveUser();
    await initializeDrmPlayer();
  });
  document.getElementById('refreshTokenBtn').addEventListener('click', initializeDrmPlayer);
}

// ---------------------------------------------------------------------------
// Auth & Shared Caches
// ---------------------------------------------------------------------------
async function loadTenantsAndUsers() {
  const data = await api(`/api/v1/demo/users?tenant=${state.currentTenant}`);
  const userSelect = document.getElementById('userSelect');
  userSelect.innerHTML = '';
  data.users.forEach(u => {
    const opt = document.createElement('option');
    opt.value = u.phone_number;
    opt.textContent = `${u.full_name} (${u.role})`;
    if (u.role === 'STUDENT' && !state.currentUser) opt.selected = true;
    userSelect.appendChild(opt);
  });
}

async function authenticateActiveUser() {
  const selectedPhone = document.getElementById('userSelect').value;
  if (!selectedPhone) return;
  try {
    const data = await api('/api/v1/auth/device-login', {
      method: 'POST',
      body: {
        phoneNumber: selectedPhone,
        hardwareId: state.hardwareFingerprint,
        deviceModel: 'Web Browser Client',
        osVersion: 'Desktop/Mobile'
      }
    });
    state.authToken = data.token;
    state.currentUser = data.user;
    document.getElementById('deviceStatusPill').textContent = `📱 ${data.user.role} · Active`;
    document.getElementById('lockoutOverlay').classList.add('hidden');
  } catch (err) {
    logTelemetry(`Auth error: ${err.message}`);
  }
}

async function loadBatchesCache() {
  const data = await api('/api/v1/batches');
  state.batches = data.batches || [];
}

async function loadStudentsCache() {
  const data = await api('/api/v1/students');
  state.students = data.students || [];
}

async function loadAllTestsCache() {
  const data = await api('/api/v1/tests');
  state.allTests = data.tests || [];
}

function populateSharedDropdowns() {
  fillSelectOptions(document.getElementById('noticeBatch'), state.batches, 'All Batches');
  fillSelectOptions(document.getElementById('stuBatch'), state.batches, 'No Batch (Optional)');
  fillSelectOptions(document.getElementById('attBatchSelect'), state.batches, state.batches.length ? null : 'No batches');
  fillSelectOptions(document.getElementById('examBatchSelect'), state.batches, 'All Batches');
  fillSelectOptions(document.getElementById('quizBatchSelect'), state.batches, 'All Batches');
  fillSelectOptions(document.getElementById('invStudentSelect'), state.students, null, 'id', s => `${s.full_name} (${s.phone_number})`);
  updateBulkTargetDropdown();
}

// ---------------------------------------------------------------------------
// 1. Dashboard
// ---------------------------------------------------------------------------
async function loadDashboard() {
  try {
    const data = await api('/api/v1/dashboard/summary');
    const s = data.summary;
    const attPct = s.todayAttendance.marked > 0
      ? Math.round((s.todayAttendance.present / s.todayAttendance.marked) * 100) + '%'
      : '—';

    document.getElementById('dashboardKpis').innerHTML = `
      <div class="kpi-card primary">
        <div class="kpi-label">Total Students <span>👨‍🎓</span></div>
        <div class="kpi-value">${s.studentsCount}</div>
        <div class="kpi-note">${s.batchesCount} active batch(es)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Today's Attendance <span>✅</span></div>
        <div class="kpi-value">${attPct}</div>
        <div class="kpi-note">${s.todayAttendance.present}/${s.todayAttendance.marked} marked present</div>
      </div>
      <div class="kpi-card success">
        <div class="kpi-label">Fees Collected <span>💰</span></div>
        <div class="kpi-value">${fmtMoney(s.fees.totalCollected)}</div>
        <div class="kpi-note">${s.fees.paidCount} paid invoice(s)</div>
      </div>
      <div class="kpi-card danger">
        <div class="kpi-label">Fees Pending <span>⏳</span></div>
        <div class="kpi-value">${fmtMoney(s.fees.totalPending)}</div>
        <div class="kpi-note">${s.fees.pendingCount} pending/overdue</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Courses &amp; Tests <span>📚</span></div>
        <div class="kpi-value">${s.coursesCount} / ${s.examsCount + s.quizzesCount}</div>
        <div class="kpi-note">${s.examsCount} exam(s), ${s.quizzesCount} quiz(zes), ${s.questionsCount} Qs</div>
      </div>
    `;

    // Notices
    const noticesEl = document.getElementById('noticesList');
    if (!s.notices.length) {
      noticesEl.innerHTML = '<div class="empty-state">No notices yet. Post an announcement above!</div>';
    } else {
      noticesEl.innerHTML = s.notices.map(n => `
        <div class="notice-item ${esc(n.priority)}">
          <div>
            <div style="font-weight:700; font-size:0.9rem;">${esc(n.title)} <span class="badge badge-neutral">${esc(n.priority)}</span></div>
            <div style="font-size:0.82rem; color:#475569; margin-top:0.2rem;">${esc(n.body)}</div>
            <div style="font-size:0.72rem; color:#94a3b8; margin-top:0.25rem;">${esc(n.batch_name || 'All Batches')}</div>
          </div>
          <button class="btn btn-outline btn-sm" onclick="removeNotice('${esc(n.id)}')">✕</button>
        </div>
      `).join('');
    }

    // Recent Imports
    const impEl = document.getElementById('dashboardImportsList');
    if (!s.recentImports.length) {
      impEl.innerHTML = '<div class="empty-state">No Word (.docx) imports yet.</div>';
    } else {
      impEl.innerHTML = s.recentImports.map(log => `
        <div class="inv-row">
          <div>
            <strong>${esc(log.file_name)}</strong>
            <div style="font-size:0.74rem; color:#64748b;">${esc(log.import_type)} · ${esc((log.created_at || '').slice(0, 10))}</div>
          </div>
          <span class="badge badge-success">+${log.imported_count} imported</span>
        </div>
      `).join('');
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

window.removeNotice = async (id) => {
  try {
    await api(`/api/v1/notices/${id}`, { method: 'DELETE' });
    showToast('Notice removed', 'success');
    loadDashboard();
  } catch (err) { showToast(err.message, 'error'); }
};

// ---------------------------------------------------------------------------
// 2. Students & Batches
// ---------------------------------------------------------------------------
async function loadStudentsAndBatches() {
  await Promise.all([loadStudentsCache(), loadBatchesCache()]);
  populateSharedDropdowns();
  renderStudentsTable();
  renderBatchesList();
}

function renderStudentsTable() {
  const q = (document.getElementById('studentSearch').value || '').toLowerCase().trim();
  const tbody = document.getElementById('studentsTableBody');
  const filtered = state.students.filter(s =>
    s.full_name.toLowerCase().includes(q) || s.phone_number.toLowerCase().includes(q)
  );

  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No students found.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(s => `
    <tr>
      <td>
        <strong>${esc(s.full_name)}</strong>
        <div style="font-size:0.74rem; color:#64748b;">${esc(s.email || '—')}</div>
      </td>
      <td>${esc(s.phone_number)}</td>
      <td>${s.batches.length ? s.batches.map(b => `<span class="badge badge-info">${esc(b.name)}</span>`).join(' ') : '<span class="badge badge-neutral">Unassigned</span>'}</td>
      <td>${s.due_fee > 0 ? `<span class="badge badge-danger">${fmtMoney(s.due_fee)}</span>` : '<span class="badge badge-success">Clear</span>'}</td>
      <td><button class="btn btn-outline btn-sm" onclick="removeStudent('${esc(s.id)}')">Remove</button></td>
    </tr>
  `).join('');
}

window.removeStudent = async (id) => {
  if (!confirm('Remove this student from the institute?')) return;
  try {
    await api(`/api/v1/students/${id}`, { method: 'DELETE' });
    showToast('Student removed', 'success');
    await loadStudentsAndBatches();
  } catch (err) { showToast(err.message, 'error'); }
};

function renderBatchesList() {
  const container = document.getElementById('batchesContainer');
  if (!state.batches.length) {
    container.innerHTML = '<div class="card empty-state">No batches yet. Create your first batch above!</div>';
    return;
  }

  container.innerHTML = state.batches.map(b => {
    const stuOptions = state.students.map(s => `<option value="${esc(s.id)}">${esc(s.full_name)} (${esc(s.phone_number)})</option>`).join('');
    const rosterHtml = b.roster.length
      ? b.roster.map(r => `<div class="inv-row"><span><strong>${esc(r.roll_number || '—')}</strong> · ${esc(r.full_name)}</span><span class="badge badge-neutral">${esc(r.phone_number)}</span></div>`).join('')
      : '<div style="font-size:0.82rem; color:#64748b;">No students enrolled in this batch yet.</div>';

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${esc(b.name)}</h3>
            <p class="card-subtitle">${esc(b.subject)} · Year: ${esc(b.academic_year)} · ${b.roster.length} student(s)</p>
          </div>
          <button class="btn btn-outline btn-sm" onclick="removeBatch('${esc(b.id)}')">Delete</button>
        </div>
        <div style="display:flex; gap:0.5rem; margin-bottom:0.85rem; flex-wrap:wrap;">
          <select id="enroll-sel-${esc(b.id)}" style="max-width:260px;">${stuOptions}</select>
          <input id="enroll-roll-${esc(b.id)}" class="input-field" style="max-width:150px;" placeholder="Roll No (optional)">
          <button class="btn btn-primary btn-sm" onclick="enrollInBatch('${esc(b.id)}')">+ Enroll</button>
        </div>
        <div style="background:#f8fafc; padding:0.75rem; border-radius:8px;">${rosterHtml}</div>
      </div>
    `;
  }).join('');
}

window.enrollInBatch = async (batchId) => {
  const userId = document.getElementById(`enroll-sel-${batchId}`)?.value;
  const rollNumber = document.getElementById(`enroll-roll-${batchId}`)?.value.trim();
  if (!userId) return showToast('Select a student first', 'error');
  try {
    await api(`/api/v1/batches/${batchId}/enroll`, {
      method: 'POST',
      body: { userId, rollNumber }
    });
    showToast('Student enrolled in batch!', 'success');
    await loadStudentsAndBatches();
  } catch (err) { showToast(err.message, 'error'); }
};

window.removeBatch = async (batchId) => {
  if (!confirm('Delete this batch?')) return;
  try {
    await api(`/api/v1/batches/${batchId}`, { method: 'DELETE' });
    showToast('Batch deleted', 'success');
    await loadStudentsAndBatches();
  } catch (err) { showToast(err.message, 'error'); }
};

// ---------------------------------------------------------------------------
// 3. Attendance
// ---------------------------------------------------------------------------
async function loadAttendanceModule() {
  await loadBatchesCache();
  populateSharedDropdowns();
  await loadAttendanceSheet();
  await loadAttendanceSummary();
}

async function loadAttendanceSheet() {
  const batchId = document.getElementById('attBatchSelect').value;
  const date = document.getElementById('attDateInput').value || todayStr();
  const tbody = document.getElementById('attendanceSheetBody');
  if (!batchId) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-state">Create a batch and enroll students first.</td></tr>';
    return;
  }
  try {
    const data = await api(`/api/v1/attendance/sheet?batchId=${encodeURIComponent(batchId)}&date=${encodeURIComponent(date)}`);
    state.attendanceRows = data.sheet || [];
    state.attendanceDraft = {};
    state.attendanceRows.forEach(r => {
      state.attendanceDraft[r.user_id] = r.status || 'PRESENT';
    });
    renderAttendanceSheetRows();
  } catch (err) { showToast(err.message, 'error'); }
}

function renderAttendanceSheetRows() {
  const tbody = document.getElementById('attendanceSheetBody');
  const rows = state.attendanceRows || [];
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-state">No students enrolled in this batch yet.</td></tr>';
    return;
  }
  tbody.innerHTML = rows.map(r => {
    const cur = state.attendanceDraft[r.user_id] || 'PRESENT';
    const statuses = [
      { code: 'PRESENT', label: 'P' },
      { code: 'ABSENT', label: 'A' },
      { code: 'LATE', label: 'L' },
      { code: 'EXCUSED', label: 'E' }
    ];
    return `
      <tr>
        <td>${esc(r.roll_number || '—')}</td>
        <td><strong>${esc(r.full_name)}</strong></td>
        <td>${esc(r.phone_number)}</td>
        <td>
          <div class="att-toggle-group">
            ${statuses.map(st => `<button type="button" class="att-btn ${cur === st.code ? 'active-' + st.code : ''}" onclick="setAttStatus('${esc(r.user_id)}', '${st.code}')">${st.label}</button>`).join('')}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

window.setAttStatus = (studentId, status) => {
  state.attendanceDraft[studentId] = status;
  renderAttendanceSheetRows();
};

async function saveAttendanceBulk() {
  const batchId = document.getElementById('attBatchSelect').value;
  const date = document.getElementById('attDateInput').value || todayStr();
  const entries = Object.entries(state.attendanceDraft).map(([studentId, status]) => ({ studentId, status }));
  if (!batchId || !entries.length) return showToast('Nothing to save', 'error');
  try {
    const res = await api('/api/v1/attendance/bulk', {
      method: 'POST',
      body: { batchId, date, entries }
    });
    showToast(`Saved attendance for ${res.count} student(s)!`, 'success');
    await loadAttendanceSummary();
  } catch (err) { showToast(err.message, 'error'); }
}

async function loadAttendanceSummary() {
  const batchId = document.getElementById('attBatchSelect').value;
  const qs = batchId ? `?batchId=${encodeURIComponent(batchId)}` : '';
  const data = await api(`/api/v1/attendance/summary${qs}`);
  const tbody = document.getElementById('attendanceSummaryBody');
  if (!data.summary.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No attendance records yet.</td></tr>';
    return;
  }
  tbody.innerHTML = data.summary.map(row => {
    const cls = row.attendance_pct < 60 ? 'low' : row.attendance_pct < 80 ? 'mid' : '';
    return `
      <tr>
        <td><strong>${esc(row.full_name)}</strong></td>
        <td>${row.total_classes}</td>
        <td><span class="badge badge-success">${row.present_count}</span></td>
        <td><span class="badge badge-danger">${row.absent_count}</span></td>
        <td><span class="badge badge-warning">${row.late_count}</span></td>
        <td style="min-width:140px;">
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <div class="progress-bar"><div class="progress-fill ${cls}" style="width:${row.attendance_pct}%"></div></div>
            <strong style="font-size:0.78rem;">${row.attendance_pct}%</strong>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// ---------------------------------------------------------------------------
// 4. Fees Collection
// ---------------------------------------------------------------------------
async function loadFeesModule() {
  await loadStudentsCache();
  populateSharedDropdowns();
  const statusFilter = document.getElementById('invoiceStatusFilter').value;

  const [sumData, invData, txData] = await Promise.all([
    api('/api/v1/billing/summary'),
    api(`/api/v1/invoices?tenant=${encodeURIComponent(state.currentTenant)}&status=${encodeURIComponent(statusFilter)}`),
    api('/api/v1/billing/transactions')
  ]);

  const f = sumData.summary;
  document.getElementById('feeSummaryKpis').innerHTML = `
    <div class="kpi-card primary"><div class="kpi-label">Total Billed</div><div class="kpi-value">${fmtMoney(f.totalBilled)}</div></div>
    <div class="kpi-card success"><div class="kpi-label">Total Collected</div><div class="kpi-value">${fmtMoney(f.totalCollected)}</div><div class="kpi-note">${f.paidCount} fully paid</div></div>
    <div class="kpi-card danger"><div class="kpi-label">Total Pending</div><div class="kpi-value">${fmtMoney(f.totalPending)}</div><div class="kpi-note">${f.pendingCount} pending/overdue</div></div>
  `;

  state.invoices = invData.invoices || [];
  const tbody = document.getElementById('invoicesTableBody');
  if (!state.invoices.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No invoices found.</td></tr>';
  } else {
    tbody.innerHTML = state.invoices.map(inv => {
      const bal = Math.max(0, inv.total_amount - inv.paid_amount);
      const badgeCls = inv.status === 'PAID' ? 'badge-success' : inv.status === 'PARTIALLY_PAID' ? 'badge-warning' : 'badge-danger';
      return `
        <tr>
          <td><strong>${esc(inv.invoice_number)}</strong></td>
          <td>${esc(inv.student_name)}<div style="font-size:0.72rem; color:#64748b;">${esc(inv.student_phone)}</div></td>
          <td>${fmtMoney(inv.total_amount)}</td>
          <td style="color:#166534; font-weight:600;">${fmtMoney(inv.paid_amount)}</td>
          <td style="color:${bal > 0 ? '#991b1b' : '#166534'}; font-weight:700;">${fmtMoney(bal)}</td>
          <td>${esc(inv.due_date)}</td>
          <td><span class="badge ${badgeCls}">${esc(inv.status)}</span></td>
          <td>
            ${bal > 0 ? `<button class="btn btn-success btn-sm" onclick="openCollectModal('${esc(inv.id)}')">Collect</button>` : '<span class="badge badge-success">Paid ✓</span>'}
          </td>
        </tr>
      `;
    }).join('');
  }

  const txBody = document.getElementById('transactionsTableBody');
  const txs = txData.transactions || [];
  if (!txs.length) {
    txBody.innerHTML = '<tr><td colspan="6" class="empty-state">No payment transactions yet.</td></tr>';
  } else {
    txBody.innerHTML = txs.map(tr => `
      <tr>
        <td>${esc((tr.created_at || '').slice(0, 16))}</td>
        <td>${esc(tr.invoice_number)}</td>
        <td>${esc(tr.student_name)}</td>
        <td><span class="badge badge-info">${esc(tr.payment_mode || tr.payment_provider)}</span></td>
        <td style="font-weight:700; color:#166534;">${fmtMoney(tr.amount)}</td>
        <td style="font-family:monospace; font-size:0.74rem;">${esc(tr.gateway_ref_id)}</td>
      </tr>
    `).join('');
  }
}

window.openCollectModal = (invoiceId) => {
  const inv = (state.invoices || []).find(i => i.id === invoiceId);
  if (!inv) return;
  const bal = Math.max(0, inv.total_amount - inv.paid_amount);
  state.collectInvoice = inv;
  document.getElementById('collectFeeInfo').innerHTML = `
    <strong>${esc(inv.invoice_number)}</strong> · ${esc(inv.student_name)}<br>
    Total: ${fmtMoney(inv.total_amount)} | Paid: ${fmtMoney(inv.paid_amount)} | Balance Due: <strong style="color:#991b1b;">${fmtMoney(bal)}</strong>
  `;
  document.getElementById('collectAmountInput').value = bal;
  document.getElementById('collectNotesInput').value = '';
  document.getElementById('collectFeeModal').classList.remove('hidden');
};

function closeCollectModal() {
  document.getElementById('collectFeeModal').classList.add('hidden');
  state.collectInvoice = null;
}

async function submitCollectFee(e) {
  e.preventDefault();
  if (!state.collectInvoice) return;
  const amount = parseFloat(document.getElementById('collectAmountInput').value);
  const mode = document.getElementById('collectModeSelect').value;
  const notes = document.getElementById('collectNotesInput').value.trim();

  try {
    let result;
    if (mode === 'ONLINE_SIM') {
      result = await api('/api/v1/billing/pay', {
        method: 'POST',
        body: { invoiceId: state.collectInvoice.id, amount, provider: 'RAZORPAY' }
      });
    } else {
      result = await api('/api/v1/billing/manual-pay', {
        method: 'POST',
        body: { invoiceId: state.collectInvoice.id, amount, paymentMode: mode, notes }
      });
    }

    const inv = state.collectInvoice;
    closeCollectModal();
    showToast(`Collected ${fmtMoney(amount)} successfully!`, 'success');
    showReceiptModal({
      receiptNumber: result.receipt?.receiptNumber || 'REC-OK',
      invoiceNumber: inv.invoice_number,
      studentName: inv.student_name,
      amountPaid: amount,
      paymentMode: mode === 'ONLINE_SIM' ? 'RAZORPAY (Simulated)' : mode,
      balanceDue: result.balanceDue,
      date: new Date().toLocaleString()
    });
    await loadFeesModule();
  } catch (err) { showToast(err.message, 'error'); }
}

function showReceiptModal(r) {
  const tenantName = document.getElementById('tenantNameDisplay').textContent;
  document.getElementById('receiptBody').innerHTML = `
    <div style="text-align:center; border-bottom:2px dashed #cbd5e1; padding-bottom:0.85rem; margin-bottom:0.85rem;">
      <h2 style="color:#1e40af;">${esc(tenantName)}</h2>
      <div style="font-size:0.8rem; color:#64748b;">Official Fee Payment Receipt</div>
    </div>
    <div class="inv-row"><span>Receipt No:</span><strong>${esc(r.receiptNumber)}</strong></div>
    <div class="inv-row"><span>Invoice No:</span><strong>${esc(r.invoiceNumber)}</strong></div>
    <div class="inv-row"><span>Student:</span><strong>${esc(r.studentName)}</strong></div>
    <div class="inv-row"><span>Payment Mode:</span><span>${esc(r.paymentMode)}</span></div>
    <div class="inv-row"><span>Date:</span><span>${esc(r.date)}</span></div>
    <div class="inv-row" style="font-size:1.05rem; color:#166534;"><strong>Amount Paid:</strong><strong>${fmtMoney(r.amountPaid)}</strong></div>
    <div class="inv-row"><span>Balance Remaining:</span><strong>${fmtMoney(r.balanceDue)}</strong></div>
  `;
  document.getElementById('receiptModal').classList.remove('hidden');
}

// ---------------------------------------------------------------------------
// 5. Course Management
// ---------------------------------------------------------------------------
async function loadCoursesModule() {
  const data = await api('/api/v1/courses');
  state.courses = data.courses || [];
  const container = document.getElementById('coursesContainer');
  if (!state.courses.length) {
    container.innerHTML = '<div class="card empty-state">No courses created yet. Add your first course above!</div>';
    return;
  }

  container.innerHTML = state.courses.map(c => `
    <div class="course-card">
      <div class="card-header" style="margin-bottom:0.25rem;">
        <div>
          <span class="badge badge-info">${esc(c.category || 'General')}</span>
          <span class="badge ${c.is_published ? 'badge-success' : 'badge-warning'}">${c.is_published ? 'Published' : 'Draft'}</span>
          <h3 class="card-title" style="margin-top:0.35rem;">${esc(c.title)}</h3>
          <p class="card-subtitle">${esc(c.instructor || 'Faculty')} · <strong>${c.price > 0 ? fmtMoney(c.price) : 'Free'}</strong></p>
        </div>
      </div>
      <p style="font-size:0.83rem; color:#475569;">${esc(c.description || 'No description added.')}</p>
      <div class="lesson-list">
        <div style="font-size:0.74rem; font-weight:700; color:#64748b; text-transform:uppercase;">Lessons (${c.lessons.length})</div>
        ${c.lessons.map(l => `
          <div class="lesson-item">
            <span>▶ ${esc(l.title)}</span>
            <div class="btn-group">
              <button class="btn btn-outline btn-sm" onclick="openLessonInDrm('${esc(l.id)}', '${esc(l.title)}')">Play</button>
              <button class="btn btn-outline btn-sm" onclick="removeLesson('${esc(l.id)}')">✕</button>
            </div>
          </div>
        `).join('') || '<div style="font-size:0.78rem; color:#64748b;">No lessons yet.</div>'}
      </div>
      <form onsubmit="addLessonSubmit(event, '${esc(c.id)}')" style="display:flex; gap:0.4rem;">
        <input id="lsn-title-${esc(c.id)}" class="input-field" placeholder="Add lesson title..." required>
        <button type="submit" class="btn btn-primary btn-sm">+ Add</button>
      </form>
      <div class="btn-group">
        <button class="btn btn-secondary btn-sm" onclick="toggleCoursePublish('${esc(c.id)}', ${c.is_published ? 0 : 1})">${c.is_published ? 'Unpublish' : 'Publish'}</button>
        <button class="btn btn-outline btn-sm" onclick="removeCourse('${esc(c.id)}')">Delete Course</button>
      </div>
    </div>
  `).join('');
}

window.addLessonSubmit = async (e, courseId) => {
  e.preventDefault();
  const title = document.getElementById(`lsn-title-${courseId}`).value.trim();
  try {
    await api(`/api/v1/courses/${courseId}/lessons`, { method: 'POST', body: { title } });
    showToast('Lesson added!', 'success');
    await loadCoursesModule();
  } catch (err) { showToast(err.message, 'error'); }
};

window.removeLesson = async (lessonId) => {
  try {
    await api(`/api/v1/lessons/${lessonId}`, { method: 'DELETE' });
    showToast('Lesson removed', 'success');
    await loadCoursesModule();
  } catch (err) { showToast(err.message, 'error'); }
};

window.toggleCoursePublish = async (courseId, isPublished) => {
  try {
    await api(`/api/v1/courses/${courseId}`, { method: 'PUT', body: { isPublished } });
    showToast('Course status updated', 'success');
    await loadCoursesModule();
  } catch (err) { showToast(err.message, 'error'); }
};

window.removeCourse = async (courseId) => {
  if (!confirm('Delete this course and all its lessons?')) return;
  try {
    await api(`/api/v1/courses/${courseId}`, { method: 'DELETE' });
    showToast('Course deleted', 'success');
    await loadCoursesModule();
  } catch (err) { showToast(err.message, 'error'); }
};

window.openLessonInDrm = (lessonId, title) => {
  state.currentLessonId = lessonId;
  document.getElementById('drmLessonTitle').textContent = title;
  switchTab('drm-tab');
};

// ---------------------------------------------------------------------------
// 6 & 7. Exams & Quizzes Engine (shared clean logic!)
// ---------------------------------------------------------------------------
async function loadTestsModule(kind) {
  await loadAllTestsCache();
  await loadBatchesCache();
  populateSharedDropdowns();

  const items = state.allTests.filter(t => (t.kind || 'EXAM') === kind);
  const store = kind === 'QUIZ' ? state.activeQuiz : state.activeExam;
  const listEl = document.getElementById(kind === 'QUIZ' ? 'quizzesListContainer' : 'examsListContainer');

  if (!items.length) {
    listEl.innerHTML = `<div class="empty-state">No ${kind === 'QUIZ' ? 'quizzes' : 'exams'} yet. Create one above!</div>`;
    store.id = null;
    store.questions = [];
    renderTestWorkspace(kind);
    return;
  }

  if (!store.id || !items.some(i => i.id === store.id)) {
    store.id = items[0].id;
  }

  listEl.innerHTML = items.map(t => `
    <div class="test-list-item ${t.id === store.id ? 'selected' : ''}" onclick="selectTest('${kind}', '${esc(t.id)}')">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
        <div>
          <strong>${esc(t.title)}</strong> ${t.is_share_enabled ? '<span class="badge badge-success">🔗 Live</span>' : ''}
          <div style="font-size:0.76rem; color:#64748b; margin-top:0.2rem;">
            ${t.question_count} Qs · ${t.total_marks} marks · ${t.duration_minutes} min · +${t.positive_marks}/-${t.negative_marks}
          </div>
        </div>
        <div class="btn-group">
          <button class="btn btn-outline btn-sm" title="Share Link" onclick="event.stopPropagation(); openShareModal('${esc(t.id)}')">🔗</button>
          <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); deleteTestItem('${kind}', '${esc(t.id)}')">✕</button>
        </div>
      </div>
    </div>
  `).join('');

  await selectTest(kind, store.id);
}

window.selectTest = async (kind, testId) => {
  const store = kind === 'QUIZ' ? state.activeQuiz : state.activeExam;
  store.id = testId;
  store.answers = {};
  store.currentIndex = 0;

  // Highlight selected item
  await loadAllTestsCache();
  const items = state.allTests.filter(t => (t.kind || 'EXAM') === kind);
  const listEl = document.getElementById(kind === 'QUIZ' ? 'quizzesListContainer' : 'examsListContainer');
  listEl.innerHTML = items.map(t => `
    <div class="test-list-item ${t.id === store.id ? 'selected' : ''}" onclick="selectTest('${kind}', '${esc(t.id)}')">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
        <div>
          <strong>${esc(t.title)}</strong> ${t.is_share_enabled ? '<span class="badge badge-success">🔗 Live</span>' : ''}
          <div style="font-size:0.76rem; color:#64748b; margin-top:0.2rem;">
            ${t.question_count} Qs · ${t.total_marks} marks · ${t.duration_minutes} min · +${t.positive_marks}/-${t.negative_marks}
          </div>
        </div>
        <div class="btn-group">
          <button class="btn btn-outline btn-sm" title="Share Link" onclick="event.stopPropagation(); openShareModal('${esc(t.id)}')">🔗</button>
          <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); deleteTestItem('${kind}', '${esc(t.id)}')">✕</button>
        </div>
      </div>
    </div>
  `).join('');

  const [detailData, lbData] = await Promise.all([
    api(`/api/v1/tests/${testId}/details?includeAnswers=true`),
    api(`/api/v1/tests/${testId}/leaderboard`)
  ]);

  store.details = detailData.test;
  store.questions = detailData.test.questions || [];

  document.getElementById(kind === 'QUIZ' ? 'quizResultBox' : 'examResultBox').classList.add('hidden');
  renderTestWorkspace(kind);
  renderLeaderboard(kind, lbData.leaderboard || []);

  if (kind === 'EXAM') startExamTimer(detailData.test.duration_minutes || 45);
};

function startExamTimer(minutes) {
  if (state.activeExam.timer) clearInterval(state.activeExam.timer);
  state.activeExam.secondsLeft = minutes * 60;
  const el = document.getElementById('examTimer');
  const tick = () => {
    const m = Math.floor(state.activeExam.secondsLeft / 60).toString().padStart(2, '0');
    const s = (state.activeExam.secondsLeft % 60).toString().padStart(2, '0');
    el.textContent = `⏱ ${m}:${s}`;
    if (state.activeExam.secondsLeft > 0) state.activeExam.secondsLeft--;
  };
  tick();
  state.activeExam.timer = setInterval(tick, 1000);
}

window.deleteTestItem = async (kind, testId) => {
  if (!confirm(`Delete this ${kind === 'QUIZ' ? 'quiz' : 'exam'}?`)) return;
  try {
    await api(`/api/v1/tests/${testId}`, { method: 'DELETE' });
    showToast('Deleted!', 'success');
    await loadTestsModule(kind);
  } catch (err) { showToast(err.message, 'error'); }
};

function renderTestWorkspace(kind) {
  const isQuiz = kind === 'QUIZ';
  const store = isQuiz ? state.activeQuiz : state.activeExam;
  const titleEl = document.getElementById(isQuiz ? 'activeQuizTitle' : 'activeExamTitle');
  const metaEl = document.getElementById(isQuiz ? 'activeQuizMeta' : 'activeExamMeta');
  const runnerArea = document.getElementById(isQuiz ? 'quizRunnerArea' : 'examRunnerArea');
  const manageArea = document.getElementById(isQuiz ? 'quizManageArea' : 'examManageArea');
  const toggleBtn = document.getElementById(isQuiz ? 'quizToggleManageBtn' : 'examToggleManageBtn');
  const qContainer = document.getElementById(isQuiz ? 'quizQuestionContainer' : 'examQuestionContainer');
  const adminList = document.getElementById(isQuiz ? 'quizQuestionsListAdmin' : 'examQuestionsListAdmin');

  if (!store.details) {
    titleEl.textContent = isQuiz ? 'Select a quiz' : 'Select an exam';
    metaEl.textContent = '';
    qContainer.innerHTML = '<div class="empty-state">Create or select an item first.</div>';
    return;
  }

  titleEl.textContent = store.details.title;
  metaEl.textContent = `${store.questions.length} Qs · ${store.details.total_marks} total marks · ${store.details.duration_minutes} min`;
  toggleBtn.textContent = store.manageMode ? `← Back to Take ${isQuiz ? 'Quiz' : 'Exam'}` : 'Manage Questions';
  runnerArea.classList.toggle('hidden', store.manageMode);
  manageArea.classList.toggle('hidden', !store.manageMode);

  // Admin question bank list
  adminList.innerHTML = store.questions.length
    ? store.questions.map((q, idx) => `
        <div class="inv-row" style="align-items:flex-start; gap:0.75rem; padding:0.65rem 0;">
          <div style="flex:1;">
            <strong>Q${idx + 1}. ${esc(q.questionText)}</strong>
            <div style="font-size:0.76rem; color:#475569; margin-top:0.2rem;">
              ${q.options.map(o => `${esc(o.id)}) ${esc(o.text)}`).join(' · ')}
            </div>
            <div style="font-size:0.74rem; color:#166534; margin-top:0.15rem;">
              Answer: <strong>${esc(q.correctAnswer)}</strong> · +${q.marks}/-${q.negativeMarks}
            </div>
          </div>
          <button class="btn btn-outline btn-sm" onclick="deleteQuestionItem('${kind}', '${esc(q.id)}')">✕</button>
        </div>
      `).join('')
    : '<div class="empty-state">No questions yet. Add manually above or import from a Word (.docx) file!</div>';

  // Runner question view
  if (!store.questions.length) {
    qContainer.innerHTML = '<div class="empty-state">No questions in this test yet. Click <strong>Manage Questions</strong> or use <strong>Word Bulk Upload</strong>.</div>';
    return;
  }

  const q = store.questions[store.currentIndex];
  qContainer.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <span style="font-weight:700; color:#2563eb;">Question ${store.currentIndex + 1} of ${store.questions.length}</span>
      <span class="badge badge-neutral">+${q.marks} / -${q.negativeMarks}</span>
    </div>
    <div class="q-text">${esc(q.questionText)}</div>
    <div class="q-options">
      ${q.options.map(opt => `
        <div class="option-item ${store.answers[q.id] === opt.id ? 'selected' : ''}" onclick="pickAnswer('${kind}', '${esc(q.id)}', '${esc(opt.id)}')">
          <div class="option-letter">${esc(opt.id)}</div>
          <div>${esc(opt.text)}</div>
        </div>
      `).join('')}
    </div>
    <div class="btn-group" style="margin-top:1rem; padding-top:0.85rem; border-top:1px solid #e2e8f0;">
      <button class="btn btn-secondary btn-sm" onclick="navQuestion('${kind}', -1)" ${store.currentIndex === 0 ? 'disabled' : ''}>← Prev</button>
      <button class="btn btn-secondary btn-sm" onclick="navQuestion('${kind}', 1)" ${store.currentIndex === store.questions.length - 1 ? 'disabled' : ''}>Next →</button>
      <button class="btn btn-success btn-sm" onclick="submitActiveTest('${kind}')">Submit ${isQuiz ? 'Quiz' : 'Exam'}</button>
    </div>
  `;
}

window.pickAnswer = (kind, qId, optId) => {
  const store = kind === 'QUIZ' ? state.activeQuiz : state.activeExam;
  store.answers[qId] = optId;
  renderTestWorkspace(kind);
};

window.navQuestion = (kind, delta) => {
  const store = kind === 'QUIZ' ? state.activeQuiz : state.activeExam;
  const next = store.currentIndex + delta;
  if (next >= 0 && next < store.questions.length) {
    store.currentIndex = next;
    renderTestWorkspace(kind);
  }
};

window.deleteQuestionItem = async (kind, qId) => {
  const store = kind === 'QUIZ' ? state.activeQuiz : state.activeExam;
  try {
    await api(`/api/v1/questions/${qId}`, { method: 'DELETE' });
    showToast('Question deleted', 'success');
    await selectTest(kind, store.id);
  } catch (err) { showToast(err.message, 'error'); }
};

window.submitActiveTest = async (kind) => {
  const store = kind === 'QUIZ' ? state.activeQuiz : state.activeExam;
  if (!state.currentUser) return showToast('Select a user first', 'error');
  try {
    const data = await api(`/api/v1/tests/${store.id}/submit`, {
      method: 'POST',
      body: { studentId: state.currentUser.id, answers: store.answers }
    });
    const sub = data.submission;
    const box = document.getElementById(kind === 'QUIZ' ? 'quizResultBox' : 'examResultBox');
    box.classList.remove('hidden');
    box.innerHTML = `
      <strong>✅ Submitted Successfully!</strong>
      <div class="result-metrics">
        <div><span class="metric-label">Score</span><span class="metric-value">${sub.total_score}</span></div>
        <div><span class="metric-label">Rank</span><span class="metric-value">#${sub.rank}</span></div>
        <div><span class="metric-label">Percentile</span><span class="metric-value">${sub.percentile}%</span></div>
      </div>
    `;
    const lbData = await api(`/api/v1/tests/${store.id}/leaderboard`);
    renderLeaderboard(kind, lbData.leaderboard || []);
    showToast('Submitted & graded!', 'success');
  } catch (err) { showToast(err.message, 'error'); }
};

function renderLeaderboard(kind, rows) {
  const tbody = document.getElementById(kind === 'QUIZ' ? 'quizLeaderboardBody' : 'examLeaderboardBody');
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-state">No submissions yet.</td></tr>';
    return;
  }
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td><strong>#${r.rank}</strong></td>
      <td>${esc(r.full_name)}</td>
      <td><strong>${r.total_score}</strong></td>
      <td>${r.percentile}%</td>
    </tr>
  `).join('');
}

window.openShareModal = async (testId) => {
  state.shareTargetTestId = testId;
  document.getElementById('shareLinkModal').classList.remove('hidden');
  await syncShareSettings({});
};

async function syncShareSettings(options) {
  if (!state.shareTargetTestId) return;
  try {
    const data = await api(`/api/v1/tests/${state.shareTargetTestId}/share`, {
      method: 'POST',
      body: options
    });
    document.getElementById('shareModalTitle').textContent = data.title;
    document.getElementById('shareUrlInput').value = data.shareUrl;
    document.getElementById('shareOpenTabLink').href = data.sharePath;
    document.getElementById('shareEnabledToggle').checked = Boolean(data.isShareEnabled);
    document.getElementById('shareRetakeToggle').checked = Boolean(data.allowRetake);

    const waText = `📝 ${data.title}\nতলৰ লিংকত ক্লিক কৰি পৰীক্ষা / কুইজ দিয়ক:\n${data.shareUrl}`;
    document.getElementById('shareWhatsAppLink').href = `https://wa.me/?text=${encodeURIComponent(waText)}`;

    await loadAllTestsCache();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ---------------------------------------------------------------------------
// 8. Word (.docx) Bulk Upload
// ---------------------------------------------------------------------------
async function loadBulkUploadModule() {
  await Promise.all([loadAllTestsCache(), loadBatchesCache()]);
  updateBulkTargetDropdown();
  await loadBulkLogs();
}

function updateBulkTargetDropdown() {
  const type = document.getElementById('bulkTypeSelect').value;
  const label = document.getElementById('bulkTargetLabel');
  const sel = document.getElementById('bulkTargetSelect');
  const showMarks = type === 'QUESTIONS';
  document.getElementById('bulkMarksField').classList.toggle('hidden', !showMarks);
  document.getElementById('bulkNegField').classList.toggle('hidden', !showMarks);

  if (type === 'QUESTIONS') {
    label.textContent = 'Target Exam / Quiz';
    fillSelectOptions(sel, state.allTests, state.allTests.length ? null : 'Create an Exam/Quiz first', 'id', t => `[${t.kind || 'EXAM'}] ${t.title}`);
  } else {
    label.textContent = 'Enroll in Batch (optional)';
    fillSelectOptions(sel, state.batches, 'No Batch (Just add students)');
  }
}

function clearBulkPreview() {
  state.bulkPreview = null;
  document.getElementById('bulkPreviewSection').classList.add('hidden');
  document.getElementById('bulkStatusBox').classList.add('hidden');
  document.getElementById('docxFileInput').value = '';
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

async function handleBulkFileSelected(file) {
  const statusBox = document.getElementById('bulkStatusBox');
  statusBox.className = 'alert-box info';
  statusBox.classList.remove('hidden');
  statusBox.textContent = `Parsing "${file.name}"...`;

  try {
    const base64 = await fileToBase64(file);
    const uploadType = document.getElementById('bulkTypeSelect').value;
    const data = await api('/api/v1/bulk-upload/preview', {
      method: 'POST',
      body: {
        fileName: file.name,
        uploadType,
        fileDataBase64: base64,
        defaultMarks: parseFloat(document.getElementById('bulkDefaultMarks').value) || 4,
        defaultNegativeMarks: parseFloat(document.getElementById('bulkDefaultNeg').value) || 1
      }
    });

    state.bulkPreview = data;
    statusBox.classList.add('hidden');
    renderBulkPreview(data);
  } catch (err) {
    statusBox.className = 'alert-box danger';
    statusBox.textContent = `Error: ${err.message}`;
  }
}

function renderBulkPreview(data) {
  document.getElementById('bulkPreviewSection').classList.remove('hidden');
  document.getElementById('bulkPreviewSummary').textContent =
    `${data.fileName}: ${data.validCount} valid, ${data.invalidCount} invalid row(s) detected.`;

  const warnBox = document.getElementById('bulkWarningsBox');
  if (data.warnings && data.warnings.length) {
    warnBox.classList.remove('hidden');
    warnBox.innerHTML = data.warnings.slice(0, 6).map(w => `• ${esc(w)}`).join('<br>');
  } else {
    warnBox.classList.add('hidden');
  }

  const head = document.getElementById('bulkPreviewHead');
  const body = document.getElementById('bulkPreviewBody');

  if (data.uploadType === 'QUESTIONS') {
    head.innerHTML = '<tr><th>#</th><th>Question &amp; Options</th><th>Ans</th><th>Marks</th><th>Status</th></tr>';
    body.innerHTML = data.items.map((item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <strong>${esc(item.questionText)}</strong>
          <div style="font-size:0.75rem; color:#64748b;">${item.options.map(o => `${esc(o.id)}) ${esc(o.text)}`).join(' · ')}</div>
        </td>
        <td><strong>${esc(item.correctAnswer || '—')}</strong></td>
        <td>+${item.marks}/-${item.negativeMarks}</td>
        <td>${item.valid ? '<span class="badge badge-success">Valid</span>' : `<span class="badge badge-danger" title="${esc(item.error)}">Invalid</span>`}</td>
      </tr>
    `).join('') || '<tr><td colspan="5" class="empty-state">No questions found in this document. Check the format guide on the right.</td></tr>';
  } else {
    head.innerHTML = '<tr><th>#</th><th>Name</th><th>Phone</th><th>Email</th><th>Roll</th><th>Status</th></tr>';
    body.innerHTML = data.items.map((item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${esc(item.fullName)}</strong></td>
        <td>${esc(item.phoneNumber)}</td>
        <td>${esc(item.email || '—')}</td>
        <td>${esc(item.rollNumber || '—')}</td>
        <td>${item.valid ? '<span class="badge badge-success">Valid</span>' : `<span class="badge badge-danger" title="${esc(item.error)}">Invalid</span>`}</td>
      </tr>
    `).join('') || '<tr><td colspan="6" class="empty-state">No student rows found. Use Name | Phone | Email | Roll format or a Word table.</td></tr>';
  }

  document.getElementById('commitBulkUploadBtn').disabled = data.validCount === 0;
}

async function commitBulkUpload() {
  if (!state.bulkPreview) return;
  const uploadType = state.bulkPreview.uploadType;
  const targetId = document.getElementById('bulkTargetSelect').value || null;

  if (uploadType === 'QUESTIONS' && !targetId) {
    return showToast('Please select a target Exam or Quiz first!', 'error');
  }

  try {
    const res = await api('/api/v1/bulk-upload/commit', {
      method: 'POST',
      body: {
        uploadType,
        targetId,
        fileName: state.bulkPreview.fileName,
        items: state.bulkPreview.items
      }
    });
    showToast(`Imported ${res.imported} item(s)! (${res.skipped} skipped)`, 'success');
    clearBulkPreview();
    await Promise.all([loadBulkLogs(), loadAllTestsCache(), loadStudentsCache(), loadBatchesCache()]);
    populateSharedDropdowns();
  } catch (err) { showToast(err.message, 'error'); }
}

async function loadBulkLogs() {
  const data = await api('/api/v1/bulk-upload/logs');
  const el = document.getElementById('bulkLogsList');
  if (!data.logs.length) {
    el.innerHTML = '<div class="empty-state">No uploads yet.</div>';
    return;
  }
  el.innerHTML = data.logs.map(log => `
    <div class="inv-row">
      <div>
        <strong>${esc(log.file_name)}</strong>
        <div style="font-size:0.73rem; color:#64748b;">${esc(log.import_type)} · ${esc((log.created_at || '').slice(0, 16))}</div>
      </div>
      <span class="badge badge-success">+${log.imported_count} / ${log.skipped_count} skip</span>
    </div>
  `).join('');
}

// ---------------------------------------------------------------------------
// 8B. Admin-Only Folders & Material Vault
// ---------------------------------------------------------------------------
async function loadFoldersModule() {
  const grid = document.getElementById('foldersGrid');
  if (!grid) return;
  try {
    const typeFilter = document.getElementById('folderFilterType')?.value || '';
    const qs = typeFilter ? `?type=${encodeURIComponent(typeFilter)}` : '';
    const [foldersRes, coursesRes, testsRes] = await Promise.all([
      api(`/api/v1/folders${qs}`),
      api('/api/v1/courses'),
      api('/api/v1/tests')
    ]);
    state.folders = foldersRes.folders || [];
    state.courses = coursesRes.courses || [];
    state.allTests = testsRes.tests || [];

    if (!state.folders.length) {
      grid.innerHTML = '<div class="empty-state">No folders yet. Create your first folder above!</div>';
      document.getElementById('folderDetailEmpty').classList.remove('hidden');
      document.getElementById('folderDetailContent').classList.add('hidden');
      return;
    }

    grid.innerHTML = state.folders.map(f => {
      const isActive = f.id === state.activeFolderId;
      return `
        <div class="notice-item" data-open-folder="${esc(f.id)}" style="cursor:pointer; margin-bottom:0.65rem; border-left:4px solid ${esc(f.color || '#2563eb')}; ${isActive ? 'background:#eff6ff;' : ''}">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
            <strong>📁 ${esc(f.name)}</strong>
            <span class="badge badge-neutral">${esc(f.folder_type)}</span>
          </div>
          ${f.description ? `<div style="font-size:0.78rem; color:#64748b; margin-top:0.2rem;">${esc(f.description)}</div>` : ''}
          <div style="font-size:0.76rem; color:#475569; margin-top:0.35rem;">
            📚 ${f.course_count} · ⚡ ${f.quiz_count} · 📝 ${f.exam_count} · 📄 ${f.material_count}
          </div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-open-folder]').forEach(card => {
      card.addEventListener('click', () => {
        state.activeFolderId = card.getAttribute('data-open-folder');
        loadFoldersModule();
      });
    });

    if (state.activeFolderId && state.folders.some(f => f.id === state.activeFolderId)) {
      await renderFolderDetail(state.activeFolderId);
    } else {
      document.getElementById('folderDetailEmpty').classList.remove('hidden');
      document.getElementById('folderDetailContent').classList.add('hidden');
    }
  } catch (err) {
    showToast(`Folders error: ${err.message}`, 'error');
  }
}

async function renderFolderDetail(folderId) {
  const data = await api(`/api/v1/folders/${encodeURIComponent(folderId)}/contents`);
  document.getElementById('folderDetailEmpty').classList.add('hidden');
  document.getElementById('folderDetailContent').classList.remove('hidden');
  document.getElementById('activeFolderTitle').textContent = `📁 ${data.folder.name}`;
  document.getElementById('activeFolderMeta').textContent =
    `${data.folder.folder_type}${data.folder.description ? ' · ' + data.folder.description : ''}`;

  // Build dropdown of courses, quizzes & exams not already in this folder
  const sel = document.getElementById('assignItemSelect');
  const existingCourseIds = new Set(data.courses.map(c => c.id));
  const existingTestIds = new Set(data.tests.map(t => t.id));
  const options = [];
  state.courses.filter(c => !existingCourseIds.has(c.id)).forEach(c => {
    options.push(`<option value="COURSE::${esc(c.id)}">📚 Course: ${esc(c.title)}</option>`);
  });
  state.allTests.filter(t => !existingTestIds.has(t.id)).forEach(t => {
    const icon = t.kind === 'QUIZ' ? '⚡ Quiz' : '📝 Exam';
    options.push(`<option value="TEST::${esc(t.id)}">${icon}: ${esc(t.title)}</option>`);
  });
  sel.innerHTML = options.length
    ? options.join('')
    : '<option value="">All items are already in this folder</option>';

  const list = document.getElementById('folderItemsList');
  const parts = [];

  if (data.courses.length) {
    parts.push('<h4 style="font-size:0.84rem; color:#475569; margin:0.65rem 0 0.35rem;">📚 Courses</h4>');
    data.courses.forEach(c => {
      parts.push(`
        <div class="lesson-row" style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; padding:0.55rem 0.7rem; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:0.4rem;">
          <div><strong>${esc(c.title)}</strong> <span style="font-size:0.76rem; color:#64748b;">(${esc(c.category || 'General')})</span></div>
          <button type="button" class="btn btn-secondary btn-sm" data-unassign-type="COURSE" data-unassign-id="${esc(c.id)}">Remove</button>
        </div>
      `);
    });
  }

  if (data.tests.length) {
    parts.push('<h4 style="font-size:0.84rem; color:#475569; margin:0.65rem 0 0.35rem;">📝 Exams &amp; ⚡ Quizzes</h4>');
    data.tests.forEach(t => {
      parts.push(`
        <div class="lesson-row" style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; padding:0.55rem 0.7rem; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:0.4rem;">
          <div><strong>${t.kind === 'QUIZ' ? '⚡' : '📝'} ${esc(t.title)}</strong> <span style="font-size:0.76rem; color:#64748b;">(${t.question_count} Qs · ${t.duration_minutes} min)</span></div>
          <button type="button" class="btn btn-secondary btn-sm" data-unassign-type="TEST" data-unassign-id="${esc(t.id)}">Remove</button>
        </div>
      `);
    });
  }

  if (data.materials.length) {
    parts.push('<h4 style="font-size:0.84rem; color:#475569; margin:0.65rem 0 0.35rem;">📄 Saved Materials &amp; Private Notes</h4>');
    data.materials.forEach(m => {
      const contentHtml = m.item_type === 'LINK' && /^https?:\/\//i.test(m.content)
        ? `<a href="${esc(m.content)}" target="_blank" rel="noopener" style="font-size:0.78rem; color:#2563eb; word-break:break-all;">${esc(m.content)}</a>`
        : `<div style="font-size:0.78rem; color:#475569; white-space:pre-wrap;">${esc(m.content)}</div>`;
      parts.push(`
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem; padding:0.55rem 0.7rem; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:0.4rem; background:#fff;">
          <div>
            <strong>${m.item_type === 'LINK' ? '🔗' : '🗒'} ${esc(m.title)}</strong>
            ${contentHtml}
          </div>
          <button type="button" class="btn btn-danger btn-sm" data-del-mat="${esc(m.id)}">✕</button>
        </div>
      `);
    });
  }

  list.innerHTML = parts.length ? parts.join('') : '<div class="empty-state">Folder is empty. Add items above!</div>';

  list.querySelectorAll('[data-unassign-id]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/v1/folders/${encodeURIComponent(folderId)}/assign`, {
          method: 'POST',
          body: { itemType: btn.getAttribute('data-unassign-type'), itemId: btn.getAttribute('data-unassign-id'), folderId: null }
        });
        showToast('Removed from folder (item kept safe).', 'info');
        await loadFoldersModule();
      } catch (err) { showToast(err.message, 'error'); }
    });
  });

  list.querySelectorAll('[data-del-mat]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this material note/link?')) return;
      try {
        await api(`/api/v1/folder-materials/${encodeURIComponent(btn.getAttribute('data-del-mat'))}`, { method: 'DELETE' });
        showToast('Material removed.', 'info');
        await loadFoldersModule();
      } catch (err) { showToast(err.message, 'error'); }
    });
  });
}

// ---------------------------------------------------------------------------
// 9. Anti-Piracy DRM Player
// ---------------------------------------------------------------------------
function logTelemetry(msg) {
  const drmLog = document.getElementById('drmLog');
  if (!drmLog) return;
  const time = new Date().toLocaleTimeString();
  drmLog.textContent = `[${time}] ${msg}\n` + drmLog.textContent;
}

async function initializeDrmPlayer() {
  if (!state.authToken || !state.currentUser) return;
  logTelemetry('Requesting signed HLS playback session & ephemeral DRM token...');

  try {
    const data = await api('/api/v1/media/playback-session', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${state.authToken}`,
        'x-device-fingerprint': state.hardwareFingerprint
      },
      body: {
        lessonId: state.currentLessonId || 'lsn-rot-01',
        hardwareId: state.hardwareFingerprint
      }
    });

    const keyRes = await fetch(data.keyExchangeUrl, {
      headers: { 'x-device-fingerprint': state.hardwareFingerprint }
    });

    if (keyRes.status === 200) {
      logTelemetry('16-byte AES-128 key loaded into memory. Playback authorized.');
      document.getElementById('lockoutOverlay').classList.add('hidden');
      startWatermarkAnimation(data.watermark);
    } else {
      const errJson = await keyRes.json();
      logTelemetry(`Key Delivery Blocked: ${errJson.message}`);
      if (errJson.error === 'CONCURRENT_DEVICE_LOCKOUT') triggerLockoutUI();
    }
  } catch (err) {
    logTelemetry(`DRM Handshake Rejected: ${err.message}`);
    if (String(err.message).toLowerCase().includes('another device')) triggerLockoutUI();
  }
}

function startWatermarkAnimation(wmConfig) {
  if (state.watermarkInterval) clearInterval(state.watermarkInterval);
  const wm = document.getElementById('dynamicWatermark');
  document.getElementById('wmStudentId').textContent = `ID: ${wmConfig.studentId}`;
  document.getElementById('wmPhone').textContent = `📱 ${wmConfig.phoneNumber}`;

  const move = () => {
    const container = document.getElementById('videoContainer');
    const maxX = Math.max(10, container.clientWidth - 200);
    const maxY = Math.max(10, container.clientHeight - 75);
    wm.style.left = `${Math.max(10, Math.floor(Math.random() * maxX))}px`;
    wm.style.top = `${Math.max(10, Math.floor(Math.random() * maxY))}px`;
    document.getElementById('wmTimestamp').textContent = new Date().toLocaleTimeString();
  };
  move();
  state.watermarkInterval = setInterval(move, wmConfig.repositionIntervalMs || 4000);
}

function triggerLockoutUI() {
  document.getElementById('mainVideoPlayer').pause();
  document.getElementById('lockoutOverlay').classList.remove('hidden');
  document.getElementById('deviceStatusPill').textContent = '🔒 Session Locked';
}

async function simulateSecondDeviceLogin() {
  if (!state.currentUser) return;
  const rogueId = 'rogue-hw-' + Math.random().toString(36).substring(2, 7);
  logTelemetry(`🚨 Simulating 2nd device login (${rogueId})...`);
  try {
    await api('/api/v1/auth/device-login', {
      method: 'POST',
      body: {
        phoneNumber: state.currentUser.phoneNumber,
        hardwareId: rogueId,
        deviceModel: 'Galaxy S24 (Rogue Device)'
      }
    });
    logTelemetry('Prior device session invalidated. Testing playback...');
    await initializeDrmPlayer();
    triggerLockoutUI();
  } catch (err) { logTelemetry(`Error: ${err.message}`); }
}

window.addEventListener('DOMContentLoaded', initApp);
