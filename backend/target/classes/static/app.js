/* ==========================================================================
   1. State, DOM Helpers & API Client
   ========================================================================== */

let mode = 'login';
let role = 'CITIZEN';
let user = null;
let active = 'Dashboard';
let complaints = [];
let chartRefs = [];

let complaintLeaflet = null;
let complaintMarker = null;
let selectedImages = [];
let similarTimer = null;

const $ = (id) => document.getElementById(id);

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || 'Request failed');
  return data;
}

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

/* ==========================================================================
   2. Authentication & Session
   ========================================================================== */

function openAuth(m, r) {
  mode = m;
  role = r;
  setAuthMode(m);
  setRole(r);
  $('authModal').classList.remove('hidden');
  $('authMessage').textContent = '';
}

function closeAuth() {
  $('authModal').classList.add('hidden');
}

function setAuthMode(m) {
  mode = m;
  $('loginTab').classList.toggle('selected', m === 'login');
  $('registerTab').classList.toggle('selected', m === 'register');
  $('authTitle').textContent = m === 'login' ? 'Welcome back' : 'Create your citizen account';
  renderAuthFields();
}

function setRole(r) {
  role = r;
  $('citRole').classList.toggle('selected', r === 'CITIZEN');
  $('admRole').classList.toggle('selected', r === 'ADMIN');
  if (r === 'ADMIN' && mode === 'register') {
    $('authTitle').textContent = 'Administrator registration';
  }
  renderAuthFields();
}

function field(label, name, type = 'text', required = true, wide = false) {
  const reqAttr = required ? 'required' : '';
  const minAttr = name === 'password' ? 'minlength="8"' : '';
  return `
    <div class="field ${wide ? 'wide' : ''}">
      <label>${label}</label>
      <input name="${name}" type="${type}" ${reqAttr} placeholder="Enter ${label.toLowerCase()}" ${minAttr}>
    </div>
  `;
}

function renderAuthFields() {
  let html = '';

  if (mode === 'register' && role === 'CITIZEN') {
    html =
      field('Full name', 'fullName') +
      field('Email address', 'email', 'email') +
      field('Phone number', 'phone', 'tel') +
      field('Ward / Zone', 'ward') +
      field('Residential address', 'address', 'text', true, true) +
      field('Password', 'password', 'password') +
      field('Confirm password', 'confirmPassword', 'password');
  } else if (mode === 'register') {
    html =
      field('Administrator name', 'name') +
      field('Official email', 'email', 'email') +
      field('Password', 'password', 'password') +
      field('Confirm password', 'confirmPassword', 'password');
  } else {
    html =
      field('Email address', 'email', 'email') +
      field('Password', 'password', 'password');
  }

  $('dynamicFields').innerHTML = html;
  $('authSubmit').textContent = mode === 'login' ? 'Sign in securely →' : 'Create account →';
}

$('authForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  $('authMessage').textContent = '';

  if (mode === 'register' && f.password !== f.confirmPassword) {
    $('authMessage').textContent = 'Passwords do not match';
    return;
  }

  try {
    const endpoint =
      mode === 'login'
        ? '/auth/login'
        : '/auth/register/' + (role === 'ADMIN' ? 'admin' : 'citizen');

    const result = await api(endpoint, {
      method: 'POST',
      body: JSON.stringify(f),
    });

    if (mode === 'register') {
      $('authMessage').style.color = '#16845b';
      $('authMessage').textContent = 'Account created. Please sign in.';
      setAuthMode('login');
      return;
    }

    if (result.role !== role) {
      $('authMessage').textContent = 'This account does not have the selected role.';
      return;
    }

    user = result;
    sessionStorage.setItem('smartcity-user', JSON.stringify(user));
    closeAuth();
    showWorkspace();
    startApp();
  } catch (err) {
    $('authMessage').textContent = err.message;
  }
});

async function logout() {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch (_) {}

  user = null;
  sessionStorage.removeItem('smartcity-user');
  $('app').classList.add('hidden');
  document.querySelector('.topline')?.classList.remove('hidden');
  document.querySelector('header.nav')?.classList.remove('hidden');
  $('public').classList.remove('hidden');
  document.querySelector('footer')?.classList.remove('hidden');
  window.scrollTo(0, 0);
}

async function restoreSession() {
  try {
    const res = await fetch('/api/auth/me');
    if (!res.ok) return;
    user = await res.json();
    sessionStorage.setItem('smartcity-user', JSON.stringify(user));
    showWorkspace();
    startApp();
  } catch (_) {}
}

/* ==========================================================================
   3. Workspace Shell & Shared UI Builders
   ========================================================================== */

function showWorkspace() {
  document.querySelector('.topline')?.classList.add('hidden');
  document.querySelector('header.nav')?.classList.add('hidden');
  $('public').classList.add('hidden');
  document.querySelector('footer')?.classList.add('hidden');
  $('app').classList.remove('hidden');
}

function icon(name) {
  return (
    {
      Dashboard: '▦',
      'Add Complaint': '＋',
      'My Complaints': '▤',
      'Track Complaint': '⌕',
      'Manage Complaints': '▣',
      'Manage Citizens': '♙',
      'Track Complaints': '⌕',
      Reports: '▥',
      Announcements: '▧',
      Notifications: '♢',
      Profile: '⚙',
    }[name] || '•'
  );
}

