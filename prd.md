# PRODUCT REQUIREMENTS DOCUMENT — TO-DO LIST APP

> **Catatan revisi (2026-09-28):** Rencana awal dokumen ini berbasis web (React + Vite). Setelah diskusi, arah proyek diubah menjadi **aplikasi native mobile & tablet** (React Native + Expo), supaya bisa dipakai langsung dari HP/tablet tanpa browser, jalan offline, dan terasa seperti aplikasi asli sehari-hari. Bagian tech stack, navigasi, dan responsive design di bawah sudah disesuaikan dengan arah ini. Fitur, prinsip desain, dan data structure inti tidak berubah.
>
> **Update (2026-09-28):** Referensi visual (folder `mockup/`) dipakai sebagai acuan gaya visual (warna, spacing, card style) — bukan acuan platform, karena sebagian besar mockup berupa tampilan desktop yang di luar scope. Dari mockup HP diadopsi: struktur tab Productivity (Overview/Insights/Streaks, lihat §7) termasuk fitur baru **Streaks**, dan palet warna konkret (lihat §20). Nama app di mockup ("Taskra") belum diputuskan, masih placeholder.
>
> **Update (2026-09-30):** Phase 3 dibagi dua: **3a** (search, filter, sorting, Upcoming, blok "Upcoming deadlines" di Today) lalu **3b** (project buatan sendiri: nama/icon/warna, icon project, daftar project di sidebar tablet, halaman Settings). Keputusan desain 3a dicatat di §4, §5, §6 dan §11 (bagian "Keputusan Phase 3a").
>
> **Update (2026-09-30):** Keputusan desain 3b dicatat di §3.7, §12, §21 dan §23 (bagian "Keputusan Phase 3b"). Tambahan dari diskusi: saat project dihapus, task-nya **dipindahkan** ke project lain (tidak ikut terhapus), dan Settings sekaligus mendapat pilihan tema Light/Dark/System.
>
> **Update (2026-09-30):** Keputusan desain Phase 4 dicatat di §7, §7.1, §7.2, §7.3 dan §26 (bagian "Keputusan Phase 4"). Phase 4 dikerjakan sekaligus (Overview, Insights, Streaks). Statistik dihitung dari task yang ada sekarang — task yang di-untick atau dihapus tidak lagi terhitung — dan tanggal selalu memakai zona waktu lokal perangkat.
>
> **Update (2026-09-30):** Keputusan desain Phase 5 (polish) dicatat di §12, §15, §19, §22, §28–§32 dan §34 (bagian "Keputusan Phase 5"). Phase 5 dikerjakan sekaligus. User memilih: 1rem = 16px, font Inter, toast tanpa Undo, sidebar tablet selalu terbuka; bagian 1–3 desain (ukuran/aksesibilitas, feedback, two-pane tablet) disetujui user. Bagian gerak (§15) dan daftar sapu bersih (§34) diputuskan executor saat user meminta pekerjaan dilanjutkan tanpa menunggu — keduanya mengikuti spec dan temuan review sebelumnya.
>
> **Update (2026-10-01):** Phase 5 selesai dibangun dan direview. Keputusan kecil selama implementasi dan perbaikan hasil review dicatat di §34 ("Catatan implementasi Phase 5").

## 1. Product Overview

Buat sebuah aplikasi **To-Do List / Personal Task Management** berbasis **native mobile app (HP & tablet)** yang modern, cepat, responsif, dan nyaman digunakan untuk mengelola aktivitas sehari-hari.

Aplikasi harus berfokus pada:

- Task management yang sederhana tetapi powerful.
- Tampilan yang bersih dan mudah dipahami.
- Monitoring produktivitas pengguna.
- Pengalaman pengguna yang smooth.
- Visual yang terasa seperti produk SaaS profesional — bukan seperti app hasil demo.

Aplikasi **tidak boleh terlihat seperti dashboard hasil generate AI**.

Hindari desain yang terlalu ramai, terlalu banyak gradient, terlalu banyak card, icon dekoratif berlebihan, efek glow/neon, headline marketing yang tidak diperlukan, dan layout dashboard generik.

Inspirasi kualitas visual dapat mengarah pada aplikasi seperti:

- Linear
- Things
- Todoist
- Notion
- GitHub
- Raycast

Tidak perlu meniru desain aplikasi tersebut secara langsung.

---

# 2. Tech Stack

Gunakan:

Platform:
- React Native dengan **Expo** (managed workflow)
- Target: **iOS & Android, HP dan tablet**, satu codebase
- Tidak menyasar web/desktop untuk saat ini
- Tidak menggunakan Vite / React Router DOM / Next.js — digantikan oleh Expo + Expo Router

Bahasa & Frontend:
- TypeScript
- Expo Router (file-based routing, dibangun di atas React Navigation)
- NativeWind (Tailwind CSS syntax untuk React Native) untuk styling
- lucide-react-native untuk icon

State:
- React Hooks
- Context API + `useReducer` untuk state global (tasks, projects, toast)

Data & Persistence:
- Gunakan **AsyncStorage** untuk menyimpan task & project secara lokal di device sejak awal pengembangan (bukan sekadar mock data in-memory), supaya app terasa seperti produk nyata sejak Phase 1/2.
- Semua akses data mentah dibungkus lewat data-access layer (`storage/taskStorage.ts`, `storage/projectStorage.ts`) sehingga mudah diganti/dihubungkan ke REST API/backend di kemudian hari tanpa mengubah komponen UI.

---

# 3. Core Features

## 3.1 Create Task

User dapat membuat task baru.

Field:

- Title
- Description
- Due Date
- Due Time
- Priority
- Project / Category

Title wajib diisi.

Description bersifat optional.

Contoh:

Title:
```
Selesaikan halaman dashboard
```

Description:
```
Implementasikan layout dashboard dan responsive mobile.
```

Due Date:
```
30 September 2026
```

Due Time:
```
20:00
```

Priority:
```
High
```

Project:
```
Coding
```

---

# 3.2 Edit Task

User dapat mengubah:

- Title
- Description
- Due date
- Due time
- Priority
- Project

Editing dilakukan melalui:

- **Bottom sheet modal** di HP (layar compact)
- **Side panel** di tablet (layar expanded, tampil berdampingan dengan list task)

Jangan membuka halaman/route baru hanya untuk mengedit task.

---

# 3.3 Delete Task

User dapat menghapus task.

Sebelum task benar-benar dihapus, tampilkan confirmation dialog sederhana (komponen custom, bukan `Alert.alert()` bawaan React Native).

Contoh:

```
Delete this task?

This action cannot be undone.

Cancel    Delete
```

---

# 3.4 Complete Task

Setiap task memiliki checkbox.

Status:

```
Incomplete
Completed
```

Ketika task selesai:

- checkbox berubah menjadi checked.
- title boleh menggunakan subtle line-through.
- opacity task sedikit berkurang.
- task tetap dapat dibuka.
- task dapat dikembalikan menjadi incomplete.

Gunakan animasi kecil ketika task selesai (Animated API / Reanimated).

Animasi harus cepat dan subtle.

---

# 3.5 Due Date & Time

Task dapat memiliki deadline.

Contoh:

```
Sep 30
20:00
```

Jika deadline sudah lewat:

```
Overdue
```

Tampilkan indikator overdue secara jelas tetapi jangan menggunakan warna merah secara berlebihan.

Jika deadline hari ini:

```
Today
```

Jika besok:

```
Tomorrow
```

---

# 3.6 Priority

Task memiliki 4 priority:

```
Low
Medium
High
Urgent
```

