# Brief kerja tim IDEAS 2026
## Prediksi kapasitas serbuk bor dan pilihan jadwal transfer offshore

**Planner perlu tahu apakah kontainer serbuk bor akan penuh sebelum transfer bisa membebaskan kapasitas.** Jika berisiko penuh, planner membandingkan jadwal awal, transfer lebih awal, atau kapasitas cadangan yang tersedia.

Putaran pertama menghasilkan **satu analisis gabungan untuk Volve 15/9-F-15** yang memuat timeline kejadian, uji forecast melawan alarm ambang isi, dan perbandingan respons dari sisi jam rig, biaya, CO₂e, dan K3.

Tim mengembangkan **alat bantu keputusan untuk perencanaan pengeboran dan logistik**, dimulai dari model yang bisa dijalankan ulang. Komponen pengukuran fisik layak dipertimbangkan jika kualitas pengukuran isi terbukti mengubah keputusan. Planner dan personel berwenang tetap memverifikasi kelayakan transfer.

## 1. Yang sudah ada

| Bahan | Temuan | Bisa langsung dipakai untuk |
|---|---|---|
| **Volve F-15, 26 September 2008** | Pada 06.00–08.00 serbuk bor dialihkan ke kontainer (*skip*) karena pengolahannya belum memenuhi spesifikasi. Pada 08.00–12.30 laju pengeboran dibatasi karena kapasitas kontainer terbatas. Pada 12.30–19.00 pengeboran dihentikan dengan semua *skip* penuh. Kapal tiba 16.15. Log mencatat transfer isi **tangki slurry** pukul 17.50–19.45 dan pengeboran dilanjutkan pukul 19.00. | Jangkar masalah dan rekonstruksi timeline. **6,5 jam** adalah durasi interval penghentian yang tercatat. Kru masih melakukan aktivitas lain selama interval tersebut. Bagian dari 6,5 jam yang dapat dipulihkan oleh perubahan jadwal belum terukur. |
| **Volve F-1 C, 22 Februari 2014** | Beberapa interval pengeboran berjalan dengan laju dibatasi karena cuaca menunda transfer serbuk bor ke kapal. | Kasus kedua untuk memeriksa apakah struktur data dan alur analisis bisa dipakai ulang. Volume serta status kapasitas yang tidak tercatat tetap dibiarkan kosong. |
| **Tangguh, Papua Barat** | Publikasi IPA melaporkan sekitar **20.000 barel campuran serbuk bor dan fluida limbah per sumur** dalam kampanye yang dibahas. Tangguh menggunakan reinjeksi untuk menangani limbah tersebut. | Bukti relevansi Indonesia dan pembanding pendekatan penanganan. Volume Tangguh tidak dipakai sebagai input inventaris F-15. |
| **Uji retrospektif progres F-15** | Progres 06.00–08.00 memberi laju rata-rata **7,5 m/jam**. Dengan laju tetap, prediksi untuk 08.00–12.30 adalah **33,75 m**. Log mencatat **61 m**. Pada satu interval ini, pendekatan naif meremehkan progres sekitar **45%**. | Baseline awal untuk forecast progres. Angka ini belum mengukur galat waktu kontainer penuh. |
| **Simulasi awal alarm** | Pada **108 skenario sintetis uji**, forecast memberi median peringatan **2 jam 5 menit** sebelum penuh, dengan **0 kejadian terlewat dari 72** dan **7 alarm palsu dari 36** kasus tanpa kejadian. Alarm isi 80% memberi **1 jam 3 menit**, **0 terlewat**, dan **17 alarm palsu**. | Tolok ukur untuk reproduksi dan uji sensitivitas. Jika model mengira kapasitas kembali tersedia **1 jam lebih awal dari realisasi sintetis**, forecast melewatkan **11 dari 72** kejadian. |
| **Uji aritmetika biaya dan CO₂e** | Dalam contoh ilustratif dengan satu jam rig dihemat, memajukan transfer di perjalanan kapal yang sudah terjadwal menghasilkan hemat **Rp3,5 juta** dan turun sekitar **122 kg CO₂e**. Kapal tambahan menghasilkan hemat **Rp1,5 juta** dan emisi naik **81 kg CO₂e**. | Contoh trade-off untuk mengecek model ekonomi. Angka biaya dan bahan bakar adalah asumsi uji, bukan hasil operasi Volve. |

