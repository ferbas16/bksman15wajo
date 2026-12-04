// Halaman depan — memakai fungsi dari core.js (dimuat lebih dulu)
pasangBannerPreview(IS_PREVIEW ? '<a class="btn btn-white" href="portal.html">Coba Portal →</a>' : '');
daftarkanPWA();
$('#year').textContent = new Date().getFullYear();

// menu HP
$('#navToggle').onclick = () => $('#navLinks').classList.toggle('open');
$$('#navLinks a').forEach(a => a.addEventListener('click', () => $('#navLinks').classList.remove('open')));

// ---------- bidang ----------
$('#bidangGrid').innerHTML = Object.entries(BIDANG).map(([k, b]) => `
  <article class="bidang bg-${b.warna}">
    <div class="ico-box">${b.ikon}</div>
    <h3>Bimbingan ${esc(b.label)}</h3>
    <p>${esc(b.desc)}</p>
    <a href="#materi" class="btn btn-white" data-kat="${k}">Lihat Materi</a>
  </article>`).join('');
$$('#bidangGrid [data-kat]').forEach(a => a.addEventListener('click', () => setFilter(a.dataset.kat)));

// ---------- statistik ----------
(async () => {
  try {
    await siapSB;
    const s = await rpc('statistik_publik');
    $('#stSiswa').textContent = s.siswa;
    $('#stMateri').textContent = s.materi;
    $('#stSesi').textContent = s.konseling_selesai;
  } catch (e) { ['#stSiswa', '#stMateri', '#stSesi'].forEach(id => ($(id).textContent = '0')); }
})();

// ---------- materi ----------
let materi = [];
let filter = 'semua';
$('#materiFilter').innerHTML = [['semua', 'Semua']].concat(Object.entries(BIDANG).map(([k, b]) => [k, `${b.ikon} ${b.label}`]))
  .map(([k, l]) => `<button class="chip ${k === 'semua' ? 'active' : ''}" data-f="${k}">${esc(l)}</button>`).join('');
$$('#materiFilter .chip').forEach(c => c.onclick = () => setFilter(c.dataset.f));
$('#materiSearch').addEventListener('input', renderMateri);
function setFilter(f) {
  filter = f;
  $$('#materiFilter .chip').forEach(c => c.classList.toggle('active', c.dataset.f === f));
  renderMateri();
}
function renderMateri() {
  const kw = $('#materiSearch').value.trim().toLowerCase();
  const list = materi.filter(m => (filter === 'semua' || m.kategori === filter) &&
    (!kw || (m.judul + ' ' + (m.ringkasan || '')).toLowerCase().includes(kw)));
  const grid = $('#materiGrid');
  if (!list.length) { grid.innerHTML = `<div class="empty glass" style="grid-column:1/-1"><div class="ico">📭</div>Belum ada materi${kw || filter !== 'semua' ? ' yang cocok' : ''}.</div>`; return; }
  grid.innerHTML = list.map(m => {
    const b = BIDANG[m.kategori] || BIDANG.pribadi;
    const img = safeUrl(m.gambar_url);
    return `<button class="materi-card glass" data-id="${esc(m.id)}">
      <div class="cover bg-${b.warna}" ${img ? `style="background-image:url('${esc(img)}')"` : ''}>${img ? '' : b.ikon}</div>
      <div class="body">${badge([b.label, { teal: 'ok', blue: 'info', orange: 'warn', purple: 'purple' }[b.warna]])}${m.video_url ? ' <span class="badge badge-danger">▶ Video</span>' : ''}
        <h4>${esc(m.judul)}</h4><p>${esc(m.ringkasan || '')}</p></div>
    </button>`;
  }).join('');
  $$('#materiGrid .materi-card').forEach(c => c.onclick = () => bukaMateri(materi.find(m => m.id === c.dataset.id)));
}
function bukaMateri(m) {
  const img = safeUrl(m.gambar_url);
  const yt = youtubeEmbed(m.video_url);
  const vid = safeUrl(m.video_url);
  modal({
    title: m.judul, wide: true,
    body: `<div class="artikel">
      ${img ? `<img class="cover-img" src="${esc(img)}" alt="">` : ''}
      <p class="muted small">${esc(BIDANG[m.kategori]?.label || '')} · ${tgl(m.created_at)}</p>
      ${yt ? `<div class="video-wrap"><iframe src="${yt}" title="Video materi" allowfullscreen loading="lazy"></iframe></div>` : (vid ? `<p><a href="${esc(vid)}" target="_blank" rel="noopener">▶ Tonton video</a></p>` : '')}
      ${nl2p(m.isi || m.ringkasan || '')}
    </div>`,
    footer: '<a href="portal.html" class="btn btn-cta btn-sm">💬 Diskusikan dengan Guru BK</a>'
  });
}