function startApp() {
  const displayName = user.fullName || user.name;
  $('sideName').textContent = displayName;
  $('topName').textContent = displayName;
  $('topRoleBadge').textContent = user.role;
  $('avatar').textContent = (displayName || 'U')[0].toUpperCase();
  $('sideRole').textContent = user.role;

  const nav =
    user.role === 'ADMIN'
      ? [
          'Dashboard',
          'Manage Complaints',
          'Manage Citizens',
          'Track Complaints',
          'Complaint Map',
          'Reports',
          'Announcements',
          'Profile',
        ]
      : [
          'Dashboard',
          'Add Complaint',
          'My Complaints',
          'Community Complaints',
          'Track Complaint',
          'Notifications',
          'Profile',
        ];

  $('sideNav').innerHTML = nav
    .map(
      (n) =>
        `<button class="${n === 'Dashboard' ? 'active' : ''}" onclick="showPage('${n}',this)">${icon(n)} ${n}</button>`
    )
    .join('');

  showPage('Dashboard');
}

async function showPage(page, el) {
  active = page;
  $('pageTitle').textContent = page;
  $('crumb').textContent = page.toUpperCase();

  if (el) {
    document.querySelectorAll('#sideNav button').forEach((btn) => btn.classList.remove('active'));
    el.classList.add('active');
  }

  try {
    if (user.role === 'ADMIN') await adminPage(page);
    else await citizenPage(page);
  } catch (err) {
    $('view').innerHTML = `<div class="panel">${esc(err.message)}</div>`;
  }
}

function card(label, value) {
  return `<div class="dashCard"><small>${label}</small><strong>${value}</strong></div>`;
}

function badge(status) {
  const s = status || 'PENDING';
  return `<span class="badge ${s}">${s.replace('_', ' ')}</span>`;
}

function table(rows, heads) {
  const empty = '<tr><td colspan="8" class="empty">No records to display yet.</td></tr>';
  return `
    <div class="tableWrap">
      <table>
        <thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${rows || empty}</tbody>
      </table>
    </div>
  `;
}

function fhtml(label, name, required = true, type = 'text') {
  return `
    <div class="field">
      <label>${label}${required ? ' *' : ''}</label>
      <input name="${name}" type="${type}" ${required ? 'required' : ''} placeholder="Enter ${label.toLowerCase()}">
    </div>
  `;
}

/* ==========================================================================
   4. Citizen Workflows
   ========================================================================== */

