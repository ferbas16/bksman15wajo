// Portal siswa & guru BK — memakai fungsi dari core.js dan riasec.js (dimuat lebih dulu)

daftarkanPWA();
const root = $('#root');
let role = null;          // 'siswa' | 'admin'
let akun = null;          // data siswa (token) atau user admin
let halaman = null;
let profilGuru = { nama: 'Andi Arjulia Sari', foto: 'assets/img/guru.jpg' };

const MENU = {
  siswa: [['beranda', 'home', 'Beranda'], ['konseling', 'chat', 'Konseling'], ['tes', 'compass', 'Tes Minat'], ['lapor', 'shield', 'Lapor'], ['akun', 'user', 'Akun']],
  admin: [['ringkasan', 'chart', 'Ringkasan'], ['konseling', 'chat', 'Konseling'], ['laporan', 'shield', 'Laporan Masuk'], ['siswa', 'users', 'Data Siswa'],
    ['materi', 'book', 'Materi'], ['karier', 'cap', 'Info Karier'], ['pengumuman', 'megaphone', 'Pengumuman'], ['galeri', 'image', 'Galeri'],
    ['testimoni', 'star', 'Testimoni'], ['tes', 'compass', 'Hasil Tes'], ['pengaturan', 'sliders', 'Pengaturan']]
};
const GRUP_ADMIN = { ringkasan: 'Layanan', materi: 'Konten web', tes: 'Lainnya' };
const tok = () => akun?.token;
const LOGO = `<span class="brand-logo">${ik('cap')}</span>`;

// =====================================================================
//  INISIALISASI & LOGIN
// =====================================================================
async function init() {
  await siapSB;
  const ss = sesiSiswa.get();
  if (ss?.token) {
    try { const me = await rpc('siswa_me', { p_token: ss.token }); akun = { ...ss, siswa: me }; role = 'siswa'; return mulaiApp(); }
    catch (e) { sesiSiswa.clear(); }
  }
  const { data } = await sb.auth.getSession();
  if (data?.session) {
    if (await cekAdmin()) { akun = data.session.user; role = 'admin'; return mulaiApp(); }
    await sb.auth.signOut();
  }
  tampilLogin();
}
async function cekAdmin() {
  if (IS_PREVIEW) return true;
  const { data, error } = await sb.rpc('is_admin');
  return !error && data === true;
}

function tampilLogin(tab = 'siswa', pesan = '') {
  root.innerHTML = `<div class="auth">
    <aside class="auth-side">
      <a href="index.html" class="brand">${LOGO}<span>BK SMAN 15 Wajo<small>Bimbingan &amp; Konseling</small></span></a>
      <div class="auth-quote">
        <h1>Setiap cerita <em>layak</em> didengar.</h1>
        <p>Ajukan konseling, pantau jadwal, dan ngobrol dengan guru BK — semuanya tersimpan aman dan hanya dibaca oleh guru BK.</p>
      </div>
      <div class="auth-guru"><img src="assets/img/guru.jpg" alt="Foto Andi Arjulia Sari"><div><b>Andi Arjulia Sari</b><span>Guru BK SMAN 15 Wajo</span></div></div>
    </aside>
    <main class="auth-main"><div class="auth-form">
      <div class="auth-mobile-head"><img src="assets/img/guru.jpg" alt=""><div><b>Andi Arjulia Sari</b><span>Guru BK · siap mendengarkanmu</span></div></div>
      <h2>Masuk ke portal</h2>
      <p>${tab === 'siswa' ? 'Gunakan NISN dan kata sandi dari guru BK.' : 'Khusus guru BK — gunakan email yang terdaftar.'}</p>
      <div class="seg" role="tablist">
        <button data-tab="siswa" role="tab" class="${tab === 'siswa' ? 'active' : ''}">${ik('user')}Siswa</button>
        <button data-tab="admin" role="tab" class="${tab === 'admin' ? 'active' : ''}">${ik('lock')}Guru BK</button>
      </div>
      ${pesan ? `<div class="alert-strip">${ik('alert')}<span>${esc(pesan)}</span></div>` : ''}
      <form id="fLogin" autocomplete="on">
        ${tab === 'siswa' ? `
          <div class="field"><label for="nisn">NISN</label><div class="input-ic">${ik('user')}<input id="nisn" name="nisn" inputmode="numeric" autocomplete="username" required placeholder="10 digit NISN"></div></div>
          <div class="field"><label for="pw">Kata sandi</label><div class="input-ic">${ik('lock')}<input id="pw" name="password" type="password" autocomplete="current-password" required></div></div>
          <p class="small muted" style="margin:0 0 18px">Lupa kata sandi? Temui guru BK di ruang BK.</p>` : `
          <div class="field"><label for="em">Email</label><div class="input-ic">${ik('send')}<input id="em" name="email" type="email" autocomplete="username" required></div></div>
          <div class="field" style="margin-bottom:20px"><label for="pw">Kata sandi</label><div class="input-ic">${ik('lock')}<input id="pw" name="password" type="password" autocomplete="current-password" required></div></div>`}
        <button class="btn btn-primary btn-block" type="submit">Masuk ${ik('arrow')}</button>
      </form>
      ${IS_PREVIEW ? `<div class="quick"><b>Mode preview</b> — coba tanpa mengetik:
        <div class="row"><button class="btn btn-sm btn-cta" data-quick="siswa">Masuk sebagai Siswa</button><button class="btn btn-sm btn-ghost" data-quick="admin">Masuk sebagai Guru BK</button></div></div>` : ''}
      <a href="index.html" class="auth-back">${ik('arrow')}Kembali ke beranda</a>
    </div></main>
  </div>`;
  if (IS_PREVIEW && !$('.preview-banner')) pasangBannerPreview();
  $$('[data-tab]').forEach(b => b.onclick = () => tampilLogin(b.dataset.tab));
  $('#fLogin').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    const d = formData(e.target);
    setLoading(btn, true);
    try {
      if (tab === 'siswa') await loginSiswa(d.nisn, d.password); else await loginAdmin(d.email, d.password);
    } catch (err) { toast(err.message, 'err'); setLoading(btn, false); }
  };
  $$('[data-quick]').forEach(b => b.onclick = async () => {
    setLoading(b, true, 'Masuk…');
    try {
      if (b.dataset.quick === 'siswa') await loginSiswa('0012345678', 'siswa123');
      else await loginAdmin('guru@preview.local', 'preview123');
    } catch (err) { toast(err.message, 'err'); setLoading(b, false); }
  });
}
async function loginSiswa(nisn, password) {
  const r = await rpc('siswa_login', { p_nisn: nisn, p_password: password });
  if (!r?.ok) throw new Error(r?.error || 'Gagal masuk.');
  akun = { token: r.token, siswa: r.siswa };
  sesiSiswa.set(akun);
  role = 'siswa';
  mulaiApp();
}
async function loginAdmin(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(/Invalid login/i.test(error.message) ? 'Email atau kata sandi salah.' : error.message);
  if (!(await cekAdmin())) { await sb.auth.signOut(); throw new Error('Akun ini belum terdaftar sebagai guru BK (tabel admins).'); }
  akun = data.session.user; role = 'admin';
  mulaiApp();
}
async function keluar(pesan = '') {
  try {
    if (role === 'siswa') await rpc('siswa_logout', { p_token: tok() });
    else await sb.auth.signOut();
  } catch (e) { /* tetap keluar */ }
  const tab = role === 'admin' ? 'admin' : 'siswa';
  sesiSiswa.clear(); akun = null; role = null; history.replaceState(null, '', 'portal.html');
  tampilLogin(tab, pesan);
}

