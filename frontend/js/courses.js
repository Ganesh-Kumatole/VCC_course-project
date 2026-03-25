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