# Taskra — Visual Refresh (Phase 6) Design

Tanggal: 2026-10-15
Status: menunggu review

## 1. Latar belakang

Setelah aplikasi dicoba di HP lewat Expo Go, kesannya "bagus, tapi masih agak jadul dan kaku dari sisi font dan beberapa desain komponen". Dibandingkan dengan mockup awal (`mockup/*.png`), perbedaan terbesar ada di:

- judul halaman kecil (24px semibold) dan jarak huruf Inter yang renggang di ukuran besar;
- ketebalan font maksimal 600, jadi judul tidak pernah tegas;
- pilihan aktif berupa blok biru penuh + teks putih (segmented control);
- chip filter yang tampak seperti kolom formulir;
- kartu statistik polos tanpa ikon;
- label section KAPITAL kecil abu-abu.

## 2. Keputusan yang sudah disetujui

| Pertanyaan | Jawaban |
|---|---|
| Arah desain | Kembali ke mockup awal |
| Font | Tetap Inter, tambah Inter Bold (700) untuk judul halaman & angka besar |
| Elemen mockup yang ikut dibawa | Header nama + logo, kartu ringkasan di Today, tab All / To Do / Completed di Today |
| Nama aplikasi | **Taskra** |
| Pendekatan | Fondasi (token) → komponen bersama → elemen baru, bertahap |

## 3. Ruang lingkup

**Termasuk:** token warna & tipografi, gaya komponen bersama, header Taskra (HP + sidebar tablet), kartu ringkasan Today, tab filter Today, pembaruan `prd.md`.

**Tidak termasuk:** ikon aplikasi & splash screen, lonceng notifikasi, ikon ≡ di samping tab Today pada mockup, perubahan susunan Tasks / Stats / Settings, perubahan warna dasar mode gelap, animasi baru, layout two-pane tablet.

Aturan yang tetap berlaku: PRD §16–§18 (anti AI-slop: tanpa gradien, glow, shadow tebal; radius 8–12px), area sentuh ≥ 44pt, label pembaca layar, teks besar & layar 320pt, satu `Text` dan satu `Touchable` untuk seluruh app (`codebaseRules.test.ts`).

## 4. Fondasi

### 4.1 Tipografi (Inter)

Inter Bold (`Inter_700Bold`) didaftarkan di `AppFontsGate` dan dipetakan dari kelas `font-bold` oleh `weightFromClassName` (`src/theme/fonts.ts`), sama seperti `font-medium` / `font-semibold` sekarang — Android tetap memakai file font asli, bukan bold tiruan. Kalau font gagal dimuat, fallback sistem memakai `fontWeight: "700"`.

`font-bold` **hanya** untuk judul halaman, angka besar, dan wordmark "Taskra".

| Peran | Kelas / nilai | Dipakai di |
|---|---|---|
| Judul halaman | 30px (`text-3xl`), bold, letter-spacing −0.6 | "Good afternoon.", "Tasks", "Productivity", "Settings" |
| Angka besar | bold, letter-spacing −0.5, ukuran tetap seperti sekarang | StatCard, kartu ringkasan Today, Streaks, SummaryGrid, total di Insights |
| Wordmark | 18px (`text-lg`), bold, letter-spacing −0.3 | Header Taskra |
| Judul section / kartu | 16px (`text-base`), semibold, warna primer, **huruf biasa** (bukan KAPITAL) | "Today", "Upcoming", "Appearance", "Projects", judul di Sheet, judul kartu Stats |
| Judul task | 16px, **medium** (task selesai: regular, abu-abu, coret — seperti sekarang) | `TaskItem` |
| Metadata | **13px** (`text-[13px]`) | `Badge`, teks tenggat / "Completed · …" di `TaskItem`, label kartu ringkasan |
| Label form | 14px medium (tetap) | `TaskForm`, `DateTimeField` |
| Tanggal di bawah judul | 16px regular abu-abu (tetap) | Today |

Teks konten tidak berubah: label section sekarang sudah ditulis "Today", "Projects", dst. — yang dihapus hanya kelas `uppercase` / `tracking-wide`.

### 4.2 Warna

Token baru ditambahkan di `tailwind.config.js` (kelas NativeWind dengan pasangan `dark:`) dan di `src/theme/colors.ts` (untuk warna yang dipakai di JS, misalnya ikon lucide).

