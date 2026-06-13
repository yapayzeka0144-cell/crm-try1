const STAGE_LABELS = {
  lead: 'Potansiyel',
  contact: 'İletişimde',
  proposal: 'Teklif Verildi',
  won: 'Kazanıldı',
  lost: 'Kaybedildi'
};

const ACTIVITY_TYPES = { call: 'Arama', email: 'E-posta', meeting: 'Toplantı', note: 'Not' };

function load(key, def) {
  try { return JSON.parse(localStorage.getItem(key)) || def; } catch { return def; }
}
function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

let contacts = load('crm_contacts', [
  { id: 1, name: 'Ayşe Kaya', company: 'Kaya Ltd.', email: 'ayse@kayaltd.com', phone: '0532 111 2233', note: 'Kurumsal müşteri.' },
  { id: 2, name: 'Mehmet Demir', company: 'Demir A.Ş.', email: 'mehmet@demiras.com', phone: '0544 333 4455', note: '' },
]);

let deals = load('crm_deals', [
  { id: 1, title: 'Web Sitesi Projesi', contactId: 1, value: 25000, stage: 'proposal', note: 'Teklif gönderildi.', createdAt: Date.now() },
  { id: 2, title: 'SEO Danışmanlık', contactId: 2, value: 8000, stage: 'lead', note: '', createdAt: Date.now() },
  { id: 3, title: 'Logo Tasarım', contactId: 1, value: 3500, stage: 'won', note: 'Ödeme alındı.', createdAt: Date.now() },
]);

let activities = load('crm_activities', []);

let nextContactId  = load('crm_cid', Math.max(0, ...contacts.map(c => c.id)) + 1);
let nextDealId     = load('crm_did', Math.max(0, ...deals.map(d => d.id)) + 1);
let nextActivityId = load('crm_aid', activities.length ? Math.max(...activities.map(a => a.id)) + 1 : 1);

// ─── NAVİGASYON ────────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('page-' + btn.dataset.page).classList.add('active');
    if (btn.dataset.page === 'dashboard')  renderDashboard();
    if (btn.dataset.page === 'contacts')   renderContacts();
    if (btn.dataset.page === 'deals')      renderDeals();
    if (btn.dataset.page === 'activities') renderActivities(document.getElementById('activity-search').value);
    if (btn.dataset.page === 'reports')    renderReports();
  });
});

// ─── ÖZET ──────────────────────────────────────────────────────
function renderDashboard() {
  document.getElementById('stat-contacts').textContent = contacts.length;
  document.getElementById('stat-deals').textContent = deals.length;
  const total = deals.reduce((s, d) => s + (d.value || 0), 0);
  document.getElementById('stat-value').textContent = '₺' + total.toLocaleString('tr-TR');
  document.getElementById('stat-won').textContent = deals.filter(d => d.stage === 'won').length;

  const recent = [...deals].reverse().slice(0, 5);
  const el = document.getElementById('recent-deals');
  if (!recent.length) { el.innerHTML = '<p class="empty-msg">Henüz fırsat yok.</p>'; return; }
  el.innerHTML = recent.map(d => {
    const c = contacts.find(c => c.id === d.contactId);
    return `<div class="recent-deal-row">
      <span>
        <span class="recent-deal-title">${esc(d.title)}</span>
        ${c ? `<span style="color:#718096;font-size:0.82rem"> — ${esc(c.name)}</span>` : ''}
      </span>
      <span>
        <span class="recent-deal-stage stage-${d.stage}">${STAGE_LABELS[d.stage]}</span>
        ${d.value ? `<span style="margin-left:12px;color:#276749;font-weight:600">₺${d.value.toLocaleString('tr-TR')}</span>` : ''}
      </span>
    </div>`;
  }).join('');
}

