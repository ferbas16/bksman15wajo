// =====================================================================
//  MODE PREVIEW — tiruan client Supabase yang menyimpan data di browser.
//  Hanya dimuat saat IS_PREVIEW = true. Data contoh sengaja minimal.
// =====================================================================
const KEY = 'bk_preview_db_v1';
const now = () => new Date().toISOString();
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now());
const hariLagi = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

function seed() {
  const s1 = uid();
  const k1 = uid();
  return {
    pengaturan: [{
      id: 1, nama_sekolah: 'SMAN 15 Wajo', nama_guru: 'Andi Arjulia Sari', nip: '', foto_url: 'assets/img/guru.jpg',
      sambutan: 'Ruang BK adalah ruang aman untukmu. Ceritakan apa pun yang kamu rasakan — kita cari jalan keluarnya bersama.',
      visi: 'Mewujudkan peserta didik yang mandiri, berkarakter, dan siap meraih masa depan.',
      misi: 'Memberikan layanan bimbingan pribadi, sosial, belajar, dan karier yang ramah dan rahasia.',
      jam_layanan: 'Senin–Jumat, 07.30–14.00 WITA', telepon: '', whatsapp: '', email: '',
      alamat: 'SMAN 15 Wajo, Kabupaten Wajo, Sulawesi Selatan',
      nomor_darurat: '112 (darurat umum) · 119 ext. 8 (layanan kesehatan jiwa)'
    }],
    admins: [{ email: 'guru@preview.local' }],
    siswa: [{ id: s1, nisn: '0012345678', nama: 'Siswa Contoh', kelas: 'XI-1', jenis_kelamin: 'P', password: 'siswa123', aktif: true, created_at: now() }],
    sesi_siswa: [],
    konseling: [{
      id: k1, siswa_id: s1, bidang: 'karier', topik: 'Bingung memilih jurusan kuliah',
      cerita: 'Saya suka biologi tapi orang tua ingin saya masuk teknik. Saya bingung harus bagaimana.',
      urgensi: 'sedang', metode: 'tatap_muka', status: 'dijadwalkan', jadwal: new Date(Date.now() + 2 * 864e5).toISOString(),
      tempat: 'Ruang BK', balasan: 'Terima kasih sudah bercerita. Kita bertemu di ruang BK, ya.', catatan_rahasia: '',
      rating: null, created_at: now(), updated_at: now()
    }],
    pesan: [{ id: 1, konseling_id: k1, pengirim: 'guru', isi: 'Halo, Ibu sudah membaca ceritamu. Sampai bertemu di ruang BK.', created_at: now() }],
    materi: [
      { id: uid(), judul: 'Teknik Belajar Pomodoro', kategori: 'belajar', ringkasan: 'Belajar fokus 25 menit, istirahat 5 menit.', isi: 'Pomodoro membantu kamu fokus.\n\n1. Pilih satu tugas.\n2. Fokus 25 menit tanpa HP.\n3. Istirahat 5 menit.\n4. Ulangi 4 kali, lalu istirahat panjang.', gambar_url: '', video_url: '', terbit: true, created_at: now() },
      { id: uid(), judul: 'Mengenali dan Mengelola Stres', kategori: 'pribadi', ringkasan: 'Tanda-tanda stres dan cara sederhana meredakannya.', isi: 'Stres itu wajar. Kenali tandanya: sulit tidur, mudah marah, sulit konsentrasi.\n\nCoba tarik napas 4-7-8, bergerak ringan, dan ceritakan pada orang yang kamu percaya.', gambar_url: '', video_url: '', terbit: true, created_at: now() }
    ],
    karier: [{ id: uid(), judul: 'Pendaftaran SNBP', jenis: 'snbp', ringkasan: 'Seleksi berdasarkan prestasi rapor. Pastikan nilai rapor sudah diisi di PDSS.', tautan: 'https://snpmb.bppp.kemdikbud.go.id', batas_waktu: hariLagi(30), created_at: now() }],
    pengumuman: [{ id: uid(), judul: 'Bimbingan klasikal kelas XII', isi: 'Persiapan studi lanjut di aula sekolah.', jenis: 'agenda', tanggal: hariLagi(7), created_at: now() }],
    galeri: [],
    testimoni: [{ id: uid(), nama: 'Contoh Siswa', peran: 'Siswa kelas XII', isi: 'Contoh testimoni untuk mode preview. Di mode produksi, testimoni diisi guru BK.', tampil: true, created_at: now() }],
    laporan: [],
    tes_minat: []
  };
}