Kasus F-15 dan F-1 C memberi urutan kejadian historis. Angka alarm dan respons biaya berasal dari simulasi. Untuk F-15, **isi awal skip, kapasitas efektif skip, waktu skip kembali punya ruang, dan opsi transfer lebih awal** masih perlu diverifikasi. Transfer slurry ke kapal tidak membuktikan kapan skip dikosongkan.

ID laporan utama dalam salinan arsip WITSML adalah `15_9_F_15_2008_09_27` dan `15_9_F_1_C_2014_02_23`. Gunakan tanggal aktivitas di dalam laporan. Tanggal pada nama dokumen bisa satu hari lebih akhir. [Arsip Equinor Volve](https://www.equinor.com/energy/volve-data-sharing) · [Salinan laporan harian yang bisa ditelusuri](https://huggingface.co/datasets/bengsoon/volve_daily_drilling_report) · [Studi IPA tentang reinjeksi di Tangguh](https://www.ipa.or.id/en/publications/drilled-cuttings-re-injection-in-tangguh-key-learnings-and-pathways-toward-future-applications)

## 2. Tugas per orang

### PIC 1 · Geologi, Geografi, dan Pemodelan

Kita sudah punya ID laporan, diameter lubang, progres kedalaman, dan waktu penghentian F-15. Kontribusi geologi menentukan apa yang bisa diturunkan dari geometri lubang dan bagian mana yang membutuhkan data tambahan untuk memperkirakan material yang muncul di permukaan.

- [ ] Buat **timeline F-15** pukul 06.00–19.45. Tandai awal/akhir interval, kedalaman awal/akhir, diameter lubang, pembatasan laju, penghentian, kapal tiba, mulai/akhir transfer, dan pengeboran lanjut. Pisahkan aktivitas paralel supaya jamnya tidak dijumlahkan dua kali.
- [ ] Hitung progres aktual per interval dalam **m/jam**, menggunakan perubahan kedalaman dibagi durasi interval. Simpan angka laju yang ditulis operator di kolom terpisah. Kalau berbeda, catat definisi masing-masing.
- [ ] Hitung **volume lubang nominal** dengan luas penampang nominal × panjang interval. Dari 1.723 ke 1.799 m pada diameter 12¼ inci, hasil awal sekitar **5,78 m³**. Untuk memperkirakan isi skip, faktor seperti pembesaran lubang, waktu tempuh cutting ke permukaan, fluida yang ikut terbawa, dan pembagian jalur pengolahan harus diberi sumber atau rentang skenario.
- [ ] Telusuri laporan publik sebelum dan sesudah kejadian untuk mencari **isi awal atau jumlah skip**, konfigurasi penyimpanan, serta keterangan kapan ruang tersedia lagi. Catat dokumen yang diperiksa dan biarkan nilai kosong jika belum ditemukan.
- [ ] Terapkan struktur data yang sama ke **F-1 C**. Tandai jenis gangguan, fase pengeboran, dan kolom yang bisa disalin lintas kasus. Jika geologi atau tipe material berbeda, laporkan perbedaannya sebelum memindahkan parameter.
- [ ] Bangun model inventaris **per jenis limbah**. Isi berikutnya = isi saat ini + volume masuk − volume yang dikeluarkan. Catat tambahan kapasitas cadangan secara terpisah. Model menyimpan **rentang waktu sampai penuh** dan **rentang waktu kapasitas kembali tersedia**. Waktu kapal tiba dan waktu ruang tersedia dicatat terpisah.
- [ ] Ulangi benchmark di Bagian 4. Bandingkan alarm isi 80%, alarm dengan ambang yang dikalibrasi terpisah, dan forecast kapasitas + jadwal transfer. Ukur waktu peringatan, kejadian terlewat, alarm palsu, selisih waktu pada kejadian yang dideteksi kedua metode, dan apakah peringatan memberi cukup waktu untuk bertindak. Uji transfer yang tersedia satu jam lebih cepat atau lebih lambat dari estimasi. Gunakan informasi yang tersedia pada tiap waktu evaluasi.
- [ ] Bandingkan konsekuensi operasional **jadwal awal, transfer lebih awal, dan kapasitas cadangan** dengan matriks Kesling. Untuk setiap skenario, kirim ke PIC business case estimasi jam rig yang bisa berubah, perubahan jadwal dan jumlah perjalanan kapal, serta kebutuhan kapasitas cadangan. Sertakan rentang dan alasan jika waktu yang tercatat belum tentu dapat dipulihkan.
- [ ] Simpan model, input, satuan, parameter, dan hasil per skenario dengan langkah reproduksi. Pakai spreadsheet atau skrip sesuai kenyamanan tim. Jika pengukuran isi tambahan dievaluasi, uji dulu apakah ketelitian yang lebih baik mengubah waktu alarm atau respons sebelum menilai kebutuhan hardware.

Serahkan ke Kesling dan Ilmu Komunikasi **timeline F-15, potongan bukti per baris, contoh F-1 C, model, dan tabel hasil**. **Selesai** ketika rekan tim bisa menelusuri angka, mengulang benchmark, dan menjelaskan kenapa perubahan parameter mengubah keputusan.

### PIC 2 · Kesehatan Lingkungan dan K3

Opsi respons kita mencakup jadwal awal, transfer lebih awal, dan kapasitas cadangan. Studi Tangguh memberi konteks pengelolaan limbah. Perbandingan antaropsi tetap memakai kondisi dan jenis limbah yang sama.

- [ ] Susun **matriks kelayakan** berisi jenis limbah, kecocokan tujuan transfer, kapasitas yang dapat digunakan, jendela transfer, kesiapan peralatan, otorisasi, dan status operasional terkait K3. Gunakan tiga status **terpenuhi**, **tidak terpenuhi**, dan **belum diketahui**.
- [ ] Tentukan kondisi yang menutup suatu opsi dari rekomendasi. Contohnya kapasitas cadangan belum tersedia untuk stream yang sama atau transfer belum punya jendela yang terverifikasi. Gunakan batas operator jika tersedia. Jika belum ada, gunakan batas ilustratif yang ditandai khusus untuk simulasi.
- [ ] Pilih **satu indikator K3** yang bisa dihitung dengan data yang sama untuk semua opsi. Prioritaskan jumlah pengangkatan atau frekuensi transfer jika tercatat atau bisa dimodelkan secara eksplisit. Pisahkan indikator paparan tersebut dari insiden aktual.
- [ ] Tetapkan batas hitungan lingkungan. Untuk versi awal, pisahkan **liter bahan bakar rig**, **liter kapal yang berubah antaropsi**, dan **kg CO₂e** dari keduanya. Catat jenis bahan bakar dan sumber faktornya. Jika jenis atau konsumsi tidak diketahui, tandai sebagai asumsi sensitivitas.
- [ ] Cek apakah opsi yang terlihat lebih murah justru menambah pelayaran, transfer, atau emisi. Laporkan trade-off secara terpisah. Kurangnya data tidak dihitung sebagai nol paparan atau nol emisi.
- [ ] Hitung perubahan CO₂e dan indikator K3 pada jadwal pembanding yang disepakati dengan PIC Geologi–Geografi. Cek ulang satu skenario untuk memastikan waktu transfer, jam rig, dan perjalanan kapal yang dihitung konsisten.

Serahkan ke PIC Geologi–Geografi dan PIC business case **matriks kelayakan, hasil indikator K3 dan CO₂e, serta faktor emisi dan sumbernya**. Cocokkan asumsi jumlah perjalanan dan konsumsi bahan bakar agar analisis biaya dan emisi memakai skenario yang sama. **Selesai** ketika hasil bisa dihitung ulang dan status opsi yang gagal atau masih perlu verifikasi terlihat jelas.

### PIC 3 · Ilmu Komunikasi dan Business Case

PIC ini **memimpin analisis penghematan dan kelayakan ekonomi**, sekaligus menerjemahkan hasil untuk planner, tim HSSE, dan juri. PIC Geologi–Geografi memasok konsekuensi operasional, terutama rentang jam rig dan perubahan perjalanan kapal. Kesling memasok kelayakan opsi serta hitungan K3 dan emisi.

- [ ] Bangun **proyeksi penghematan kas per operasi**. Bandingkan jadwal awal, transfer lebih awal, dan kapasitas cadangan dengan periode serta lingkup yang sama. Pisahkan biaya rig yang benar-benar bisa dihindari dari biaya tetap atau nilai kapasitas rig yang kembali tersedia. Untuk kapal, hitung biaya tambahan yang benar-benar berubah, seperti perubahan perjalanan, bahan bakar, atau sewa tambahan. Cek agar bahan bakar tidak dihitung ulang jika sudah masuk ke tarif.
- [ ] Uji **titik impas dan sensitivitas**. Hitung berapa jam berhenti minimum yang perlu dihindari agar biaya tambahan layak, serta biaya tambahan maksimum yang masih masuk akal. Uji rentang jam yang bisa dipulihkan dan tarif yang dapat dihindari. Sertakan kondisi ketika alarm lebih awal tetap menghasilkan penghematan nol atau biaya bersih naik.
- [ ] Susun **estimasi biaya implementasi** untuk desain yang dibandingkan. Rinci penyiapan data, perangkat lunak, pelatihan, pemeliharaan, dan pengukuran fisik bila dipakai. Pisahkan biaya awal dan biaya berulang. Gunakan sumber publik jika tersedia dan tandai asumsi. Jika membuat proyeksi lintas sumur atau tahunan, tampilkan frekuensi kejadian dan tingkat adopsi sebagai asumsi.

- [ ] Susun **narasi singkat F-15** dari kejadian yang tercatat, risiko yang bisa diprediksi, hingga pilihan yang bisa diambil planner. Pakai istilah yang konsisten untuk serbuk bor, kontainer, dan tangki slurry.
- [ ] Buat **daftar klaim dan bukti**. Untuk setiap klaim utama, catat sumber, pembanding, dan statusnya sebagai fakta historis, estimasi, asumsi, atau hasil simulasi. Cek ulang angka dan perbandingannya bersama pemilik data.
- [ ] Rancang **cara menampilkan rekomendasi** agar pembaca cepat menangkap kapan kapasitas diperkirakan habis, kapan ruang tersedia lagi, opsi yang layak, dan alasannya. Uji pemahamannya dengan meminta rekan tim membaca satu contoh lalu menjelaskan tindakan berikutnya.
- [ ] Siapkan **alur presentasi dan tanya jawab** tentang kebaruan terhadap alarm ambang isi, manfaat biaya dan emisi, batas data publik, dan kondisi ketika forecast bisa salah. Jelaskan berapa penghematan yang diproyeksikan, pembandingnya, serta kondisi ketika biaya tambahan menghapus manfaat.

Serahkan ke tim **model biaya dan tabel sensitivitas, narasi kasus, daftar klaim dan bukti, serta poin presentasi dan tanya jawab**. **Selesai** ketika rekan tim bisa menghitung ulang penghematan dan titik impas dari input yang sama, lalu menjelaskan tindakan yang disarankan dan batas buktinya.

## 3. Format bersama

Gunakan satu tabel input, satu tabel keputusan, dan satu tabel business case yang terhubung lewat ID skenario. Nama file dan aplikasinya bebas selama kolom berikut bisa dibaca antaranggota.

| Tabel | Kolom minimum |
|---|---|
| **Input dan bukti** | ID kasus · ID laporan · timestamp mulai/akhir beserta zona waktu · stream limbah · fase/kejadian · kedalaman awal/akhir · diameter · nama parameter · nilai/rentang · satuan · status bukti · sumber/locator. Tambahkan waktu informasi tersedia bagi model jika diketahui. |
| **Hasil dan keputusan** | ID skenario · metode alarm · waktu evaluasi · prediksi waktu penuh · prediksi waktu kapasitas tersedia · waktu alarm · waktu penuh aktual atau sintetis · status K3 · opsi respons · selisih jam rig · selisih biaya · selisih CO₂e · alasan atau data yang belum cukup. |
| **Business case** | ID skenario dan baseline · jam rig yang dapat dihindari · tarif dan jenis biaya rig · biaya kapal dan kapasitas tambahan · biaya implementasi awal dan berulang · penghematan kas bersih · titik impas · satuan · status dan sumber asumsi. |

Gunakan status bukti **tercatat**, **diturunkan dari data**, **asumsi simulasi**, atau **belum diketahui**. Nilai nol dipakai hanya jika nol memang tercatat, dihitung, atau didefinisikan dalam skenario. Jika waktu informasi tersedia tidak tercatat, pakai log tersebut untuk rekonstruksi retrospektif dan jelaskan asumsi untuk uji peringatan.

Untuk biaya, emisi, dan durasi, laporkan **Δ = opsi − jadwal awal**. Nilai negatif berarti opsi mengurangi biaya, emisi, atau durasi. Jika tabel memakai kolom **penghematan**, tandanya dibalik sehingga penghematan positif berarti lebih hemat. Jam yang berkurang belum tentu menjadi penghematan kas apabila tarif rig bersifat tetap.

## 4. Pegangan reproduksi simulasi awal

Bagian ini untuk PIC Geologi–Geografi dan anggota tim yang ingin mengulang hasil awal. Semua parameter di bawah adalah **sintetis**.

- Kapasitas **10 m³**. Isi awal **2, 4, 6, atau 8 m³**. Laju masuk awal **0,75, 1,50, atau 2,25 m³/jam**. Setelah **1,5 jam**, laju menjadi **0,5×, 1×, atau 2×** laju awal.
- Waktu transfer yang membebaskan kapasitas adalah **2, 4, atau 6 jam** untuk kalibrasi dan **3, 5, atau 7 jam** untuk pengujian. Masing-masing menghasilkan **108 kombinasi**. Tahap ini menyederhanakan transfer sebagai satu waktu kejadian. Saat punya data durasi atau laju transfer, uji pelepasan kapasitas secara bertahap.
- Cek alarm setiap **15 menit**. Alarm ambang aktif saat isi mencapai ambang dan kontainer belum penuh. Forecast memproyeksikan waktu penuh dari isi terkini dan laju rata-rata hingga **1 jam terakhir**, dengan laju awal dipakai di langkah pertama. Forecast memberi alarm jika perkiraan penuh terjadi dalam **4 jam ke depan** dan mendahului transfer. Di kalibrasi, ambang **95%** dipilih dari 60–95% dengan langkah 5 poin persentase, untuk memaksimalkan deteksi di antara ambang dengan alarm palsu tidak melebihi forecast pada set kalibrasi. Jika hasil deteksi sama, pilih waktu peringatan median lebih panjang.
- Definisikan **kejadian positif** sebagai kontainer penuh **sebelum** kapasitas kembali tersedia. Peringatan yang sah harus muncul sebelum penuh. **Kejadian terlewat** adalah kejadian positif tanpa peringatan sebelumnya. **Alarm palsu** adalah peringatan pada skenario tanpa kejadian positif. Waktu peringatan dihitung untuk kejadian yang benar-benar terdeteksi.
- Hasil uji, dengan **72 skenario positif** dan **36 negatif**. Alarm 80% mendeteksi **72**, melewatkan **0**, dan memberi **17 alarm palsu**. Alarm 95% mendeteksi **66**, melewatkan **6**, dan memberi **2 alarm palsu**, dengan median waktu peringatan sekitar **13 menit**. Forecast mendeteksi **72**, melewatkan **0**, dan memberi **7 alarm palsu** saat waktu transfer diketahui tepat dalam simulasi. Pada 72 kejadian yang sama, selisih median peringatan forecast atas alarm 80% adalah **1 jam**. Ketika model memakai transfer **1 jam lebih awal** daripada realisasi sintetis, kejadian terlewat naik menjadi **11**.
- Untuk mengulang contoh ekonomi, gunakan pengurangan **1 jam rig**, **Rp4 juta** biaya rig yang dapat dihindari, dan **60 L** bahan bakar rig yang dihemat. Opsi memajukan transfer di perjalanan yang sudah terjadwal menambah **Rp500 ribu** dan **15 L** bahan bakar kapal. Opsi kapal tambahan menambah **Rp2,5 juta** dan **90 L**. Contoh memakai faktor ilustratif **2,7 kg CO₂e/L** untuk kedua konsumsi dan mengasumsikan keduanya layak dalam skenario. Ganti nilai ini dengan faktor yang sesuai ketika bahan bakar dan lingkupnya diketahui.

## 5. Urutan kerja dan cek penggabungan

1. **Mulai paralel.** PIC Geologi–Geografi merapikan F-15 dan mereproduksi simulasi. Kesling membuat matriks. PIC Ilmu Komunikasi menyiapkan model biaya dan menyusun narasi awal.
2. **Satukan input.** Pakai satu garis waktu dan satu jadwal pembanding. Pilih mana angka yang tersedia untuk rekonstruksi dan mana yang perlu rentang skenario. Tetapkan satu opsi tambahan yang layak diuji menurut matriks Kesling.
3. **Uji dan cek silang.** Jalankan kondisi jadwal awal cukup, transfer terlambat, dan alternatif yang menambah jam atau emisi. PIC teknis menyerahkan jam rig, perubahan perjalanan, dan kebutuhan kapasitas ke PIC business case. Kesling dan PIC business case mencocokkan asumsi perjalanan dan bahan bakar. Ulangi format ekstraksi pada F-1 C. Jika timestamp, kapasitas, atau opsi historis masih kurang, hasil kasus F-15 untuk keputusan dilaporkan sebagai simulasi berbasis kasus.
4. **Rangkum hasil putaran pertama.** Ilmu Komunikasi menyatukan timeline, performa alarm, keputusan, dan celah bukti. PIC Geologi–Geografi dan Kesling memeriksa klaim yang memakai hasil mereka. Pegangan tenggat resmi dari guidebook adalah **1 Desember 2026 pukul 23.59 WIB**. Sisakan waktu untuk konsolidasi dan pengecekan silang sebelum finalisasi naskah dan slide.

- [ ] Ada sumber untuk urutan kejadian dan penanda metode untuk setiap estimasi.
- [ ] Uji alarm memakai periode pembanding dan definisi kejadian yang sama untuk semua metode.
- [ ] Opsi respons memakai satu baseline, memisahkan biaya rig/kapal, dan mempertahankan batas K3 yang sama.
- [ ] Business case membedakan penghematan kas dari kapasitas rig yang kembali tersedia, serta menunjukkan titik impas dan skenario tanpa penghematan.
- [ ] Bukti replikasi menunjukkan bagian yang bisa diulang pada F-1 C dan bagian yang masih tidak tersedia.
- [ ] Setiap anggota bisa menjelaskan kontribusinya pada keputusan tim serta satu kondisi yang membalik rekomendasi.

## 6. Kaitkan hasil dengan rubrik IDEAS

| Kelompok | Bahan yang harus keluar dari kerja tim |
|---|---|
| **Teknis dan inovasi · 30%** | Kasus F-15 yang bisa ditelusuri, neraca kapasitas yang jelas, uji terhadap alarm ambang isi, dan satu contoh perubahan keputusan. Forecast waktu penuh sudah punya preseden. Pembeda yang diuji adalah penggunaan forecast untuk memilih respons yang layak dari sisi biaya, karbon, dan K3. |
| **Biaya dan keekonomian · 25%** | Biaya rig dan kapal yang berubah, titik impas respons, dan rincian biaya penerapan apabila bentuk produk sudah dipilih. |
| **Kesiapan dan replikasi · 20%** | Model yang dapat dijalankan ulang, jadwal implementasi yang masuk akal, dan uji struktur data pada laporan lain. |
| **Keselamatan, risiko, lingkungan · 15%** | Opsi tertahan jika kondisi penting belum diverifikasi, indikator K3 yang jelas, dan perbandingan emisi dengan cakupan yang sama. |
| **Kolaborasi dan penguasaan · 10%** | Satu keputusan yang memakai input ketiga bidang, prosedur ulang yang bisa diajarkan, serta penjelasan asumsi dan kelemahan oleh tiap anggota. |

Rujukan pembeda dan benchmark teknis. [Publikasi paten estimasi kapasitas dan waktu tersisa WO2022245411A1](https://patents.google.com/patent/WO2022245411A1/en) · [Studi SPE-192793-MS tentang penanganan serbuk bor dan implikasi logistik](https://twma.co.uk/media/fztf5jd2/adipec_2018_paper_-_spe-192793-ms_-_drilling_waste_management_-_solutions_that_optimise_drilling_reduce_well_cost_and_improve_environmental_performance.pdf)