// ─── MÜŞTERİLER ────────────────────────────────────────────────
function renderContacts(filter = '') {
  const q = filter.toLowerCase();
  const rows = contacts.filter(c =>
    c.name.toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q)
  );
  const tbody = document.getElementById('contacts-tbody');
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-msg" style="text-align:center;padding:20px;">Kayıt bulunamadı.</td></tr>';
    return;
  }
  tbody.innerHTML = rows.map(c => `
    <tr>
      <td><span class="clickable" data-action="view-contact" data-id="${c.id}">${esc(c.name)}</span></td>
      <td>${esc(c.company || '—')}</td>
      <td>${esc(c.email || '—')}</td>
      <td>${esc(c.phone || '—')}</td>
      <td>
        <button class="btn-sm btn-edit" data-action="edit-contact" data-id="${c.id}">Düzenle</button>
        <button class="btn-sm btn-delete" data-action="delete-contact" data-id="${c.id}">Sil</button>
      </td>
    </tr>`).join('');
}

document.getElementById('contact-search').addEventListener('input', e => renderContacts(e.target.value));

document.getElementById('activity-search').addEventListener('input', e => renderActivities(e.target.value));

document.getElementById('contacts-tbody').addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = parseInt(btn.dataset.id);
  if (btn.dataset.action === 'edit-contact')   openContactModal(id);
  if (btn.dataset.action === 'delete-contact') deleteContact(id);
  if (btn.dataset.action === 'view-contact')   openContactDetail(id);
});

document.getElementById('btn-add-contact').addEventListener('click', () => openContactModal());

document.getElementById('btn-export-contacts').addEventListener('click', () => {
  const rows = contacts.map(c => [c.name, c.company || '', c.email || '', c.phone || '', c.note || '']);
  exportToCSV(rows, ['Ad Soyad', 'Şirket', 'E-posta', 'Telefon', 'Not'], 'musteriler.csv');
});

function openContactModal(id = null) {
  const c = id ? contacts.find(c => c.id === id) : null;
  document.getElementById('contact-modal-title').textContent = c ? 'Müşteriyi Düzenle' : 'Müşteri Ekle';
  document.getElementById('contact-id').value = c ? c.id : '';
  document.getElementById('contact-name').value = c ? c.name : '';
  document.getElementById('contact-company').value = c ? c.company || '' : '';
  document.getElementById('contact-email').value = c ? c.email || '' : '';
  document.getElementById('contact-phone').value = c ? c.phone || '' : '';
  document.getElementById('contact-note').value = c ? c.note || '' : '';
  openModal('modal-contact');
}

document.getElementById('contact-form').addEventListener('submit', e => {
  e.preventDefault();
  const id = document.getElementById('contact-id').value;
  const data = {
    name: document.getElementById('contact-name').value.trim(),
    company: document.getElementById('contact-company').value.trim(),
    email: document.getElementById('contact-email').value.trim(),
    phone: document.getElementById('contact-phone').value.trim(),
    note: document.getElementById('contact-note').value.trim(),
  };
  if (id) {
    const idx = contacts.findIndex(c => c.id === parseInt(id));
    contacts[idx] = { ...contacts[idx], ...data };
  } else {
    contacts.push({ id: nextContactId++, ...data });
    save('crm_cid', nextContactId);
  }
  save('crm_contacts', contacts);
  renderDashboard();
  closeModal('modal-contact');
  renderContacts(document.getElementById('contact-search').value);
});

document.getElementById('cancel-contact').addEventListener('click', () => closeModal('modal-contact'));

function deleteContact(id) {
  showConfirm('Bu müşteriyi silmek istediğinize emin misiniz?', () => {
    contacts = contacts.filter(c => c.id !== id);
    save('crm_contacts', contacts);
    renderDashboard();
    renderContacts(document.getElementById('contact-search').value);
  });
}

