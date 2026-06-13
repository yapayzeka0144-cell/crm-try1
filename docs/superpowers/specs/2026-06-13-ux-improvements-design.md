# UX İyileştirmeleri — Tasarım Dokümanı

**Tarih:** 2026-06-13  
**Proje:** Basit CRM (proje1)  
**Kapsam:** 4 UX iyileştirmesi

---

## 1. Escape ile Modal Kapatma

**Ne:** Klavyeden Escape tuşuna basıldığında açık olan modal kapanır.

**Nasıl:**
- `document` üzerine tek bir `keydown` event listener eklenir.
- `e.key === 'Escape'` kontrolü yapılır.
- `.modal-overlay.open` seçici ile açık modal bulunup `open` class'ı kaldırılır.

**Dosyalar:** `app.js` — ~3 satır ekleme, mevcut modal yardımcılarının yanına.

---

## 2. Aktivite Arama / Filtreleme

**Ne:** Aktiviteler sayfasına arama kutusu eklenir; liste başlık, müşteri adı ve tür label'ına göre anlık olarak filtrelenir.

**Nasıl:**
- `index.html`: `#activities-list` üstüne `<div class="search-bar">` içinde `<input id="activity-search">` eklenir (contacts sayfasıyla aynı yapı).
- `app.js`: `renderActivities(filter = '')` imzası güncellenir; filtreleme `a.title`, `c.name` (müşteri adı) ve `ACTIVITY_TYPES[a.type]` üzerinden yapılır.
- `input` event listener eklenir; her tuş vuruşunda `renderActivities(e.target.value)` çağrılır.

**Dosyalar:** `index.html` +3 satır, `app.js` ~+5 satır.

---

## 3. Dashboard Otomatik Güncelleme

**Ne:** Müşteri veya fırsat eklenip/silindiğinde Özet sayfasının istatistikleri otomatik güncellenir (sayfa aktif olmasa bile).

**Neden sorun:** Şu an `renderDashboard()` yalnızca "Özet" nav butonuna tıklandığında çağrılıyor. Farklı bir sayfadayken veri değişirse Özet sayfası stale kalıyor.

**Nasıl:**
- `contact-form submit`, `deleteContact`, `deal-form submit`, `deleteDeal` handler'larının her birinde `save()` çağrısından sonra `renderDashboard()` eklenir.
- `renderDashboard()` fonksiyonu hafif (DOM elemanlarını günceller); sayfa hidden olsa da güvenli çalışır.

**Dosyalar:** `app.js` — ~5 satır ekleme (4 ayrı handler'a).

---

## 4. Özel Onay Modalı

**Ne:** Tarayıcının yerel `confirm()` diyaloğu yerine uygulama tasarımıyla uyumlu bir modal kullanılır. 3 silme işlemi bu modalı kullanır: müşteri sil, fırsat sil, aktivite sil.

**HTML:**
```html
<div class="modal-overlay" id="modal-confirm">
  <div class="modal modal-confirm-inner">
    <p id="confirm-message"></p>
    <div class="modal-actions">
      <button type="button" class="btn-secondary" id="confirm-cancel">İptal</button>
      <button type="button" class="btn-danger"    id="confirm-ok">Sil</button>
    </div>
  </div>
</div>
```

**JS:** `showConfirm(message, onConfirm)` yardımcı fonksiyonu:
- `#confirm-message` metnini set eder, modalı açar.
- "Sil" tıklanınca `onConfirm()` çağrılır ve modal kapanır.
- "İptal" veya overlay tıklanınca yalnızca modal kapanır.

**CSS:** `.btn-danger` stili eklenir (kırmızı arka plan, mevcut `.btn-delete` renk paleti kullanılır).

**Kaldırılır:** `deleteContact`, `deleteDeal`, aktivite silme handler'larındaki `confirm()` çağrıları.

**Dosyalar:** `index.html` +~10 satır, `app.js` +~20 satır, `style.css` +~8 satır.

---

## Etkilenen Dosyalar Özeti

| Dosya       | Değişiklik türü              |
|-------------|------------------------------|
| `app.js`    | Event listener + render çağrıları + showConfirm helper |
| `index.html`| Aktivite search input + confirm modal HTML |
| `style.css` | `.btn-danger` stili          |

## Kapsam Dışı

- Var olan `confirm()` dışındaki native browser API'lar değiştirilmez.
- Fırsat/müşteri arama genişletilmez (aktivite arama yeterli).
- Orphan veri temizliği bu kapsamda değil.
