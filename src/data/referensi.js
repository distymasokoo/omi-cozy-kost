// Data referensi yang TERCANTUM di laporan (bukan data dummy):
//   - Tabel 1.2 & 2.1 : tipe kamar, kode kamar, harga sewa
//   - Tabel 2.2 & 2.3 : fasilitas kamar dan fasilitas umum
//   - BAB 5.4         : pengisian data awal tipe_kamar, kamar, fasilitas, fasilitas_kamar
//
// Data ini hanya dipakai sampai website terhubung ke database; setelah itu
// services/api.js akan membaca data yang sama langsung dari PostgreSQL.
//
// Catatan: status_kamar sengaja bernilai null. Laporan tidak memuat kondisi
// ketersediaan kamar yang sebenarnya, sehingga website menampilkan
// "Menunggu data" dan tidak mengarang status.

export const TIPE_KAMAR = [
  { tipe_id: 1, nama_tipe: 'Standard', harga_sewa: 1100000 },
  { tipe_id: 2, nama_tipe: 'Deluxe', harga_sewa: 1600000 },
];

const kodeStandard = ['104', '201', '203', '204', '301', '302', '304', '305'];
const kodeDeluxe = ['101', '102', '103', '202', '303'];

export const KAMAR = [
  ...kodeStandard.map((kode_kamar) => ({ kode_kamar, tipe_id: 1, status_kamar: null })),
  ...kodeDeluxe.map((kode_kamar) => ({ kode_kamar, tipe_id: 2, status_kamar: null })),
].sort((a, b) => a.kode_kamar.localeCompare(b.kode_kamar));

// nama_fasilitas mengikuti INSERT pada BAB 5.4.3 (nilai yang akan ada di database).
// label adalah nama berbahasa Indonesia dari Tabel 2.2 dan 2.3 untuk tampilan.
export const FASILITAS = [
  { fasilitas_id: 1, nama_fasilitas: 'Bed', jenis_fasilitas: 'Kamar', label: 'Tempat tidur' },
  { fasilitas_id: 2, nama_fasilitas: 'Wardrobe', jenis_fasilitas: 'Kamar', label: 'Lemari pakaian' },
  { fasilitas_id: 3, nama_fasilitas: 'Study Desk', jenis_fasilitas: 'Kamar', label: 'Meja belajar' },
  { fasilitas_id: 4, nama_fasilitas: 'Private Bathroom', jenis_fasilitas: 'Kamar', label: 'Kamar mandi pribadi' },
  { fasilitas_id: 5, nama_fasilitas: 'Bedsheet and Bed Cover', jenis_fasilitas: 'Kamar', label: 'Sprei dan bed cover' },
  { fasilitas_id: 6, nama_fasilitas: 'Fan', jenis_fasilitas: 'Kamar', label: 'Kipas angin' },
  { fasilitas_id: 7, nama_fasilitas: 'Shoe Rack', jenis_fasilitas: 'Kamar', label: 'Rak sepatu' },
  { fasilitas_id: 8, nama_fasilitas: 'Towel Rack', jenis_fasilitas: 'Kamar', label: 'Gantungan handuk' },
  { fasilitas_id: 9, nama_fasilitas: 'Water Heater', jenis_fasilitas: 'Kamar', label: 'Water heater' },
  { fasilitas_id: 10, nama_fasilitas: 'AC', jenis_fasilitas: 'Kamar', label: 'AC' },
  { fasilitas_id: 11, nama_fasilitas: 'Parking Area', jenis_fasilitas: 'Umum', label: 'Area parkir' },
  { fasilitas_id: 12, nama_fasilitas: 'Living Room', jenis_fasilitas: 'Umum', label: 'Ruang tamu' },
  { fasilitas_id: 13, nama_fasilitas: 'Dining Room', jenis_fasilitas: 'Umum', label: 'Ruang makan' },
  { fasilitas_id: 14, nama_fasilitas: 'Shared Kitchen', jenis_fasilitas: 'Umum', label: 'Dapur bersama' },
  { fasilitas_id: 15, nama_fasilitas: 'Refrigerator', jenis_fasilitas: 'Umum', label: 'Kulkas' },
  { fasilitas_id: 16, nama_fasilitas: 'Washing Machine', jenis_fasilitas: 'Umum', label: 'Mesin cuci' },
  { fasilitas_id: 17, nama_fasilitas: 'Water Dispenser', jenis_fasilitas: 'Umum', label: 'Dispenser air' },
  { fasilitas_id: 18, nama_fasilitas: 'Bedsheet Replacement and Room Cleaning Every Two Weeks', jenis_fasilitas: 'Umum', label: 'Penggantian sprei dan pembersihan kamar setiap dua minggu sekali' },
];

// Fasilitas per tipe kamar mengikuti Tabel 2.2, Tabel 1NF (3.2) dan Tabel 3.4.3:
//   Standard : 1-8 (termasuk kipas angin)
//   Deluxe   : 1-5, 7-10 (tanpa kipas angin, dengan water heater dan AC)
// Catatan: query BAB 5.4.4 untuk Deluxe memakai rentang 2-5 dan 7-10 sehingga
// "Tempat tidur" (id 1) tidak ikut; tabel-tabel data laporan mencantumkannya,
// jadi di sini Tempat tidur tetap dimasukkan untuk kamar Deluxe.
const fasilitasPerTipe = {
  1: [1, 2, 3, 4, 5, 6, 7, 8],
  2: [1, 2, 3, 4, 5, 7, 8, 9, 10],
};

export const FASILITAS_KAMAR = KAMAR.flatMap((k) =>
  fasilitasPerTipe[k.tipe_id].map((fasilitas_id) => ({ kode_kamar: k.kode_kamar, fasilitas_id }))
);