function openContactDetail(id) {
  const c = contacts.find(c => c.id === id);
  if (!c) return;
  document.getElementById('detail-name').textContent = c.name;
  document.getElementById('detail-info').innerHTML = `
    <div class="detail-row"><strong>Şirket:</strong> ${esc(c.company || '—')}</div>
    <div class="detail-row"><strong>E-posta:</strong> ${esc(c.email || '—')}</div>
    <div class="detail-row"><strong>Telefon:</strong> ${esc(c.phone || '—')}</div>
    ${c.note ? `<div class="detail-row"><strong>Not:</strong> ${esc(c.note)}</div>` : ''}
  `;

  const related = deals.filter(d => d.contactId === id);
  document.getElementById('detail-deals').innerHTML = !related.length
    ? '<p class="empty-msg">Bu müşteriye ait fırsat yok.</p>'
    : related.map(d => `
      <div class="recent-deal-row">
        <span class="recent-deal-title">${esc(d.title)}</span>
        <span>
          <span class="recent-deal-stage stage-${d.stage}">${STAGE_LABELS[d.stage]}</span>
          ${d.value ? `<span style="margin-left:10px;color:#276749;font-weight:600">₺${d.value.toLocaleString('tr-TR')}</span>` : ''}
        </span>
      </div>`).join('');

  renderDetailActivities(id);

  document.getElementById('btn-add-contact-activity').onclick = () => {
    closeModal('modal-contact-detail');
    openActivityModal(null, id);
  };

  openModal('modal-contact-detail');
}

function renderDetailActivities(contactId) {
  const list = activities.filter(a => a.contactId === contactId)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const el = document.getElementById('detail-activities');
  if (!list.length) { el.innerHTML = '<p class="empty-msg">Aktivite yok.</p>'; return; }
  el.innerHTML = list.map(a => `
    <div class="activity-item ${a.done ? 'done' : ''}">
      <div class="activity-body">
        <div class="activity-title">${esc(a.title)}</div>
        <div class="activity-meta">
          <span class="activity-type-badge type-${a.type}">${ACTIVITY_TYPES[a.type]}</span>
          ${a.date ? `<span>${a.date}</span>` : ''}
        </div>
      </div>
    </div>`).join('');
}

document.getElementById('close-detail').addEventListener('click', () => closeModal('modal-contact-detail'));

// ─── FIRSATLAR (SÜRÜKLE-BIRAK) ─────────────────────────────────
function renderDeals() {
  const board = document.getElementById('kanban-board');
  const stages = ['lead', 'contact', 'proposal', 'won', 'lost'];

  board.innerHTML = stages.map(stage => {
    const stageDeals = deals.filter(d => d.stage === stage);
    return `<div class="kanban-col col-${stage}" data-stage="${stage}">
      <div class="kanban-col-title">${STAGE_LABELS[stage]} (${stageDeals.length})</div>
      ${stageDeals.length
        ? stageDeals.map(d => {
            const c = contacts.find(c => c.id === d.contactId);
            return `<div class="deal-card" data-id="${d.id}" draggable="true">
              <div class="deal-card-title">${esc(d.title)}</div>
              ${c ? `<div class="deal-card-contact">${esc(c.name)}</div>` : ''}
              ${d.value ? `<div class="deal-card-value">₺${d.value.toLocaleString('tr-TR')}</div>` : ''}
              <div class="deal-card-actions">
                <button class="btn-sm btn-edit" data-action="edit-deal" data-id="${d.id}">Düzenle</button>
                <button class="btn-sm btn-delete" data-action="delete-deal" data-id="${d.id}">Sil</button>
              </div>
            </div>`;
          }).join('')
        : '<div class="empty-msg">Yok</div>'}
    </div>`;
  }).join('');

  board.querySelectorAll('.deal-card').forEach(card => {
    card.addEventListener('dragstart', e => {
      e.dataTransfer.setData('text/plain', card.dataset.id);
      setTimeout(() => card.classList.add('dragging'), 0);
    });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));
  });

  board.querySelectorAll('.kanban-col').forEach(col => {
    col.addEventListener('dragover', e => {
      e.preventDefault();
      col.classList.add('drag-over');
    });
    col.addEventListener('dragleave', e => {
      if (!col.contains(e.relatedTarget)) col.classList.remove('drag-over');
    });
    col.addEventListener('drop', e => {
      e.preventDefault();
      col.classList.remove('drag-over');
      const dealId = parseInt(e.dataTransfer.getData('text/plain'));
      const newStage = col.dataset.stage;
      const deal = deals.find(d => d.id === dealId);
      if (deal && deal.stage !== newStage) {
        deal.stage = newStage;
        save('crm_deals', deals);
        renderDashboard();
        renderDeals();
      }
    });
  });
}