| Token | Terang | Gelap | Untuk |
|---|---|---|---|
| `bg` (diubah) | `#F7F8FA` (dari `#FAFAFA`) | `#0F0F10` (tetap) | latar halaman |
| `muted` (baru) | `#F1F3F6` | `#1F1F23` | wadah segmented control |
| `text-on-muted` (baru) | `#52525B` | `#A1A1AA` | teks pilihan tidak aktif di segmented control |
| `accent-soft` (baru) | `#E0EAFF` | `#1C3360` | latar pilihan aktif (segmented, chip, priority, sidebar, task terpilih), lingkaran ikon "tasks today" |
| `accent-soft-fg` (baru) | `#1D4ED8` | `#93C5FD` | teks & ikon di atas `accent-soft` |

`accent-soft` sengaja lebih pekat dari `muted` supaya segmen aktif terlihat sebagai bentuk, bukan hanya teks biru: terang 1.09:1 terhadap `muted` (ditambah beda warna) dan 1.21:1 terhadap putih; gelap 1.32:1 terhadap `muted` dan 1.44:1 terhadap `surface`.
| `success-soft` / `success` (baru) | `#E8F7EE` / `#15803D` | `#12261A` / `#4ADE80` | lingkaran + ikon "completed" |
| `danger-soft` (baru) / `danger` (ada) | `#FDECEC` / `#DC2626` | `#2A1515` / `#F87171` | lingkaran + ikon "overdue" |

Tombol utama tetap `#2563EB` + teks putih di **kedua** mode (seperti `EmptyState` sekarang), karena putih di atas `#3B82F6` hanya 3.68:1.

Semua pemakaian `bg-accent/10` dan `dark:bg-accent-dark/20` (Chip aktif, sidebar aktif, task terpilih) diganti `bg-accent-soft dark:bg-accent-soft-dark`.

### 4.3 Kontras (dihitung, WCAG)

| Pasangan | Rasio | Syarat |
|---|---|---|
| Terang: teks sekunder `#71717A` di `bg` baru `#F7F8FA` | 4.55 | 4.5 ✓ |
| Terang: `accent-soft-fg` di `accent-soft` (teks & ikon) | 5.55 | 4.5 ✓ |
| Terang: `text-on-muted` di `muted` | 6.95 | 4.5 ✓ |
| Terang: ikon success di `success-soft` | 4.53 | 3 ✓ |
| Terang: ikon danger di `danger-soft` | 4.23 | 3 ✓ |
| Gelap: `accent-soft-fg` di `accent-soft` (teks & ikon) | 6.88 | 4.5 ✓ |
| Gelap: `text-on-muted` di `muted` | 6.41 | 4.5 ✓ |
| Gelap: ikon success / danger di lingkarannya | 9.14 / 6.24 | 3 ✓ |
| Putih di tombol `#2563EB` | 5.17 | 4.5 ✓ |

Kombinasi yang ditolak: `#71717A` di `muted` (4.24), `#16A34A` di `success-soft` (2.98), `#2563EB` di `#E0EAFF` (4.28), dan pasangan awal `#EEF4FF` / `#EEF0F4` / `#172341` yang kontrasnya lolos tapi segmen aktifnya nyaris tak terlihat (1.03:1 dan 1.06:1 terhadap `muted`).

### 4.4 Bentuk

- Kartu: radius 12px, border tipis, tanpa shadow (tetap).
- Kolom input & tombol: radius 10px.
- Segmented control: wadah radius 10px, segmen aktif radius 8px.
- Shadow hanya pada tombol + di tab bar HP: sangat tipis (opacity ≤ 0.15, blur ≤ 8).

## 5. Komponen bersama