// ---------- muat konten publik ----------
async function muat() {
  const [mat, kar, ag, tes, gal, set] = await Promise.allSettled([
    q(sb.from('materi').select('*').eq('terbit', true).order('created_at', { ascending: false })),
    q(sb.from('karier').select('*').order('batas_waktu', { ascending: true })),
    q(sb.from('pengumuman').select('*').order('tanggal', { ascending: false }).limit(6)),
    q(sb.from('testimoni').select('*').eq('tampil', true).order('created_at', { ascending: false }).limit(6)),
    q(sb.from('galeri').select('*').order('created_at', { ascending: false }).limit(9)),
    q(sb.from('pengaturan').select('*').eq('id', 1).maybeSingle())
  ]);
  materi = mat.status === 'fulfilled' ? mat.value || [] : [];
  renderMateri();
  renderKarier(kar.status === 'fulfilled' ? kar.value || [] : []);
  renderAgenda(ag.status === 'fulfilled' ? ag.value || [] : []);
  renderTesti(tes.status === 'fulfilled' ? tes.value || [] : []);
  renderGaleri(gal.status === 'fulfilled' ? gal.value || [] : []);
  renderProfil(set.status === 'fulfilled' && set.value ? set.value : {});
  if (mat.status === 'rejected') toast('Gagal memuat data: ' + mat.reason.message, 'err');
}