Priority ditampilkan menggunakan indikator kecil.

Contoh:

```
● Low
● Medium
● High
● Urgent
```

Jangan membuat seluruh card task berwarna berdasarkan priority.

Gunakan warna hanya sebagai accent kecil seperti:

- dot
- icon
- badge
- left indicator

---

# 3.7 Project / Category

Task dapat dimasukkan ke project/category.

Default category:

```
Personal
Coding
Kuliah
Kerja
```

User nantinya dapat membuat project baru.

Setiap project dapat memiliki:

- Name
- Icon
- Color indicator

Contoh:

```
<> Coding
□ Personal
◇ Kuliah
▣ Kerja
```

Gunakan icon dari lucide-react-native.

### Keputusan Phase 3b

**Kelola project** ada di tab **Settings** (HP dan tablet): tambah, ganti nama, ganti icon, ganti warna, dan hapus. Keempat project bawaan diperlakukan sama dengan project buatan sendiri (boleh diubah dan dihapus).

Aturan nama:

- Wajib diisi; spasi di awal/akhir diabaikan; maksimal 30 karakter.
- Tidak boleh sama dengan nama project lain (tanpa membedakan huruf besar/kecil) — pesan: "A project with that name already exists". Saat mengedit, nama project itu sendiri tidak dianggap bentrok.

Icon dan warna dipilih dari set tetap (tidak ada input hex bebas):

- **Icon** — sekitar 20 icon lucide untuk kebutuhan sehari-hari, termasuk icon keempat project bawaan: User, Code, GraduationCap, Briefcase, Folder, Home, Heart, Book, ShoppingCart, Dumbbell, Plane, Music, Wallet, Utensils, Palette, Camera, Leaf, Gamepad, Wrench, Star. Nama icon yang tidak dikenal (mis. data lama) ditampilkan sebagai **Folder**. Nama `Code2` yang tersimpan di data bawaan tetap berlaku dan tampil sebagai icon Code.
- **Warna** — 10 warna yang tetap terlihat di light dan dark mode:

```
Green   #22C55E   (Personal)
Blue    #3B82F6   (Coding)
Purple  #A855F7   (Kuliah)
Orange  #F97316   (Kerja)
Teal    #14B8A6
Cyan    #06B6D4
Indigo  #6366F1
Pink    #EC4899
Amber   #F59E0B
Slate   #64748B
```

Project baru: icon default **Folder**, warna default = warna pertama di daftar yang belum dipakai project lain (kalau semua sudah dipakai, warna pertama). Urutan project = urutan dibuat; project baru di paling bawah. Belum ada fitur mengurutkan ulang.

**Hapus project:**

- Tanpa task: dialog "Delete "<nama>"? This can't be undone." → Cancel / Delete.
- Punya task: dialog menyebut jumlahnya — "Its 5 tasks will move to:" — dengan pemilih project tujuan (default: project pertama yang tersisa) → Cancel / Delete & move. **Semua** task project itu (yang aktif maupun yang sudah selesai) dipindahkan, supaya statistik tidak berubah.
- Minimal harus ada **satu** project. Project terakhir tidak bisa dihapus; tombol Delete diganti catatan "You need at least one project."
- Urutan simpan: task dipindahkan dulu, baru project dihapus — sehingga tidak pernah ada task yang menunjuk ke project yang sudah hilang.

Filter project yang berisi project yang sudah dihapus mengabaikan project itu (chip dan hasil filter tidak memperhitungkannya).

Ganti nama/warna/icon langsung terlihat di semua task, karena task menyimpan id project, bukan namanya.

**Icon project ditampilkan** (berwarna sesuai project) di: baris task (menggantikan titik warna di sebelah nama project), pemilih project di form task, sheet filter Project, daftar project di Settings, dan sidebar tablet. Blok Upcoming di Today tetap memakai titik warna (§11), dan priority tetap memakai titik. Icon selalu tampil bersama nama project, jadi warna tidak pernah menjadi satu-satunya petunjuk.

---

# 4. Search

Sediakan search bar global (di dalam tab Tasks).

User dapat mencari berdasarkan:

- Task title
- Description
- Project

Search harus berjalan secara realtime.

Contoh:

```
Search tasks...
```

Shortcut opsional (hanya berlaku di tablet dengan keyboard eksternal terpasang):

```
Cmd/Ctrl + K
```

untuk fokus ke search.

### Keputusan Phase 3a

- Search bar selalu tampil di bagian atas tab **Tasks** (HP dan tablet), dengan tombol × untuk mengosongkan.
- Pencarian tidak membedakan huruf besar/kecil dan mengabaikan spasi di awal/akhir.
- Task cocok jika teks pencarian muncul di **title**, **description**, atau **nama project**-nya.
- Search kosong = tidak memfilter apa pun.
- Search digabung dengan filter lain (§5) memakai AND.

---

# 5. Filter

User dapat melakukan filter task berdasarkan:

### Status

```
All
Active
Completed
Overdue
```

### Priority

```
Low
Medium
High
Urgent
```

### Project

```
Personal
Coding
Kuliah
Kerja
```

### Deadline

```
Today
Tomorrow
This Week
No Deadline
Overdue
```

Filter dapat digabungkan.

Contoh:

```
Project = Coding
Priority = High
Status = Active
```

Catatan: karena bottom nav di HP hanya punya 5 slot, halaman **Upcoming** dan **Projects** tidak berdiri sendiri sebagai tab — keduanya diakses sebagai filter/segmented control di dalam tab **Tasks** (lihat §13). Di tablet, Projects tetap tampil sebagai daftar terpisah di sidebar (§12) karena ruang tersedia.

### Keputusan Phase 3a

**Aturan filter**

- **Status** (segmented control): All = semua; Active = belum selesai; Completed = sudah selesai; Overdue = belum selesai dan deadline-nya sudah lewat (aturan yang sama dengan label "Overdue" di §3.5).
- **Priority** dan **Project**: boleh pilih lebih dari satu. Di dalam satu jenis digabung dengan OR (mis. High *atau* Urgent). Tidak memilih apa pun = semua.
- **Deadline**: satu pilihan saja:
  - Today, Tomorrow, No Deadline.
  - **This Week** = hari ini sampai hari Minggu minggu ini (minggu dimulai hari Senin).
  - **Upcoming** = tanggal deadline setelah hari ini, berapa pun jauhnya. Di HP, inilah tempat "Upcoming" (§13).
  - **Overdue** = sama dengan status Overdue (belum selesai dan lewat deadline).
  - Selain Overdue, filter deadline hanya melihat tanggal. Sudah selesai atau belum diatur lewat filter Status.
- Antar jenis (search, status, priority, project, deadline) digabung dengan AND.

**Tampilan di tab Tasks**

```
[ Search tasks...                        x ]

| All | Active | Completed | Overdue |

(Priority: High x) (Project v) (Deadline v) (Sort: Nearest deadline v)  Clear
```

- Baris chip bisa digeser ke samping: **Priority**, **Project**, **Deadline**, **Sort**.
- Tap chip membuka bottom sheet khusus untuk setelan itu: checklist untuk Priority dan Project, satu pilihan untuk Deadline, pilihan urutan + arah untuk Sort.
- Chip yang aktif menampilkan pilihannya (mis. "High", "High +1", "2 projects") dan tombol × untuk menghapusnya, sehingga baris chip sekaligus menjadi ringkasan filter yang aktif.
- **Clear** di baris chip muncul kalau ada filter Priority/Project/Deadline yang aktif, dan hanya menghapus ketiganya.
- Kalau filter membuat daftar kosong, tampilkan "No tasks match." dengan tombol **Clear filters** yang mengosongkan search, status (kembali ke All) dan semua chip, tapi tidak mengubah Sort. Ini berbeda dari empty state §28 ("No tasks yet.") yang hanya muncul kalau memang belum ada task sama sekali.
- Filter semua cukup 1–2 tap (§27): status 1 tap; priority/project/deadline = tap chip lalu tap pilihan.