// =====================================================================
//  LAYOUT (sidebar desktop + bottom nav HP)
// =====================================================================
const inisial = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
function avatarHtml() {
  if (role === 'admin') return `<img class="av" src="${esc(safeUrl(profilGuru.foto) || 'assets/img/guru.jpg')}" alt="">`;
  return `<span class="av">${esc(inisial(akun.siswa.nama))}</span>`;
}
function mulaiApp() {
  const menu = MENU[role];
  const nama = role === 'siswa' ? akun.siswa.nama : profilGuru.nama;
  const ket = role === 'siswa' ? `Kelas ${akun.siswa.kelas || '-'}` : 'Guru BK · Admin';
  const bawah = role === 'siswa' ? menu : menu.slice(0, 4).concat([['__menu', 'menu', 'Menu']]);
  root.innerHTML = `<div class="app">
    <aside class="sidebar">
      <a href="index.html" class="brand">${LOGO}<span>BK SMAN 15 Wajo<small>${role === 'siswa' ? 'Portal Siswa' : 'Dasbor Guru BK'}</small></span></a>
      ${role === 'siswa' ? '<div class="sb-label">Menu</div>' : ''}
      ${menu.map(([k, i, l]) => `${role === 'admin' && GRUP_ADMIN[k] ? `<div class="sb-label">${GRUP_ADMIN[k]}</div>` : ''}<button class="sb-link" data-go="${k}">${ik(i)}<span>${l}</span><span class="count hidden" data-count="${k}"></span></button>`).join('')}
      <a class="sb-web" href="index.html">${ik('globe')}Lihat halaman depan</a>
      <div class="sb-user">${avatarHtml()}<div class="who"><b id="sbNama">${esc(nama)}</b><span>${esc(ket)}</span></div>
        <button class="icon-btn" data-keluar title="Keluar" aria-label="Keluar">${ik('logout')}</button></div>
    </aside>
    <main class="main">
      <div class="topbar"><div class="crumb">${role === 'siswa' ? 'Portal Siswa' : 'Dasbor Guru BK'}<i class="sep"></i><b id="crumb"></b></div><span>${tgl(new Date().toISOString())}</span></div>
      <div id="view"></div>
    </main>
    <nav class="bottom-nav">${bawah.map(([k, i, l]) => `<button data-go="${k}">${ik(i)}${{ laporan: 'Laporan', siswa: 'Siswa' }[k] || l}</button>`).join('')}</nav>
  </div>`;
  if (IS_PREVIEW) { $('.preview-banner')?.remove(); pasangBannerPreview(`<button class="btn btn-white" id="resetPrev">${ik('refresh')} Reset data contoh</button>`); }
  const rp = $('#resetPrev');
  if (rp) rp.onclick = () => { resetPreview(); sesiSiswa.clear(); location.reload(); };
  $$('[data-go]').forEach(b => b.onclick = () => (b.dataset.go === '__menu' ? menuSheet() : buka(b.dataset.go)));
  $$('[data-keluar]').forEach(b => b.onclick = () => keluar());
  const awal = location.hash.slice(1);
  buka(menu.some(m => m[0] === awal) ? awal : menu[0][0]);
  if (role === 'admin') { segarkanHitungan(); muatProfilGuru(); }
}
async function muatProfilGuru() {
  try {
    const p = await q(sb.from('pengaturan').select('nama_guru,foto_url').eq('id', 1).maybeSingle());
    if (!p) return;
    profilGuru = { nama: p.nama_guru || profilGuru.nama, foto: p.foto_url || profilGuru.foto };
    const n = $('#sbNama'); if (n) n.textContent = profilGuru.nama;
    const a = $('.sb-user .av'); if (a && safeUrl(profilGuru.foto)) a.src = safeUrl(profilGuru.foto);
  } catch (e) { /* biarkan bawaan */ }
}
function menuSheet() {
  modal({
    title: 'Semua menu',
    body: `<div class="sheet-list">${MENU.admin.map(([k, i, l]) => `<button data-sheet="${k}" class="${k === halaman ? 'active' : ''}">${ik(i)}${l}</button>`).join('')}
      <button data-sheet="__web">${ik('globe')}Halaman depan</button><button data-sheet="__keluar">${ik('logout')}Keluar</button></div>`,
    onMount: (el, close) => $$('[data-sheet]', el).forEach(b => b.onclick = () => {
      close();
      if (b.dataset.sheet === '__keluar') keluar(); else if (b.dataset.sheet === '__web') location.href = 'index.html'; else buka(b.dataset.sheet);
    })
  });
}
async function buka(k) {
  halaman = k;
  history.replaceState(null, '', '#' + k);
  $$('[data-go]').forEach(b => b.classList.toggle('active', b.dataset.go === k || (b.dataset.go === '__menu' && !MENU.admin.slice(0, 4).some(m => m[0] === k) && role === 'admin')));
  const c = $('#crumb'); if (c) c.textContent = (MENU[role].find(m => m[0] === k) || [, , ''])[2];
  const view = $('#view');
  view.className = '';
  view.innerHTML = '<div class="skeleton" style="min-height:150px;margin-bottom:18px"></div><div class="skeleton" style="min-height:260px"></div>';
  window.scrollTo(0, 0);
  try {
    await (role === 'siswa' ? VIEW_SISWA : VIEW_ADMIN)[k](view);
    view.className = 'view';
    hitungNaik(view);
  } catch (e) { tanganiError(e, view); }
}
function tanganiError(e, view) {
  if (e.message === 'SESI_HABIS') { keluar('Sesi kamu sudah berakhir (30 menit tidak aktif). Silakan masuk lagi.'); return; }
  if (view) view.innerHTML = `<div class="panel"><div class="empty"><div class="tile lg t-rose">${ik('alert')}</div><b>Terjadi kendala</b><p>${esc(e.message)}</p><button class="btn btn-primary btn-sm" onclick="location.reload()">${ik('refresh')} Muat ulang</button></div></div>`;
  else toast(e.message, 'err');
}

// ---------- potongan tampilan ----------
const kepala = (judul, sub = '', aksi = '') => `<div class="page-title"><div><h1>${judul}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${aksi ? `<div class="actions">${aksi}</div>` : ''}</div>`;
const kosong = (ikon, judul, teks = '') => `<div class="empty"><div class="tile lg t-slate">${ik(ikon)}</div><b>${esc(judul)}</b>${teks ? `<p class="small" style="margin:0">${esc(teks)}</p>` : ''}</div>`;
const bidangBadge = (k) => { const b = BIDANG[k]; return b ? `<span class="badge badge-gray no-dot">${ik(IKON_BIDANG[k])}${esc(b.label)}</span>` : ''; };
const kpi = (label, n, ikon, tone, foot = '') => `<div class="kpi ${tone}"><div class="kpi-top"><span>${label}</span><span class="tile">${ik(ikon)}</span></div>
  <div class="kpi-num" ${typeof n === 'number' ? `data-count-to="${n}"` : ''}>${typeof n === 'number' ? 0 : esc(n)}</div>${foot ? `<div class="kpi-foot">${foot}</div>` : ''}</div>`;
const panel = (judul, ikon, isi, aksi = '', cls = '') => `<section class="panel ${cls}"><div class="panel-head"><h3>${ik(ikon)}${judul}</h3>${aksi}</div>${isi}</section>`;
const tabel = (head, body, id = '') => `<section class="panel flush"><div class="table-wrap"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody${id ? ` id="${id}"` : ''}>${body}</tbody></table></div></section>`;
const datePill = (v) => { const d = new Date(v); return `<div class="date-pill"><b>${d.getDate()}</b><span>${BULAN[d.getMonth()]}</span></div>`; };
const jam = (v) => new Date(v).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
function salam() {
  const h = new Date().getHours();
  return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
}
const metodeTeks = (m) => (m === 'chat' ? 'Chat online' : 'Tatap muka di ruang BK');

