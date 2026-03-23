const API = 'http://localhost:5000/api';
 
// ── STATE ───────────────────────────────────────────────
let token = localStorage.getItem('token') || null;
let user  = JSON.parse(localStorage.getItem('user') || 'null');
 
// ── INIT ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateNavUI();
  loadEvents();
  initReveal();
  initNavShadow();
});
 
// ── NAV UI ──────────────────────────────────────────────
function updateNavUI() {
  const authBtn    = document.getElementById('nav-auth-btn');
  const logoutBtn  = document.getElementById('nav-logout-btn');
  const createBtn  = document.getElementById('nav-create-btn');
  const usernameEl = document.getElementById('nav-username');
 
  if (token && user) {
    authBtn.classList.add('hidden');
    logoutBtn.classList.remove('hidden');
    createBtn.classList.remove('hidden');
    usernameEl.classList.remove('hidden');
    usernameEl.textContent = `Hi, ${user.name.split(' ')[0]}`;
  } else {
    authBtn.classList.remove('hidden');
    logoutBtn.classList.add('hidden');
    createBtn.classList.add('hidden');
    usernameEl.classList.add('hidden');
  }
}
 
function logout() {
  token = null; user = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  updateNavUI();
  toast('Logged out successfully');
}
 
// ── MODALS ───────────────────────────────────────────────
function openModal(id) {
  if (id === 'create-event-modal' && !token) {
    toast('Please log in first');
    openModal('auth-modal');
    return;
  }
  document.getElementById(id).classList.remove('hidden');
}
 
function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}
 
function closeOnOverlay(e, id) {
  if (e.target === e.currentTarget) closeModal(id);
}
 
// ── AUTH TABS ─────────────────────────────────────────────
function switchTab(tab) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
  document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
}
 
// ── REGISTER ─────────────────────────────────────────────
async function register() {
  const name     = document.getElementById('reg-name').value.trim();
  const email    = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const errEl    = document.getElementById('reg-error');
 
  errEl.classList.add('hidden');
  if (!name || !email || !password) { showErr(errEl, 'All fields required'); return; }
 
  const btn = document.querySelector('#register-form .form-btn');
  btn.disabled = true; btn.textContent = 'Creating…';
 
  try {
    const res  = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await res.json();
    if (!res.ok) { showErr(errEl, data.message); return; }
 
    saveAuth(data);
    closeModal('auth-modal');
    toast(`Welcome, ${data.name}! 🎉`);
  } catch {
    showErr(errEl, 'Network error. Is the server running?');
  } finally {
    btn.disabled = false; btn.textContent = 'Create account →';
  }
}
 
// ── LOGIN ────────────────────────────────────────────────
async function login() {
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const errEl    = document.getElementById('login-error');
 
  errEl.classList.add('hidden');
  if (!email || !password) { showErr(errEl, 'Both fields required'); return; }
 
  const btn = document.querySelector('#login-form .form-btn');
  btn.disabled = true; btn.textContent = 'Logging in…';
 
  try {
    const res  = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) { showErr(errEl, data.message); return; }
 
    saveAuth(data);
    closeModal('auth-modal');
    toast(`Welcome back, ${data.name}!`);
  } catch {
    showErr(errEl, 'Network error. Is the server running?');
  } finally {
    btn.disabled = false; btn.textContent = 'Login →';
  }
}
 
function saveAuth(data) {
  token = data.token;
  user  = { name: data.name, email: data.email };
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  updateNavUI();
}
 
// ── LOAD EVENTS ───────────────────────────────────────────
async function loadEvents() {
  const list = document.getElementById('events-list');
  try {
    const res    = await fetch(`${API}/events`);
    const events = await res.json();
 
    // update stat counter
    document.getElementById('stat-events').textContent =
      events.length > 0 ? events.length + '+' : '0';
 
    if (events.length === 0) {
      list.innerHTML = '<p class="loading-row">No events yet. Be the first to create one!</p>';
      return;
    }
 
    list.innerHTML = events.map(ev => buildEventRow(ev)).join('');
  } catch {
    list.innerHTML = '<p class="loading-row">Could not load events. Check your connection.</p>';
  }
}
 