document.getElementById('kanban-board').addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = parseInt(btn.dataset.id);
  if (btn.dataset.action === 'edit-deal')   openDealModal(id);
  if (btn.dataset.action === 'delete-deal') deleteDeal(id);
});

document.getElementById('btn-add-deal').addEventListener('click', () => openDealModal());

document.getElementById('btn-export-deals').addEventListener('click', () => {
  const rows = deals.map(d => {
    const c = contacts.find(c => c.id === d.contactId);
    return [d.title, c ? c.name : '', d.value || 0, STAGE_LABELS[d.stage], d.note || ''];
  });
  exportToCSV(rows, ['Fırsat', 'Müşteri', 'Değer', 'Aşama', 'Not'], 'firsatlar.csv');
});

function openDealModal(id = null) {
  const d = id ? deals.find(d => d.id === id) : null;
  document.getElementById('deal-modal-title').textContent = d ? 'Fırsatı Düzenle' : 'Fırsat Ekle';
  document.getElementById('deal-id').value = d ? d.id : '';
  document.getElementById('deal-title').value = d ? d.title : '';
  document.getElementById('deal-value').value = d ? d.value || '' : '';
  document.getElementById('deal-stage').value = d ? d.stage : 'lead';
  document.getElementById('deal-note').value = d ? d.note || '' : '';
  const sel = document.getElementById('deal-contact');
  sel.innerHTML = '<option value="">— Seçin —</option>' +
    contacts.map(c => `<option value="${c.id}" ${d && d.contactId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  openModal('modal-deal');
}

document.getElementById('deal-form').addEventListener('submit', e => {
  e.preventDefault();
  const id = document.getElementById('deal-id').value;
  const data = {
    title: document.getElementById('deal-title').value.trim(),
    contactId: parseInt(document.getElementById('deal-contact').value) || null,
    value: parseFloat(document.getElementById('deal-value').value) || 0,
    stage: document.getElementById('deal-stage').value,
    note: document.getElementById('deal-note').value.trim(),
  };
  if (id) {
    const idx = deals.findIndex(d => d.id === parseInt(id));
    deals[idx] = { ...deals[idx], ...data };
  } else {
    deals.push({ id: nextDealId++, createdAt: Date.now(), ...data });
    save('crm_did', nextDealId);
  }
  save('crm_deals', deals);
  renderDashboard();
  closeModal('modal-deal');
  renderDeals();
});

document.getElementById('cancel-deal').addEventListener('click', () => closeModal('modal-deal'));

function deleteDeal(id) {
  showConfirm('Bu fırsatı silmek istediğinize emin misiniz?', () => {
    deals = deals.filter(d => d.id !== id);
    save('crm_deals', deals);
    renderDashboard();
    renderDeals();
  });
}

// ─── AKTİVİTELER ───────────────────────────────────────────────
function renderActivities(filter = '') {
  const q = filter.toLowerCase();
  const list = document.getElementById('activities-list');
  const sorted = [...activities]
    .filter(a => {
      if (!q) return true;
      const c = contacts.find(c => c.id === a.contactId);
      return a.title.toLowerCase().includes(q)
        || (c && c.name.toLowerCase().includes(q))
        || (ACTIVITY_TYPES[a.type] || '').toLowerCase().includes(q);
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (!sorted.length) {
    list.innerHTML = '<p class="empty-msg">Henüz aktivite yok.</p>';
    return;
  }
  list.innerHTML = sorted.map(a => {
    const c = contacts.find(c => c.id === a.contactId);
    return `<div class="activity-item ${a.done ? 'done' : ''}">
      <label class="activity-check">
        <input type="checkbox" ${a.done ? 'checked' : ''} data-action="toggle-activity" data-id="${a.id}" />
      </label>
      <div class="activity-body">
        <div class="activity-title">${esc(a.title)}</div>
        <div class="activity-meta">
          <span class="activity-type-badge type-${a.type}">${ACTIVITY_TYPES[a.type] || a.type}</span>
          ${c ? `<span>${esc(c.name)}</span>` : ''}
          ${a.date ? `<span>${a.date}</span>` : ''}
        </div>
        ${a.note ? `<div class="activity-note">${esc(a.note)}</div>` : ''}
      </div>
      <div class="activity-actions">
        <button class="btn-sm btn-edit" data-action="edit-activity" data-id="${a.id}">Düzenle</button>
        <button class="btn-sm btn-delete" data-action="delete-activity" data-id="${a.id}">Sil</button>
      </div>
    </div>`;
  }).join('');
}

document.getElementById('activities-list').addEventListener('change', e => {
  if (e.target.dataset.action === 'toggle-activity') {
    const id = parseInt(e.target.dataset.id);
    const a = activities.find(a => a.id === id);
    if (a) { a.done = e.target.checked; save('crm_activities', activities); renderActivities(document.getElementById('activity-search').value); }
  }
});

document.getElementById('activities-list').addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = parseInt(btn.dataset.id);
  if (btn.dataset.action === 'edit-activity') {
    openActivityModal(id);
  } else if (btn.dataset.action === 'delete-activity') {
    showConfirm('Bu aktiviteyi silmek istiyor musunuz?', () => {
      activities = activities.filter(a => a.id !== id);
      save('crm_activities', activities);
      renderActivities(document.getElementById('activity-search').value);
    });
  }
});

document.getElementById('btn-add-activity').addEventListener('click', () => openActivityModal());

function openActivityModal(id = null, prefillContactId = null) {
  const a = id ? activities.find(a => a.id === id) : null;
  document.getElementById('activity-modal-title').textContent = a ? 'Aktiviteyi Düzenle' : 'Aktivite Ekle';
  document.getElementById('activity-id').value = a ? a.id : '';
  document.getElementById('activity-title').value = a ? a.title : '';
  document.getElementById('activity-type').value = a ? a.type : 'call';
  document.getElementById('activity-date').value = a ? a.date || '' : new Date().toISOString().split('T')[0];
  document.getElementById('activity-note').value = a ? a.note || '' : '';
  const preId = a ? a.contactId : prefillContactId;
  const sel = document.getElementById('activity-contact');
  sel.innerHTML = '<option value="">— Seçin —</option>' +
    contacts.map(c => `<option value="${c.id}" ${preId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  openModal('modal-activity');
}

document.getElementById('activity-form').addEventListener('submit', e => {
  e.preventDefault();
  const id = document.getElementById('activity-id').value;
  const data = {
    title: document.getElementById('activity-title').value.trim(),
    type: document.getElementById('activity-type').value,
    date: document.getElementById('activity-date').value,
    contactId: parseInt(document.getElementById('activity-contact').value) || null,
    note: document.getElementById('activity-note').value.trim(),
  };
  if (id) {
    const idx = activities.findIndex(a => a.id === parseInt(id));
    activities[idx] = { ...activities[idx], ...data };
  } else {
    activities.push({ id: nextActivityId++, done: false, ...data });
    save('crm_aid', nextActivityId);
  }
  save('crm_activities', activities);
  closeModal('modal-activity');
  renderActivities(document.getElementById('activity-search').value);
});

document.getElementById('cancel-activity').addEventListener('click', () => closeModal('modal-activity'));

// ─── CSV DIŞA AKTARMA ───────────────────────────────────────────
function exportToCSV(rows, headers, filename) {
  const lines = [headers, ...rows].map(row =>
    row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';')
  );
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── RAPORLAR ───────────────────────────────────────────────────
let _chartStages = null;
let _chartTop    = null;

function renderReports() {
  const pipeline = deals.filter(d => d.stage !== 'lost').reduce((s, d) => s + (d.value || 0), 0);
  const wonDeals = deals.filter(d => d.stage === 'won');
  const closedDeals = deals.filter(d => d.stage === 'won' || d.stage === 'lost');
  const winRate = closedDeals.length ? Math.round(wonDeals.length / closedDeals.length * 100) : 0;
  const avgValue = deals.length ? Math.round(deals.reduce((s, d) => s + (d.value || 0), 0) / deals.length) : 0;

  document.getElementById('report-stats').innerHTML = `
    <div class="stat-card">
      <span class="stat-number">₺${pipeline.toLocaleString('tr-TR')}</span>
      <span class="stat-label">Pipeline Değeri</span>
    </div>
    <div class="stat-card">
      <span class="stat-number">${winRate}%</span>
      <span class="stat-label">Kazanma Oranı</span>
    </div>
    <div class="stat-card">
      <span class="stat-number">₺${avgValue.toLocaleString('tr-TR')}</span>
      <span class="stat-label">Ort. Fırsat Değeri</span>
    </div>
  `;

  if (_chartStages) _chartStages.destroy();
  _chartStages = new Chart(document.getElementById('chart-stages'), {
    type: 'doughnut',
    data: {
      labels: Object.values(STAGE_LABELS),
      datasets: [{
        data: Object.keys(STAGE_LABELS).map(s => deals.filter(d => d.stage === s).length),
        backgroundColor: ['#9f7aea', '#63b3ed', '#f6ad55', '#68d391', '#fc8181'],
        borderWidth: 2,
      }]
    },
    options: { plugins: { legend: { position: 'bottom' } }, cutout: '60%' }
  });

  const top5 = [...deals].sort((a, b) => (b.value || 0) - (a.value || 0)).slice(0, 5);
  if (_chartTop) _chartTop.destroy();
  _chartTop = new Chart(document.getElementById('chart-top-deals'), {
    type: 'bar',
    data: {
      labels: top5.map(d => d.title),
      datasets: [{
        label: 'Değer (₺)',
        data: top5.map(d => d.value || 0),
        backgroundColor: '#63b3ed',
        borderRadius: 4,
      }]
    },
    options: {
      indexAxis: 'y',
      plugins: { legend: { display: false } },
      scales: { x: { ticks: { callback: v => '₺' + Number(v).toLocaleString('tr-TR') } } }
    }
  });

  const lostCount = deals.filter(d => d.stage === 'lost').length;
  const lostRate = 100 - winRate;
  document.getElementById('win-rate-bar').innerHTML = `
    <div class="win-rate-wrap">
      <div class="win-rate-bar">
        <div class="win-rate-won" style="width:${winRate}%">
          ${winRate > 12 ? `${wonDeals.length} Kazanıldı` : ''}
        </div>
        <div class="win-rate-lost" style="width:${lostRate}%">
          ${lostRate > 12 ? `${lostCount} Kaybedildi` : ''}
        </div>
      </div>
      <div class="win-rate-labels">
        <span style="color:#276749">${winRate}% Kazanma</span>
        <span style="color:#c53030">${lostRate}% Kaybetme</span>
      </div>
    </div>
  `;
}

// ─── MODAL YARDIMCILARI ─────────────────────────────────────────
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function showConfirm(message, onConfirm) {
  document.getElementById('confirm-message').textContent = message;
  document.getElementById('confirm-ok').onclick = () => { closeModal('modal-confirm'); onConfirm(); };
  document.getElementById('confirm-cancel').onclick = () => closeModal('modal-confirm');
  openModal('modal-confirm');
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('open');
  });
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape')
    document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
});

// ─── XSS KORUMASI ──────────────────────────────────────────────
function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── BAŞLANGIÇ ─────────────────────────────────────────────────
renderDashboard();