// =====================================================================
//  VIEW SISWA
// =====================================================================
const VIEW_SISWA = {
  async beranda(v) {
    const [list, peng] = await Promise.all([
      rpc('siswa_konseling', { p_token: tok() }),
      q(sb.from('pengumuman').select('*').order('tanggal', { ascending: false }).limit(3)).catch(() => [])
    ]);
    const s = akun.siswa;
    const aktif = list.filter(k => !['selesai', 'dirujuk'].includes(k.status));
    const jadwal = list.filter(k => k.jadwal && k.status === 'dijadwalkan' && new Date(k.jadwal) > Date.now() - 36e5).sort((a, b) => (a.jadwal > b.jadwal ? 1 : -1));
    const terbalas = list.filter(k => k.balasan && !['selesai', 'dirujuk'].includes(k.status));
    v.innerHTML = `<div class="rise">
      <section class="welcome">
        <div><div class="eyebrow">${salam()}</div>
          <h1>Halo, <em>${esc(s.nama.split(' ')[0])}</em>.<br>Bagaimana harimu?</h1>
          <p>Apa pun yang sedang kamu rasakan, ruang BK selalu terbuka. Ceritakan pelan-pelan.</p></div>
        <div class="actions"><button class="btn btn-cta" data-act="ajukan">${ik('chat')} Ajukan konseling</button><button class="btn btn-ghost" data-go2="tes">${ik('compass')} Tes minat</button></div>
      </section>
      ${terbalas.length ? `<div class="alert-strip info">${ik('send')}<span>Guru BK sudah membalas <b>${terbalas.length}</b> pengajuanmu.</span><button class="btn-text" data-go2="konseling">Buka ${ik('arrow')}</button></div>` : ''}
      <div class="kpis">
        ${kpi('Total pengajuan', list.length, 'inbox', 't-blue')}
        ${kpi('Sedang berjalan', aktif.length, 'clock', 't-amber')}
        ${kpi('Jadwal mendatang', jadwal.length, 'calendar', 't-teal')}
        ${kpi('Sesi selesai', list.filter(k => k.status === 'selesai').length, 'check', 't-violet')}
      </div>
      <div class="cols">
        ${panel('Jadwal konseling', 'calendar', jadwal.length ? `<div class="rows">${jadwal.map(k => `
          <div class="row-item" data-k="${k.id}">${datePill(k.jadwal)}<div class="grow"><h4>${esc(k.topik)}</h4>
          <div class="meta"><span>${ik('clock')}${jam(k.jadwal)} WITA</span><span>${ik('pin')}${esc(k.tempat || (k.metode === 'chat' ? 'Chat online' : 'Ruang BK'))}</span></div></div>${ik('arrow', 'go')}</div>`).join('')}</div>`
          : kosong('calendar', 'Belum ada jadwal', 'Jadwal muncul di sini setelah guru BK menanggapi pengajuanmu.'))}
        ${panel('Pengumuman', 'megaphone', peng.length ? `<div class="rows">${peng.map(p => `<div class="row-item" style="cursor:default">${datePill(p.tanggal || p.created_at)}<div class="grow"><h4>${esc(p.judul)}</h4><div class="meta" style="display:block;white-space:normal">${esc((p.isi || '').slice(0, 110))}${(p.isi || '').length > 110 ? '…' : ''}</div></div></div>`).join('')}</div>`
          : kosong('megaphone', 'Belum ada pengumuman'))}
      </div>
      ${panel('Jelajahi', 'compass', `<div class="choice" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
        <a class="row-item" href="index.html#materi" style="border:1px solid var(--hair)"><span class="tile t-blue">${ik('book')}</span><div class="grow"><h4>Materi edukasi</h4><div class="meta">Artikel & video BK</div></div>${ik('arrow', 'go')}</a>
        <a class="row-item" href="index.html#karier" style="border:1px solid var(--hair)"><span class="tile t-violet">${ik('cap')}</span><div class="grow"><h4>Studi lanjut</h4><div class="meta">SNBP, SNBT, beasiswa</div></div>${ik('arrow', 'go')}</a>
        <div class="row-item" data-go2="lapor" style="border:1px solid var(--hair)"><span class="tile t-rose">${ik('shield')}</span><div class="grow"><h4>Lapor perundungan</h4><div class="meta">Bisa tanpa nama</div></div>${ik('arrow', 'go')}</div>
      </div>`)}
    </div>`;
    $('[data-act=ajukan]', v).onclick = () => formAjukan(() => buka('konseling'));
    $$('[data-k]', v).forEach(el => el.onclick = () => detailKonselingSiswa(list.find(k => k.id === el.dataset.k)));
    $$('[data-go2]', v).forEach(b => b.onclick = () => buka(b.dataset.go2));
  },

  async konseling(v) {
    const list = await rpc('siswa_konseling', { p_token: tok() });
    v.innerHTML = `<div class="rise">${kepala('Konseling saya', 'Semua ceritamu hanya dapat dibaca oleh guru BK.', `<button class="btn btn-cta" data-act="ajukan">${ik('plus')} Ajukan konseling</button>`)}
      <div class="alert-strip">${ik('alert')}<span>Jika kamu atau temanmu dalam bahaya, jangan menunggu balasan — hubungi <b>112</b> atau datangi guru BK/wali kelas sekarang.</span></div>
      ${panel('Riwayat pengajuan', 'inbox', list.length ? `<div class="rows">${list.map(k => `
        <div class="row-item" data-k="${k.id}">
          <span class="tile t-blue">${ik(IKON_BIDANG[k.bidang] || 'chat')}</span>
          <div class="grow"><h4>${esc(k.topik)}</h4>
            <div class="meta">${badge(STATUS_KONSELING[k.status])}<span>${tgl(k.created_at)}</span>
            ${k.jadwal ? `<span>${ik('calendar')}${tgl(k.jadwal, true)}</span>` : ''}${k.jumlah_pesan ? `<span>${ik('chat')}${k.jumlah_pesan} pesan</span>` : ''}</div></div>${ik('arrow', 'go')}
        </div>`).join('')}</div>` : kosong('chat', 'Belum ada pengajuan', 'Ceritakan apa yang kamu rasakan — kami siap mendengarkan.'))}</div>`;
    $('[data-act=ajukan]', v).onclick = () => formAjukan(() => buka('konseling'));
    $$('[data-k]', v).forEach(el => el.onclick = () => detailKonselingSiswa(list.find(k => k.id === el.dataset.k)));
  },

  async tes(v) {
    const riwayat = await rpc('siswa_tes', { p_token: tok() });
    v.innerHTML = `<div class="rise">${kepala('Tes minat bakat', 'Model RIASEC (Holland) · 30 pernyataan · sekitar 7 menit', `<button class="btn btn-cta" data-act="mulai">${ik('compass')} ${riwayat.length ? 'Ulangi tes' : 'Mulai tes'}</button>`)}
      ${riwayat.length ? hasilTesHtml(riwayat[0]) + panel('Riwayat tes', 'clock', `<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Kode</th><th>Tipe dominan</th></tr></thead><tbody>
        ${riwayat.map(r => `<tr><td>${tgl(r.created_at, true)}</td><td><b class="riasec-code">${esc(r.hasil)}</b></td><td>${r.hasil.split('').map(c => TIPE[c]?.nama).join(', ')}</td></tr>`).join('')}</tbody></table></div>`)
        : `<section class="panel">${kosong('compass', 'Kamu belum pernah mengikuti tes', 'Kenali tipe minat kariermu dan dapatkan saran jurusan yang cocok.')}</section>`}</div>`;
    $('[data-act=mulai]', v).onclick = () => kerjakanTes(v);
  },

  async lapor(v) {
    v.innerHTML = `<div class="rise">${kepala('Lapor & kotak saran', 'Laporkan perundungan atau kekerasan, atau beri masukan untuk sekolah. Laporan bisa dikirim tanpa nama.')}
      <div class="cols"><section class="panel"><form id="fLapor">
        <div class="field"><label>Jenis laporan</label><div class="choice">${Object.entries(JENIS_LAPORAN).map(([k, l], i) => `<label><input type="radio" name="jenis" value="${k}" ${i === 0 ? 'checked' : ''}>${l}</label>`).join('')}</div></div>
        <div class="field"><label>Ceritakan apa yang terjadi *</label><textarea name="isi" required minlength="10" maxlength="5000" style="min-height:140px" placeholder="Siapa, apa, dan bagaimana kejadiannya — sebisamu saja."></textarea></div>
        <div class="grid-2"><div class="field"><label>Lokasi</label><input name="lokasi" maxlength="200" placeholder="mis. kantin"></div><div class="field"><label>Waktu kejadian</label><input name="waktu" maxlength="100" placeholder="mis. Senin siang"></div></div>
        <label class="check" style="margin-bottom:18px"><input type="checkbox" name="anonim" checked> Kirim secara anonim (nama saya tidak dicatat)</label>
        <button class="btn btn-cta" type="submit">${ik('send')} Kirim laporan</button>
      </form></section>
      ${panel('Yang perlu kamu tahu', 'shield', `<div class="rows">
        <div class="row-item" style="cursor:default"><span class="tile t-teal">${ik('lock')}</span><div class="grow"><h4>Identitas terlindungi</h4><div class="meta" style="white-space:normal">Laporan anonim tidak menyimpan namamu.</div></div></div>
        <div class="row-item" style="cursor:default"><span class="tile t-blue">${ik('search')}</span><div class="grow"><h4>Pantau dengan kode</h4><div class="meta" style="white-space:normal">Simpan kode laporan untuk cek status di halaman depan.</div></div></div>
        <div class="row-item" style="cursor:default"><span class="tile t-rose">${ik('alert')}</span><div class="grow"><h4>Darurat? Hubungi 112</h4><div class="meta" style="white-space:normal">Jangan menunggu balasan bila ada yang terancam.</div></div></div></div>`)}</div></div>`;
    $('#fLapor').onsubmit = async (e) => {
      e.preventDefault();
      const d = formData(e.target); const btn = e.target.querySelector('button[type=submit]');
      setLoading(btn, true);
      try {
        const r = await rpc('kirim_laporan', { p_token: tok(), p_jenis: d.jenis, p_isi: d.isi, p_lokasi: d.lokasi, p_waktu: d.waktu, p_kontak: null, p_anonim: !!d.anonim });
        e.target.reset();
        modal({ title: 'Laporan terkirim', body: `<p>Terima kasih sudah berani bersuara. Simpan kode laporanmu:</p><p style="font:700 30px var(--font-h);letter-spacing:4px;text-align:center;color:var(--sea);margin:18px 0">${esc(r.kode)}</p><p class="small muted">Masukkan kode ini di halaman depan (Cek Status Laporan) untuk melihat tindak lanjutnya.</p>`, footer: '<button class="btn btn-primary" data-close>Tutup</button>' });
      } catch (err) { tanganiError(err); }
      setLoading(btn, false);
    };
  },

  async akun(v) {
    const s = akun.siswa;
    v.innerHTML = `<div class="rise">${kepala('Akun saya')}
      <div class="cols">
      <section class="panel"><div style="display:flex;align-items:center;gap:14px;margin-bottom:18px"><span class="tile lg t-amber" style="border-radius:50%;font:700 16px var(--font-h)">${esc(inisial(s.nama))}</span><div><b style="font-size:17px">${esc(s.nama)}</b><div class="small muted">Siswa SMAN 15 Wajo</div></div></div>
        <dl class="kv"><dt>NISN</dt><dd>${esc(s.nisn)}</dd><dt>Kelas</dt><dd>${esc(s.kelas || '-')}</dd></dl>
        <p class="small muted" style="margin:0 0 16px">Data salah? Hubungi guru BK untuk memperbaikinya.</p>
        <button class="btn btn-ghost" data-out>${ik('logout')} Keluar</button></section>
      ${panel('Ganti kata sandi', 'lock', `<form id="fPw">
        <div class="field"><label>Kata sandi lama</label><input type="password" name="lama" required autocomplete="current-password"></div>
        <div class="field"><label>Kata sandi baru</label><input type="password" name="baru" required minlength="6" autocomplete="new-password"><span class="hint">Minimal 6 karakter.</span></div>
        <div class="field"><label>Ulangi kata sandi baru</label><input type="password" name="ulang" required minlength="6" autocomplete="new-password"></div>
        <button class="btn btn-primary" type="submit">Simpan kata sandi</button></form>`)}
      </div></div>`;
    $('[data-out]', v).onclick = () => keluar();
    $('#fPw').onsubmit = async (e) => {
      e.preventDefault(); const d = formData(e.target);
      if (d.baru !== d.ulang) return toast('Ulangi kata sandi baru tidak sama.', 'err');
      try {
        const r = await rpc('siswa_ganti_password', { p_token: tok(), p_lama: d.lama, p_baru: d.baru });
        if (!r.ok) return toast(r.error, 'err');
        e.target.reset(); toast('Kata sandi berhasil diganti.');
      } catch (err) { tanganiError(err); }
    };
  }
};

function formAjukan(selesai) {
  let draft = {};
  try { draft = JSON.parse(localStorage.getItem('bk_draft') || '{}'); } catch (e) { draft = {}; }
  const bid = draft.bidang || 'pribadi';
  modal({
    title: 'Ajukan konseling', wide: true,
    body: `<form id="fAju">
      <div class="field"><label>Bidang masalah</label><div class="choice">${Object.entries(BIDANG).map(([k, b]) => `<label title="${esc(b.desc)}"><input type="radio" name="bidang" value="${k}" ${bid === k ? 'checked' : ''}>${b.label}</label>`).join('')}</div></div>
      <div class="field"><label>Cara konseling</label><div class="choice"><label><input type="radio" name="metode" value="chat" ${draft.metode !== 'tatap_muka' ? 'checked' : ''}>Chat online</label><label><input type="radio" name="metode" value="tatap_muka" ${draft.metode === 'tatap_muka' ? 'checked' : ''}>Tatap muka di ruang BK</label></div></div>
      <div class="field"><label>Topik singkat *</label><input name="topik" required minlength="3" maxlength="120" value="${esc(draft.topik || '')}" placeholder="mis. Sulit fokus belajar"></div>
      <div class="field"><label>Ceritakan apa yang kamu rasakan *</label><textarea name="cerita" required minlength="10" maxlength="5000" style="min-height:150px" placeholder="Tulis dengan bebas. Ceritamu hanya dibaca guru BK.">${esc(draft.cerita || '')}</textarea><span class="hint">Draf tersimpan otomatis di perangkat ini.</span></div>
      <div class="field"><label>Seberapa mendesak?</label><div class="choice">
        ${Object.entries(URGENSI).map(([k, u]) => `<label><input type="radio" name="urgensi" value="${k}" ${(draft.urgensi || 'sedang') === k ? 'checked' : ''}>${u[0]}</label>`).join('')}</div>
        <span class="hint">Pilih <b>Tinggi</b> jika kamu merasa tidak aman atau sangat tertekan. Untuk keadaan darurat, hubungi 112.</span></div>
    </form>`,
    footer: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-cta" id="kirimAju">${ik('send')} Kirim</button>`,
    onMount: (el, close) => {
      const f = $('#fAju', el);
      f.addEventListener('input', () => { try { localStorage.setItem('bk_draft', JSON.stringify(formData(f))); } catch (e) { /* abaikan */ } });
      $('#kirimAju', el).onclick = async (e) => {
        if (!f.reportValidity()) return;
        const d = formData(f); setLoading(e.currentTarget, true);
        try {
          await rpc('siswa_ajukan_konseling', { p_token: tok(), p_bidang: d.bidang, p_topik: d.topik, p_cerita: d.cerita, p_urgensi: d.urgensi || 'sedang', p_metode: d.metode });
          try { localStorage.removeItem('bk_draft'); } catch (er) { /* abaikan */ }
          close(); toast('Pengajuan terkirim. Guru BK akan segera membalas.'); selesai && selesai();
        } catch (err) { setLoading(e.currentTarget, false); tanganiError(err); }
      };
    }
  });
}