async function citizenPage(page) {
  const list = await api('/complaints/citizen/' + user.id);
  complaints = list;

  const total = list.length;
  const progress = list.filter((c) => ['IN_PROGRESS', 'UNDER_REVIEW'].includes(c.status)).length;
  const resolved = list.filter((c) => c.status === 'RESOLVED').length;
  const rejected = list.filter((c) => c.status === 'REJECTED').length;

  const recentRows = list
    .slice(0, 7)
    .map(
      (c) => `
      <tr>
        <td><b>${esc(c.complaintCode)}</b></td>
        <td>${esc(c.title)}</td>
        <td>${esc(c.category)}</td>
        <td>${new Date(c.createdAt).toLocaleDateString()}</td>
        <td>${badge(c.status)}</td>
        <td><button class="smallBtn" onclick="viewComplaint(${c.id})">View</button></td>
      </tr>
    `
    )
    .join('');

  if (page === 'Dashboard') {
    $('view').innerHTML = `
      <div class="welcome">
        <div>
          <h2>Welcome, ${esc(user.fullName)} 👋</h2>
          <p>Here is the latest overview of your civic complaints and service requests.</p>
        </div>
        <button class="btn primary" onclick="showPage('Add Complaint')">＋ Add complaint</button>
      </div>
      <div class="dashCards">
        ${card('TOTAL COMPLAINTS', total)}
        ${card('IN PROGRESS', progress)}
        ${card('RESOLVED', resolved)}
        ${card('REJECTED', rejected)}
      </div>
      <div class="panel">
        <div class="panelHead">
          <h3>Recent complaints</h3>
          <button class="smallBtn" onclick="showPage('My Complaints')">View all</button>
        </div>
        ${table(recentRows, ['COMPLAINT ID', 'TITLE', 'CATEGORY', 'DATE', 'STATUS', 'ACTION'])}
      </div>
    `;
    return;
  }

  if (page === 'Add Complaint') {
    const categories = [
      'Road Damage',
      'Garbage Collection',
      'Streetlight Issues',
      'Water Supply',
      'Drainage',
      'Public Safety',
      'Other',
    ];

    $('view').innerHTML = `
      <div class="panel">
        <div class="panelHead">
          <h3>Submit a civic complaint</h3>
          <small>Fields marked * are required</small>
        </div>
        <form id="complaintForm">
          <div class="formGrid">
            ${fhtml('Complaint title', 'title', true)}
            <div class="field">
              <label>Category *</label>
              <select name="category" required>
                <option value="">Select category</option>
                ${categories.map((x) => `<option>${x}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Priority</label>
              <select name="priority">
                <option>MEDIUM</option>
                <option>LOW</option>
                <option>HIGH</option>
                <option>URGENT</option>
              </select>
            </div>
            ${fhtml('Location / Address', 'location', true)}
            <div class="field wide">
              <button type="button" class="smallBtn" onclick="getLiveLocation()">Use my live location</button>
              <small id="geoMessage"></small>
              <div id="complaintMap" style="height:220px;margin-top:10px;border-radius:12px"></div>
              <input type="hidden" name="latitude">
              <input type="hidden" name="longitude">
              <input type="hidden" name="locationAccuracy">
            </div>
            ${fhtml('Ward / Zone', 'ward', true)}
            <div class="field wide">
              <label>Description *</label>
              <textarea name="description" rows="4" required placeholder="Describe the issue in detail..."></textarea>
            </div>
            <div class="field wide">
              <label>Photos (up to 5, 5 MB each)</label>
              <input id="complaintImages" type="file" accept="image/jpeg,image/png,image/webp" multiple>
              <div id="imagePreviews" class="media-previews"></div>
            </div>
            <div class="field wide">
              <label>Video (one MP4/WebM, max 30 MB)</label>
              <input id="complaintVideo" type="file" accept="video/mp4,video/webm">
            </div>
            <div id="similarPanel"></div>
          </div>
          <button class="btn primary" id="submitComplaintBtn" type="submit">Submit complaint →</button>
          <p class="message" id="formMsg"></p>
        </form>
      </div>
    `;

    initComplaintMap();
    $('complaintImages').onchange = previewImages;

    const form = $('complaintForm');

form.onsubmit = async (e) => {
    e.preventDefault();

    const submitBtn = $('submitComplaintBtn');
    const formMsg = $('formMsg');

    if (submitBtn.disabled) return;

    submitBtn.disabled = true;
    submitBtn.innerHTML =
        '<span class="loading-spinner"></span> Sending...';

    formMsg.textContent = '';

    try {
        const d = Object.fromEntries(new FormData(form));

        const fd = new FormData();
        fd.append(
            'complaint',
            new Blob([JSON.stringify(d)], {
                type: 'application/json'
            })
        );

        [...$('complaintImages').files].forEach((f) => {
            fd.append('images', f);
        });

        const video = $('complaintVideo').files[0];
        if (video) fd.append('video', video);

        const res = await fetch('/api/complaints', {
            method: 'POST',
            body: fd
        });

        const created = await res.json();

        if (!res.ok) {
            throw new Error(created.message || 'Upload failed');
        }

        formMsg.textContent =
            'Complaint submitted successfully: ' + created.complaintCode;

        form.reset();
        $('imagePreviews').innerHTML = '';
        selectedImages = [];

    } catch (err) {
        formMsg.textContent = err.message;

    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Submit complaint →';
    }
};

    form.querySelector('[name=title]').addEventListener('input', checkSimilar);
    form.querySelector('[name=description]').addEventListener('input', checkSimilar);
    return;
  }

  if (page === 'My Complaints') {
    const rows = list
      .map(
        (c) => `
        <tr>
          <td><b>${esc(c.complaintCode)}</b></td>
          <td>${esc(c.title)}</td>
          <td>${esc(c.category)}</td>
          <td>${new Date(c.createdAt).toLocaleDateString()}</td>
          <td>${badge(c.status)}</td>
          <td>
            <button class="smallBtn" onclick="viewComplaint(${c.id})">View</button>
            ${c.status === 'PENDING' ? `<button class="smallBtn" onclick="deleteComplaint(${c.id})">Delete</button>` : ''}
          </td>
        </tr>
      `
      )
      .join('');

    $('view').innerHTML = `
      <div class="panel">
        <div class="panelHead">
          <h3>All submitted complaints</h3>
          <button class="btn primary" onclick="showPage('Add Complaint')">＋ New complaint</button>
        </div>
        ${table(rows, ['ID', 'TITLE', 'CATEGORY', 'DATE', 'STATUS', 'ACTIONS'])}
      </div>
    `;
    return;
  }

  if (page === 'Community Complaints') {
    await communityPage();
    return;
  }

  if (page === 'Track Complaint') {
    $('view').innerHTML = `
      <div class="panel">
        <h3>Track your complaint</h3>
        <p style="font-size:11px;color:#718398">Enter your complaint reference number to see its latest status.</p>
        <div style="display:flex;gap:8px;max-width:550px">
          <input id="trackCode" class="input" placeholder="e.g. SCG-123456789">
          <button class="btn primary" onclick="submitTrackCode()">Track</button>
        </div>
        <div id="trackResult"></div>
      </div>
    `;
    return;
  }

  if (page === 'Notifications') {
    const notices = list
      .filter((c) => c.adminRemarks)
      .map(
        (c) => `
        <div class="notice">
          <b>${esc(c.complaintCode)} • ${esc(c.status)}</b>
          <p>${esc(c.adminRemarks)}</p>
        </div>
      `
      )
      .join('');

    $('view').innerHTML = `
      <div class="panel">
        <h3>Notifications & updates</h3>
        <p class="empty">Your complaint status updates will appear here.</p>
        ${notices}
      </div>
    `;
    return;
  }

  if (page === 'Profile') {
    $('view').innerHTML = `
      <div class="panel">
        <h3>Citizen profile</h3>
        <div class="formGrid">
          ${fhtml('Full name', 'fullName', false)}
          ${fhtml('Email address', 'email', false, 'email')}
          ${fhtml('Phone number', 'phone', false, 'tel')}
          ${fhtml('Ward / Zone', 'ward', false)}
          <div class="field wide">
            <label>Address</label>
            <input value="${esc(user.address || '')}" disabled>
          </div>
        </div>
        <p class="message">Profile details are read-only in this demonstration build.</p>
      </div>
    `;
  }
}

async function viewComplaint(id) {
  const [c, hist, media] = await Promise.all([
    api('/complaints/' + id),
    api('/complaints/' + id + '/history'),
    api('/complaints/' + id + '/media'),
  ]);

  const hasCoords = c.latitude && c.longitude;
  const mapHtml = hasCoords
    ? `<div id="detailMap" style="height:180px;border-radius:12px"></div>
       <a target="_blank" rel="noopener" href="https://www.google.com/maps?q=${c.latitude},${c.longitude}">Open in Google Maps</a>`
    : 'Location coordinates not available.';

  $('view').innerHTML = `
    <div class="panel">
      <button class="smallBtn" onclick="showPage('My Complaints')">← Back</button>
      <h3>${esc(c.title)} <span style="float:right">${badge(c.status)}</span></h3>
      <p>Reference: ${esc(c.complaintCode)} • ${esc(c.category)} • ${esc(c.ward)}</p>
      <p>${esc(c.description)}</p>
      <p><b>Location:</b> ${esc(c.location)}</p>
      ${mapHtml}
      <p><b>Priority:</b> ${esc(c.priority)} • <b>Community votes:</b> ${c.voteCount || 0}</p>
      <h3>Attachments</h3>
      ${mediaGallery(media)}
      <p><b>Administrator remarks:</b> ${esc(c.adminRemarks || 'No remarks yet.')}</p>
      <h3>Status timeline</h3>
      <div class="timeline">
        ${hist
          .map(
            (h) => `
          <div class="timelineItem">
            <b>${esc(h.status)}</b>
            <p>${esc(h.remark)} • ${new Date(h.updatedAt).toLocaleString()}</p>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  if (hasCoords) miniMap('detailMap', c.latitude, c.longitude);
}

async function deleteComplaint(id) {
  if (!confirm('Delete this pending complaint?')) return;
  try {
    await api('/complaints/' + id, { method: 'DELETE' });
    showPage('My Complaints');
  } catch (err) {
    alert(err.message);
  }
}

async function submitTrackCode() {
  const code = $('trackCode').value.trim();
  const match = complaints.find((x) => x.complaintCode === code);
  if (!match) {
    $('trackResult').innerHTML = '<p class="message">No matching complaint found in your account.</p>';
    return;
  }
  await viewComplaint(match.id);
}

async function communityPage() {
  const query = user.ward ? '?ward=' + encodeURIComponent(user.ward) : '';
  const rows = await api('/community/complaints' + query);

  const items = rows
    .map(
      (c) => `
      <article class="notice">
        <b>${esc(c.title)}</b>
        <p>${esc(c.category)} · ${esc(c.ward)} · ${esc(c.status)} · ${c.voteCount} votes</p>
        <button class="smallBtn" onclick="supportComplaint(${c.id})">Vote to support</button>
      </article>
    `
    )
    .join('');

  $('view').innerHTML = `
    <div class="panel">
      <h3>Community Complaints</h3>
      <p>Support open civic complaints reported in your ward.</p>
      ${items || '<p>No open complaints in your ward.</p>'}
    </div>
  `;
}

async function supportComplaint(id) {
  await api('/complaints/' + id + '/votes', { method: 'POST' });
  toast('Your vote has been added.');
  showPage('Community Complaints');
}

/* ==========================================================================
   5. Admin Workflows
   ========================================================================== */

const STATUSES = ['PENDING', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'DUPLICATE'];

async function adminPage(page) {
  const [all, citizens] = await Promise.all([api('/complaints'), api('/citizens')]);
  complaints = all;

  const resolved = all.filter((c) => c.status === 'RESOLVED').length;
  const pending = all.filter((c) => c.status === 'PENDING').length;
  const progress = all.filter((c) => c.status === 'IN_PROGRESS').length;
  const rejected = all.filter((c) => c.status === 'REJECTED').length;

  if (page === 'Dashboard') {
    const latestRows = all
      .slice(-8)
      .reverse()
      .map(
        (c) => `
        <tr>
          <td>${esc(c.complaintCode)}</td>
          <td>${esc(c.citizenName || 'Citizen')}</td>
          <td>${esc(c.category)}</td>
          <td>${badge(c.status)}</td>
        </tr>
      `
      )
      .join('');

    $('view').innerHTML = `
      <div class="welcome">
        <div>
          <h2>Municipal operations overview</h2>
          <p>Monitor citizen activity and coordinate timely civic service delivery.</p>
        </div>
      </div>
      <div class="dashCards">
        ${card('REGISTERED CITIZENS', citizens.length)}
        ${card('TOTAL COMPLAINTS', all.length)}
        ${card('PENDING', pending)}
        ${card('IN PROGRESS', progress)}
        ${card('RESOLVED', resolved)}
        ${card('REJECTED', rejected)}
      </div>
      <div class="chartGrid">
        <div class="panel"><h3>Complaints by category</h3><canvas id="categoryChart"></canvas></div>
        <div class="panel"><h3>Complaint status</h3><canvas id="statusChart"></canvas></div>
      </div>
      <div class="panel">
        <h3>Latest complaints</h3>
        ${table(latestRows, ['ID', 'CITIZEN', 'CATEGORY', 'STATUS'])}
      </div>
    `;
    setTimeout(() => drawCharts(all), 50);
    return;
  }

  if (page === 'Manage Complaints') {
    $('view').innerHTML = `
      <div class="panel">
        <div class="panelHead">
          <h3>Complaint operations</h3>
          <select id="statusFilter" onchange="filterAdmin()">
            <option value="">All statuses</option>
            ${STATUSES.map((x) => `<option>${x}</option>`).join('')}
          </select>
        </div>
        <div id="adminComplaintTable">${adminTable(all)}</div>
      </div>
    `;
    return;
  }

  if (page === 'Manage Citizens') {
    $('view').innerHTML = `
      <div class="panel">
        <h3>Registered citizens</h3>
        <div class="field">
          <input id="citizenSearch" placeholder="Search name, email or ward..." oninput="filterCitizens()">
        </div>
        <div id="citizenTable">${citizenTable(citizens)}</div>
      </div>
    `;
    return;
  }

  if (page === 'Track Complaints') {
    $('view').innerHTML = `
      <div class="panel">
        <h3>Track any complaint</h3>
        <div style="display:flex;gap:8px;max-width:550px">
          <input id="adminTrack" class="input" placeholder="Complaint reference ID">
          <button class="btn primary" onclick="submitAdminTrack()">Search</button>
        </div>
        <div id="adminTrackResult"></div>
      </div>
    `;
    return;
  }

  if (page === 'Complaint Map') {
    renderComplaintMap(all);
    return;
  }

  if (page === 'Reports') {
    const rows = all
      .map(
        (c) => `
        <tr>
          <td>${esc(c.complaintCode)}</td>
          <td>${esc(c.category)}</td>
          <td>${esc(c.ward)}</td>
          <td>${esc(c.priority)}</td>
          <td>${badge(c.status)}</td>
          <td>${new Date(c.createdAt).toLocaleDateString()}</td>
        </tr>
      `
      )
      .join('');

    $('view').innerHTML = `
      <div class="panel">
        <div class="panelHead">
          <h3>Complaint summary report</h3>
          <button class="btn primary" onclick="exportCSV()">↓ Export CSV</button>
        </div>
        ${table(rows, ['ID', 'CATEGORY', 'WARD', 'PRIORITY', 'STATUS', 'DATE'])}
      </div>
    `;
    return;
  }

  if (page === 'Announcements') {
    $('view').innerHTML = `
      <div class="panel">
        <h3>Publish city announcement</h3>
        <form id="noticeForm">
          <div class="field"><label>Notice title</label><input name="title" required></div>
          <div class="field"><label>Message</label><textarea name="message" rows="4" required></textarea></div>
          <button class="btn primary">Publish notice</button>
          <p class="message" id="noticeMsg"></p>
        </form>
      </div>
    `;

    $('noticeForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api('/announcements', {
          method: 'POST',
          body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
        });
        $('noticeMsg').textContent = 'Announcement published.';
      } catch (err) {
        $('noticeMsg').textContent = err.message;
      }
    };
    return;
  }

  if (page === 'Profile') {
    $('view').innerHTML = `
      <div class="panel">
        <h3>Administrator profile</h3>
        <p>${esc(user.name)}</p>
        <p>${esc(user.email)}</p>
        <p class="message">Signed in with administrator privileges.</p>
      </div>
    `;
  }
}

function adminTable(list) {
  const rows = list
    .map(
      (c) => `
      <tr>
        <td><b>${esc(c.complaintCode)}</b></td>
        <td>${esc(c.citizenName || 'Citizen')}</td>
        <td>${esc(c.category)}</td>
        <td>${esc(c.ward)}</td>
        <td>${badge(c.status)}</td>
        <td>
          <select id="st${c.id}">
            ${STATUSES.map((s) => `<option ${c.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </td>
        <td>
          <button class="smallBtn" onclick="updateStatus(${c.id})">Update</button>
          <button class="smallBtn" onclick="adminView(${c.id})">View</button>
        </td>
      </tr>
    `
    )
    .join('');

  return table(rows, [
    'REFERENCE',
    'CITIZEN',
    'CATEGORY',
    'WARD',
    'CURRENT STATUS',
    'SET STATUS',
    'ACTION',
  ]);
}

function citizenTable(list) {
  const rows = list
    .map(
      (c) => `
      <tr>
        <td>${esc(c.fullName)}</td>
        <td>${esc(c.email)}</td>
        <td>${esc(c.phone || '—')}</td>
        <td>${esc(c.ward || '—')}</td>
        <td>${c.active ? 'Active' : 'Inactive'}</td>
      </tr>
    `
    )
    .join('');

  return table(rows, ['NAME', 'EMAIL', 'PHONE', 'WARD', 'ACCOUNT']);
}

function filterAdmin() {
  const v = $('statusFilter').value;
  $('adminComplaintTable').innerHTML = adminTable(
    complaints.filter((c) => !v || c.status === v)
  );
}

async function updateStatus(id) {
  const status = $('st' + id).value;
  const remark = prompt('Add an update / remark for the citizen:', 'Your complaint status has been updated.');
  try {
    await api('/complaints/' + id + '/status', {
      method: 'PUT',
      body: JSON.stringify({ status, adminRemarks: remark || '' }),
    });
    showPage('Manage Complaints');
  } catch (err) {
    alert(err.message);
  }
}

async function adminView(id) {
  const [c, h, m] = await Promise.all([
    api('/complaints/' + id),
    api('/complaints/' + id + '/history'),
    api('/complaints/' + id + '/media'),
  ]);

  const hasCoords = c.latitude && c.longitude;

  $('view').innerHTML = `
    <div class="panel">
      <button class="smallBtn" onclick="showPage('Manage Complaints')">← Back</button>
      <h3>${esc(c.complaintCode)} — ${esc(c.title)}</h3>
      <p>${esc(c.description)}</p>
      <p>${esc(c.citizenName)} • ${esc(c.citizenEmail)} • ${esc(c.location)}</p>
      <p>Community votes: ${c.voteCount || 0}</p>
      ${mediaGallery(m)}
      <div id="adminDetailMap" style="height:180px"></div>
      ${hasCoords ? `<a target="_blank" rel="noopener" href="https://www.google.com/maps?q=${c.latitude},${c.longitude}">Open in Google Maps</a>` : ''}
      <div class="timeline">
        ${h
          .map(
            (x) => `
          <div class="timelineItem">
            <b>${esc(x.status)}</b>
            <p>${esc(x.remark)}</p>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  if (hasCoords) miniMap('adminDetailMap', c.latitude, c.longitude);
}

function filterCitizens() {
  const q = $('citizenSearch').value.toLowerCase();
  api('/citizens').then((a) => {
    $('citizenTable').innerHTML = citizenTable(
      a.filter((c) => [c.fullName, c.email, c.ward].join(' ').toLowerCase().includes(q))
    );
  });
}

async function submitAdminTrack() {
  const code = $('adminTrack').value.trim();
  const match = complaints.find((x) => x.complaintCode === code);
  if (match) adminView(match.id);
  else $('adminTrackResult').textContent = 'Complaint not found.';
}

function exportCSV() {
  const rows = [
    ['Complaint ID', 'Citizen', 'Category', 'Ward', 'Priority', 'Status', 'Created'],
    ...complaints.map((c) => [
      c.complaintCode,
      c.citizenName,
      c.category,
      c.ward,
      c.priority,
      c.status,
      c.createdAt,
    ]),
  ];
  const csv = rows
    .map((r) => r.map((x) => '"' + String(x ?? '').replaceAll('"', '""') + '"').join(','))
    .join('\n');

  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'smart-city-complaints.csv';
  link.click();
  URL.revokeObjectURL(url);
}

function drawCharts(all) {
  const cats = {};
  all.forEach((c) => {
    cats[c.category] = (cats[c.category] || 0) + 1;
  });

  chartRefs.forEach((c) => c.destroy());
  chartRefs = [];

  if ($('categoryChart')) {
    chartRefs.push(
      new Chart($('categoryChart'), {
        type: 'doughnut',
        data: {
          labels: Object.keys(cats),
          datasets: [
            {
              data: Object.values(cats),
              backgroundColor: ['#1769aa', '#16845b', '#e6ae45', '#8b78c9', '#55a9b7', '#d77b68'],
            },
          ],
        },
        options: { plugins: { legend: { position: 'bottom' } } },
      })
    );
  }

  if ($('statusChart')) {
    const trackedStatuses = ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'DUPLICATE'];
    chartRefs.push(
      new Chart($('statusChart'), {
        type: 'bar',
        data: {
          labels: ['Pending', 'In progress', 'Resolved', 'Rejected', 'Duplicate'],
          datasets: [
            {
              label: 'Complaints',
              data: trackedStatuses.map((s) => all.filter((c) => c.status === s).length),
              backgroundColor: '#287bb2',
              borderRadius: 5,
            },
          ],
        },
        options: {
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
        },
      })
    );
  }
}

/* ==========================================================================
   6. Maps, Media & Duplicate Detection
   ========================================================================== */

function initComplaintMap() {
  if (!window.L || !$('complaintMap')) return;
  if (complaintLeaflet) complaintLeaflet.remove();

  complaintLeaflet = L.map('complaintMap').setView([16.3067, 80.4365], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap',
  }).addTo(complaintLeaflet);

  complaintMarker = L.marker([16.3067, 80.4365], { draggable: true }).addTo(complaintLeaflet);
  complaintMarker.on('dragend', () => {
    const pos = complaintMarker.getLatLng();
    setMapPoint(pos.lat, pos.lng);
  });

  setTimeout(() => complaintLeaflet.invalidateSize(), 200);
}

function setMapPoint(lat, lon, accuracy) {
  const form = $('complaintForm');
  if (!form) return;

  form.elements.latitude.value = lat;
  form.elements.longitude.value = lon;
  if (accuracy) form.elements.locationAccuracy.value = accuracy;
  if (complaintMarker) complaintMarker.setLatLng([lat, lon]);
  if (complaintLeaflet) complaintLeaflet.setView([lat, lon], 16);

  fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`)
    .then((r) => r.json())
    .then((x) => {
      if (x.display_name && !form.elements.location.value) {
        form.elements.location.value = x.display_name;
      }
    })
    .catch(() => {});
}

function getLiveLocation() {
  const msg = $('geoMessage');
  if (!navigator.geolocation) {
    msg.textContent = 'Location is unavailable in this browser. Enter the address manually.';
    return;
  }

  msg.textContent = 'Requesting your location…';
  navigator.geolocation.getCurrentPosition(
    (p) => {
      setMapPoint(p.coords.latitude, p.coords.longitude, p.coords.accuracy);
      msg.textContent = 'Location captured. Drag the map pin to fine-tune.';
    },
    (e) => {
      msg.textContent =
        e.code === 1
          ? 'Permission denied. Allow location access or enter the address manually.'
          : e.code === 3
            ? 'Location request timed out. Try again or enter the address manually.'
            : 'Unable to get location. Enter the address manually.';
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
  );
}

function previewImages(e) {
  const files = [...e.target.files];
  if (files.length > 5 || files.some((f) => f.size > 5 * 1024 * 1024)) {
    toast('Choose up to 5 images, each no larger than 5 MB.');
    e.target.value = '';
    return;
  }

  selectedImages = files;
  $('imagePreviews').innerHTML = files
    .map(
      (f, i) => `
      <div class="preview">
        <img src="${URL.createObjectURL(f)}" alt="Selected photo">
        <button type="button" onclick="removePreview(${i})">Remove</button>
      </div>
    `
    )
    .join('');
}

function removePreview(index) {
  const inp = $('complaintImages');
  const dt = new DataTransfer();
  [...inp.files].filter((_, n) => n !== index).forEach((f) => dt.items.add(f));
  inp.files = dt.files;
  previewImages({ target: inp });
}

async function checkSimilar() {
  clearTimeout(similarTimer);
  similarTimer = setTimeout(async () => {
    const form = $('complaintForm');
    if (!form) return;

    const d = Object.fromEntries(new FormData(form));
    if (!d.category || !d.latitude || !d.longitude || !d.title) return;

    try {
      const matches = await api('/complaints/similar', {
        method: 'POST',
        body: JSON.stringify(d),
      });

      $('similarPanel').innerHTML = matches.length
        ? `
          <div class="panel">
            <h3>Similar complaints already reported near you</h3>
            ${matches
              .map(
                (x) => `
              <p>
                ${x.thumbnailUrl ? `<img src="${esc(x.thumbnailUrl)}" alt="Complaint thumbnail" style="width:60px;height:45px;object-fit:cover;border-radius:8px;vertical-align:middle">` : ''}
                <b>${esc(x.title)}</b> · ${esc(x.status)} · ${x.distance} m · ${x.voteCount} votes
                <button class="smallBtn" onclick="supportComplaint(${x.id})">Support this complaint (vote)</button>
              </p>
            `
              )
              .join('')}
            <p>You can still submit yours if it is different.</p>
          </div>
        `
        : '';
    } catch (_) {}
  }, 500);
}

function renderComplaintMap(all) {
  const categories = [...new Set(all.map((x) => x.category))];
  $('view').innerHTML = `
    <div class="panel">
      <h3>Complaint Map</h3>
      <div class="formGrid">
        <div class="field">
          <label>Category</label>
          <select id="mapCategory" onchange="filterComplaintMap()">
            <option value="">All categories</option>
            ${categories.map((x) => `<option>${esc(x)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Status</label>
          <select id="mapStatus" onchange="filterComplaintMap()">
            <option value="">All statuses</option>
            ${STATUSES.map((x) => `<option>${x}</option>`).join('')}
          </select>
        </div>
      </div>
      <div id="allComplaintMap" style="height:520px;border-radius:14px"></div>
    </div>
  `;
  window.mapComplaints = all;
  filterComplaintMap();
}

function filterComplaintMap() {
  if (!window.L || !$('allComplaintMap')) return;

  const cat = $('mapCategory').value;
  const st = $('mapStatus').value;
  const filtered = (window.mapComplaints || []).filter(
    (c) => (!cat || c.category === cat) && (!st || c.status === st) && c.latitude && c.longitude
  );

  if (window.allMap) window.allMap.remove();

  window.allMap = L.map('allComplaintMap').setView([16.3067, 80.4365], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap',
  }).addTo(window.allMap);

  const cluster = L.markerClusterGroup ? L.markerClusterGroup() : L.layerGroup();

  filtered.forEach((c) => {
    const color =
      c.status === 'RESOLVED'
        ? '#16a34a'
        : c.status === 'REJECTED'
          ? '#dc2626'
          : c.status === 'IN_PROGRESS'
            ? '#2563eb'
            : '#d97706';

    L.circleMarker([c.latitude, c.longitude], { radius: 9, color, fillOpacity: 0.8 })
      .addTo(cluster)
      .bindPopup(`<b>${esc(c.title)}</b><br>${esc(c.status)} · ${esc(c.category)}`);
  });

  cluster.addTo(window.allMap);
}

function mediaGallery(items) {
  const content = items
    .map((x) =>
      x.type === 'IMAGE'
        ? `<a href="#" onclick="event.preventDefault();openMediaLightbox('/api/media/${x.id}')"><img style="width:120px;height:90px;object-fit:cover;border-radius:10px;cursor:zoom-in" src="/api/media/${x.id}" alt="Complaint attachment"></a>`
        : `<video controls preload="metadata" style="max-width:260px"><source src="/api/media/${x.id}" type="${esc(x.contentType)}"></video>`
    )
    .join('');

  return `<div class="media-previews">${content}</div>`;
}

function miniMap(id, lat, lon) {
  if (!window.L || !$(id)) return;
  const map = L.map(id).setView([lat, lon], 16);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap',
  }).addTo(map);
  L.marker([lat, lon]).addTo(map);
  setTimeout(() => map.invalidateSize(), 100);
}

function openMediaLightbox(src) {
  const overlay = document.createElement('div');
  overlay.className = 'media-lightbox';
  overlay.innerHTML = `<button aria-label="Close image">×</button><img src="${esc(src)}" alt="Full size complaint image">`;
  overlay.querySelector('button').onclick = () => overlay.remove();
  overlay.onclick = (e) => {
    if (e.target === overlay) overlay.remove();
  };
  document.body.appendChild(overlay);
}

/* ==========================================================================
   7. Theme, Language, Speech & Assistant
   ========================================================================== */

function toggleTheme() {
  document.body.classList.toggle('dark-mode');
  const modeVal = document.body.classList.contains('dark-mode') ? 'dark' : 'light';
  localStorage.setItem('smartcity-theme', modeVal);
}

function setLanguage(v) {
  localStorage.setItem('smartcity-language', v);
  document.documentElement.lang = v.startsWith('te') ? 'te' : v.startsWith('hi') ? 'hi' : 'en';
  document
    .querySelectorAll('#languageSelect, header.nav select[aria-label=Language]')
    .forEach((el) => {
      el.value = v;
    });

  if (v.startsWith('te')) $('assistantText').textContent = 'నమస్కారం! మీకు ఎలా సహాయం చేయగలను?';
  else if (v.startsWith('hi')) $('assistantText').textContent = 'नमस्ते! मैं आपकी कैसे मदद कर सकता हूँ?';
  else $('assistantText').textContent = 'Hello! You can speak or type your question.';
}

function toggleAssistant() {
  $('assistantPanel').classList.toggle('hidden');
}

async function askAssistant() {
  const q = $('assistantInput').value;
  if (!q) return;
  try {
    const language = localStorage.getItem('smartcity-language') || 'en-IN';
    const r = await api('/assistant/ask', {
      method: 'POST',
      body: JSON.stringify({ message: q, language }),
    });
    $('assistantText').textContent = r.answer;
    speak(r.answer, language);
  } catch (_) {
    $('assistantText').textContent = 'Please sign in to use the assistant.';
  }
}

function speak(text, lang = localStorage.getItem('smartcity-language') || 'en-IN') {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();

  const voices = speechSynthesis.getVoices();
  const base = lang.split('-')[0].toLowerCase();
  const voice =
    voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(base + '-')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(base));

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  if (voice) utterance.voice = voice;
  utterance.rate = 0.9;
  utterance.onerror = () => {
    if (base !== 'en') {
      $('assistantText').textContent +=
        ' (ఈ భాషకు మీ పరికరంలో voice అందుబాటులో లేకపోవచ్చు. Telugu speech voice ను install చేయండి.)';
    }
  };
  speechSynthesis.speak(utterance);
}

