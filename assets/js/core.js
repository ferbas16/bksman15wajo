// =====================================================================
//  CORE: koneksi Supabase / preview, helper UI, label, dan utilitas
// =====================================================================
// Script biasa (bukan module) agar web juga bisa dibuka langsung sebagai file.
// Urutan muat: config.js -> mock.js -> core.js -> riasec.js -> landing.js/portal.js
let sb;
const siapSB = new Promise((resolve, reject) => {
  if (IS_PREVIEW) { sb = createMockClient(); resolve(sb); return; }
  if (!/^https:\/\/.+\.supabase\.co/.test(SUPABASE_URL) || SUPABASE_ANON_KEY.length < 30) {
    document.body.insertAdjacentHTML('afterbegin', '<div class="preview-banner" style="background:#FEE2E2;color:#991B1B">SUPABASE_URL / SUPABASE_ANON_KEY belum diisi dengan benar di assets/js/config.js</div>');
  }
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
  s.onload = () => { sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } }); resolve(sb); };
  s.onerror = () => reject(new Error('Gagal memuat koneksi database. Periksa internet lalu muat ulang halaman.'));
  document.head.appendChild(s);
});

// ---------- data helpers ----------
async function q(promise) {
  const { data, error, count } = await promise;
  if (error) throw new Error(terjemahkanError(error.message));
  return count !== undefined && data === null ? { count } : data;
}
async function rpc(name, args) {
  const { data, error } = await sb.rpc(name, args);
  if (error) {
    if (String(error.message).includes('SESI_HABIS')) { sesiSiswa.clear(); throw new Error('SESI_HABIS'); }
    throw new Error(terjemahkanError(error.message));
  }
  return data;
}
function terjemahkanError(m = '') {
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Tidak ada koneksi internet. Periksa jaringan lalu coba lagi.';
  if (/duplicate key.*nisn/i.test(m)) return 'NISN sudah terdaftar.';
  if (/row-level security|permission denied/i.test(m)) return 'Akses ditolak. Pastikan Anda masuk sebagai guru BK.';
  if (/Invalid login credentials/i.test(m)) return 'Email atau kata sandi salah.';
  return m;
}
async function uploadGambar(file) {
  if (!file) return '';
  if (file.size > 2 * 1024 * 1024) throw new Error('Ukuran gambar maksimal 2 MB.');
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `${new Date().getFullYear()}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from('media').upload(path, file, { cacheControl: '3600', upsert: false });
  if (error) throw new Error(terjemahkanError(error.message));
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
}

// ---------- sesi siswa (token dari RPC siswa_login) ----------
const sesiSiswa = {
  get() { try { return JSON.parse(localStorage.getItem('bk_siswa') || 'null'); } catch (e) { return null; } },
  set(v) { try { localStorage.setItem('bk_siswa', JSON.stringify(v)); } catch (e) { /* abaikan */ } },
  clear() { try { localStorage.removeItem('bk_siswa'); } catch (e) { /* abaikan */ } }
};

// ---------- label ----------
const BIDANG = {
  pribadi: { label: 'Pribadi', ikon: 'leaf', warna: 'teal', desc: 'Mengenal diri, mengelola emosi, dan kesehatan mental.' },
  sosial: { label: 'Sosial', ikon: 'users', warna: 'blue', desc: 'Pertemanan sehat, komunikasi, dan anti-perundungan.' },
  belajar: { label: 'Belajar', ikon: 'book', warna: 'orange', desc: 'Cara belajar efektif, motivasi, dan manajemen waktu.' },
  karier: { label: 'Karier', ikon: 'target', warna: 'purple', desc: 'Minat bakat, studi lanjut, dan perencanaan karier.' }
};
const STATUS_KONSELING = {
  baru: ['Baru', 'info'], dijadwalkan: ['Dijadwalkan', 'warn'], berlangsung: ['Berlangsung', 'primary'],
  selesai: ['Selesai', 'ok'], dirujuk: ['Dirujuk', 'purple']
};
const URGENSI = { rendah: ['Rendah', 'ok'], sedang: ['Sedang', 'warn'], tinggi: ['Tinggi', 'danger'] };
const JENIS_KARIER = { snbp: 'SNBP', snbt: 'SNBT', kedinasan: 'Kedinasan', beasiswa: 'Beasiswa', kampus: 'Profil Kampus', lainnya: 'Lainnya' };
const JENIS_LAPORAN = { perundungan: 'Perundungan', kekerasan: 'Kekerasan', saran: 'Saran / Masukan', lainnya: 'Lainnya' };
const STATUS_LAPORAN = { baru: ['Baru', 'info'], ditindaklanjuti: ['Ditindaklanjuti', 'warn'], selesai: ['Selesai', 'ok'] };

// ---------- ikon garis (SVG, stroke 1.75) ----------
const IKON = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>',
  chart: '<path d="M3 3v18h18"/><path d="M8 17v-6M13 17V7M18 17v-4"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  cap: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  check: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m22 4-10 10.01-3-3"/>',
  alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14 21 3"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  handshake: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>'
};
const ik = (n, cls = '') => `<svg class="ik ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[n] || ''}</svg>`;
const IKON_BIDANG = { pribadi: 'leaf', sosial: 'users', belajar: 'book', karier: 'target' };

// angka naik perlahan (KPI)
function hitungNaik(root = document) {
  $$('[data-count-to]', root).forEach(el => {
    const target = Number(el.dataset.countTo); if (!isFinite(target)) return;
    const t0 = performance.now(), dur = 700;
    const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

// ---------- utilitas ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl2p = (s) => esc(s).split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const badge = (pair) => `<span class="badge badge-${pair[1]}">${esc(pair[0])}</span>`;
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tgl(v, jam = false) {
  if (!v) return '-';
  const d = new Date(v.length === 10 ? v + 'T00:00:00' : v);
  if (isNaN(d)) return '-';
  let s = `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
  if (jam) s += `, ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
  return s;
}
function toLocalInput(v) {
  if (!v) return '';
  const d = new Date(v); const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function safeUrl(u) {
  if (!u || !String(u).trim()) return '';
  try { const x = new URL(u, location.href); return ['http:', 'https:', 'data:'].includes(x.protocol) ? x.href : ''; } catch (e) { return ''; }
}
function youtubeEmbed(u) {
  const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : '';
}

// ---------- toast ----------
function toast(msg, type = 'ok') {
  let box = $('#toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `${ik(type === 'err' ? 'alert' : 'check')}<span></span>`;
  el.lastChild.textContent = msg;
  box.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 3500);
}

// ---------- modal ----------
function modal({ title, body, footer = '', wide = false, onMount }) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `<div class="modal glass ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close aria-label="Tutup">${ik('x')}</button></div>
    <div class="modal-body">${body}</div>
    ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
  </div>`;
  const close = () => { wrap.classList.add('out'); setTimeout(() => wrap.remove(), 200); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(wrap);
  onMount && onMount(wrap, close);
  return { el: wrap, close };
}
function konfirmasi(pesan, labelYa = 'Ya, lanjutkan') {
  return new Promise(resolve => {
    let done = false;
    const m = modal({
      title: 'Konfirmasi', body: `<p>${esc(pesan)}</p>`,
      footer: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-danger" data-yes>${esc(labelYa)}</button>`,
      onMount: (el, close) => { el.querySelector('[data-yes]').onclick = () => { done = true; resolve(true); close(); }; }
    });
    const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); if (!done) resolve(false); } });
    obs.observe(document.body, { childList: true });
  });
}
function setLoading(btn, on, text = 'Memproses…') {
  if (!btn) return;
  if (on) { btn.dataset.label = btn.innerHTML; btn.innerHTML = `<span class="spinner"></span> ${text}`; btn.disabled = true; }
  else { btn.innerHTML = btn.dataset.label || btn.innerHTML; btn.disabled = false; }
}
const formData = (form) => Object.fromEntries(new FormData(form).entries());

// ---------- preview banner & PWA ----------
function pasangBannerPreview(extraHtml = '') {
  if (!IS_PREVIEW) return;
  const b = document.createElement('div');
  b.className = 'preview-banner';
  b.innerHTML = `<span><i class="pv-dot"></i><b>Mode Preview Aktif</b> — data contoh disimpan di browser ini saja.</span>${extraHtml}`;
  document.body.prepend(b);
  document.body.classList.add('has-preview');
  const ukur = () => document.documentElement.style.setProperty('--pb', b.offsetHeight + 'px');
  ukur(); addEventListener('resize', ukur);
}
function daftarkanPWA() {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
