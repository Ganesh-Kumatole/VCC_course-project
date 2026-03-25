// ── State ──────────────────────────────────────────────────
let courses = [];
let editingId = null;

// ── DOM Refs ───────────────────────────────────────────────
const moduleList      = document.getElementById('moduleList');
const emptyState      = document.getElementById('emptyState');
const courseFormPanel = document.getElementById('courseFormPanel');
const formTitle       = document.getElementById('formTitle');
const addCourseBtn    = document.getElementById('addCourseBtn');
const cancelFormBtn   = document.getElementById('cancelFormBtn');
const saveCourseBtn   = document.getElementById('saveCourseBtn');
const formError       = document.getElementById('formError');
const toast           = document.getElementById('toast');
const logoutBtn       = document.getElementById('logoutBtn');

// Form fields
const fTitle        = document.getElementById('fTitle');
const fSemester     = document.getElementById('fSemester');
const fDetails      = document.getElementById('fDetails');
const fEnrollStatus = document.getElementById('fEnrollStatus');
const editCourseId  = document.getElementById('editCourseId');

// ── Init ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await loadUser();
  await loadCourses();
  setGreeting();
  bindEvents();
});

// ── Load Current User ──────────────────────────────────────
async function loadUser() {
  try {
    const res = await fetch('/auth/user');
    if (!res.ok) {
      window.location.href = '/login.html';
      return;
    }
    const user = await res.json();

    document.getElementById('userName').textContent    = user.displayName || user.name || 'User';
    document.getElementById('sidebarName').textContent = user.displayName || user.name || 'User';
    document.getElementById('sidebarEmail').textContent = user.email || '';
    document.getElementById('heroGreeting').textContent =
      `Good ${getTimeOfDay()}, ${(user.displayName || 'there').split(' ')[0]} 👋`;

    if (user.photo) {
      document.getElementById('userAvatar').src    = user.photo;
      document.getElementById('sidebarAvatar').src = user.photo;
    }
  } catch (err) {
    window.location.href = '/login.html';
  }
}

// ── Load Courses ───────────────────────────────────────────
async function loadCourses() {
  try {
    const res = await fetch('/api/courses');
    if (!res.ok) throw new Error('Failed to load courses');
    courses = await res.json();
    renderCourses();
    updateStats();
  } catch (err) {
    showToast('Failed to load courses', 'error');
  }
}

// ── Render Course List ─────────────────────────────────────
function renderCourses() {
  if (courses.length === 0) {
    emptyState.style.display = 'block';
    moduleList.innerHTML = '';
    moduleList.appendChild(emptyState);
    return;
  }

  emptyState.style.display = 'none';
  moduleList.innerHTML = '';

  courses.forEach((course, index) => {
    const item = document.createElement('div');
    const statusClass = course.enrollStatus?.toLowerCase().replace(/\s+/g, '') || 'open';
    item.className = `module-item ${statusClass === 'enrolled' ? 'enrolled' : statusClass === 'closed' ? 'closed' : ''}`;

    item.innerHTML = `
      <div class="module-index ${statusClass === 'enrolled' ? 'module-enrolled' : ''}">${index + 1}</div>
      <div class="module-body">
        <div class="module-title">${escapeHtml(course.title)}</div>
        <div class="module-meta">${escapeHtml(course.semester)} · ${escapeHtml(course.details)}</div>
      </div>
      <span class="module-badge badge-${statusClass}">${escapeHtml(course.enrollStatus)}</span>
      <div class="module-actions">
        <button class="action-btn edit" onclick="openEditForm('${course._id}')">Edit</button>
        <button class="action-btn delete" onclick="deleteCourse('${course._id}')">Delete</button>
      </div>
    `;
    moduleList.appendChild(item);
  });
}