**Penyimpanan filter**

- Filter tetap ada saat pindah-pindah tab, tapi kembali ke default saat aplikasi ditutup dan dibuka lagi (tidak disimpan).
- Tujuannya supaya user tidak bingung melihat daftar yang "hilang" karena filter lama yang terlupa.

---

# 6. Sorting

User dapat mengurutkan task berdasarkan:

```
Due Date
Priority
Created Date
Alphabetical
```

Direction:

```
Ascending
Descending
```

Default sorting:

```
Nearest Deadline
```

### Keputusan Phase 3a

Arti arah (Ascending/Descending) untuk tiap pilihan, dan arah default-nya:

| Urutan | Ascending | Descending | Default |
|---|---|---|---|
| Due Date | terdekat dulu | terjauh dulu | Ascending ("Nearest deadline") |
| Priority | Low dulu | Urgent dulu | Descending |
| Created Date | terlama dulu | terbaru dulu | Descending |
| Alphabetical | A→Z | Z→A | Ascending |

Di sheet Sort, arah ditulis dengan bahasa biasa (mis. "Nearest first / Latest first", "Highest first / Lowest first", "Newest first / Oldest first", "A–Z / Z–A").

Aturan tambahan:

- Task tanpa deadline selalu di paling bawah untuk urutan Due Date, ke arah mana pun.
- Due Date dengan tanggal sama: task yang punya jam diurutkan menurut jamnya; task tanpa jam dianggap jatuh tempo di akhir hari.
- Kalau masih sama, urutkan menurut priority (Urgent dulu), lalu created date (terlama dulu).
- Priority yang sama diurutkan menurut deadline terdekat.
- Alphabetical tidak membedakan huruf besar/kecil.
- **Task yang sudah selesai selalu di bawah task yang belum selesai**, di semua tampilan; masing-masing kelompok diurutkan dengan aturan yang sama.

---

# 7. Productivity Tracking

Buat tab **Stats** (Productivity) yang menampilkan progress produktivitas user, dibagi menjadi 3 sub-tab:

```
Overview
Insights
Streaks
```

Data inti yang dipantau di semua sub-tab: jumlah task yang diselesaikan, dihitung dari field `completedAt` (lihat §26).

### Keputusan Phase 4 (umum)

- Halaman Stats: judul **Productivity**, sub-judul "Track your progress and stay consistent.", lalu segmented control **Overview / Insights / Streaks** (sama dengan tab status di Tasks), default Overview. Pilihan sub-tab bertahan saat pindah tab dan kembali ke default saat app dibuka ulang.
- Task dihitung "selesai pada tanggal X" jika `completed` dan `completedAt` jatuh pada tanggal X menurut **zona waktu lokal perangkat** (bukan UTC). Task yang `completed` tapi tanpa `completedAt` diabaikan.
- Hanya task yang ada sekarang yang dihitung: task yang di-untick atau dihapus hilang dari semua statistik. Tidak ada data riwayat terpisah.
- Periode: **Today**; **This Week** = Senin–Minggu (sama dengan filter §5); **This Month**; **This Year** = 1 Januari–31 Desember.
- Angka mengikuti jam: lewat tengah malam, "Today" langsung berganti tanpa membuka ulang app.
- Tidak memakai library chart — grid dan bar dibuat dari `View`.
- Intensity kotak mengikuti tabel di §7.2, dengan 5 shade dari accent biru (termasuk "kosong"), masing-masing punya versi light dan dark. Legenda "Less ▢▢▢▢▢ More".
- Tablet: konten sama, satu kolom di tengah dengan lebar maksimum (layout dua kolom menyusul di Phase 5).
- Tasks gagal dimuat → pesan error yang sama dengan tab lain.

## 7.1 Overview

Tampilan ringkas, default saat tab Stats dibuka.

- **Task Activity** — contribution graph ringkas untuk periode berjalan (mis. "This month"), grid kotak kecil (lihat mekanisme grid di §7.2). Tap kotak menampilkan tooltip jumlah task selesai pada tanggal tsb.
- **Stat cards** — Today / This Week / This Month completed, masing-masing dengan indikator naik/turun (%) dibanding periode sebelumnya.
- **Tasks by Project** — breakdown bar per project (jumlah task selesai per project), warna bar mengikuti color project (§3.7).

### Keputusan Phase 4

Urutan dari atas: Task Activity → tiga stat card → Tasks by Project.

**Task Activity**

- Grid **16 minggu terakhir** (bukan hanya bulan ini, supaya konsistensi terlihat dan lebarnya pas di HP): baris = Senin–Minggu (label M / W / F), kolom = minggu, minggu berjalan paling kanan. Hari setelah hari ini tidak digambar.
- Tap kotak → kotak diberi outline dan baris keterangan muncul di bawah grid: "September 28, 2026 · 5 tasks completed" ("1 task completed", "No tasks completed").
- Di bawah grid: "N completed in the last 16 weeks".
- Belum pernah ada task selesai → "Complete a task to see your activity here."

**Stat card** Today / This Week / This Month: angka besar, "completed", dan badge perubahan.

Badge perubahan membandingkan periode berjalan **sampai saat ini** dengan **titik yang sama di periode sebelumnya**:

- Today sampai jam sekarang ↔ kemarin sampai jam yang sama.
- This Week dari Senin 00:00 sampai sekarang ↔ minggu lalu dari Senin 00:00 sampai hari dan jam yang sama.
- This Month dari tanggal 1 sampai sekarang ↔ bulan lalu dari tanggal 1 sampai tanggal dan jam yang sama (bulan lalu lebih pendek → dipotong di hari terakhirnya).

Tampilan badge: "↑ +33%" (naik), "↓ −20%" (turun), "0%" (sama), dibulatkan ke bilangan bulat. Periode sebelumnya 0 dan sekarang lebih dari 0 → "New". Keduanya 0 → tanpa badge.

**Tasks by Project**: judul dengan label "This month"; satu baris per project — icon, nama, bar berwarna project, jumlah task selesai bulan ini. Urut dari terbanyak (seri → urutan project). Project dengan 0 tetap tampil dengan bar kosong. Panjang bar relatif terhadap project terbanyak.

Aksesibilitas: tiap stat card dibacakan sebagai satu kalimat, mis. "This week, 12 completed, up 33% from last week".

## 7.2 Insights

Tampilan mendalam. Bagian utamanya adalah grafik seperti GitHub Contribution Graph.

Karena React Native tidak punya CSS grid, grafik dirender manual sebagai grid `View` (baris = minggu, kolom = hari), warna tiap sel dihitung dari data agregat `completedAt`.

Intensity kotak:

```
0 task       = empty
1 task       = level 1
2-3 tasks    = level 2
4-5 tasks    = level 3
6+ tasks     = level 4
```

Gunakan shade dari accent color (bukan warna GitHub persis). Karena tidak ada hover di touchscreen, gunakan **tap** pada sel untuk tooltip.

User dapat mengubah periode tampilan:

```
Day
Week
Month
Year
```

**Daily** — Completed Today (mis. "8 Tasks"), aktivitas per jam jika diperlukan.