| Komponen | Perubahan |
|---|---|
| `SegmentedControl` | Wadah `bg-muted`, tanpa border, padding 4px. Segmen aktif `bg-accent-soft` + teks `accent-soft-fg` semibold; tidak aktif: teks `text-on-muted`. Perilaku, `adjustsFontSizeToFit`, role `tablist`/`tab`, dan testID tetap. |
| `Chip` | Tidak aktif: latar `surface`, border, teks **primer** 14px, chevron 14px abu. Aktif: `bg-accent-soft`, tanpa border, teks `accent-soft-fg` medium, tombol × dengan warna yang sama. Area sentuh tetap 44pt. |
| Kolom input (`TaskForm` title & description, `SearchBar`, `Dropdown`, `DateTimeField`) | Latar `surface`, border, radius 10px, tinggi minimum 48px. **Saat fokus** (input teks: Title, Description, Search) border berubah `accent` / `accent-dark`. |
| Pilihan priority (`TaskForm`) | Gaya chip: tidak aktif `surface` + border; aktif `bg-accent-soft` + border `accent` + teks semibold. Titik warna priority tetap. |
| `Button` (baru, `src/components/ui/Button.tsx`) | Varian `primary`: `#2563EB`, teks putih semibold 16px, tinggi 48px, radius 10px, ikon opsional di kiri. Dibangun di atas `Touchable`. Menggantikan tombol inline di `TaskForm` (submit), `EmptyState` (action), `TabletSidebar` (Add task), dan `ProjectForm` (submit) — testID lama dipertahankan lewat prop. |
| `Checkbox` | Kotak 22px, radius 6px, border 1.5px (warna tetap `text-secondary`, lolos 3:1), terisi `#2563EB` + centang putih saat selesai. Area sentuh 44pt tetap. |
| Kartu Stats & daftar Settings | Tetap `surface` + border + radius 12px; judul memakai gaya judul section baru. |
| `PhoneTabBar` | Tombol + 52px (dari 44px) dengan shadow tipis; label tab aktif medium `accent`. `PHONE_TAB_BAR_CLEARANCE` (toast) dicek ulang terhadap tinggi tab bar baru. |

Tidak berubah: perilaku, aksesibilitas, testID yang sudah ada.

## 6. Elemen baru

### 6.1 Header Taskra

- Komponen `BrandMark` (`src/components/layout/BrandMark.tsx`): kotak 28px radius 8px `#2563EB` berisi ikon lucide `Check` putih (18px, strokeWidth 3), lalu teks "Taskra" (wordmark §4.1). Tinggi baris minimum 44pt. Tidak bisa ditekan. Pembaca layar membacanya sebagai "Taskra" (bukan header — header tetap judul halaman).
- **HP:** `BrandMark` di baris paling atas tiap tab (Today, Tasks, Stats, Settings), di atas judul halaman. Mengikuti cara scroll layarnya: ikut ter-scroll di Today, Stats, dan Settings; di Tasks tetap di atas bersama search & filter seperti area atas Tasks sekarang.
- **Tablet (`isTablet`):** `BrandMark` hanya di atas sidebar, di atas tombol "Add task". Header di tab disembunyikan.
- `app.json`: `expo.name` → `"Taskra"`. `slug` tetap `todo-app`.

### 6.2 Kartu ringkasan Today

Tiga kartu berjajar (gap 8px) menggantikan baris teks "N tasks today · N completed":

| testID | Ikon (lucide) | Lingkaran | Angka | Label |
|---|---|---|---|---|
| `today-summary-due` | `ListTodo` | `accent-soft`, ikon accent | task dengan `dueDate` hari ini | "task today" / "tasks today" |
| `today-summary-completed` | `Check` | `success-soft`, ikon success | task hari ini yang selesai | "completed" |
| `today-summary-overdue` | `CircleAlert` | `danger-soft`, ikon danger | task belum selesai yang `isOverdue(dueDate, dueTime, now)` | "overdue" |

- `summarizeToday` mengembalikan `{ dueToday, completedToday, overdue }`. Dua angka pertama tidak berubah definisinya.
- Kartu: `surface`, border, radius 12px, padding 12px; lingkaran 32px; angka `text-2xl` bold; label 13px abu-abu, maksimal 2 baris.
- Lebar normal: ikon di kiri angka. Lebar < 360pt atau `fontScale` > 1.3: ikon di atas angka.
- Tidak bisa ditekan. Tiap kartu satu elemen aksesibel: "8 tasks today", "3 completed", "2 overdue" (bentuk tunggal untuk 1).

### 6.3 Tab All / To Do / Completed di Today

- `SegmentedControl` dengan testID `today-filter` (`today-filter-all`, `today-filter-todo`, `today-filter-completed`) dan label `All (N)`, `To Do (N)`, `Completed (N)`.
- Nilai: `all` = daftar Today seperti sekarang (`selectTodayTasks`); `todo` = yang belum selesai; `completed` = yang selesai. Helper murni `filterTodayTasks(tasks, filter)` di `taskSelectors.ts`.
- Menggantikan label section "Today" di atas daftar (seperti mockup HP).
- State `useState` di layar Today, default `all`: bertahan saat pindah tab, kembali ke `all` saat app dibuka ulang (pola yang sama dengan periode Insights).
- Kalau daftar Today kosong: tab **tidak ditampilkan**, empty state lama tetap ("Nothing due today." + Add Task).
- Daftar tidak kosong tapi tab terpilih kosong:
  - To Do: "All done for today." / "Finished tasks due today are under Completed." (tanpa tombol)
  - Completed: "Nothing completed yet today." / "Tasks due today show up here once you finish them." (tanpa tombol)
  - (Diubah setelah review: task overdue dari hari sebelumnya yang diselesaikan keluar dari daftar Today sesuai PRD §11, jadi kalimat awal "Completed tasks are under Completed." tidak benar untuk task itu.)