function renderKarier(list) {
  const el = $('#karierGrid');
  if (!list.length) { el.innerHTML = '<div class="empty glass" style="grid-column:1/-1"><div class="ico">🎓</div>Belum ada info karier.</div>'; return; }
  const today = new Date().toISOString().slice(0, 10);
  el.innerHTML = list.map(k => {
    const url = safeUrl(k.tautan);
    const lewat = k.batas_waktu && k.batas_waktu < today;
    return `<article class="karier-card glass">
      <div class="meta"><span class="badge badge-purple">${esc(JENIS_KARIER[k.jenis] || k.jenis)}</span>
        ${k.batas_waktu ? `<span class="${lewat ? '' : 'badge badge-warn'}">${lewat ? 'Ditutup' : '⏰ s.d.'} ${tgl(k.batas_waktu)}</span>` : ''}</div>
      <h4>${esc(k.judul)}</h4><p>${esc(k.ringkasan || '')}</p>
      ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm" style="align-self:flex-start">Kunjungi Situs ↗</a>` : ''}
    </article>`;
  }).join('');
}
function renderAgenda(list) {
  const el = $('#agendaList');
  if (!list.length) { el.innerHTML = '<div class="empty glass"><div class="ico">📅</div>Belum ada pengumuman.</div>'; return; }
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  el.innerHTML = list.map(a => {
    const d = a.tanggal ? new Date(a.tanggal + 'T00:00:00') : new Date(a.created_at);
    return `<article class="agenda-item glass">
      <div class="agenda-date"><b>${d.getDate()}</b><span>${BLN[d.getMonth()]}</span></div>
      <div><span class="badge ${a.jenis === 'agenda' ? 'badge-info' : 'badge-warn'}">${a.jenis === 'agenda' ? 'Agenda' : 'Pengumuman'}</span>
        <h4 style="margin-top:4px">${esc(a.judul)}</h4><p>${esc(a.isi || '')}</p></div>
    </article>`;
  }).join('');
}
function renderTesti(list) {
  if (!list.length) return;
  $('#testimoni').classList.remove('hidden');
  $('#testiGrid').innerHTML = list.map(t => `<article class="testi glass">
    <div class="stars">★★★★★</div><p>"${esc(t.isi)}"</p>
    <div class="who"><span class="av">${esc((t.nama || '?')[0].toUpperCase())}</span><div><b>${esc(t.nama)}</b><br><span class="small muted">${esc(t.peran || '')}</span></div></div>
    <span class="quote">”</span></article>`).join('');
}
function renderGaleri(list) {
  list = list.filter(g => safeUrl(g.gambar_url));
  if (!list.length) return;
  $('#galeriBox').classList.remove('hidden');
  $('#splitBox').classList.remove('single');
  $('#galeriGrid').innerHTML = list.map(g => `<img src="${esc(safeUrl(g.gambar_url))}" alt="${esc(g.judul || 'Kegiatan BK')}" loading="lazy" data-judul="${esc(g.judul || '')}">`).join('');
  $$('#galeriGrid img').forEach(img => img.onclick = () => modal({ title: img.dataset.judul || 'Kegiatan BK', wide: true, body: `<img src="${img.src}" alt="" style="border-radius:14px;width:100%">` }));
}
function renderProfil(p) {
  const nama = p.nama_guru || 'Andi Arjulia Sari';
  const foto = safeUrl(p.foto_url) || 'assets/img/guru.jpg';
  const inisial = nama.split(' ').filter(Boolean).slice(0, 2).map(s => s[0]).join('').toUpperCase();
  $('#profilBox').innerHTML = `
    ${foto ? `<img class="profil-foto" src="${esc(foto)}" alt="Foto ${esc(nama)}">` : `<div class="profil-foto">${esc(inisial)}</div>`}
    <div>
      <h3>${esc(nama)}</h3>
      <div class="jabatan">Guru Bimbingan dan Konseling · ${esc(p.nama_sekolah || 'SMAN 15 Wajo')}${p.nip ? ` · NIP ${esc(p.nip)}` : ''}</div>
      ${p.sambutan ? `<blockquote>${esc(p.sambutan)}</blockquote>` : ''}
      <div class="info-list">
        ${p.visi ? `<div><b>Visi</b>${esc(p.visi)}</div>` : ''}
        ${p.misi ? `<div><b>Misi</b>${esc(p.misi)}</div>` : ''}
        <div><b>Jam Layanan</b>${esc(p.jam_layanan || '-')}</div>
        <div><b>Tempat</b>Ruang BK ${esc(p.nama_sekolah || 'SMAN 15 Wajo')}</div>
      </div>
      <div class="hero-actions" style="margin-top:18px"><a href="portal.html" class="btn btn-primary btn-sm">💬 Ajukan Konseling</a>
        ${p.whatsapp ? `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/${esc(String(p.whatsapp).replace(/\D/g, '').replace(/^0/, '62'))}">WhatsApp</a>` : ''}</div>
    </div>`;
  $('#ftAlamat').textContent = p.alamat || '';
  $('#ftJam').textContent = p.jam_layanan ? '🕒 ' + p.jam_layanan : '';
  $('#ftDarurat').textContent = p.nomor_darurat || '112';
  $('#ftGuru').textContent = 'Guru BK: ' + nama;
  $('#ftKontak').innerHTML = [p.telepon && `📞 ${esc(p.telepon)}`, p.whatsapp && `💬 ${esc(p.whatsapp)}`, p.email && `✉️ ${esc(p.email)}`].filter(Boolean).join('<br>') || '<span>Kontak melalui ruang BK sekolah.</span>';
}

// ---------- lapor anonim ----------
$$('[data-lapor]').forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); bukaLapor(); }));
$$('[data-cek]').forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); bukaCek(); }));
function bukaLapor() {
  modal({
    title: '🛡️ Lapor Anonim / Kotak Saran',
    body: `<p class="small muted">Laporanmu langsung diterima guru BK. Identitas tidak dicatat kecuali kamu menuliskan kontak. Jika dalam bahaya, hubungi 112.</p>
    <form id="fLapor">
      <div class="field"><label>Jenis laporan</label><select name="jenis">${Object.entries(JENIS_LAPORAN).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
      <div class="field"><label>Ceritakan apa yang terjadi *</label><textarea name="isi" required minlength="10" maxlength="5000" placeholder="Apa yang terjadi, siapa yang terlibat (boleh tanpa nama)…"></textarea></div>
      <div class="grid-2">
        <div class="field"><label>Lokasi</label><input name="lokasi" maxlength="200" placeholder="mis. kantin, kelas"></div>
        <div class="field"><label>Waktu kejadian</label><input name="waktu" maxlength="100" placeholder="mis. Senin pagi"></div>
      </div>
      <div class="field"><label>Kontak (opsional)</label><input name="kontak" maxlength="200" placeholder="Kosongkan jika ingin anonim"></div>
    </form>`,
    footer: '<button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-cta" id="kirimLapor">Kirim Laporan</button>',
    onMount: (el, close) => {
      $('#kirimLapor', el).onclick = async (e) => {
        const f = $('#fLapor', el);
        if (!f.reportValidity()) return;
        const d = formData(f);
        setLoading(e.currentTarget, true);
        try {
          const r = await rpc('kirim_laporan', { p_token: null, p_jenis: d.jenis, p_isi: d.isi, p_lokasi: d.lokasi, p_waktu: d.waktu, p_kontak: d.kontak, p_anonim: true });
          close();
          modal({ title: 'Laporan terkirim ✅', body: `<p>Terima kasih atas keberanianmu. Simpan kode berikut untuk mengecek status laporan:</p><p style="font:800 28px var(--font-h);letter-spacing:3px;text-align:center;color:var(--blue)">${esc(r.kode)}</p>`, footer: '<button class="btn btn-primary" data-close>Tutup</button>' });
        } catch (err) { toast(err.message, 'err'); setLoading(e.currentTarget, false); }
      };
    }
  });
}
function bukaCek() {
  modal({
    title: 'Cek Status Laporan',
    body: '<form id="fCek"><div class="field"><label>Kode laporan</label><input name="kode" required maxlength="12" placeholder="mis. A1B2C3D4" style="text-transform:uppercase"></div></form><div id="hasilCek"></div>',
    footer: '<button class="btn btn-primary" id="btnCek">Cek</button>',
    onMount: (el) => {
      $('#btnCek', el).onclick = async () => {
        const f = $('#fCek', el); if (!f.reportValidity()) return;
        try {
          const r = await rpc('cek_laporan', { p_kode: formData(f).kode });
          $('#hasilCek', el).innerHTML = r ? `<p>Status: ${badge(STATUS_LAPORAN[r.status] || [r.status, 'gray'])} · dikirim ${tgl(r.created_at, true)}</p>` : '<p class="muted">Kode tidak ditemukan.</p>';
        } catch (err) { toast(err.message, 'err'); }
      };
    }
  });
}

siapSB.then(muat).catch(e => toast(e.message, 'err'));