function readPageAloud() {
  const target =
    document.querySelector('#view')?.innerText ||
    document.querySelector('#public')?.innerText ||
    'Smart City Citizen Portal';
  speak(target);
}

function startVoice() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    $('assistantText').textContent = 'Voice input is not supported in this browser.';
    return;
  }

  const rec = new SpeechRec();
  rec.lang = localStorage.getItem('smartcity-language') || 'en-IN';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.onresult = (e) => {
    $('assistantInput').value = e.results[0][0].transcript;
    askAssistant();
  };
  rec.onerror = (e) => {
    $('assistantText').textContent =
      e.error === 'not-allowed'
        ? 'Microphone permission denied. Please allow microphone access.'
        : 'Voice recognition failed. Please try again.';
  };
  rec.start();
}

/* ==========================================================================
   8. Public Stats & Boot
   ========================================================================== */

async function loadPublic() {
  try {
    const s = await api('/public/stats');
    $('statTotal').textContent = s.totalComplaints;
    $('statResolved').textContent = s.resolvedComplaints;
    $('statPending').textContent = s.pendingComplaints;
    $('statCitizens').textContent = s.registeredCitizens;

    const notices = await api('/public/announcements');
    if (notices.length) {
      $('noticeList').innerHTML = notices
        .map(
          (x) =>
            `<article class="notice"><b>${esc(x.title)}</b><p>${esc(x.message)}</p></article>`
        )
        .join('');
    }
  } catch (err) {
    console.log(err);
  }
}

const savedTheme = localStorage.getItem('smartcity-theme');
if (savedTheme === 'dark' || (!savedTheme && matchMedia('(prefers-color-scheme: dark)').matches)) {
  document.body.classList.add('dark-mode');
}

loadPublic();
restoreSession();

document.addEventListener('DOMContentLoaded', () => {
  const savedLang = localStorage.getItem('smartcity-language') || 'en-IN';
  setLanguage(savedLang);
  if ('speechSynthesis' in window) speechSynthesis.getVoices();
});

const submitBtn = document.getElementById("submitComplaintBtn");

async function submitComplaint(event) {
    event.preventDefault();

    if (submitBtn.disabled) return;

    submitBtn.disabled = true;
    submitBtn.innerHTML =
        '<span class="loading-spinner"></span>Sending...';

    try {
        // Keep your existing API request here
        const response = await fetch(API_BASE_URL + "/api/complaints", {
            method: "POST",
            body: complaintFormData
        });

        if (!response.ok) {
            throw new Error("Complaint submission failed");
        }

        const result = await response.json();

        alert("Complaint submitted successfully!");

        // Your existing success handling here

    } catch (error) {
        alert("Unable to submit complaint. Please try again.");
        console.error(error);

    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = "Submit Complaint";
    }
}