// Tes minat karier model RIASEC (Holland) — versi singkat untuk bimbingan sekolah.
// Hasil bersifat gambaran awal; diskusikan dengan guru BK.
const TIPE = {
  R: { nama: 'Realistik', ikon: 'sliders', desc: 'Suka bekerja dengan tangan, alat, mesin, tanaman, atau hewan. Praktis dan senang hasil yang nyata.', jurusan: 'Teknik Mesin, Teknik Sipil, Pertanian, Kehutanan, Perikanan, Teknik Elektro, Sekolah Penerbangan/Pelayaran' },
  I: { nama: 'Investigatif', ikon: 'compass', desc: 'Senang mengamati, meneliti, dan memecahkan masalah dengan logika. Rasa ingin tahunya tinggi.', jurusan: 'Kedokteran, Farmasi, Biologi, Kimia, Fisika, Matematika, Statistika, Informatika' },
  A: { nama: 'Artistik', ikon: 'star', desc: 'Kreatif, imajinatif, dan senang mengekspresikan diri lewat seni, tulisan, atau desain.', jurusan: 'Desain Komunikasi Visual, Arsitektur, Seni Rupa, Musik, Sastra, Ilmu Komunikasi, Film & Animasi' },
  S: { nama: 'Sosial', ikon: 'users', desc: 'Senang membantu, mengajar, merawat, dan bekerja sama dengan orang lain.', jurusan: 'Pendidikan/Keguruan, Bimbingan Konseling, Psikologi, Keperawatan, Kesehatan Masyarakat, Kebidanan' },
  E: { nama: 'Enterprising', ikon: 'chart', desc: 'Suka memimpin, meyakinkan orang, berwirausaha, dan mengambil keputusan.', jurusan: 'Manajemen, Kewirausahaan, Ilmu Hukum, Ilmu Politik, Hubungan Internasional, Sekolah Kedinasan (IPDN/STAN)' },
  C: { nama: 'Konvensional', ikon: 'file', desc: 'Teliti, rapi, dan nyaman dengan data, angka, serta aturan yang jelas.', jurusan: 'Akuntansi, Administrasi Bisnis, Perpajakan, Perbankan, Sistem Informasi, Perpustakaan, Statistika' }
};
const SOAL = [
  ['R', 'Saya suka memperbaiki barang yang rusak (sepeda, kipas, HP).'],
  ['R', 'Saya senang kegiatan di luar ruangan seperti berkebun atau beternak.'],
  ['R', 'Saya lebih suka praktik langsung daripada membaca teori.'],
  ['R', 'Saya tertarik merakit atau membuat sesuatu dengan alat.'],
  ['R', 'Saya menikmati pelajaran yang melibatkan praktik di bengkel atau lab.'],
  ['I', 'Saya senang memecahkan soal matematika atau teka-teki logika.'],
  ['I', 'Saya penasaran bagaimana sesuatu bekerja dan mencari tahu sendiri.'],
  ['I', 'Saya suka melakukan percobaan sains.'],
  ['I', 'Saya senang membaca artikel tentang penemuan atau teknologi.'],
  ['I', 'Saya suka menganalisis data atau informasi sebelum menyimpulkan.'],
  ['A', 'Saya senang menggambar, mendesain, atau membuat konten kreatif.'],
  ['A', 'Saya suka menulis cerita, puisi, atau lagu.'],
  ['A', 'Saya menikmati bermain musik, menari, atau berakting.'],
  ['A', 'Saya sering punya ide-ide baru yang tidak biasa.'],
  ['A', 'Saya lebih suka tugas yang bebas berkreasi daripada yang kaku.'],
  ['S', 'Saya senang membantu teman yang sedang kesulitan.'],
  ['S', 'Saya suka menjelaskan pelajaran kepada teman.'],
  ['S', 'Saya tertarik pada kegiatan sosial atau relawan.'],
  ['S', 'Saya mudah memahami perasaan orang lain.'],
  ['S', 'Saya senang bekerja dalam kelompok.'],
  ['E', 'Saya suka memimpin kelompok atau organisasi.'],
  ['E', 'Saya senang meyakinkan orang lain dengan pendapat saya.'],
  ['E', 'Saya tertarik berjualan atau membuka usaha.'],
  ['E', 'Saya berani mengambil keputusan dan risiko.'],
  ['E', 'Saya suka berbicara di depan umum atau berdebat.'],
  ['C', 'Saya suka membuat catatan dan jadwal yang rapi.'],
  ['C', 'Saya teliti saat mengerjakan tugas yang berhubungan dengan angka.'],
  ['C', 'Saya nyaman bekerja dengan aturan dan prosedur yang jelas.'],
  ['C', 'Saya senang mengelola data, arsip, atau keuangan kelas.'],
  ['C', 'Saya suka menyusun barang atau informasi secara berurutan.']
];
function hitung(jawaban) {
  const skor = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
  SOAL.forEach(([t], i) => { skor[t] += Number(jawaban[i] || 0); });
  const urut = Object.keys(skor).sort((a, b) => skor[b] - skor[a]);
  return { skor, hasil: urut.slice(0, 3).join('') };
}
