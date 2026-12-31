# Ayo Gerak! bersama BillBot

Game gerak dan lagu untuk dimainkan sendiri atau bersama keluarga dan kelas. Aplikasi web statis tanpa proses build. Semua jalur relatif sehingga folder dapat dilayani di /ayogerak/.

## Menjalankan

Gunakan server HTTP lokal dari folder ini, misalnya `python -m http.server 4188 --bind 127.0.0.1`, lalu buka [Ayo Gerak!](http://127.0.0.1:4188/). Di hosting gunakan HTTPS, sertakan folder assets dan js, serta berkas katalog.json. Modul JavaScript, kamera, dan pemutar YouTube membutuhkan alamat situs yang sesuai. Hindari membuka index.html langsung dari File Explorer.

## Memilih video

- Delapan video awal terdiri dari empat lagu BillBot Kids Music, dua video Danny Go!, satu Scratch Garden, dan satu Yoga Guppy. Katalog utama ada di `js/catalog.js`. Tautan diambil dari aplikasi lama dan bagian 02 panduan dance interaktif milik pengelola. The Kiboomers tersedia di daftar rujukan. Panduan hanya mencantumkan tautan channel tersebut.
- Di **Tambah Lagu** orang tua atau guru dapat menempelkan hingga 20 tautan video YouTube, satu per baris. Gunakan tautan video individual, bukan URL channel atau playlist. Judul dan channel diminta melalui YouTube oEmbed. Bila dibutuhkan, isi judul satu video atau tentukan satu nama channel untuk semua tautan yang ditambahkan bersama.
- Periksa isi video sebelum anak bermain. Pilihan lagu tidak otomatis mengikuti unggahan baru di channel. Gambar kartu merupakan ilustrasi BillBot dan nama channel menunjukkan pembuat video. Video YouTube tetap berada di pemutar YouTube. Internet, izin pemilik video, lokasi dan pengaturan browser dapat memengaruhi pemutaran.
- **Video lokal** memutar file yang dipilih di perangkat sendiri. File hanya tersedia selama tab terbuka dan tidak dibagikan ke ruang.
- Favorit, bintang, pengaturan dan tautan tambahan disimpan di browser ini. Hapus lagu tambahan dengan ikon tempat sampah pada kartunya. Data browser dapat hilang bila dihapus atau bila memakai mode privat.

## Menyiapkan katalog untuk semua pengunjung

1. Tambahkan dan periksa video pilihan di browser. Tekan ikon roda gigi, buka **Katalog untuk pengelola**, lalu klik **Unduh katalog.json**.
2. Tinjau berkas hasil unduhan. Ganti `katalog.json` di folder situs dengan berkas itu sebelum menerbitkan versi baru. Ekspor menyertakan tambahan publik yang sudah ada dan lagu YouTube tambahan dari browser ini. Video lokal dan data pemain tidak diekspor.
3. Untuk menghapus video tambahan dari katalog publik, hapus objeknya di `katalog.json`. Pertahankan bentuk larik JSON, misalnya `[]` bila kosong. Tombol ekspor hanya mengunduh berkas. Hanya pemilik hosting yang bisa menerbitkan perubahan.

Setiap entri tambahan menggunakan videoId (11 karakter), title, channel dan routine. Nilai routine yang tersedia adalah follow, mix, calm, atau freeze. Gunakan follow bila videonya sudah memberi instruksi gerak.

## Cara bermain dan data

- Pilih lagu dari kartu atau gunakan **Mulai Main** untuk lagu pertama sesuai filter. Pilih kamera bila ingin bintang otomatis. Mikrofon hanya diperlukan bila ingin mencoba deteksi suara pada tantangan nyanyi. Mode siluet aktif secara bawaan. Pengambilan foto kartu perlu dipilih sebelum setiap permainan.
- Empat lagu BillBot memakai waktu gerak dari `js/songs.js`. Video dance lain menggunakan pemandu di video dan satu kesempatan bintang tiap sekitar 12 detik. Pilihan lain menghasilkan urutan gerak berdasarkan durasi. Panduan otomatis tidak menganalisis lirik atau ketukan. Waktu permainan mengikuti pemutar saat dijeda atau digeser.
- Kamera mengukur perubahan piksel seluruh gambar, area atas, sisi dan keadaan diam. Mikrofon mengukur tingkat suara. Ini perkiraan aktivitas, bukan pemeriksaan anatomi, pengenalan wajah atau verifikasi kata. Kamera dan mikrofon diproses di perangkat. Foto opsional berada di memori untuk Kartu Bintang dan baru menjadi berkas saat diunduh. Tanpa kamera, anak atau pendamping bisa menekan **Sudah ikut!** atau spasi. Setiap ronde menghasilkan paling banyak satu bintang.
- **Main Bareng** memakai PeerJS dan WebRTC untuk maksimal delapan layar. Pemimpin membagikan kode atau tautan secara pribadi. Tamu mengonfirmasi sebelum memutar video. Perangkat bertukar nama panggilan, informasi lagu, waktu dan skor. Video kamera, foto dan suara mikrofon tidak dikirim ke ruang. Jaringan tertentu memblokir sambungan antarpemain.
- Logo asli bersumber dari aset BillBot milik pengelola. Ilustrasi memakai referensi visual Awas Lantai Lava. Lihat `assets/illustrations.md` untuk prompt. Lisensi font Fredoka dan Nunito disertakan di `assets/fonts`.

## Kartu Bintang

Saat video selesai atau pemain memilih Selesai, bintang dihitung di kartu. Satu bintang mewakili satu ronde berhasil. Angka pembanding menunjukkan jumlah ronde untuk satu video penuh. Durasi bermain hanya bertambah saat pemutar berjalan. Animasi dapat dilewati atau diputar ulang lewat tombol kiri atas. Pengaturan pengurangan gerakan pada perangkat menampilkan hasil akhir langsung.

Tombol Simpan Kartu mengunduh PNG 1080 × 1350 dengan skor akhir, termasuk bila ditekan sebelum animasi berakhir. Buka Bintangku dan pilih judul untuk melihat kembali pencapaian tertinggi dengan nama profil yang sedang aktif. Riwayat menyimpan angka terbaik, jumlah ronde, dan waktu bermain di browser yang sama. Hasil lama tanpa catatan waktu tidak menampilkan durasi bermain. Foto sesi dan kartu video lokal hanya tersedia di akhir sesi itu.
