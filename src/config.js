// Konfigurasi informasi bisnis OMI Cozy Kost.
// Hanya berisi informasi yang benar-benar diberikan pemilik / tercantum di laporan.
// Nilai kosong ('') berarti informasinya belum tersedia; website akan
// menampilkan keterangan "belum tersedia" alih-alih mengarang nilai.

export const BISNIS = {
  nama: 'OMI Cozy Kost',
  // Laporan BAB 1.1 & alamat dari pemilik.
  alamat:
    'Griya Puri Sengkaling, Jalan Raya Dermo Blok A1, Mulyoagung, Dau, Kabupaten Malang, Jawa Timur, Indonesia',
};

export const KONTAK = {
  // Nomor WhatsApp admin belum tercantum di laporan maupun pesan pemilik.
  // Isi dengan format internasional tanpa tanda + (contoh pola: 62xxxxxxxxxx)
  // agar tombol Order langsung membuka WhatsApp admin.
  whatsappAdmin: '',
};

export const LOKASI = {
  // Link Google Maps resmi dari pemilik (sumber lokasi utama).
  linkResmi: 'https://maps.app.goo.gl/ahqizAcwUBxQhvWn8?g_st=ic',
  // Hasil verifikasi: link resmi di atas dibuka Google Maps sebagai tempat
  // "Griya Puri Sengkaling Dermo" (place id 0x2e78835667504a1d:0xe8c98101467a85b1)
  // dengan pin pada koordinat di bawah (diambil dari URL hasil pengalihan
  // link resmi, bukan dari pencarian atau perkiraan).
  koordinat: { lat: -7.9252303, lng: 112.5847051 },
  get embedUrl() {
    return `https://maps.google.com/maps?q=${this.koordinat.lat},${this.koordinat.lng}&z=17&hl=id&output=embed`;
  },
};
