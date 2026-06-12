// LocalStorage'dan veri yükle, yoksa başlangıç verisi koy
const STAGE_LABELS = {
  lead: 'Potansiyel',
  contact: 'İletişimde',
  proposal: 'Teklif Verildi',
  won: 'Kazanıldı',
  lost: 'Kaybedildi'
};

function load(key, def) {
  try { return JSON.parse(localStorage.getItem(key)) || def; } catch { return def; }
}
function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

let contacts = load('crm_contacts', [
  { id: 1, name: 'Ayşe Kaya', company: 'Kaya Ltd.', email: 'ayse@kayaltd.com', phone: '0532 111 2233', note: 'Kurumsal müşteri.' },
  { id: 2, name: 'Mehmet Demir', company: 'Demir A.Ş.', email: 'mehmet@demiras.com', phone: '0544 333 4455', note: '' },
]);

let deals = load('crm_deals', [
  { id: 1, title: 'Web Sitesi Projesi', contactId: 1, value: 25000, stage: 'proposal', note: 'Teklif gönderildi.' },
  { id: 2, title: 'SEO Danışmanlık', contactId: 2, value: 8000, stage: 'lead', note: '' },
  { id: 3, title: 'Logo Tasarım', contactId: 1, value: 3500, stage: 'won', note: 'Ödeme alındı.' },
]);

let nextContactId = load('crm_cid', Math.max(0, ...contacts.map(c => c.id)) + 1);
let nextDealId    = load('crm_did', Math.max(0, ...deals.map(d => d.id)) + 1);

// ─── NAVİGASYON ────────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('page-' + btn.dataset.page).classList.add('active');
    if (btn.dataset.page === 'dashboard') renderDashboard();
    if (btn.dataset.page === 'contacts') renderContacts();
    if (btn.dataset.page === 'deals') renderDeals();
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

document.getElementById('contacts-tbody').addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = parseInt(btn.dataset.id);
  if (btn.dataset.action === 'edit-contact') openContactModal(id);
  if (btn.dataset.action === 'delete-contact') deleteContact(id);
  if (btn.dataset.action === 'view-contact') openContactDetail(id);
});

document.getElementById('btn-add-contact').addEventListener('click', () => openContactModal());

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
  closeModal('modal-contact');
  renderContacts(document.getElementById('contact-search').value);
});

document.getElementById('cancel-contact').addEventListener('click', () => closeModal('modal-contact'));

function deleteContact(id) {
  if (!confirm('Bu müşteriyi silmek istediğinize emin misiniz?')) return;
  contacts = contacts.filter(c => c.id !== id);
  save('crm_contacts', contacts);
  renderContacts(document.getElementById('contact-search').value);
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
  const dd = document.getElementById('detail-deals');
  if (!related.length) {
    dd.innerHTML = '<p class="empty-msg">Bu müşteriye ait fırsat yok.</p>';
  } else {
    dd.innerHTML = related.map(d => `
      <div class="recent-deal-row">
        <span class="recent-deal-title">${esc(d.title)}</span>
        <span>
          <span class="recent-deal-stage stage-${d.stage}">${STAGE_LABELS[d.stage]}</span>
          ${d.value ? `<span style="margin-left:10px;color:#276749;font-weight:600">₺${d.value.toLocaleString('tr-TR')}</span>` : ''}
        </span>
      </div>`).join('');
  }
  openModal('modal-contact-detail');
}

document.getElementById('close-detail').addEventListener('click', () => closeModal('modal-contact-detail'));

// ─── FIRSATLAR ─────────────────────────────────────────────────
function renderDeals() {
  const board = document.getElementById('kanban-board');
  const stages = ['lead', 'contact', 'proposal', 'won', 'lost'];
  board.innerHTML = stages.map(stage => {
    const stageName = STAGE_LABELS[stage];
    const stageDeals = deals.filter(d => d.stage === stage);
    return `<div class="kanban-col col-${stage}">
      <div class="kanban-col-title">${stageName} (${stageDeals.length})</div>
      ${stageDeals.length ? stageDeals.map(d => {
        const c = contacts.find(c => c.id === d.contactId);
        return `<div class="deal-card" data-id="${d.id}">
          <div class="deal-card-title">${esc(d.title)}</div>
          ${c ? `<div class="deal-card-contact">${esc(c.name)}</div>` : ''}
          ${d.value ? `<div class="deal-card-value">₺${d.value.toLocaleString('tr-TR')}</div>` : ''}
          <div class="deal-card-actions">
            <button class="btn-sm btn-edit" data-action="edit-deal" data-id="${d.id}">Düzenle</button>
            <button class="btn-sm btn-delete" data-action="delete-deal" data-id="${d.id}">Sil</button>
          </div>
        </div>`;
      }).join('') : '<div class="empty-msg">Yok</div>'}
    </div>`;
  }).join('');
}

document.getElementById('kanban-board').addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = parseInt(btn.dataset.id);
  if (btn.dataset.action === 'edit-deal') openDealModal(id);
  if (btn.dataset.action === 'delete-deal') deleteDeal(id);
});

document.getElementById('btn-add-deal').addEventListener('click', () => openDealModal());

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
    deals.push({ id: nextDealId++, ...data });
    save('crm_did', nextDealId);
  }
  save('crm_deals', deals);
  closeModal('modal-deal');
  renderDeals();
});

document.getElementById('cancel-deal').addEventListener('click', () => closeModal('modal-deal'));

function deleteDeal(id) {
  if (!confirm('Bu fırsatı silmek istediğinize emin misiniz?')) return;
  deals = deals.filter(d => d.id !== id);
  save('crm_deals', deals);
  renderDeals();
}

// ─── MODAL YARDIMCILARI ─────────────────────────────────────────
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('open');
  });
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