**Weekly** — jumlah task selesai selama 7 hari:
```
Mon  ████
Tue  ███████
Wed  ███
Thu  █████
Fri  ████████
Sat  ██
Sun  ████
```

**Monthly** — Total Completed, Average / Day, Best Day, plus kalender contribution graph.

**Yearly** — contribution graph penuh 1 tahun:
```
2026

Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec

□□□□■■□□□□■■■■...
□□□□■■■□□■■■■■...
```
Tap kotak menampilkan tooltip, contoh:
```
September 28, 2026

5 tasks completed
```

**Productivity Summary** (bagian bawah Insights) — statistik compact (bukan card besar):
```
Total Completed
Average / Day
Best Day
Completion Rate
```

### Keputusan Phase 4

- Segmented control **Day / Week / Month / Year**, default **Week**. Pilihan bertahan saat pindah tab, kembali ke default saat app dibuka ulang. Hanya periode berjalan — tidak ada tombol ke hari/minggu/bulan/tahun sebelumnya.
- **Day** — angka besar jumlah task selesai hari ini ("8 tasks", "1 task"), lalu 24 bar per jam (00–23, label di 00 / 06 / 12 / 18); jam setelah sekarang ditampilkan redup.
- **Week** — 7 bar horizontal Mon–Sun untuk minggu ini, masing-masing dengan jumlahnya; label hari ini tebal; hari yang belum datang = bar kosong. Di bawahnya: "N completed this week".
- **Month** — tiga angka compact:
  - Total Completed bulan ini.
  - Average / Day = total ÷ jumlah hari bulan ini sampai hari ini, 1 desimal.
  - Best Day = jumlah tertinggi dalam sehari bulan ini beserta tanggalnya ("5 · Sep 14"; kalau seri, tanggal terbaru); "—" kalau belum ada.

  Lalu kalender bulan: kolom Senin–Minggu, angka tanggal di dalam kotak yang diwarnai sesuai intensity. Tap tanggal → baris keterangan yang sama seperti grid.
- **Year** — grid kontribusi penuh tahun berjalan: baris Senin–Minggu, ±53 kolom minggu, label bulan di atas. Di HP grid di-scroll ke samping dan saat dibuka langsung menampilkan minggu berjalan. Hari setelah hari ini kosong. Tap kotak → "September 28, 2026 · 5 tasks completed". Dengan legenda "Less ▢▢▢▢▢ More".
- **Productivity Summary** — sama untuk semua periode, dihitung **sepanjang waktu**, grid 2×2 compact:
  - **Total Completed** — semua task yang selesai.
  - **Average / Day** — total ÷ jumlah hari dari completion pertama sampai hari ini, 1 desimal.
  - **Best Day** — jumlah tertinggi dalam sehari beserta tanggalnya (kalau seri, tanggal terbaru); "—" kalau belum ada.
  - **Completion Rate** — task selesai ÷ semua task saat ini, persen dibulatkan ("78%", keterangan "of all tasks"); "—" kalau belum ada task.
- Aksesibilitas: setiap kotak grid adalah tombol berlabel ("September 28, 2026, 5 tasks completed"); setiap grid punya ringkasan satu baris (mis. "2026: 312 tasks completed on 140 days"); setiap bar berlabel ("Wednesday, 3 tasks completed").

## 7.3 Streaks

Fitur baru (diadopsi dari mockup): melacak hari beruntun (consecutive days) user menyelesaikan minimal 1 task.

- **Current Streak** — jumlah hari beruntun hingga hari ini.
- **Longest Streak** — rekor streak terpanjang sepanjang riwayat data.
- Streak **putus** jika ada satu hari kalender tanpa task completed sama sekali.
- Dihitung murni dari field `completedAt` yang sudah ada di setiap task — tidak perlu field data baru. Logic di `utils/streakHelpers.ts`, fungsi murni terpisah dari `contributionHelpers.ts`.
- Tampilan: angka besar Current Streak + Longest Streak, plus indikator visual ringan (mis. strip hari terakhir yang menyala terang/redup) — bukan ilustrasi besar atau gamifikasi berlebihan (tetap sesuai §17 anti AI-slop).

### Keputusan Phase 4

- Hari dengan minimal 1 task selesai (tanggal lokal) = hari streak; beberapa task di hari yang sama tetap dihitung 1 hari.
- **Current Streak** dihitung mundur dari hari ini. Kalau hari ini belum ada task selesai, dihitung mundur dari **kemarin** (hari ini belum berakhir, jadi streak belum putus). Kalau kemarin juga kosong → 0.
- **Longest Streak** = rangkaian hari beruntun terpanjang sepanjang riwayat, ditampilkan dengan rentang tanggalnya ("Sep 3 – Sep 14"). Kalau ada beberapa yang sama panjang, pakai yang terbaru. Bisa sama dengan streak saat ini.
- Tampilan:
  - Angka besar Current Streak dengan "days" / "day"; Longest Streak di sebelahnya dengan rentang tanggal.
  - Strip 14 hari terakhir: kotak terang = ada task selesai, redup = tidak ada; hari ini diberi outline.
  - Satu kalimat di bawahnya:
    - Hari ini sudah ada task selesai → "You've completed a task today. Keep it going!"
    - Streak lebih dari 0 tapi hari ini belum → "Complete a task today to keep your 5-day streak."
    - Streak 0 → "Complete a task to start a streak."

---

*(§8–§10 versi lama sudah digabung ke dalam §7 di atas — nomor lanjut ke §11 secara sengaja, bukan bagian yang hilang.)*

# 11. Dashboard (Today)

Today merupakan tab/halaman utama aplikasi (dibuka pertama kali saat app dijalankan).

Struktur:

```
Greeting

Today summary

Task list

Upcoming deadlines
```

Contoh:

```
Good morning.

Sunday, 28 September

8 tasks today
3 completed
```

Kemudian:

```
TODAY

○ Design dashboard
  Coding · High · 10:00

○ Study Python
  Learning · Medium · 14:00

✓ Fix login bug
  Coding
```

### Keputusan Phase 3a

- Daftar **Today** diurutkan dengan urutan default (deadline terdekat dulu, task selesai di bawah; lihat §6).
- Di bawah daftar Today ada blok **Upcoming**:
  - Isinya maksimal 5 task yang **belum selesai** dengan deadline **setelah hari ini**, deadline terdekat dulu.
  - Dikelompokkan per hari dengan label: "Tomorrow" untuk besok, selain itu "Thu, 2 Oct".
  - Tiap baris: jam (kalau ada) · titik warna project · judul task. Tap membuka task tersebut.
  - Kalau tidak ada task seperti itu, blok ini tidak ditampilkan.

```
UPCOMING

Tomorrow
09:00  ● Revise database schema
11:00  ● Bimbingan skripsi

Thu, 2 Oct
       ● Design mobile app
```

### Keputusan Phase 6 (visual refresh)

- Di atas judul: logo + nama **Taskra** (di HP; di tablet pindah ke atas sidebar).
- Ringkasan berupa tiga kartu berikon: **tasks today** (jatuh tempo hari ini), **completed** (dari task hari ini), **overdue** (task belum selesai yang sudah lewat tenggat, termasuk task hari ini yang jamnya lewat).
- Di atas daftar ada tab **All (N) / To Do (N) / Completed (N)** menggantikan label "TODAY". Default All; bertahan saat pindah tab, kembali ke All saat app dibuka ulang. Tab tidak tampil kalau daftar Today kosong.
- Pesan kosong: To Do → "All done for today." / "Finished tasks due today are under Completed."; Completed → "Nothing completed yet today." / "Tasks due today show up here once you finish them." (Task overdue dari hari sebelumnya yang diselesaikan keluar dari daftar Today, jadi pesannya hanya menjanjikan task yang jatuh tempo hari ini.)
- Blok Upcoming disembunyikan di tab Completed.
- Judul, kartu, dan tab ikut ter-scroll bersama daftar.
- Rincian: `docs/superpowers/specs/2026-10-15-visual-refresh-design.md`.