// ── Update Stats Banner ────────────────────────────────────
function updateStats() {
  const total    = courses.length;
  const enrolled = courses.filter(c => c.enrollStatus === 'Enrolled').length;
  const open     = courses.filter(c => c.enrollStatus === 'Open').length;
  const closed   = courses.filter(c => c.enrollStatus === 'Closed').length;
  const semesters = [...new Set(courses.map(c => c.semester).filter(Boolean))].length;

  document.getElementById('statTotal').textContent    = total;
  document.getElementById('statEnrolled').textContent = enrolled;
  document.getElementById('statOpen').textContent     = open;
  document.getElementById('statClosed').textContent   = closed;
  document.getElementById('metaCourses').textContent  = total;
  document.getElementById('metaSemesters').textContent = semesters || '—';

  const pct = total > 0 ? Math.round((enrolled / total) * 100) : 0;
  document.getElementById('progressBar').style.width  = pct + '%';
  document.getElementById('progressPct').textContent  = `${pct}% enrolled`;
}

// ── Bind Events ────────────────────────────────────────────
function bindEvents() {
  addCourseBtn.addEventListener('click', openAddForm);
  cancelFormBtn.addEventListener('click', closeForm);
  saveCourseBtn.addEventListener('click', saveCourse);
  logoutBtn.addEventListener('click', logout);
}

// ── Open Add Form ──────────────────────────────────────────
function openAddForm() {
  editingId = null;
  editCourseId.value = '';
  formTitle.textContent = 'Add New Course';
  saveCourseBtn.textContent = 'Save Course';
  clearFormFields();
  courseFormPanel.style.display = 'block';
  courseFormPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── Open Edit Form ─────────────────────────────────────────
function openEditForm(id) {
  const course = courses.find(c => c._id === id);
  if (!course) return;

  editingId = id;
  editCourseId.value = id;
  formTitle.textContent = 'Edit Course';
  saveCourseBtn.textContent = 'Update Course';

  fTitle.value        = course.title || '';
  fSemester.value     = course.semester || '';
  fDetails.value      = course.details || '';
  fEnrollStatus.value = course.enrollStatus || 'Open';

  hideFormError();
  courseFormPanel.style.display = 'block';
  courseFormPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── Close Form ─────────────────────────────────────────────
function closeForm() {
  courseFormPanel.style.display = 'none';
  clearFormFields();
  hideFormError();
  editingId = null;
}

// ── Save Course (Add or Edit) ──────────────────────────────
async function saveCourse() {
  const title        = fTitle.value.trim();
  const semester     = fSemester.value.trim();
  const details      = fDetails.value.trim();
  const enrollStatus = fEnrollStatus.value;

  if (!title || !semester || !details) {
    showFormError('Please fill in all required fields.');
    return;
  }

  const payload = { title, semester, details, enrollStatus };
  saveCourseBtn.disabled = true;
  saveCourseBtn.textContent = 'Saving...';

  try {
    let res;
    if (editingId) {
      res = await fetch(`/api/course/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } else {
      res = await fetch('/api/course', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Failed to save course');
    }

    closeForm();
    await loadCourses();
    showToast(editingId ? 'Course updated!' : 'Course added!', 'success');
  } catch (err) {
    showFormError(err.message);
  } finally {
    saveCourseBtn.disabled = false;
    saveCourseBtn.textContent = editingId ? 'Update Course' : 'Save Course';
  }
}

// ── Delete Course ──────────────────────────────────────────
async function deleteCourse(id) {
  if (!confirm('Are you sure you want to delete this course?')) return;

  try {
    const res = await fetch(`/api/course/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete course');
    await loadCourses();
    showToast('Course deleted', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ── Logout ─────────────────────────────────────────────────
async function logout() {
  try {
    await fetch('/auth/logout');
    window.location.href = '/login.html';
  } catch {
    window.location.href = '/login.html';
  }
}

// ── Helpers ────────────────────────────────────────────────
function clearFormFields() {
  fTitle.value = '';
  fSemester.value = '';
  fDetails.value = '';
  fEnrollStatus.value = 'Open';
}

function showFormError(msg) {
  formError.textContent = msg;
  formError.style.display = 'block';
}

function hideFormError() {
  formError.style.display = 'none';
}

function showToast(msg, type = '') {
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => { toast.className = 'toast'; }, 3000);
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

function setGreeting() {
  // Greeting is set dynamically after user loads
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Expose for inline onclick handlers
window.openEditForm  = openEditForm;
window.deleteCourse  = deleteCourse;