function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) { /* storage tidak tersedia */ }
  return seed();
}
let db = IS_PREVIEW ? load() : {}; // di mode produksi data contoh tidak pernah dimuat
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* abaikan */ } }
function resetPreview() { db = seed(); save(); }

const ok = (data, extra = {}) => Promise.resolve({ data, error: null, ...extra });
const fail = (message) => Promise.resolve({ data: null, error: { message } });

class Query {
  constructor(table) { this.t = table; this.f = []; this.op = 'select'; this.ord = []; this.lim = null; this.one = null; this.cols = '*'; this.opts = {}; }
  select(cols = '*', opts = {}) { if (this.op === 'select') this.opts = opts; this.cols = cols; this.ret = true; return this; }
  insert(v) { this.op = 'insert'; this.val = v; return this; }
  update(v) { this.op = 'update'; this.val = v; return this; }
  upsert(v) { this.op = 'upsert'; this.val = v; return this; }
  delete() { this.op = 'delete'; return this; }
  eq(c, v) { this.f.push(r => String(r[c]) === String(v)); return this; }
  neq(c, v) { this.f.push(r => String(r[c]) !== String(v)); return this; }
  in(c, arr) { this.f.push(r => arr.map(String).includes(String(r[c]))); return this; }
  gte(c, v) { this.f.push(r => r[c] >= v); return this; }
  lte(c, v) { this.f.push(r => r[c] <= v); return this; }
  ilike(c, p) { const re = new RegExp('^' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$', 'i'); this.f.push(r => re.test(r[c] || '')); return this; }
  or() { return this; }
  order(c, o = {}) { this.ord.push([c, o.ascending !== false]); return this; }
  limit(n) { this.lim = n; return this; }
  single() { this.one = 'single'; return this; }
  maybeSingle() { this.one = 'maybe'; return this; }
  then(res, rej) { return this.exec().then(res, rej); }
  rows() { return db[this.t] || (db[this.t] = []); }
  join(r) {
    const out = { ...r };
    if (this.t === 'siswa') delete out.password;
    const m = String(this.cols).match(/(\w+)\(([^)]*)\)/g) || [];
    for (const j of m) {
      const [, name] = j.match(/(\w+)\(/);
      const rel = (db[name] || []).find(x => x.id === r[name + '_id']);
      out[name] = rel ? { ...rel, password: undefined } : null;
    }
    return out;
  }
  async exec() {
    const rows = this.rows();
    const match = r => this.f.every(fn => fn(r));
    if (this.op === 'select') {
      let res = rows.filter(match);
      for (const [c, asc] of this.ord.slice().reverse()) res = res.slice().sort((a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * (asc ? 1 : -1));
      if (this.lim) res = res.slice(0, this.lim);
      if (this.opts.head) return ok(null, { count: res.length });
      res = res.map(r => this.join(r));
      if (this.one) return res.length ? ok(res[0]) : (this.one === 'maybe' ? ok(null) : fail('Data tidak ditemukan'));
      return ok(res, { count: res.length });
    }
    if (this.op === 'insert' || this.op === 'upsert') {
      const list = (Array.isArray(this.val) ? this.val : [this.val]).map(v => ({ id: v.id || (this.t === 'pesan' ? Date.now() + Math.random() : uid()), created_at: now(), ...v }));
      for (const v of list) {
        const i = rows.findIndex(r => r.id === v.id);
        if (i >= 0) rows[i] = { ...rows[i], ...v }; else rows.push(v);
      }
      save();
      return this.one ? ok(list[0]) : ok(list);
    }
    if (this.op === 'update') {
      const changed = [];
      rows.forEach((r, i) => { if (match(r)) { rows[i] = { ...r, ...this.val, updated_at: now() }; changed.push(rows[i]); } });
      save();
      return this.one ? ok(changed[0] || null) : ok(changed);
    }
    if (this.op === 'delete') {
      db[this.t] = rows.filter(r => !match(r));
      save();
      return ok(null);
    }
  }
}

// ---- tiruan fungsi RPC ----
function siswaDariToken(token) {
  const s = db.sesi_siswa.find(x => x.token === token && x.expires_at > Date.now());
  if (!s) throw new Error('SESI_HABIS');
  s.expires_at = Date.now() + 30 * 60e3; save();
  return s.siswa_id;
}
const rpcs = {
  siswa_login({ p_nisn, p_password }) {
    const s = db.siswa.find(x => x.nisn === String(p_nisn).trim());
    if (!s || s.password !== p_password) return { ok: false, error: 'NISN atau kata sandi salah.' };
    if (!s.aktif) return { ok: false, error: 'Akun dinonaktifkan. Silakan hubungi guru BK.' };
    const token = uid();
    db.sesi_siswa.push({ token, siswa_id: s.id, expires_at: Date.now() + 30 * 60e3 }); save();
    return { ok: true, token, siswa: { id: s.id, nisn: s.nisn, nama: s.nama, kelas: s.kelas } };
  },
  siswa_logout({ p_token }) { db.sesi_siswa = db.sesi_siswa.filter(x => x.token !== p_token); save(); return null; },
  siswa_me({ p_token }) { const id = siswaDariToken(p_token); const s = db.siswa.find(x => x.id === id); return { id: s.id, nisn: s.nisn, nama: s.nama, kelas: s.kelas, jenis_kelamin: s.jenis_kelamin }; },
  siswa_ganti_password({ p_token, p_lama, p_baru }) {
    const s = db.siswa.find(x => x.id === siswaDariToken(p_token));
    if (s.password !== p_lama) return { ok: false, error: 'Kata sandi lama salah.' };
    if ((p_baru || '').length < 6) return { ok: false, error: 'Kata sandi baru minimal 6 karakter.' };
    s.password = p_baru; save(); return { ok: true };
  },
  siswa_ajukan_konseling({ p_token, p_bidang, p_topik, p_cerita, p_urgensi, p_metode }) {
    const id = siswaDariToken(p_token);
    if ((p_topik || '').trim().length < 3 || (p_cerita || '').trim().length < 10) throw new Error('Topik dan cerita wajib diisi (cerita minimal 10 karakter).');
    const r = { id: uid(), siswa_id: id, bidang: p_bidang, topik: p_topik.trim(), cerita: p_cerita.trim(), urgensi: p_urgensi, metode: p_metode, status: 'baru', jadwal: null, tempat: '', balasan: '', catatan_rahasia: '', rating: null, created_at: now(), updated_at: now() };
    db.konseling.push(r); save(); return { id: r.id };
  },
  siswa_konseling({ p_token }) {
    const id = siswaDariToken(p_token);
    return db.konseling.filter(k => k.siswa_id === id).sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .map(({ catatan_rahasia, ...k }) => ({ ...k, jumlah_pesan: db.pesan.filter(p => p.konseling_id === k.id).length }));
  },
  siswa_pesan({ p_token, p_konseling_id }) {
    const id = siswaDariToken(p_token);
    if (!db.konseling.find(k => k.id === p_konseling_id && k.siswa_id === id)) throw new Error('Data tidak ditemukan.');
    return db.pesan.filter(p => p.konseling_id === p_konseling_id).sort((a, b) => (a.created_at > b.created_at ? 1 : -1));
  },
  siswa_kirim_pesan({ p_token, p_konseling_id, p_isi }) {
    const id = siswaDariToken(p_token);
    const k = db.konseling.find(x => x.id === p_konseling_id && x.siswa_id === id);
    if (!k || ['selesai', 'dirujuk'].includes(k.status)) throw new Error('Percakapan sudah ditutup atau tidak ditemukan.');
    db.pesan.push({ id: Date.now(), konseling_id: p_konseling_id, pengirim: 'siswa', isi: p_isi.trim(), created_at: now() }); save();
    return { ok: true };
  },
  siswa_beri_rating({ p_token, p_konseling_id, p_rating }) {
    const id = siswaDariToken(p_token);
    const k = db.konseling.find(x => x.id === p_konseling_id && x.siswa_id === id && x.status === 'selesai');
    if (k) { k.rating = p_rating; save(); }
    return { ok: !!k };
  },
  siswa_simpan_tes({ p_token, p_skor, p_hasil }) { const id = siswaDariToken(p_token); db.tes_minat.push({ id: uid(), siswa_id: id, skor: p_skor, hasil: p_hasil, created_at: now() }); save(); return { ok: true }; },
  siswa_tes({ p_token }) { const id = siswaDariToken(p_token); return db.tes_minat.filter(t => t.siswa_id === id).sort((a, b) => (a.created_at < b.created_at ? 1 : -1)); },
  kirim_laporan({ p_token, p_jenis, p_isi, p_lokasi, p_waktu, p_kontak, p_anonim }) {
    if ((p_isi || '').trim().length < 10) throw new Error('Isi laporan minimal 10 karakter dan maksimal 5000 karakter.');
    const siswa_id = p_token && !p_anonim ? siswaDariToken(p_token) : null;
    const kode = Math.random().toString(16).slice(2, 10).toUpperCase();
    db.laporan.push({ id: uid(), kode, jenis: p_jenis, isi: p_isi.trim(), lokasi: p_lokasi, waktu_kejadian: p_waktu, kontak: p_kontak, siswa_id, status: 'baru', catatan: '', created_at: now() }); save();
    return { kode };
  },
  cek_laporan({ p_kode }) { const l = db.laporan.find(x => x.kode === String(p_kode).trim().toUpperCase()); return l ? { status: l.status, created_at: l.created_at } : null; },
  statistik_publik() {
    return { siswa: db.siswa.filter(s => s.aktif).length, materi: db.materi.filter(m => m.terbit).length, konseling_selesai: db.konseling.filter(k => k.status === 'selesai').length, karier: db.karier.length };
  },
  admin_simpan_siswa({ p_id, p_nisn, p_nama, p_kelas, p_jk, p_password, p_aktif }) {
    if (!p_id) {
      if ((p_password || '').length < 6) throw new Error('Kata sandi minimal 6 karakter.');
      if (db.siswa.some(s => s.nisn === p_nisn.trim())) throw new Error('NISN sudah terdaftar.');
      const r = { id: uid(), nisn: p_nisn.trim(), nama: p_nama.trim(), kelas: p_kelas, jenis_kelamin: p_jk || null, password: p_password, aktif: p_aktif !== false, created_at: now() };
      db.siswa.push(r); save(); return { id: r.id };
    }
    const s = db.siswa.find(x => x.id === p_id);
    Object.assign(s, { nisn: p_nisn.trim(), nama: p_nama.trim(), kelas: p_kelas, jenis_kelamin: p_jk || null, aktif: p_aktif !== false });
    if ((p_password || '').length >= 6) s.password = p_password;
    save(); return { id: s.id };
  },
  admin_import_siswa({ p_rows }) {
    let n = 0;
    for (const e of p_rows) {
      if (!e.nisn || !e.nama) continue;
      const ex = db.siswa.find(s => s.nisn === String(e.nisn).trim());
      if (ex) Object.assign(ex, { nama: e.nama, kelas: e.kelas, jenis_kelamin: e.jenis_kelamin || ex.jenis_kelamin });
      else db.siswa.push({ id: uid(), nisn: String(e.nisn).trim(), nama: e.nama, kelas: e.kelas, jenis_kelamin: (e.jenis_kelamin || '').toUpperCase().slice(0, 1) || null, password: e.password || String(e.nisn).trim(), aktif: true, created_at: now() });
      n++;
    }
    save(); return { jumlah: n };
  }
};

// ---- tiruan auth & storage ----
let session = null;
try { session = JSON.parse(sessionStorage.getItem('bk_preview_admin') || 'null'); } catch (e) { session = null; }
const listeners = [];
const auth = {
  async getSession() { return { data: { session }, error: null }; },
  async signInWithPassword({ email, password }) {
    if (email !== 'guru@preview.local' || password !== 'preview123') return { data: null, error: { message: 'Email atau kata sandi salah.' } };
    session = { user: { email } };
    try { sessionStorage.setItem('bk_preview_admin', JSON.stringify(session)); } catch (e) { /* abaikan */ }
    listeners.forEach(fn => fn('SIGNED_IN', session));
    return { data: { session }, error: null };
  },
  async signOut() { session = null; try { sessionStorage.removeItem('bk_preview_admin'); } catch (e) { /* abaikan */ } listeners.forEach(fn => fn('SIGNED_OUT', null)); return { error: null }; },
  onAuthStateChange(fn) { listeners.push(fn); return { data: { subscription: { unsubscribe() {} } } }; }
};
const files = {};
const storage = {
  from() {
    return {
      upload: (path, file) => new Promise(resolve => {
        const fr = new FileReader();
        fr.onload = () => { files[path] = fr.result; resolve({ data: { path }, error: null }); };
        fr.onerror = () => resolve({ data: null, error: { message: 'Gagal membaca file' } });
        fr.readAsDataURL(file);
      }),
      getPublicUrl: (path) => ({ data: { publicUrl: files[path] } })
    };
  }
};

function createMockClient() {
  return {
    from: (t) => new Query(t),
    rpc: async (name, args = {}) => {
      try { return { data: rpcs[name](args), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; }
    },
    auth,
    storage
  };
}