- Blok Upcoming tampil di `all` dan `todo`, disembunyikan di `completed`.
- Jumlah di "All" boleh lebih besar dari kartu "tasks today" karena daftar Today ikut menampilkan task overdue dari hari sebelumnya (PRD §11).

### 6.4 Susunan Today (HP)

`BrandMark` → judul greeting → tanggal → kartu ringkasan → tab → daftar → Upcoming. Semua bagian di atas daftar ikut ter-scroll bersama daftar (melalui prop header baru di `TaskList`, pasangan `footer` yang sudah ada), supaya HP pendek tidak kehabisan ruang untuk daftar.

## 7. Tahapan

1. **Fondasi** — token warna, Inter Bold + `font-bold`, gaya judul halaman / angka besar / judul section, hapus `uppercase`.
2. **Komponen bersama** — `SegmentedControl`, `Chip`, kolom input + fokus, pilihan priority, `Button`, `Checkbox`, kartu, `PhoneTabBar`.
3. **Header Taskra** — `BrandMark` di HP & sidebar tablet, `app.json`.
4. **Today** — kartu ringkasan (+ `overdue`), tab filter, pesan kosong per tab, Upcoming di tab Completed, header yang ikut ter-scroll.

Setiap tahap selesai dengan test lulus dan bundle Android yang berhasil dibuat (`npx expo export --platform android`), lalu pengecekan pengguna di HP lewat Expo Go (terang dan gelap). Pengecekan di web tidak dipakai karena `react-native-web` dan `react-dom` tidak terpasang di project ini; tata letak 320pt, teks besar, dan tablet dijaga lewat test yang meniru ukuran layar.

## 8. Pengujian

- `npm test` tetap lulus; test yang memeriksa kelas lama (mis. `bg-accent` di segmented control, `bg-accent/10`) disesuaikan dengan token baru.
- Test baru, ditulis sebelum implementasi:
  - `weightFromClassName("… font-bold")` → `bold`; `fontStyleFor("bold", …)` memakai `Inter_700Bold` / fallback `"700"`.
  - `summarizeToday` menghitung `overdue` (termasuk task hari ini yang jamnya sudah lewat, tidak termasuk yang selesai).
  - `filterTodayTasks` untuk `all` / `todo` / `completed`.
  - Today: jumlah di tiap tab, perpindahan tab, pesan kosong per tab, tab tersembunyi saat daftar kosong, Upcoming tersembunyi di Completed, kartu ringkasan dan label aksesibelnya.
  - `BrandMark` tampil di HP, tidak di tab saat tablet, tampil di sidebar tablet.
  - `Button` (label, ikon, `onPress`, testID, state disabled bila dipakai).
  - `SegmentedControl` aktif memakai `bg-accent-soft`; input fokus mengganti border.
- `npx expo export` bersih; tidak ada warning di test (PRD §34).

## 9. Perubahan PRD

`prd.md` diperbarui:

- §11 Dashboard: kartu ringkasan tiga angka, tab All / To Do / Completed, header Taskra.
- §12 Tablet Sidebar: `BrandMark` di atas sidebar.
- §19 Typography: 700 diizinkan **hanya** untuk judul halaman, angka besar, dan wordmark; skala baru (§4.1 dokumen ini).
- §20 Color System: token `muted`, `accent-soft`, `success-soft`, `danger-soft`, latar terang `#F7F8FA`.
- Bagian baru "Keputusan Phase 6 (visual refresh)" yang merujuk dokumen ini.

## 10. Risiko

- **Ruang vertikal di HP kecil:** header + judul + kartu + tab memakan ±260pt. Ditangani dengan membuat bagian atas Today ikut ter-scroll (§6.4). Di Tasks, header menambah ±44pt di area atas tetap — dicek di 320×568.
- **Test berbasis kelas:** beberapa test lama memeriksa nama kelas; diperbarui bersama komponennya, bukan dihapus.
- **Font tambahan:** Inter Bold menambah ±340KB ke bundle; masih dalam batas wajar untuk app offline.
