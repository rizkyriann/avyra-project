# Kebijakan Privasi Avyra

**Terakhir diperbarui:** 10 Agustus 2026

Kebijakan Privasi ini menjelaskan bagaimana Avyra ("kami", "aplikasi") mengumpulkan, menggunakan, menyimpan, dan melindungi data pribadi Anda saat menggunakan layanan pelacakan nutrisi kami.

> **Catatan draft:** Dokumen ini disusun berdasarkan spesifikasi produk (PRD) Avyra dan belum ditinjau oleh profesional hukum. Sebelum dipublikasikan, dokumen ini wajib direview oleh pengacara yang memahami UU Pelindungan Data Pribadi (UU No. 27 Tahun 2022), khususnya terkait ketentuan data anak.

---

## 1. Data yang Kami Kumpulkan

### 1.1 Data Akun (dari Google Sign-In)

Saat Anda masuk menggunakan **Continue with Google**, kami menerima dan menyimpan:

- Nama
- Alamat email
- Foto profil

Kami **tidak** menyediakan opsi pendaftaran email/password — satu-satunya metode masuk adalah Google OAuth.

### 1.2 Data Profil Keluarga

Satu akun dapat memiliki beberapa **Profil** (diri sendiri, pasangan, anak, dan anggota keluarga lain). Untuk setiap profil, kami menyimpan:

- Nama, foto, jenis kelamin
- Tanggal lahir
- Tinggi dan berat badan
- Tingkat aktivitas fisik
- Target nutrisi (kalori, protein, karbohidrat, lemak)

**Penting soal data anak:** Profil untuk anggota keluarga di bawah umur (anak) **dibuat dan dikelola sepenuhnya oleh pemilik akun** (orang tua/wali), bukan oleh anak itu sendiri. Anak tidak memiliki akses login mandiri ke aplikasi ini. Orang tua/wali bertanggung jawab atas keakuratan dan kesesuaian data yang dimasukkan untuk profil anak.

### 1.3 Data Catatan Makanan

- Riwayat makanan yang dicatat (tanggal, jenis makan, jenis makanan/resep, jumlah/berat, nilai gizi)
- Resep yang Anda buat sendiri
- Daftar makanan favorit

### 1.4 Data Penggunaan

- Log aktivitas teknis dasar (waktu akses, jenis permintaan) untuk keperluan keamanan dan pemeliharaan sistem.

---

## 2. Bagaimana Kami Menggunakan Data Anda

Kami menggunakan data yang dikumpulkan untuk:

- Menghitung dan menampilkan ringkasan nutrisi harian/mingguan/bulanan Anda dan anggota keluarga
- Menyediakan saran target nutrisi (berdasarkan rumus estimasi kebutuhan kalori umum — **bukan rekomendasi medis**, lihat Bagian 6)
- Menampilkan riwayat, statistik, dan tren pola makan
- Menjaga keamanan akun dan mencegah penyalahgunaan layanan

Kami **tidak** menjual data pribadi Anda kepada pihak ketiga, dan **tidak** menggunakan data Anda untuk iklan bertarget.

---

## 3. Sumber Data Gizi

Nilai gizi makanan dalam aplikasi berasal dari **basis data internal yang dikurasi oleh admin kami**, bukan dari layanan API pihak ketiga secara langsung. Data referensi mengacu pada sumber resmi seperti Tabel Komposisi Pangan Indonesia (TKPI, Kementerian Kesehatan RI). Data pribadi Anda (log makanan, profil) tidak dibagikan ke penyedia data gizi eksternal mana pun.

---

## 4. Penyimpanan dan Keamanan Data

- Data disimpan di basis data PostgreSQL terkelola.
- Foto profil dan foto resep disimpan melalui layanan penyimpanan file pihak ketiga (Vercel Blob).
- Sesi login menggunakan token terenkripsi (JWT) yang tersimpan sebagai cookie aman di perangkat Anda.
- Kami menerapkan pembatasan akses (role-based access control) sehingga hanya administrator berwenang yang dapat mengelola basis data makanan, dan setiap aksi administratif tercatat dalam log audit internal.
- Akses ke data pribadi Anda dibatasi hanya untuk kebutuhan operasional layanan.

Tidak ada sistem yang 100% bebas risiko keamanan. Kami menerapkan langkah-langkah wajar untuk melindungi data Anda, namun tidak dapat menjamin keamanan absolut.

---

## 5. Penghapusan Data

- Anda dapat menghapus profil (termasuk profil anggota keluarga) kapan saja melalui pengaturan akun, dengan ketentuan setiap akun harus memiliki minimal satu profil aktif.
- Untuk menjaga integritas riwayat dan statistik historis, beberapa data (seperti catatan makanan yang sudah tercatat) mungkin dipertahankan dalam bentuk arsip/nonaktif (soft-delete) alih-alih dihapus permanen secara instan, meskipun sudah tidak ditampilkan di aplikasi.
- Anda dapat meminta penghapusan permanen seluruh data akun Anda dengan menghubungi kami melalui [rizkyfebrianafif@gmail.com](mailto:rizkyfebrianafif@gmail.com).

---

## 6. Batasan Penting: Ini Bukan Nasihat Medis

Avyra menyediakan **informasi edukatif dan estimasi umum** seputar nutrisi berdasarkan rumus dan konvensi umum di bidang kebugaran (bukan penilaian medis individual). Aplikasi ini **tidak dirancang untuk mendiagnosis, mengobati, atau menangani kondisi medis apa pun**, termasuk gangguan pola makan, kondisi metabolik, atau kebutuhan gizi khusus. Untuk kebutuhan kesehatan/gizi yang spesifik — termasuk kebutuhan gizi anak — selalu konsultasikan dengan dokter atau ahli gizi berlisensi.

Ketentuan ini juga berlaku untuk fitur berbasis kecerdasan buatan (AI) yang mungkin tersedia di versi mendatang — fitur AI bersifat informatif dan edukatif, bukan pengganti konsultasi profesional kesehatan.

---

## 7. Cookie

Kami menggunakan cookie sesi yang diperlukan untuk menjaga status login Anda. Kami tidak menggunakan cookie pelacakan pihak ketiga untuk keperluan periklanan.

---

## 8. Hak Anda

Sesuai UU Pelindungan Data Pribadi (UU No. 27 Tahun 2022), Anda berhak untuk:

- Mengakses data pribadi yang kami simpan tentang Anda
- Meminta koreksi data yang tidak akurat
- Meminta penghapusan data pribadi Anda (dengan pengecualian pada Bagian 5)
- Menarik persetujuan pemrosesan data kapan saja

Untuk menggunakan hak-hak ini, hubungi kami melalui [rizkyfebrianafif@gmail.com](mailto:rizkyfebrianafif@gmail.com).

---

## 9. Perubahan Kebijakan

Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu. Perubahan signifikan akan diinformasikan melalui aplikasi atau email terdaftar Anda.

---

## 10. Kontak

Jika Anda memiliki pertanyaan mengenai Kebijakan Privasi ini, hubungi kami di: [rizkyfebrianafif@gmail.com](mailto:rizkyfebrianafif@gmail.com)
