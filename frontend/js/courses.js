let courses = [];
let editingId = null;

// DOM Refs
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
const fTitle        = document.getElementById('fTitle');
const fSemester     = document.getElementById('fSemester');
const fDetails      = document.getElementById('fDetails');
const fEnrollStatus = document.getElementById('fEnrollStatus');
const editCourseId  = document.getElementById('editCourseId');

document.addEventListener('DOMContentLoaded', async () => {
  await loadUser();
  await loadCourses();
  setGreeting();
  bindEvents();
});

async function loadUser() {
  try {
    const res = await fetch('/auth/user');
    if (!res.ok) { window.location.href = '/login.html'; return; }
    const user = await res.json();
    document.getElementById('userName').textContent     = user.displayName || user.name || 'User';
    document.getElementById('sidebarName').textContent  = user.displayName || user.name || 'User';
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

function bindEvents() {
  addCourseBtn.addEventListener('click', openAddForm);
  cancelFormBtn.addEventListener('click', closeForm);
  saveCourseBtn.addEventListener('click', saveCourse);
  logoutBtn.addEventListener('click', logout);
}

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