function buildEventRow(ev) {
  const d      = new Date(ev.date);
  const month  = d.toLocaleString('en', { month: 'short' }).toUpperCase();
  const day    = d.getDate();
  const status = ev.status || 'upcoming';
 
  const badgeMap = {
    live:     '<span class="event-badge live">Live</span>',
    upcoming: '<span class="event-badge upcoming">Soon</span>',
    recorded: '<span class="event-badge recorded">Replay</span>'
  };
 
  const btnLabel = status === 'recorded' ? 'Watch' : status === 'live' ? 'Join' : 'Register';
  const isHost   = user && ev.host && (ev.host._id === user._id || ev.hostName === user.name);
 
  return `
    <div class="event-row" data-id="${ev._id}">
      <div class="event-date">
        <span>${month}</span>
        <strong>${day}</strong>
      </div>
      <div class="event-info">
        <p class="event-cat">${ev.category || 'General'}</p>
        <p class="event-title">${ev.title}</p>
        <p class="event-meta">${ev.hostName || 'Unknown'} &nbsp;·&nbsp; ${ev.attendees?.length || 0} registered</p>
      </div>
      ${badgeMap[status] || badgeMap.upcoming}
      ${isHost
        ? `<button class="btn-event" style="border-color:#dc2626;color:#dc2626" onclick="deleteEvent('${ev._id}')">Delete</button>`
        : `<button class="btn-event" onclick="registerForEvent('${ev._id}', this)">${btnLabel}</button>`
      }
    </div>`;
}
 
// ── REGISTER FOR EVENT ─────────────────────────────────────
async function registerForEvent(eventId, btn) {
  if (!token) { toast('Login to register for events'); openModal('auth-modal'); return; }
 
  btn.disabled = true; btn.textContent = '…';
  try {
    const res  = await fetch(`${API}/attendees/${eventId}/register`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (!res.ok) { toast(data.message); return; }
    toast(`Registered! 🎉 (${data.count} total)`);
    btn.textContent = '✓ Registered';
    btn.style.background = '#dcfce7';
    btn.style.borderColor = '#166534';
    btn.style.color = '#166534';
  } catch {
    toast('Network error');
  } finally {
    btn.disabled = false;
  }
}
 
// ── CREATE EVENT ──────────────────────────────────────────
async function createEvent() {
  const title    = document.getElementById('ev-title').value.trim();
  const category = document.getElementById('ev-category').value.trim();
  const date     = document.getElementById('ev-date').value;
  const desc     = document.getElementById('ev-desc').value.trim();
  const errEl    = document.getElementById('ev-error');
 
  errEl.classList.add('hidden');
  if (!title || !date) { showErr(errEl, 'Title and date are required'); return; }
 
  const btn = document.querySelector('#create-event-modal .form-btn');
  btn.disabled = true; btn.textContent = 'Publishing…';
 
  try {
    const res  = await fetch(`${API}/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ title, category, date, description: desc })
    });
    const data = await res.json();
    if (!res.ok) { showErr(errEl, data.message); return; }
 
    closeModal('create-event-modal');
    toast('Event published! 🚀');
    loadEvents();
    // clear form
    ['ev-title','ev-category','ev-date','ev-desc'].forEach(id => document.getElementById(id).value = '');
  } catch {
    showErr(errEl, 'Network error. Is the server running?');
  } finally {
    btn.disabled = false; btn.textContent = 'Publish event →';
  }
}
 
// ── DELETE EVENT ──────────────────────────────────────────
async function deleteEvent(eventId) {
  if (!confirm('Delete this event? This cannot be undone.')) return;
  try {
    const res = await fetch(`${API}/events/${eventId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) { toast('Could not delete event'); return; }
    toast('Event deleted');
    loadEvents();
  } catch {
    toast('Network error');
  }
}
 
// ── HELPERS ───────────────────────────────────────────────
function showErr(el, msg) {
  el.textContent = msg;
  el.classList.remove('hidden');
}
 
let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3000);
}
 
// ── SCROLL REVEAL ─────────────────────────────────────────
function initReveal() {
  const els = document.querySelectorAll('section, .feature, .plan');
  els.forEach(el => el.classList.add('reveal'));
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((e, i) => {
      if (e.isIntersecting) {
        setTimeout(() => e.target.classList.add('visible'), i * 60);
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.08 });
  els.forEach(el => obs.observe(el));
}
 
// ── NAV SHADOW ────────────────────────────────────────────
function initNavShadow() {
  const nav = document.querySelector('nav');
  window.addEventListener('scroll', () => {
    nav.style.boxShadow = window.scrollY > 10 ? '0 1px 20px rgba(0,0,0,.06)' : 'none';
  });
}