---

# 12. Tablet Sidebar Navigation

Pada layar **tablet (lebar ≥768dp)**, navigasi berubah dari bottom tabs menjadi sidebar permanen di kiri:

```
Logo

Today
Tasks
Stats
Settings

PROJECTS

Personal
Coding
Kuliah
Kerja

+ Quick Add
```

Karena tablet punya cukup ruang, daftar Projects tampil langsung di sidebar (tidak perlu dilipat ke dalam Tasks seperti di HP). Tombol Quick Add menjadi tombol biasa di sidebar, bukan tombol tengah tab bar.

Tab **Tasks** pada mode tablet dirender sebagai **two-pane**: list task di kiri, panel detail/edit task di kanan (bukan bottom sheet).

### Keputusan Phase 3b

- Di bawah menu Today / Tasks / Stats / Settings ada judul **PROJECTS** dan daftar project: icon berwarna, nama, dan jumlah task yang **belum selesai** di kanan.
- Tap project → membuka tab **Tasks** yang hanya menampilkan task project itu: search, status, dan filter chip lain dikosongkan, urutan (sort) tetap. Chip Project lalu terbaca nama project tersebut dan bisa diubah dari situ.
- Tap project yang sama lagi (setelah filter diubah) menerapkannya lagi.
- Baris project tidak diberi tanda "terpilih"; yang tetap disorot adalah menu Tasks.
- Menambah/mengedit project tetap lewat Settings (tidak ada tombol tambah project di sidebar).
- Two-pane Tasks tetap di Phase 5.

### Keputusan Phase 5 (two-pane Tasks)

- Two-pane dipakai saat **lebar jendela ≥ 1000pt** (tablet landscape, tablet besar). Di bawah itu (iPad portrait, split-view) Tasks tetap satu kolom dan editor terbuka sebagai modal seperti di HP. Rotasi/ubah ukuran jendela langsung berpindah mode.
- **Kiri**: isi tab Tasks yang sekarang (search, status, chip, list), lebar ±380pt. **Kanan**: editor task — komponen yang sama dengan modal di HP — mengisi sisa lebar, dipisah garis tipis.
- Tap baris → baris terpilih (disorot, dibacakan "selected") dan editornya tampil di kanan. Checkbox tetap hanya mencentang.
- Header panel kanan: "Edit Task" + tombol × untuk menutup (seleksi hilang).
- Save → panel tetap terbuka dengan nilai yang tersimpan + toast "Task updated". Delete (dengan konfirmasi) → panel kembali kosong + toast "Task deleted".
- Pindah ke task lain atau menutup panel membuang perubahan yang belum disimpan (sama seperti menutup editor di HP).
- Task terpilih yang tersembunyi karena filter tetap terbuka sampai ditutup.
- Belum ada yang dipilih → panel kanan: "Select a task to see its details." (kosong kalau belum ada task sama sekali).
- Membuka task dari tempat lain di tablet two-pane (list Today, blok Upcoming) → pindah ke tab Tasks dengan task itu terbuka di panel kanan; filter Tasks tetap.
- Quick Add dan editor project tetap modal. Stats dan Settings tetap satu kolom di tengah.
- Lebar turun di bawah 1000pt saat task terbuka → panel hilang (perubahan yang belum disimpan hilang); lebar naik lagi → task yang sama tampil lagi.

### Keputusan Phase 6 (visual refresh)

- Logo + nama **Taskra** di atas sidebar, di atas tombol "Add task".

---

# 13. Mobile Navigation (Phone)

Pada layar **HP (lebar <768dp)**, gunakan bottom navigation, bukan sidebar.

```
Today
Tasks
+
Stats
Settings
```

Tombol tengah:

```
+
```

untuk membuka Quick Add (bottom sheet), bukan navigasi ke tab baru.

Karena hanya ada 5 slot, **Upcoming** dan **Projects** tidak berdiri sendiri sebagai tab — keduanya diakses sebagai filter/segmented control dan chip project di dalam tab **Tasks**. Kelola project (tambah/edit/warna) dilakukan dari tab **Settings**.

---

# 14. Quick Add Task

User harus dapat membuat task dengan cepat tanpa membuka form kompleks.

Contoh:

```
+ Add task
```

Ketika diklik/tap:

```
What needs to be done?

Task title...
```

Kemudian optional controls:

```
Date
Priority
Project
```

Advanced details dapat dibuka jika diperlukan.

---

# 15. Interaction Design

Semua interaction harus terasa smooth (pakai Animated API / Reanimated).

Gunakan transition sekitar:

```
150ms - 250ms
```

Contoh animation:

- press feedback pada button
- checkbox complete
- modal/bottom sheet opening
- dropdown
- sidebar collapse (tablet)
- task appearing
- task removed

Jangan menggunakan animasi:

- bouncing
- floating
- excessive scaling
- flashy entrance animation

Gunakan motion yang subtle.

### Keputusan Phase 5

Semua animasi 150–250ms, pakai Reanimated (sudah terpasang), dan otomatis mati kalau Reduce Motion di sistem aktif:

- **Press feedback** — semua tombol/baris sedikit memudar (opacity 0.7) selama ditekan.
- **Checkbox** — tanda centang muncul dengan fade 150ms.
- **Bottom sheet** — isi sheet naik dari bawah (±220ms), latar belakang memudar.
- **Toast** — muncul dengan fade + geser naik sedikit (200ms), hilang dengan fade (150ms).
- **Task muncul/hilang** — task yang baru ditambahkan memudar masuk (200ms), task yang dihapus/tersaring memudar keluar (150ms), baris lain bergeser halus. Tidak ada animasi saat list pertama kali tampil atau saat di-scroll.
- **Panel editor tablet** — ganti task memakai crossfade 150ms.
- **Skeleton** — denyut opacity pelan; diam kalau Reduce Motion aktif.
- Tidak ada bounce, scale besar, atau animasi masuk yang mencolok. Sidebar tidak bisa di-collapse (keputusan user), jadi tidak ada animasi sidebar.

---

# 16. Visual Design Requirements

Ini merupakan bagian yang sangat penting.

Desain harus:

- Minimal.
- Clean.
- Professional.
- Calm.
- Modern.
- Dense tetapi tetap readable.
- Memiliki whitespace yang baik.

Prioritaskan typography dan spacing daripada dekorasi.

---

# 17. Anti AI-Slop Design Rules

HINDARI desain seperti:

```
Huge gradient hero
Glassmorphism everywhere
Purple-blue gradient
Neon glow
Floating blobs
Random decorative circles
Excessive rounded cards
Every section inside cards
Huge shadows
Huge border radius
3D illustration
AI generated motivational text
```

Jangan membuat dashboard seperti:

```
Welcome back 👋

Your productivity journey starts today ✨

Stay productive 🚀
```

Gunakan bahasa sederhana.

Contoh:

```
Good morning.

You have 6 tasks today.
```

---

# 18. Card Design

Jangan membungkus semuanya dalam card.

Gunakan:

```
border
divider
spacing
background hierarchy
```

sebagai struktur utama.

Recommended border radius:

```
8px - 12px
```

Jangan menggunakan:

```
20px+
```

pada semua komponen.