function detailKonselingSiswa(k) {
  const tutup = ['selesai', 'dirujuk'].includes(k.status);
  modal({
    title: k.topik, wide: true,
    body: `<div class="tags">${badge(STATUS_KONSELING[k.status])} ${bidangBadge(k.bidang)} ${badge(URGENSI[k.urgensi])}</div>
      <dl class="kv"><dt>Diajukan</dt><dd>${tgl(k.created_at, true)}</dd><dt>Cara</dt><dd>${metodeTeks(k.metode)}</dd>
        <dt>Jadwal</dt><dd>${k.jadwal ? `<b>${tgl(k.jadwal, true)} WITA</b>` : '<span class="muted">Menunggu dijadwalkan</span>'}${k.tempat ? ` · ${esc(k.tempat)}` : ''}</dd></dl>
      <div class="field"><label>Ceritamu</label><div class="box-soft">${esc(k.cerita)}</div></div>
      ${k.balasan ? `<div class="field"><label>Balasan guru BK</label><div class="box-soft box-reply">${esc(k.balasan)}</div></div>` : ''}
      <div class="field"><label>Percakapan</label><div class="chat" id="chat"><div class="muted small">Memuat…</div></div>
        ${tutup ? '<p class="small muted">Percakapan sudah ditutup.</p>' : `<form class="chat-form" id="fChat"><textarea name="isi" required maxlength="2000" placeholder="Tulis pesan…"></textarea><button class="btn btn-primary" aria-label="Kirim">${ik('send')}</button></form>`}</div>
      ${k.status === 'selesai' ? `<div class="field"><label>Bagaimana sesi ini membantumu?</label><div class="stars-input" id="rating">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-r="${n}" class="${k.rating >= n ? 'on' : ''}" aria-label="${n} bintang">${ik('star')}</button>`).join('')}</div></div>` : ''}`,
    onMount: (el) => {
      const muatChat = async () => {
        try {
          const msgs = await rpc('siswa_pesan', { p_token: tok(), p_konseling_id: k.id });
          const box = $('#chat', el);
          box.innerHTML = msgs.length ? msgs.map(m => `<div class="msg ${m.pengirim === 'siswa' ? 'mine' : 'other'}">${esc(m.isi)}<small>${m.pengirim === 'siswa' ? 'Kamu' : 'Guru BK'} · ${tgl(m.created_at, true)}</small></div>`).join('') : '<div class="muted small">Belum ada pesan. Mulai obrolan kapan saja.</div>';
          box.scrollTop = box.scrollHeight;
        } catch (err) { tanganiError(err); }
      };
      muatChat();
      const fc = $('#fChat', el);
      if (fc) fc.onsubmit = async (e) => {
        e.preventDefault(); const isi = formData(fc).isi.trim(); if (!isi) return;
        try { await rpc('siswa_kirim_pesan', { p_token: tok(), p_konseling_id: k.id, p_isi: isi }); fc.reset(); muatChat(); } catch (err) { tanganiError(err); }
      };
      $$('#rating [data-r]', el).forEach(b => b.onclick = async () => {
        const n = Number(b.dataset.r);
        try { await rpc('siswa_beri_rating', { p_token: tok(), p_konseling_id: k.id, p_rating: n }); k.rating = n; $$('#rating [data-r]', el).forEach(x => x.classList.toggle('on', Number(x.dataset.r) <= n)); toast('Terima kasih atas penilaianmu!'); }
        catch (err) { tanganiError(err); }
      });
    }
  });
}

function hasilTesHtml(r) {
  const maks = 25;
  const urut = ['Pertama', 'Kedua', 'Ketiga'];
  return panel(`Hasil terakhir · <span class="riasec-code">${esc(r.hasil)}</span>`, 'target', `
    <div class="riasec-grid">${r.hasil.split('').map((c, i) => `<div class="riasec-card"><div class="rank">${urut[i] || ''}</div><h4>${TIPE[c].nama}</h4><p>${TIPE[c].desc}</p><p style="margin:0"><b style="color:var(--ink-2)">Jurusan yang cocok:</b> ${TIPE[c].jurusan}</p></div>`).join('')}</div>
    <h4 style="font:600 14px var(--font-b);margin:0 0 12px;color:var(--soft)">Skor tiap tipe</h4>
    ${Object.keys(TIPE).map(c => `<div class="meter"><span>${TIPE[c].nama}</span><div class="bar"><i style="width:${Math.round((r.skor[c] || 0) / maks * 100)}%"></i></div><b>${r.skor[c] || 0}</b></div>`).join('')}
    <p class="small muted" style="margin:14px 0 0">Hasil ini gambaran awal, bukan keputusan akhir. Diskusikan dengan guru BK untuk rencana studi lanjutmu.</p>`,
    `<span class="small muted">${tgl(r.created_at)}</span>`);
}
function kerjakanTes(v) {
  const skala = ['Sangat tidak sesuai', 'Tidak sesuai', 'Ragu-ragu', 'Sesuai', 'Sangat sesuai'];
  v.innerHTML = kepala('Tes minat bakat', 'Pilih jawaban yang paling menggambarkan dirimu. Tidak ada jawaban benar atau salah.') + `
    <div class="progress-sticky"><span id="progTxt">0 / ${SOAL.length}</span><div class="bar"><i id="prog" style="width:0;animation:none;transition:width .4s var(--ease)"></i></div></div>
    <section class="panel"><form id="fTes">${SOAL.map(([, teks], i) => `<div class="quiz-q"><p><span>${String(i + 1).padStart(2, '0')}</span>${esc(teks)}</p><div class="scale">${skala.map((s, j) => `<label><input type="radio" name="q${i}" value="${j + 1}" required><b>${j + 1}</b>${s}</label>`).join('')}</div></div>`).join('')}
    <div style="display:flex;gap:10px;margin-top:20px"><button type="button" class="btn btn-ghost" data-batal>Batal</button><button class="btn btn-cta" type="submit">Lihat hasil ${ik('arrow')}</button></div></form></section>`;
  const f = $('#fTes');
  f.addEventListener('change', () => { const c = [...new FormData(f).keys()].length; $('#prog').style.width = (c / SOAL.length * 100) + '%'; $('#progTxt').textContent = `${c} / ${SOAL.length}`; });
  $('[data-batal]', v).onclick = () => buka('tes');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const d = formData(f);
    const { skor, hasil } = hitung(SOAL.map((_, i) => d['q' + i]));
    const btn = f.querySelector('button[type=submit]'); setLoading(btn, true);
    try { await rpc('siswa_simpan_tes', { p_token: tok(), p_skor: skor, p_hasil: hasil }); toast('Hasil tes tersimpan.'); buka('tes'); }
    catch (err) { setLoading(btn, false); tanganiError(err); }
  };
}

// =====================================================================
//  VIEW ADMIN (GURU BK)
// =====================================================================
async function segarkanHitungan() {
  try {
    const [a, b] = await Promise.all([
      sb.from('konseling').select('id', { count: 'exact', head: true }).eq('status', 'baru'),
      sb.from('laporan').select('id', { count: 'exact', head: true }).eq('status', 'baru')
    ]);
    [['konseling', a.count], ['laporan', b.count]].forEach(([k, n]) => {
      const el = $(`[data-count="${k}"]`); if (!el) return;
      el.textContent = n || ''; el.classList.toggle('hidden', !n);
    });
  } catch (e) { /* abaikan */ }
}

function unduhCSV(nama, baris) {
  const sel = (v) => { const s = String(v ?? '').replace(/\r?\n/g, ' '); return /[;"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = '﻿' + baris.map(r => r.map(sel).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = nama; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function bacaCSV(teks) {
  teks = teks.replace(/^﻿/, '');
  const pemisah = (teks.split(/\r?\n/)[0].match(/;/g) || []).length >= (teks.split(/\r?\n/)[0].match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = []; let cell = ''; let kutip = false;
  for (let i = 0; i < teks.length; i++) {
    const ch = teks[i];
    if (kutip) { if (ch === '"' && teks[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') kutip = false; else cell += ch; }
    else if (ch === '"') kutip = true;
    else if (ch === pemisah) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && teks[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
  return rows.filter(r => r.some(c => c.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}
const cari = (id, ph) => `<div class="input-ic">${ik('search')}<input type="search" id="${id}" placeholder="${ph}"></div>`;
const aksiBaris = (id) => `<div class="row-actions"><button class="icon-btn" data-e="${id}" title="Ubah" aria-label="Ubah">${ik('edit')}</button><button class="icon-btn danger" data-d="${id}" title="Hapus" aria-label="Hapus">${ik('trash')}</button></div>`;

const VIEW_ADMIN = {
  async ringkasan(v) {
    const [kons, lap, sis, tes] = await Promise.all([
      q(sb.from('konseling').select('id,bidang,status,urgensi,jadwal,topik,rating,created_at,metode,tempat,siswa(nama,kelas)').order('created_at', { ascending: false })),
      q(sb.from('laporan').select('id,status,jenis,created_at')),
      sb.from('siswa').select('id', { count: 'exact', head: true }).eq('aktif', true),
      sb.from('tes_minat').select('id', { count: 'exact', head: true })
    ]);
    const hit = (s) => kons.filter(k => k.status === s).length;
    const mendatang = kons.filter(k => k.jadwal && new Date(k.jadwal) > Date.now() - 36e5 && ['dijadwalkan', 'berlangsung'].includes(k.status)).sort((a, b) => (a.jadwal > b.jadwal ? 1 : -1)).slice(0, 6);
    const darurat = kons.filter(k => k.urgensi === 'tinggi' && ['baru', 'dijadwalkan', 'berlangsung'].includes(k.status));
    const rating = kons.filter(k => k.rating); const rata = rating.length ? (rating.reduce((a, b) => a + b.rating, 0) / rating.length).toFixed(1) : '–';
    const perBidang = Object.keys(BIDANG).map(b => [b, kons.filter(k => k.bidang === b).length]);
    const maks = Math.max(1, ...perBidang.map(x => x[1]));
    const bulanIni = new Date().toISOString().slice(0, 7);
    const baru = kons.filter(k => k.status === 'baru').slice(0, 5);
    const lapBaru = lap.filter(l => l.status === 'baru').length;
    const namaDepan = profilGuru.nama.split(' ').slice(0, 2).join(' ');
    v.innerHTML = `<div class="rise">
      <section class="welcome">
        <div><div class="eyebrow">${salam()} · ${tgl(new Date().toISOString())}</div>
          <h1>Ibu <em>${esc(namaDepan)}</em>,<br>${hit('baru') ? `ada ${hit('baru')} cerita baru menunggu.` : 'semua pengajuan sudah ditanggapi.'}</h1>
          <p>${mendatang.length ? `${mendatang.length} sesi terjadwal dalam waktu dekat.` : 'Belum ada sesi terjadwal.'} ${lapBaru ? `${lapBaru} laporan baru perlu ditinjau.` : ''}</p></div>
        <div class="actions"><button class="btn btn-cta" data-goto="konseling">${ik('inbox')} Tinjau pengajuan</button>
          <button class="btn btn-ghost" data-exp="konseling">${ik('download')} Rekap CSV</button></div>
      </section>
      ${darurat.length ? `<div class="alert-strip">${ik('alert')}<span><b>${darurat.length} pengajuan berurgensi tinggi</b> belum selesai.</span><button class="btn-text" data-goto="konseling">Tinjau sekarang ${ik('arrow')}</button></div>` : ''}
      <div class="kpis">
        ${kpi('Konseling baru', hit('baru'), 'inbox', 't-amber', 'Menunggu tanggapan')}
        ${kpi('Terjadwal', hit('dijadwalkan') + hit('berlangsung'), 'calendar', 't-blue', 'Dijadwalkan / berlangsung')}
        ${kpi('Selesai', hit('selesai'), 'check', 't-teal', `${kons.filter(k => k.status === 'selesai' && String(k.created_at).startsWith(bulanIni)).length} bulan ini`)}
        ${kpi('Laporan baru', lapBaru, 'shield', 't-rose', `${lap.length} laporan total`)}
        ${kpi('Siswa aktif', sis.count ?? 0, 'users', 't-violet', 'Akun portal')}
        ${kpi('Tes minat', tes.count ?? 0, 'compass', 't-blue', 'Sudah dikerjakan')}
        ${kpi('Kepuasan', rata, 'star', 't-amber', `Skala 1–5 · ${rating.length} penilaian`)}
        ${kpi('Total pengajuan', kons.length, 'chat', 't-slate', 'Sejak awal')}
      </div>
      <div class="cols">
        ${panel('Pengajuan terbaru', 'inbox', baru.length ? `<div class="rows">${baru.map(k => `<div class="row-item" data-k="${k.id}"><span class="tile ${k.urgensi === 'tinggi' ? 't-rose' : 't-blue'}">${ik(IKON_BIDANG[k.bidang] || 'chat')}</span><div class="grow"><h4>${esc(k.siswa?.nama || '-')} <span class="small muted" style="font-weight:500">· ${esc(k.siswa?.kelas || '')}</span></h4><div class="meta"><span>${esc(k.topik)}</span>${badge(URGENSI[k.urgensi])}</div></div>${ik('arrow', 'go')}</div>`).join('')}</div>`
          : kosong('check', 'Tidak ada pengajuan baru', 'Semua pengajuan sudah ditanggapi.'), `<button class="btn-text" data-goto="konseling">Semua ${ik('arrow')}</button>`)}
        ${panel('Jadwal mendatang', 'calendar', mendatang.length ? `<div class="rows">${mendatang.map(k => `<div class="row-item" data-k="${k.id}">${datePill(k.jadwal)}<div class="grow"><h4>${esc(k.siswa?.nama || '-')}</h4><div class="meta"><span>${ik('clock')}${jam(k.jadwal)}</span><span>${esc(k.topik)}</span></div></div>${ik('arrow', 'go')}</div>`).join('')}</div>`
          : kosong('calendar', 'Tidak ada jadwal mendatang'))}
      </div>
      ${panel('Pengajuan per bidang', 'chart', perBidang.map(([b, n]) => `<div class="meter"><span>${ik(IKON_BIDANG[b])}${BIDANG[b].label}</span><div class="bar"><i style="width:${n / maks * 100}%"></i></div><b>${n}</b></div>`).join(''),
        `<button class="btn-text" data-exp="laporan">${ik('download')} Rekap laporan</button>`)}
    </div>`;
    $$('[data-k]', v).forEach(el => el.onclick = () => detailKonselingAdmin(el.dataset.k, () => buka('ringkasan')));
    $$('[data-goto]', v).forEach(a => a.onclick = (e) => { e.preventDefault(); buka(a.dataset.goto); });
    $$('[data-exp]', v).forEach(b => b.onclick = () => ekspor(b.dataset.exp));
  },

  async konseling(v, filter = 'aktif') {
    const kons = await q(sb.from('konseling').select('*, siswa(nama,kelas,nisn)').order('created_at', { ascending: false }));
    const F = { aktif: 'Aktif', baru: 'Baru', dijadwalkan: 'Dijadwalkan', berlangsung: 'Berlangsung', selesai: 'Selesai', dirujuk: 'Dirujuk', semua: 'Semua' };
    v.innerHTML = `<div class="rise">${kepala('Permintaan konseling', 'Klik baris untuk membalas, menjadwalkan, dan mencatat hasil sesi.', `<button class="btn btn-ghost btn-sm" data-exp>${ik('download')} Ekspor CSV</button>`)}
      <div class="toolbar"><div class="chips">${Object.entries(F).map(([k, l]) => `<button class="chip ${k === filter ? 'active' : ''}" data-f="${k}">${l}</button>`).join('')}</div>${cari('cari', 'Cari nama, kelas, topik…')}</div>
      ${tabel(['Siswa', 'Topik', 'Bidang', 'Urgensi', 'Status', 'Jadwal'], '', 'tb')}</div>`;
    const render = () => {
      const kw = $('#cari').value.toLowerCase();
      const rows = kons.filter(k => (filter === 'semua' || (filter === 'aktif' ? !['selesai', 'dirujuk'].includes(k.status) : k.status === filter)) &&
        (!kw || `${k.siswa?.nama} ${k.topik} ${k.siswa?.kelas}`.toLowerCase().includes(kw)));
      $('#tb').innerHTML = rows.length ? rows.map(k => `<tr class="clickable" data-k="${k.id}"><td class="cell-main"><b>${esc(k.siswa?.nama || '-')}</b><span>${esc(k.siswa?.kelas || '')} · ${tgl(k.created_at)}</span></td>
        <td>${esc(k.topik)}</td><td>${bidangBadge(k.bidang)}</td><td>${badge(URGENSI[k.urgensi])}</td><td>${badge(STATUS_KONSELING[k.status])}</td><td class="small">${k.jadwal ? tgl(k.jadwal, true) : '<span class="muted">–</span>'}</td></tr>`).join('')
        : `<tr><td colspan="6">${kosong('inbox', 'Tidak ada data', kw ? 'Coba kata kunci lain.' : 'Belum ada pengajuan dengan status ini.')}</td></tr>`;
      $$('#tb [data-k]').forEach(tr => tr.onclick = () => detailKonselingAdmin(tr.dataset.k, () => VIEW_ADMIN.konseling(v, filter)));
    };
    $$('[data-f]', v).forEach(c => c.onclick = () => { filter = c.dataset.f; $$('[data-f]', v).forEach(x => x.classList.toggle('active', x === c)); render(); });
    $('#cari').oninput = render;
    $('[data-exp]', v).onclick = () => ekspor('konseling');
    render();
  },

  async laporan(v) {
    const list = await q(sb.from('laporan').select('*, siswa(nama,kelas)').order('created_at', { ascending: false }));
    v.innerHTML = `<div class="rise">${kepala('Laporan masuk', 'Laporan perundungan, kekerasan, dan kotak saran. Sebagian besar dikirim anonim.', list.length ? `<button class="btn btn-ghost btn-sm" data-exp>${ik('download')} Ekspor CSV</button>` : '')}
      ${tabel(['Kode', 'Jenis', 'Isi', 'Pelapor', 'Status'], list.length ? list.map(l => `<tr class="clickable" data-l="${l.id}"><td class="cell-main"><b><code>${esc(l.kode)}</code></b><span>${tgl(l.created_at)}</span></td><td>${esc(JENIS_LAPORAN[l.jenis] || l.jenis)}</td>
        <td class="small" style="max-width:320px">${esc((l.isi || '').slice(0, 90))}${(l.isi || '').length > 90 ? '…' : ''}</td><td class="small">${l.siswa ? esc(`${l.siswa.nama} (${l.siswa.kelas || ''})`) : '<span class="muted">Anonim</span>'}</td><td>${badge(STATUS_LAPORAN[l.status])}</td></tr>`).join('')
        : `<tr><td colspan="5">${kosong('shield', 'Belum ada laporan')}</td></tr>`)}</div>`;
    const ex = $('[data-exp]', v); if (ex) ex.onclick = () => ekspor('laporan');
    $$('[data-l]', v).forEach(tr => tr.onclick = () => {
      const l = list.find(x => x.id === tr.dataset.l);
      modal({
        title: `Laporan ${l.kode}`, wide: true,
        body: `<div class="tags">${badge(STATUS_LAPORAN[l.status])}<span class="badge badge-gray no-dot">${esc(JENIS_LAPORAN[l.jenis])}</span></div>
          <dl class="kv"><dt>Dikirim</dt><dd>${tgl(l.created_at, true)}</dd><dt>Lokasi</dt><dd>${esc(l.lokasi || '-')}</dd>
          <dt>Waktu kejadian</dt><dd>${esc(l.waktu_kejadian || '-')}</dd><dt>Pelapor</dt><dd>${l.siswa ? esc(l.siswa.nama + ' · ' + (l.siswa.kelas || '')) : 'Anonim'}</dd><dt>Kontak</dt><dd>${esc(l.kontak || '-')}</dd></dl>
          <div class="box-soft">${esc(l.isi)}</div>
          <form id="fL"><div class="field"><label>Status</label><select name="status">${Object.entries(STATUS_LAPORAN).map(([k, s]) => `<option value="${k}" ${l.status === k ? 'selected' : ''}>${s[0]}</option>`).join('')}</select></div>
          <div class="field"><label>Catatan tindak lanjut <span class="muted">(hanya guru BK)</span></label><textarea name="catatan">${esc(l.catatan || '')}</textarea></div></form>`,
        footer: `<button class="btn btn-ghost" data-hapus style="margin-right:auto;color:var(--danger)">${ik('trash')} Hapus</button><button class="btn btn-ghost" data-close>Tutup</button><button class="btn btn-primary" data-simpan>Simpan</button>`,
        onMount: (el, close) => {
          $('[data-simpan]', el).onclick = async (e) => {
            setLoading(e.currentTarget, true);
            try { await q(sb.from('laporan').update(formData($('#fL', el))).eq('id', l.id)); toast('Laporan diperbarui.'); close(); segarkanHitungan(); VIEW_ADMIN.laporan(v); }
            catch (err) { toast(err.message, 'err'); setLoading(e.currentTarget, false); }
          };
          $('[data-hapus]', el).onclick = async () => {
            if (!(await konfirmasi('Hapus laporan ini secara permanen?', 'Hapus'))) return;
            try { await q(sb.from('laporan').delete().eq('id', l.id)); toast('Laporan dihapus.'); close(); segarkanHitungan(); VIEW_ADMIN.laporan(v); } catch (err) { toast(err.message, 'err'); }
          };
        }
      });
    });
  },

  async siswa(v) {
    const list = await q(sb.from('siswa').select('id,nisn,nama,kelas,jenis_kelamin,aktif,created_at').order('kelas').order('nama'));
    v.innerHTML = `<div class="rise">${kepala('Data siswa', `${list.length} akun siswa. Siswa masuk portal dengan NISN dan kata sandi.`,
      `<button class="btn btn-ghost btn-sm" data-tpl>${ik('file')} Template</button><button class="btn btn-ghost btn-sm" data-imp>${ik('upload')} Impor CSV</button><button class="btn btn-primary btn-sm" data-add>${ik('plus')} Tambah siswa</button>`)}
      <div class="toolbar">${cari('cari', 'Cari nama, NISN, kelas…')}</div>
      ${tabel(['Nama', 'NISN', 'Kelas', 'L/P', 'Status', ''], '', 'tb')}</div>`;
    const render = () => {
      const kw = $('#cari').value.toLowerCase();
      const rows = list.filter(s => !kw || `${s.nisn} ${s.nama} ${s.kelas}`.toLowerCase().includes(kw));
      $('#tb').innerHTML = rows.length ? rows.map(s => `<tr><td><div style="display:flex;align-items:center;gap:10px"><span class="tile t-slate" style="border-radius:50%;width:32px;height:32px;font:700 12px var(--font-h)">${esc(inisial(s.nama))}</span><b>${esc(s.nama)}</b></div></td><td>${esc(s.nisn)}</td><td>${esc(s.kelas || '-')}</td><td>${esc(s.jenis_kelamin || '-')}</td>
        <td>${s.aktif ? badge(['Aktif', 'ok']) : badge(['Nonaktif', 'gray'])}</td><td>${aksiBaris(s.id)}</td></tr>`).join('')
        : `<tr><td colspan="6">${kosong('users', 'Belum ada data siswa', 'Tambahkan satu per satu atau impor dari CSV.')}</td></tr>`;
      $$('[data-e]', v).forEach(b => b.onclick = () => formSiswa(list.find(s => s.id === b.dataset.e), () => VIEW_ADMIN.siswa(v)));
      $$('[data-d]', v).forEach(b => b.onclick = async () => {
        const s = list.find(x => x.id === b.dataset.d);
        if (!(await konfirmasi(`Hapus akun ${s.nama}? Seluruh riwayat konseling dan tes siswa ini ikut terhapus. Untuk sekadar menonaktifkan, ubah statusnya.`, 'Hapus permanen'))) return;
        try { await q(sb.from('siswa').delete().eq('id', s.id)); toast('Akun siswa dihapus.'); VIEW_ADMIN.siswa(v); } catch (err) { toast(err.message, 'err'); }
      });
    };
    $('#cari').oninput = render; render();
    $('[data-add]', v).onclick = () => formSiswa(null, () => VIEW_ADMIN.siswa(v));
    $('[data-tpl]', v).onclick = () => unduhCSV('template-siswa.csv', [['nisn', 'nama', 'kelas', 'jenis_kelamin', 'password'], ['0012345678', 'Nama Siswa', 'X-1', 'L', '']]);
    $('[data-imp]', v).onclick = () => imporSiswa(() => VIEW_ADMIN.siswa(v));
  },

  async tes(v) {
    const list = await q(sb.from('tes_minat').select('*, siswa(nama,kelas)').order('created_at', { ascending: false }));
    v.innerHTML = `<div class="rise">${kepala('Hasil tes minat bakat', 'Gunakan sebagai bahan diskusi bimbingan karier.',
      list.length ? `<button class="btn btn-ghost btn-sm" data-exp>${ik('download')} Ekspor CSV</button>` : '')}
      ${tabel(['Siswa', 'Kelas', 'Kode', 'Tipe dominan', 'Tanggal'], list.length ? list.map(t => `<tr class="clickable" data-t="${t.id}"><td><b>${esc(t.siswa?.nama || '-')}</b></td><td>${esc(t.siswa?.kelas || '-')}</td><td><b class="riasec-code" style="font-size:16px">${esc(t.hasil)}</b></td><td class="small">${t.hasil.split('').map(c => TIPE[c]?.nama).join(', ')}</td><td class="small">${tgl(t.created_at)}</td></tr>`).join('')
        : `<tr><td colspan="5">${kosong('compass', 'Belum ada siswa yang mengerjakan tes')}</td></tr>`)}</div>`;
    $$('[data-t]', v).forEach(tr => tr.onclick = () => { const t = list.find(x => x.id === tr.dataset.t); modal({ title: `Hasil tes — ${t.siswa?.nama || ''}`, wide: true, body: hasilTesHtml(t) }); });
    const ex = $('[data-exp]', v);
    if (ex) ex.onclick = () => unduhCSV('hasil-tes-minat.csv', [['tanggal', 'nama', 'kelas', 'hasil', 'R', 'I', 'A', 'S', 'E', 'C']].concat(list.map(t => [tgl(t.created_at), t.siswa?.nama, t.siswa?.kelas, t.hasil, ...'RIASEC'.split('').map(c => t.skor[c])])));
  },

  async pengaturan(v) {
    const p = (await q(sb.from('pengaturan').select('*').eq('id', 1).maybeSingle())) || { id: 1 };
    const F = [['nama_guru', 'Nama guru BK'], ['nip', 'NIP'], ['nama_sekolah', 'Nama sekolah'], ['jam_layanan', 'Jam layanan'], ['telepon', 'Telepon'], ['whatsapp', 'Nomor WhatsApp'], ['email', 'Email kontak'], ['alamat', 'Alamat'], ['nomor_darurat', 'Nomor darurat']];
    v.innerHTML = `<div class="rise">${kepala('Pengaturan', 'Profil guru BK dan informasi kontak yang tampil di halaman depan.')}
      <form id="fSet">
        ${panel('Profil', 'user', `${fieldGambar('foto_url', 'Foto guru BK', p.foto_url || 'assets/img/guru.jpg')}
          <div class="grid-2">${F.map(([k, l]) => `<div class="field"><label>${l}</label><input name="${k}" value="${esc(p[k] || '')}"></div>`).join('')}</div>`)}
        ${panel('Teks halaman depan', 'file', `<div class="field"><label>Sambutan</label><textarea name="sambutan">${esc(p.sambutan || '')}</textarea></div>
          <div class="grid-2"><div class="field"><label>Visi</label><textarea name="visi">${esc(p.visi || '')}</textarea></div><div class="field"><label>Misi</label><textarea name="misi">${esc(p.misi || '')}</textarea></div></div>
          <button class="btn btn-primary" type="submit">${ik('check')} Simpan pengaturan</button>`)}
      </form></div>`;
    pasangUpload(v);
    $('#fSet').onsubmit = async (e) => {
      e.preventDefault(); const btn = e.target.querySelector('button[type=submit]'); setLoading(btn, true);
      try { await q(sb.from('pengaturan').upsert({ ...formData(e.target), id: 1, updated_at: new Date().toISOString() })); toast('Pengaturan disimpan.'); muatProfilGuru(); }
      catch (err) { toast(err.message, 'err'); }
      setLoading(btn, false);
    };
  }
};

// ---------- detail konseling (admin) ----------
async function detailKonselingAdmin(id, setelah) {
  let k;
  try { k = await q(sb.from('konseling').select('*, siswa(nama,kelas,nisn)').eq('id', id).single()); } catch (e) { return toast(e.message, 'err'); }
  modal({
    title: `${k.siswa?.nama || 'Siswa'} — ${k.topik}`, wide: true,
    body: `<div class="tags">${badge(STATUS_KONSELING[k.status])} ${bidangBadge(k.bidang)} ${badge(URGENSI[k.urgensi])}</div>
      <dl class="kv"><dt>Siswa</dt><dd>${esc(k.siswa?.nama || '-')} · ${esc(k.siswa?.kelas || '')} · NISN ${esc(k.siswa?.nisn || '')}</dd>
        <dt>Diajukan</dt><dd>${tgl(k.created_at, true)}</dd><dt>Cara</dt><dd>${metodeTeks(k.metode)}</dd></dl>
      <div class="field"><label>Cerita siswa</label><div class="box-soft">${esc(k.cerita)}</div></div>
      <form id="fK">
        <div class="grid-2">
          <div class="field"><label>Status</label><select name="status">${Object.entries(STATUS_KONSELING).map(([s, l]) => `<option value="${s}" ${k.status === s ? 'selected' : ''}>${l[0]}</option>`).join('')}</select></div>
          <div class="field"><label>Jadwal sesi (WITA)</label><input type="datetime-local" name="jadwal" value="${toLocalInput(k.jadwal)}"></div>
        </div>
        <div class="field"><label>Tempat / media</label><input name="tempat" value="${esc(k.tempat || '')}" placeholder="mis. Ruang BK, chat portal"></div>
        <div class="field"><label>Balasan untuk siswa <span class="muted">(terlihat oleh siswa)</span></label><textarea name="balasan">${esc(k.balasan || '')}</textarea></div>
        <div class="field"><label>Catatan rahasia guru BK <span class="muted">(tidak pernah terlihat oleh siswa)</span></label><textarea name="catatan_rahasia" class="box-secret">${esc(k.catatan_rahasia || '')}</textarea></div>
      </form>
      <div class="field"><label>Percakapan dengan siswa</label><div class="chat" id="chat"></div>
        <form class="chat-form" id="fChat"><textarea name="isi" required maxlength="2000" placeholder="Balas siswa…"></textarea><button class="btn btn-primary" aria-label="Kirim">${ik('send')}</button></form></div>`,
    footer: `<button class="btn btn-ghost" data-hapus style="margin-right:auto;color:var(--danger)">${ik('trash')} Hapus</button><button class="btn btn-ghost" data-close>Tutup</button><button class="btn btn-primary" data-simpan>Simpan</button>`,
    onMount: (el, close) => {
      const muatChat = async () => {
        try {
          const msgs = await q(sb.from('pesan').select('*').eq('konseling_id', k.id).order('created_at', { ascending: true }));
          const box = $('#chat', el);
          box.innerHTML = msgs.length ? msgs.map(m => `<div class="msg ${m.pengirim === 'guru' ? 'mine' : 'other'}">${esc(m.isi)}<small>${m.pengirim === 'guru' ? 'Anda' : esc(k.siswa?.nama || 'Siswa')} · ${tgl(m.created_at, true)}</small></div>`).join('') : '<div class="muted small">Belum ada pesan.</div>';
          box.scrollTop = box.scrollHeight;
        } catch (err) { toast(err.message, 'err'); }
      };
      muatChat();
      $('#fChat', el).onsubmit = async (e) => {
        e.preventDefault(); const isi = formData(e.target).isi.trim(); if (!isi) return;
        try { await q(sb.from('pesan').insert({ konseling_id: k.id, pengirim: 'guru', isi })); e.target.reset(); muatChat(); } catch (err) { toast(err.message, 'err'); }
      };
      $('[data-simpan]', el).onclick = async (e) => {
        const d = formData($('#fK', el));
        d.jadwal = d.jadwal ? new Date(d.jadwal).toISOString() : null;
        setLoading(e.currentTarget, true);
        try { await q(sb.from('konseling').update(d).eq('id', k.id)); toast('Data konseling disimpan.'); close(); segarkanHitungan(); setelah && setelah(); }
        catch (err) { toast(err.message, 'err'); setLoading(e.currentTarget, false); }
      };
      $('[data-hapus]', el).onclick = async () => {
        if (!(await konfirmasi('Hapus data konseling ini beserta percakapannya secara permanen?', 'Hapus'))) return;
        try { await q(sb.from('konseling').delete().eq('id', k.id)); toast('Data konseling dihapus.'); close(); segarkanHitungan(); setelah && setelah(); } catch (err) { toast(err.message, 'err'); }
      };
    }
  });
}

// ---------- siswa: form & impor ----------
function formSiswa(s, setelah) {
  modal({
    title: s ? 'Ubah data siswa' : 'Tambah siswa',
    body: `<form id="fS">
      <div class="grid-2"><div class="field"><label>NISN *</label><input name="nisn" required inputmode="numeric" value="${esc(s?.nisn || '')}"></div>
      <div class="field"><label>Kelas</label><input name="kelas" value="${esc(s?.kelas || '')}" placeholder="mis. XI-2"></div></div>
      <div class="field"><label>Nama lengkap *</label><input name="nama" required value="${esc(s?.nama || '')}"></div>
      <div class="grid-2"><div class="field"><label>Jenis kelamin</label><select name="jk"><option value="">-</option><option value="L" ${s?.jenis_kelamin === 'L' ? 'selected' : ''}>Laki-laki</option><option value="P" ${s?.jenis_kelamin === 'P' ? 'selected' : ''}>Perempuan</option></select></div>
      <div class="field"><label>Kata sandi ${s ? '<span class="muted">(kosongkan jika tetap)</span>' : '*'}</label><input name="password" type="text" minlength="6" ${s ? '' : 'required'} autocomplete="off"></div></div>
      <label class="check"><input type="checkbox" name="aktif" ${s?.aktif === false ? '' : 'checked'}> Akun aktif</label>
    </form>`,
    footer: '<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-primary" data-simpan>Simpan</button>',
    onMount: (el, close) => {
      $('[data-simpan]', el).onclick = async (e) => {
        const f = $('#fS', el); if (!f.reportValidity()) return;
        const d = formData(f); setLoading(e.currentTarget, true);
        try {
          await rpc('admin_simpan_siswa', { p_id: s?.id || null, p_nisn: d.nisn, p_nama: d.nama, p_kelas: d.kelas, p_jk: d.jk, p_password: d.password || null, p_aktif: !!d.aktif });
          toast('Data siswa disimpan.'); close(); setelah();
        } catch (err) { toast(err.message, 'err'); setLoading(e.currentTarget, false); }
      };
    }
  });
}
function imporSiswa(setelah) {
  let rows = [];
  modal({
    title: 'Impor siswa dari CSV',
    body: `<p class="small">Kolom: <code>nisn, nama, kelas, jenis_kelamin, password</code>. Pemisah koma atau titik koma (format Excel). Jika <b>password</b> kosong, kata sandi awal = NISN. Siswa dengan NISN yang sudah ada akan diperbarui (kata sandinya tidak diubah).</p>
      <div class="field"><input type="file" accept=".csv,text/csv" id="fileCsv"></div><div id="pratinjau"></div>`,
    footer: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-primary" data-imp disabled>${ik('upload')} Impor</button>`,
    onMount: (el, close) => {
      $('#fileCsv', el).onchange = async (e) => {
        const file = e.target.files[0]; if (!file) return;
        rows = bacaCSV(await file.text()).filter(r => r.nisn && r.nama);
        $('#pratinjau', el).innerHTML = rows.length ? `<div class="alert-strip info">${ik('check')}<span><b>${rows.length}</b> siswa siap diimpor. Contoh: ${rows.slice(0, 3).map(r => esc(`${r.nama} (${r.kelas || '-'})`)).join(', ')}…</span></div>` : '<p class="muted">Tidak ada baris valid. Pastikan ada kolom nisn dan nama.</p>';
        $('[data-imp]', el).disabled = !rows.length;
      };
      $('[data-imp]', el).onclick = async (e) => {
        setLoading(e.currentTarget, true);
        try {
          let total = 0;
          for (let i = 0; i < rows.length; i += 200) total += (await rpc('admin_import_siswa', { p_rows: rows.slice(i, i + 200) })).jumlah;
          toast(`${total} siswa berhasil diimpor.`); close(); setelah();
        } catch (err) { toast(err.message, 'err'); setLoading(e.currentTarget, false); }
      };
    }
  });
}

