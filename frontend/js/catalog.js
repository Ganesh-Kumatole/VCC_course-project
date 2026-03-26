let allCourses  = [];
let activeFilter = 'all';

document.addEventListener('DOMContentLoaded', async () => {
  await loadUser();
  await loadCatalog();
  bindCatalogEvents();
  document.getElementById('logoutBtn').addEventListener('click', logout);
});

async function loadUser() {
  try {
    const res = await fetch('/auth/user');
    if (!res.ok) { window.location.href = '/login.html'; return; }
    const user = await res.json();
    document.getElementById('userName').textContent = user.displayName || 'User';
    if (user.photo) document.getElementById('userAvatar').src = user.photo;
  } catch {
    window.location.href = '/login.html';
  }
}

async function loadCatalog() {
  try {
    const res = await fetch('/api/courses');
    if (!res.ok) throw new Error('Failed to load courses');
    allCourses = await res.json();
    renderCatalog();
  } catch {
    showToast('Failed to load catalog', 'error');
  }
}

function bindCatalogEvents() {
  // Filter tabs
  document.getElementById('filterTabs').addEventListener('click', e => {
    const tab = e.target.closest('.filter-tab');
    if (!tab) return;
    document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    activeFilter = tab.dataset.filter;
    renderCatalog();
  });

  // Live search
  document.getElementById('catalogSearch').addEventListener('input', () => {
    renderCatalog();
  });
}

function renderCatalog() {
  const searchTerm = document.getElementById('catalogSearch').value.toLowerCase().trim();
  const grid  = document.getElementById('catalogGrid');
  const empty = document.getElementById('catalogEmpty');

  let filtered = allCourses;

  // Apply status filter
  if (activeFilter !== 'all') {
    filtered = filtered.filter(c => c.enrollStatus === activeFilter);
  }

  // Apply search
  if (searchTerm) {
    filtered = filtered.filter(c =>
      (c.title   || '').toLowerCase().includes(searchTerm) ||
      (c.semester|| '').toLowerCase().includes(searchTerm)
    );
  }

  if (filtered.length === 0) {
    grid.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  grid.innerHTML = '';

  filtered.forEach(course => {
    const statusClass = (course.enrollStatus || 'open').toLowerCase().replace(/\s+/g, '');
    const card = document.createElement('div');
    card.className = 'catalog-card';
    card.innerHTML = `
      <div class="catalog-card-header">
        <div class="catalog-card-title">${escapeHtml(course.title)}</div>
        <span class="module-badge badge-${statusClass}">${escapeHtml(course.enrollStatus)}</span>
      </div>
      <div class="catalog-card-meta">${escapeHtml(course.semester)}</div>
      <div class="catalog-card-details">${escapeHtml(course.details)}</div>
    `;
    grid.appendChild(card);
  });
}

async function logout() {
  try { await fetch('/auth/logout'); } catch {}
  window.location.href = '/login.html';
}

function showToast(msg, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => { toast.className = 'toast'; }, 3000);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}