Shadow harus sangat subtle.

---

# 19. Typography

Gunakan font modern seperti:

```
Inter
Geist
DM Sans
```

Prioritaskan:

```
font weight 400
font weight 500
font weight 600
```

Hindari bold berlebihan.

Hierarchy:

```
Page Title
Section Title
Task Title
Metadata
Secondary Text
```

### Keputusan Phase 5

- Font: **Inter** (400 / 500 / 600), dimuat saat app mulai; konten ditahan sampai font siap. Kalau font gagal dimuat, app memakai font sistem (tidak macet).
- Skala ukuran memakai **1rem = 16px** (bukan 14px): teks 16 / 14 / 12px, dan semua `h-11` / `min-h-11` benar-benar 44pt. Setiap layar dicek ulang untuk tata letak yang berasumsi ukuran lama.
- Ketebalan hanya 400 (normal), 500 (medium), 600 (semibold). Di Android, ketebalan diambil dari file font Inter yang sesuai — bukan bold tiruan.

### Keputusan Phase 6 (visual refresh)

- Inter **700** ditambahkan, **hanya** untuk judul halaman (30px, letter-spacing −0.6), angka besar (−0.5), dan wordmark "Taskra" (18px, −0.3).
- Judul section/kartu: 16px semibold, huruf biasa (tidak KAPITAL). Judul task: medium. Metadata: 13px.

---

# 20. Color System

Gunakan neutral color sebagai warna utama.

Contoh light mode:

```
Background:
#FAFAFA / #FFFFFF

Surface:
#FFFFFF

Border:
#E5E7EB

Primary text:
#18181B

Secondary text:
#71717A
```

Gunakan hanya satu accent color utama.

Accent digunakan untuk:

- active navigation
- checkbox
- button primary
- selected state
- contribution graph

Jangan menggunakan terlalu banyak warna di luar accent + indikator project/priority.

### Referensi warna dari mockup

Accent utama: **biru** (mis. `#2563EB` / `#3B82F6` — disesuaikan saat implementasi untuk kontras AA).

Warna indikator default project (dot/badge, §3.7):

```
Personal → hijau
Coding   → biru
Kuliah   → ungu
Kerja    → oranye
```

Warna indikator priority (dot, §3.6):

```
Low     → hijau
Medium  → kuning
High    → merah muda / rose
Urgent  → merah
```

Warna-warna ini hanya dipakai sebagai accent kecil (dot, badge, bar chart, left indicator) — bukan mewarnai seluruh card task, konsisten dengan §3.6.

### Keputusan Phase 6 (visual refresh)

- Latar terang `#F7F8FA`. Token baru (terang / gelap): `muted` #F1F3F6 / #1F1F23, `accent-soft` #E0EAFF / #1C3360 dengan teks `#1D4ED8` / `#93C5FD`, `success-soft` #E8F7EE / #12261A (ikon #15803D / #4ADE80), `danger-soft` #FDECEC / #2A1515 (ikon #DC2626 / #F87171).
- Pilihan aktif (segmented control, chip, priority, sidebar, task terpilih) memakai latar biru muda + teks biru, bukan blok biru penuh.
- Tombol utama `#2563EB` di kedua mode.

---

# 21. Dark Mode

Sediakan dark mode.

Dark mode tidak boleh menggunakan:

```
pure black #000000
```

Gunakan dark gray.

Contoh:

```
Background
#0F0F10

Surface
#171719

Border
#27272A
```

Pastikan contrast tetap nyaman.

Ikuti system theme (`useColorScheme()`) secara default, dengan opsi override manual di Settings (disimpan di AsyncStorage).

### Keputusan Phase 3b

- Settings punya bagian **Appearance** dengan pilihan **Light / Dark / System** (segmented control yang sama dengan tab status di Tasks). Default: System.
- Pilihan langsung berlaku dan tersimpan; setelah app dibuka ulang tetap sama.

---

# 22. Responsive Design

Aplikasi harus adaptif pada dua kelas ukuran layar:

```
Phone   (<768dp)
Tablet  (>=768dp)
```

Breakpoint dideteksi secara reaktif via `useWindowDimensions()` (mengikuti rotasi layar & split-view), bukan hanya `Platform.isPad`.

Phone:

```
Bottom Navigation
Modal/bottom sheet untuk create & edit task
```

Tablet:

```
Sidebar permanen
Two-pane layout untuk Tasks (list + detail/edit side panel)
```

Task list harus tetap nyaman dibaca pada kedua ukuran layar, termasuk saat tablet dalam split-view/multitasking.

### Keputusan Phase 5

- Sidebar tetap muncul di lebar ≥ 768pt; two-pane Tasks baru muncul di lebar ≥ 1000pt (lihat §12).
- Grid 16 minggu di Overview mengecilkan kotaknya (10–14pt) supaya muat di kartu pada layar kecil (termasuk HP 320pt dan Android dengan Display size besar).
- Grid Year: label M / W / F tetap di tempat sementara minggu-minggunya di-scroll.

---

# 23. Suggested Pages (Expo Router)

Struktur routes berbasis file (Expo Router):

```
app/
  (tabs)/
    index.tsx        → Today (dashboard)
    tasks.tsx         → Tasks (All/Upcoming/Overdue via filter, project via chip/sidebar)
    stats.tsx         → Productivity
    settings.tsx      → Settings (dark mode, kelola project)
  task/
    [id].tsx          → Edit task (modal presentation di HP, side panel di tablet)
  quick-add.tsx        → Quick Add (modal presentation)
```

Project tidak punya route halaman penuh terpisah (`/project/:id`) — di HP diakses sebagai filter di dalam Tasks, di tablet diakses langsung dari sidebar yang menerapkan filter yang sama pada Tasks.

### Keputusan Phase 3b

Route tambahan, hanya untuk **mengedit** project (bukan halaman daftar task project):

```
app/
  project/
    new.tsx           → Buat project (modal presentation, seperti Quick Add)
    [id].tsx          → Edit / hapus project (modal presentation)
```

**Halaman Settings** (satu halaman yang bisa di-scroll):

1. **Appearance** — Light / Dark / System (§21).
2. **Projects** — satu baris per project: icon berwarna, nama, dan "N tasks" (jumlah task yang belum selesai). Tap baris → editor project. Di bawah daftar ada tombol **New project**.

Selama project belum selesai dimuat, daftar kosong; kalau gagal dimuat, tampil pesan error yang sama dengan task.

**Editor project** (dipakai `new` dan `[id]`):

- **Name** — langsung fokus saat dibuka; error tampil di bawah field seperti judul task.
- **Icon** — grid icon (berwarna sesuai warna yang dipilih); yang terpilih diberi outline.
- **Color** — grid 10 warna; yang terpilih diberi tanda centang.
- Pratinjau kecil: "<icon> <nama>" seperti tampilannya di task.
- Tombol **Save** (pada project yang ada: nonaktif selama belum ada perubahan). Tap Save berkali-kali tidak membuat project ganda.
- Pada project yang ada: **Delete project** di bagian bawah (lihat §3.7).
- Menutup editor tanpa Save membuang perubahan tanpa peringatan (sama seperti editor task).
- Membuka editor untuk project yang sudah dihapus menampilkan "Project not found".
- Aksesibilitas: pilihan icon dan warna berperilaku seperti radio button dengan label (mis. "Briefcase", "Orange, selected"); semua target sentuh ≥44pt.

---

# 24. Suggested Component Architecture

Contoh:

```
src/

components/
    layout/
        AppShell.tsx           (pilih PhoneTabLayout / TabletSidebarLayout berdasarkan breakpoint)
        PhoneTabBar.tsx
        TabletSidebar.tsx
        Header.tsx

    tasks/
        TaskItem.tsx
        TaskList.tsx
        TaskForm.tsx
        TaskModal.tsx           (bottom sheet di HP)
        TaskDetailPanel.tsx     (side panel di tablet)
        TaskFilters.tsx
        TaskSearchBar.tsx

    productivity/
        ProductivityTabs.tsx    (Overview / Insights / Streaks)
        OverviewTab.tsx
        InsightsTab.tsx
        StreaksTab.tsx
        ContributionGraph.tsx
        ContributionCell.tsx
        ProductivitySummary.tsx
        ProductivityTooltip.tsx
        TasksByProjectBar.tsx
        StreakCounter.tsx

    projects/
        ProjectItem.tsx
        ProjectList.tsx

    ui/
        Button.tsx
        Modal.tsx
        Dropdown.tsx
        Checkbox.tsx
        Badge.tsx
        Toast.tsx
        ConfirmDialog.tsx

context/
    TasksContext.tsx    (useReducer: LOAD/ADD/UPDATE/DELETE/TOGGLE_COMPLETE)
    ProjectsContext.tsx
    ToastContext.tsx

hooks/
    useTasks.ts
    useProjects.ts
    useContributionData.ts
    useBreakpoint.ts

storage/
    taskStorage.ts       (wrapper AsyncStorage — titik ganti ke REST API nanti)
    projectStorage.ts

utils/
    dateHelpers.ts
    contributionHelpers.ts
    streakHelpers.ts
    priorityHelpers.ts

theme/
    colors.ts             (light/dark token, dipakai NativeWind config)

types/
    task.ts
    project.ts

data/
    seedData.ts           (default project: Personal, Coding, Kuliah, Kerja)

app/                       (Expo Router routes, lihat §23)
```

Jangan membuat satu file React besar berisi seluruh aplikasi.

Pisahkan berdasarkan responsibility.

---

# 25. Task Data Structure

Gunakan data structure (TypeScript) seperti:

```ts
type Priority = "low" | "medium" | "high" | "urgent";

interface Task {
    id: string;
    title: string;
    description?: string;
    completed: boolean;
    priority: Priority;
    dueDate?: string;        // "2026-09-30"
    dueTime?: string;        // "20:00"
    projectId: string;
    createdAt: string;       // ISO datetime
    completedAt: string | null;
}

interface Project {
    id: string;
    name: string;
    icon: string;             // nama icon lucide-react-native
    color: string;
}
```

Field:

```
completedAt
```

sangat penting karena digunakan untuk Productivity Contribution Graph.

Data disimpan di AsyncStorage lewat `storage/taskStorage.ts` & `storage/projectStorage.ts`.

---

# 26. Contribution Data

Contribution graph dihitung menggunakan:

```
completedAt
```

Contoh:

Jika pada:

```
2026-09-28
```

terdapat:

```
5 tasks
```

yang memiliki completedAt pada tanggal tersebut, maka contribution value:

```
5
```

Data dapat di-transform menjadi:

```ts
interface ContributionDay {
    date: string;      // "2026-09-28"
    completed: number;
}
```

Perhitungan ini dilakukan oleh fungsi murni di `utils/contributionHelpers.ts`, dikonsumsi lewat hook `useContributionData()`.

Data `completedAt` yang sama juga menjadi basis perhitungan **Streaks** (§7.3), lewat fungsi terpisah di `utils/streakHelpers.ts` yang menelusuri tanggal-tanggal dengan minimal 1 task completed secara berurutan.

### Keputusan Phase 4

- `completedAt` disimpan sebagai waktu UTC (ISO). `date` pada `ContributionDay` adalah **tanggal lokal perangkat** dari waktu itu — mis. task selesai 06:00 WIB (23:00 UTC hari sebelumnya) masuk ke tanggal WIB-nya.
- Fungsi murni dibagi tiga file: `utils/contributionHelpers.ts` (hitungan per tanggal, level intensity, susunan grid, bar per jam dan per hari), `utils/statsHelpers.ts` (rentang periode, perbandingan dengan periode sebelumnya, per project, ringkasan bulan dan sepanjang waktu), `utils/streakHelpers.ts` (streak).
- `useContributionData()` menyimpan hitungan per tanggal (dihitung ulang hanya saat task berubah) dan mengikuti jam lewat `useNow()`.

---

# 27. UX Principles

User harus bisa:

```
Create task
→ kurang dari 5 detik

Complete task
→ satu tap

Edit task
→ maksimal dua tap

Filter task
→ maksimal dua tap
```

Jangan membuat terlalu banyak modal atau navigation.

---

# 28. Empty State

Jika belum ada task:

Jangan menggunakan ilustrasi besar.

Cukup gunakan:

```
No tasks yet.

Create your first task to get started.

[ Add Task ]
```

### Keputusan Phase 5

Empty state yang ada sudah sesuai pola ini ("No tasks yet.", "No tasks match.", "Nothing due today.", pesan Stats). Tambahan: panel kanan tablet two-pane — "Select a task to see its details." (§12).

---

# 29. Loading State

Gunakan skeleton sederhana (custom component) saat membaca data dari AsyncStorage pertama kali.

Jangan menggunakan spinner besar di tengah layar untuk seluruh halaman.

### Keputusan Phase 5

- Skeleton abu-abu sederhana selama data pertama kali dibaca: Today (sapaan + 3 baris task), Tasks (5 baris di bawah search), Stats (grid + kartu), Settings (baris project), editor (garis form).
- Skeleton baru muncul kalau loading lebih dari **150ms**, supaya load cepat biasa tidak berkedip.
- Layar menunggu **task dan project** sama-sama selesai dimuat. Jumlah task di Settings/sidebar baru tampil setelah task dimuat (tidak ada "0 tasks" sementara).
- Kalau loading gagal, tetap pesan error inline yang sudah ada.

---

# 30. Error State

Gunakan inline notification/toast (komponen custom).

Contoh:

```
Unable to create task.

Try again.
```

### Keputusan Phase 5

- Kalau penyimpanan ke AsyncStorage gagal, muncul **toast error yang tidak hilang sendiri**: "Couldn't save your tasks." (atau "Couldn't save your projects.") dengan tombol **Try again** yang menyimpan ulang daftar saat ini. Toast hilang setelah penyimpanan berikutnya berhasil.
- Perubahan tetap terlihat di layar selama itu — tidak ada yang hilang di depan mata user.

---

# 31. Toast Notification

Gunakan toast kecil untuk:

```
Task created
Task updated
Task deleted
Task completed
```

Toast tidak boleh terlalu besar.

Auto dismiss sekitar:

```
2-3 detik
```

### Keputusan Phase 5

- Pesan: "Task created", "Task updated", "Task deleted", "Task completed" (mencentang saja; menghapus centang tidak memunculkan toast). Untuk project: "Project created", "Project updated", "Project deleted".
- Tanpa tombol Undo (keputusan user) — hapus tetap memakai dialog konfirmasi.
- Kartu kecil satu baris dengan icon centang, di tengah bawah: di atas tab bar (HP) atau di bawah area konten (tablet). Warna surface + border, bukan warna mencolok.
- Satu toast sekaligus (yang baru menggantikan yang lama), hilang setelah ±2,5 detik atau saat di-tap, tidak menghalangi tap di tempat lain.
- Dibacakan oleh screen reader di iOS dan Android.

---

# 32. Accessibility

Pastikan:

- Semua button/pressable memiliki `accessibilityLabel` dan `accessibilityRole` yang sesuai.
- Aplikasi dapat digunakan dengan screen reader (VoiceOver di iOS, TalkBack di Android).
- Input memiliki label yang jelas.
- Color contrast cukup (light & dark mode).
- Touch target minimal 44x44pt.
- Checkbox dapat dioperasikan lewat screen reader (state checked/unchecked terbaca).
- Di tablet dengan keyboard eksternal, navigasi dasar via keyboard tetap berfungsi (focus state terlihat).

### Keputusan Phase 5

- Satu komponen **Touchable** menggantikan semua `Pressable`: target minimal 44×44pt, press feedback, garis fokus (accent) saat difokus keyboard, dan `accessibilityRole` + `accessibilityLabel` wajib. Pengecualian yang disengaja: kotak grid kontribusi (data padat) — tetap tombol berlabel.
- Fokus keyboard bersifat best-effort: Android memberi tahu app saat fokus pindah (garis fokus app tampil); iPad dengan Full Keyboard Access menggambar ring fokus sistemnya sendiri.
- Kontras: level 1 grid dibuat jelas berbeda dari kosong; tanggal yang belum datang di kalender bulan memakai abu-abu yang terbaca (bukan dipudarkan); tanda centang di pemilih warna jadi gelap di atas warna terang.
- Judul layar dan judul modal ditandai sebagai header. Label M/W/F dan nama bulan di grid disembunyikan dari screen reader (tiap kotak sudah menyebut tanggalnya).
- Dua tombol "Clear filters" dibedakan: yang di baris chip → "Clear priority, project and deadline filters".
- Task yang selesai di hari lain terbaca "Completed · Sep 28" (bukan hanya jam).
- Tombol Return di field judul task / nama project langsung menyimpan.

---

# 33. Development Priority

Implementasikan secara bertahap.

## Phase 1

Bangun layout aplikasi:

```
Expo Router setup
AppShell (PhoneTabLayout / TabletSidebarLayout) + breakpoint detection
Theme dasar (light/dark token, NativeWind config)
```

## Phase 2

Implementasikan:

```
Create Task
Edit Task
Delete Task
Complete Task
AsyncStorage persistence (storage/taskStorage.ts)
TasksContext + useReducer
```

## Phase 3

Dibagi dua bagian.

**Phase 3a** — mencari dan mengatur task:

```
Search (§4)
Filter: status, priority, project, deadline termasuk Upcoming (§5)
Sorting (§6)
Blok "Upcoming" di Today (§11)
Bottom sheet bersama untuk chip filter dan pemilih project
```

**Phase 3b** — project buatan sendiri:

```
Tambah/edit/hapus project (nama, icon, warna) di Settings (§3.7, §23)
Menampilkan icon project
Daftar project di sidebar tablet (§12)
Pilihan tema Light/Dark/System di Settings (§21)
```

## Phase 4

Implementasikan:

```
Productivity tab: Overview / Insights / Streaks
GitHub-style Contribution Graph (custom grid + tap tooltip)
Daily / Weekly / Monthly / Yearly statistics (Insights)
Tasks by Project breakdown (Overview)
Streaks: current & longest streak (utils/streakHelpers.ts)
```

## Phase 5

Polish:

```
Animation (Animated API / Reanimated)
Dark Mode
Responsive phone/tablet (two-pane Tasks di tablet)
Accessibility
Empty State
Loading State
Toast
Font Inter + skala 1rem = 16px (§19)
Error toast penyimpanan (§30)
Sapu bersih sisa temuan (§34)
```

---

# 34. Final Quality Requirement

Sebelum menganggap aplikasi selesai:

Periksa:

- responsive behavior (phone & tablet, termasuk rotasi & split-view)
- component consistency
- spacing
- typography
- accessibility
- unnecessary cards
- unnecessary gradients
- excessive border radius
- unnecessary animation
- duplicate components
- dead code
- React/Metro warnings
- console errors

Pastikan tidak ada:

```
console error
layout overflow
broken responsive layout (phone atau tablet)
unused imports
duplicate code
```

### Keputusan Phase 5 (sapu bersih)

Sisa temuan kecil dari phase-phase sebelumnya yang diselesaikan di Phase 5:

- Task yang menunjuk ke project yang sudah tidak ada (sisa penyimpanan gagal saat hapus project) dipindahkan ke project pertama saat app dibuka — kecuali kalau daftar project baru saja dipulihkan dari data rusak (task dibiarkan supaya tidak kehilangan kaitannya).
- Completion Rate mengabaikan task selesai yang tidak punya waktu selesai, sama seperti angka lain (§7).
- Date picker memakai API baru (`onValueChange` / `onDismiss`, tanpa peringatan deprecated), dan picker jam tertutup saat tanggal dihapus.
- Tap dua kali cepat pada baris task / project tidak membuka dua editor.
- Kode mati dihapus (`isFiltering`), tipe icon dipindah ke `src/types`, data sidebar tidak dihitung ulang tiap render, chip aktif punya warna dark mode, pemilih icon menandai Folder untuk icon yang tidak dikenal.
- Zona waktu test di-pin (Asia/Jakarta) supaya test "lewat tengah malam" selalu menguji batas UTC.
- Pemeriksaan akhir: tidak ada console error/warning di test, `expo export` bersih, tidak ada import yang tidak dipakai.

### Catatan implementasi Phase 5 (2026-10-01)

Keputusan kecil yang diambil saat Phase 5 dibangun dan direview — melengkapi keputusan di atas:

- Tap dua kali cepat juga tidak membuka Quick Add atau editor project dua kali (jeda 600ms).
- Pane kanan Tasks hanya menampilkan "Select a task to see its details." kalau memang ada task; kalau belum ada task sama sekali, daftar kiri sudah menampilkan "No tasks yet.".
- Layar yang menunggu task dan project sekaligus juga menampilkan pesan gagal memuat kalau salah satunya gagal dimuat (supaya skeleton tidak tampil selamanya).
- Toast di tablet berada di tengah area konten (di sebelah sidebar), bukan di tengah layar penuh.
- Error penyimpanan yang menetap ("Couldn't save your tasks.") tidak hilang kalau tertimpa toast biasa: setelah toast biasa selesai, error muncul lagi sampai penyimpanan berhasil.
- Baris task hanya fade-in kalau task-nya dibuat setelah daftar tampil — berganti filter atau scroll tidak memicu animasi masuk.
- Di layar sempit (320pt) atau dengan ukuran teks sistem besar: label segmented control, prioritas dan tab mengecil agar tetap satu baris, tombol dialog boleh turun ke baris baru, dan label kecil grid aktivitas tidak ikut membesar.
- Form task dan project menghitung jarak keyboard dari posisi form yang sebenarnya di layar (termasuk di pane tablet dan di sheet modal iOS), supaya tombol Save tidak tertutup keyboard.

---

# FINAL DESIGN DIRECTION

Bayangkan aplikasi ini sebagai:

```
Linear
+
Todoist
+
GitHub Contribution Graph
```

tetapi tetap memiliki identitas visual sendiri, dan berjalan sebagai aplikasi native di HP & tablet.

Target visual:

```
Minimal
Focused
Smooth
Fast
Professional
Intentional
```

Bukan:

```
"Modern SaaS AI Dashboard Template"
```

Setiap elemen harus memiliki fungsi.

Jika sebuah dekorasi tidak membantu usability, hilangkan.

Bangun aplikasi seolah-olah ini merupakan produk nyata yang akan digunakan setiap hari, bukan sekadar project demo atau showcase UI.