async function ekspor(jenis) {
  try {
    if (jenis === 'konseling') {
      const list = await q(sb.from('konseling').select('*, siswa(nama,kelas,nisn)').order('created_at', { ascending: false }));
      unduhCSV(`rekap-konseling-${new Date().toISOString().slice(0, 10)}.csv`, [['tanggal', 'nisn', 'nama', 'kelas', 'bidang', 'topik', 'urgensi', 'metode', 'status', 'jadwal', 'rating']]
        .concat(list.map(k => [tgl(k.created_at), k.siswa?.nisn, k.siswa?.nama, k.siswa?.kelas, BIDANG[k.bidang]?.label, k.topik, k.urgensi, k.metode, k.status, k.jadwal ? tgl(k.jadwal, true) : '', k.rating || ''])));
    } else {
      const list = await q(sb.from('laporan').select('*').order('created_at', { ascending: false }));
      unduhCSV(`rekap-laporan-${new Date().toISOString().slice(0, 10)}.csv`, [['tanggal', 'kode', 'jenis', 'lokasi', 'waktu_kejadian', 'status', 'isi']]
        .concat(list.map(l => [tgl(l.created_at), l.kode, JENIS_LAPORAN[l.jenis], l.lokasi, l.waktu_kejadian, l.status, l.isi])));
    }
  } catch (e) { toast(e.message, 'err'); }
}

// =====================================================================
//  CRUD GENERIK: materi, karier, pengumuman, galeri, testimoni
// =====================================================================
const opsi = (obj) => Object.entries(obj).map(([k, v]) => [k, typeof v === 'string' ? v : v.label]);
const CRUD = {
  materi: {
    judul: 'Materi edukasi', sub: 'Artikel dan video yang tampil di halaman depan.', order: 'created_at', ikon: 'book',
    kolom: [['judul', 'Judul', r => `<b>${esc(r.judul)}</b>`], ['kategori', 'Bidang', r => bidangBadge(r.kategori)], ['terbit', 'Status', r => (r.terbit ? badge(['Terbit', 'ok']) : badge(['Draf', 'gray']))], ['created_at', 'Dibuat', r => tgl(r.created_at)]],
    fields: [{ n: 'judul', l: 'Judul', req: true }, { n: 'kategori', l: 'Bidang', t: 'select', o: opsi(BIDANG) }, { n: 'ringkasan', l: 'Ringkasan singkat', t: 'textarea', h: 70 },
      { n: 'isi', l: 'Isi materi', t: 'textarea', h: 220, hint: 'Pisahkan paragraf dengan baris kosong.' }, { n: 'gambar_url', l: 'Gambar sampul', t: 'image' },
      { n: 'video_url', l: 'Link video (YouTube)', t: 'url' }, { n: 'terbit', l: 'Terbitkan di halaman depan', t: 'check', def: true }]
  },
  karier: {
    judul: 'Info karier & studi lanjut', sub: 'SNBP, SNBT, kedinasan, beasiswa, dan profil kampus.', order: 'created_at', ikon: 'cap',
    kolom: [['judul', 'Judul', r => `<b>${esc(r.judul)}</b>`], ['jenis', 'Jenis', r => badge([JENIS_KARIER[r.jenis] || r.jenis, 'purple'])], ['batas_waktu', 'Batas waktu', r => tgl(r.batas_waktu)]],
    fields: [{ n: 'judul', l: 'Judul', req: true }, { n: 'jenis', l: 'Jenis', t: 'select', o: opsi(JENIS_KARIER) }, { n: 'ringkasan', l: 'Keterangan', t: 'textarea' },
      { n: 'tautan', l: 'Tautan resmi', t: 'url' }, { n: 'batas_waktu', l: 'Batas waktu pendaftaran', t: 'date' }]
  },
  pengumuman: {
    judul: 'Pengumuman & agenda', sub: 'Tampil di halaman depan dan beranda siswa.', order: 'tanggal', ikon: 'megaphone',
    kolom: [['judul', 'Judul', r => `<b>${esc(r.judul)}</b>`], ['jenis', 'Jenis', r => badge([r.jenis === 'agenda' ? 'Agenda' : 'Pengumuman', r.jenis === 'agenda' ? 'info' : 'warn'])], ['tanggal', 'Tanggal', r => tgl(r.tanggal)]],
    fields: [{ n: 'judul', l: 'Judul', req: true }, { n: 'jenis', l: 'Jenis', t: 'select', o: [['pengumuman', 'Pengumuman'], ['agenda', 'Agenda']] }, { n: 'tanggal', l: 'Tanggal', t: 'date' }, { n: 'isi', l: 'Isi', t: 'textarea' }]
  },
  galeri: {
    judul: 'Galeri kegiatan', sub: 'Foto kegiatan BK (maks. 2 MB per foto). Galeri muncul di halaman depan jika ada isinya.', order: 'created_at', ikon: 'image',
    kolom: [['gambar_url', 'Foto', r => (safeUrl(r.gambar_url) ? `<img src="${esc(safeUrl(r.gambar_url))}" alt="" style="width:84px;height:60px;object-fit:cover;border-radius:10px;display:block">` : '-')], ['judul', 'Keterangan', r => esc(r.judul || '-')], ['created_at', 'Diunggah', r => tgl(r.created_at)]],
    fields: [{ n: 'gambar_url', l: 'Foto', t: 'image', req: true }, { n: 'judul', l: 'Keterangan' }]
  },
  testimoni: {
    judul: 'Testimoni', sub: 'Tampilkan hanya testimoni asli dengan izin yang bersangkutan.', order: 'created_at', ikon: 'star',
    kolom: [['nama', 'Nama', r => `<div class="cell-main"><b>${esc(r.nama)}</b><span>${esc(r.peran || '')}</span></div>`], ['isi', 'Isi', r => `<span class="small">${esc(r.isi)}</span>`], ['tampil', 'Status', r => (r.tampil ? badge(['Tampil', 'ok']) : badge(['Disembunyikan', 'gray']))]],
    fields: [{ n: 'nama', l: 'Nama', req: true }, { n: 'peran', l: 'Peran', hint: 'mis. Siswa kelas XII, Orang tua' }, { n: 'isi', l: 'Isi testimoni', t: 'textarea', req: true }, { n: 'tampil', l: 'Tampilkan di halaman depan', t: 'check', def: true }]
  }
};
for (const [tbl, cfg] of Object.entries(CRUD)) {
  VIEW_ADMIN[tbl] = async function crud(v) {
    const list = await q(sb.from(tbl).select('*').order(cfg.order, { ascending: false }));
    v.innerHTML = `<div class="rise">${kepala(cfg.judul, cfg.sub, `<button class="btn btn-primary btn-sm" data-add>${ik('plus')} Tambah</button>`)}
      ${tabel(cfg.kolom.map(c => c[1]).concat(['']), list.length ? list.map(r => `<tr>${cfg.kolom.map(c => `<td>${c[2](r)}</td>`).join('')}<td>${aksiBaris(r.id)}</td></tr>`).join('')
        : `<tr><td colspan="${cfg.kolom.length + 1}">${kosong(cfg.ikon, 'Belum ada data', 'Klik “Tambah” untuk membuat yang pertama.')}</td></tr>`)}</div>`;
    const ulang = () => VIEW_ADMIN[tbl](v);
    $('[data-add]', v).onclick = () => formCrud(tbl, cfg, null, ulang);
    $$('[data-e]', v).forEach(b => b.onclick = () => formCrud(tbl, cfg, list.find(r => r.id === b.dataset.e), ulang));
    $$('[data-d]', v).forEach(b => b.onclick = async () => {
      if (!(await konfirmasi('Hapus data ini secara permanen?', 'Hapus'))) return;
      try { await q(sb.from(tbl).delete().eq('id', b.dataset.d)); toast('Data dihapus.'); ulang(); } catch (err) { toast(err.message, 'err'); }
    });
  };
}
function fieldGambar(n, l, val, req) {
  const url = safeUrl(val);
  return `<div class="field"><label>${l}${req ? ' *' : ''}</label>
    <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
      <img data-prev="${n}" src="${esc(url)}" alt="" style="width:96px;height:96px;object-fit:cover;object-position:center 20%;border-radius:14px;background:#EEF2F8;border:1px solid var(--hair);${url ? '' : 'display:none'}">
      <div style="flex:1;min-width:200px;display:flex;flex-direction:column;gap:8px">
        <input type="file" accept="image/*" data-up="${n}">
        <input name="${n}" value="${esc(val || '')}" placeholder="…atau tempel URL gambar" ${req ? 'required' : ''}>
      </div></div></div>`;
}
function pasangUpload(el) {
  $$('[data-up]', el).forEach(inp => inp.onchange = async () => {
    const file = inp.files[0]; if (!file) return;
    const n = inp.dataset.up; const target = $(`[name="${n}"]`, el); const prev = $(`[data-prev="${n}"]`, el);
    target.value = 'Mengunggah…'; target.disabled = true;
    try { const url = await uploadGambar(file); target.value = url; prev.src = url; prev.style.display = ''; toast('Gambar terunggah.'); }
    catch (err) { target.value = ''; toast(err.message, 'err'); }
    target.disabled = false;
  });
}
function formCrud(tbl, cfg, r, setelah) {
  const html = cfg.fields.map(f => {
    const val = r ? r[f.n] : (f.def ?? '');
    const req = f.req ? 'required' : '';
    const hint = f.hint ? `<span class="hint">${esc(f.hint)}</span>` : '';
    if (f.t === 'image') return fieldGambar(f.n, f.l, val, f.req);
    if (f.t === 'check') return `<label class="check" style="margin-bottom:14px"><input type="checkbox" name="${f.n}" ${val ? 'checked' : ''}> ${f.l}</label>`;
    if (f.t === 'select') return `<div class="field"><label>${f.l}</label><select name="${f.n}">${f.o.map(([k, l]) => `<option value="${k}" ${val === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>${hint}</div>`;
    if (f.t === 'textarea') return `<div class="field"><label>${f.l}${f.req ? ' *' : ''}</label><textarea name="${f.n}" ${req} style="min-height:${f.h || 110}px">${esc(val)}</textarea>${hint}</div>`;
    return `<div class="field"><label>${f.l}${f.req ? ' *' : ''}</label><input name="${f.n}" type="${f.t || 'text'}" value="${esc(val)}" ${req}>${hint}</div>`;
  }).join('');
  modal({
    title: (r ? 'Ubah — ' : 'Tambah — ') + cfg.judul.toLowerCase(), wide: true,
    body: `<form id="fC">${html}</form>`,
    footer: '<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-primary" data-simpan>Simpan</button>',
    onMount: (el, close) => {
      pasangUpload(el);
      $('[data-simpan]', el).onclick = async (e) => {
        const f = $('#fC', el); if (!f.reportValidity()) return;
        const d = {};
        for (const fd of cfg.fields) {
          if (fd.t === 'check') d[fd.n] = f.elements[fd.n].checked;
          else { const val = f.elements[fd.n].value.trim(); d[fd.n] = val === '' && (fd.t === 'date' || fd.t === 'url') ? null : val; }
        }
        setLoading(e.currentTarget, true);
        try {
          if (r) await q(sb.from(tbl).update(d).eq('id', r.id)); else await q(sb.from(tbl).insert(d));
          toast('Data disimpan.'); close(); setelah();
        } catch (err) { toast(err.message, 'err'); setLoading(e.currentTarget, false); }
      };
    }
  });
}

init().catch(e => { root.innerHTML = `<div class="boot"><div class="panel" style="max-width:420px;text-align:center"><h2 style="font-family:var(--font-d)">Gagal memuat</h2><p>${esc(e.message)}</p><a class="btn btn-primary" href="portal.html">Coba lagi</a></div></div>`; });
