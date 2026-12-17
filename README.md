# ACTUARY QUEST

Website belajar Matematika Aktuaria (React + TypeScript + Tailwind + Recharts).

## Jalankan lokal
```bash
npm install
npm run dev        # buka alamat yang tampil di terminal
npm test           # uji akurasi kalkulator dan generator soal
npm run build      # hasil di folder dist/
```

## Menambah materi
Sumber utama: `src/data/rangkuman_matematika_aktuaria.json`.

**Tambah rumus** → tambahkan objek di `materi[n].rumus`:
```json
{
  "nama": "Nama rumus",
  "formula": "a-angle-n = (1-v^n)/i",
  "kegunaan": "menghitung ...",
  "kapan": "Dipakai ketika ...",
  "simbol": [{ "sym": "i", "desc": "Tingkat bunga efektif" }]
}
```
`kegunaan`, `kapan`, `simbol` opsional, tetapi isi agar Formula Explorer dan Test My Understanding lengkap.
Notasi: `a-angle-n`, `s-angle-n`, `a-double-dot-n`, `a-bar-n`, `infinity`, `delta` otomatis tampil sebagai simbol matematika.

**Tambah contoh soal** → tambahkan di `materi[n].contoh_soal` (`soal`, `penyelesaian` berupa daftar langkah, `jawaban`).

Rumus/contoh baru otomatis muncul di submateri **"Materi tambahan"** pada bab tersebut, di Formula Explorer, flashcard, dan Test My Understanding.
Tambahkan di **akhir** daftar agar ID rumus lama dan favorit/progres yang tersimpan tidak bergeser.

Ingin rumus masuk submateri tertentu? Edit `SUBS` di `src/data/materials.ts` (daftar nomor rumus per submateri).
Soal latihan baru: tambahkan generator di `src/lib/quiz.ts` (pola sama dengan yang sudah ada), lalu `npm test`.

## Deploy ke GitHub Pages
1. Buat repo di GitHub, lalu dari folder proyek:
   ```bash
   git init -b main
   git add .
   git commit -m "ACTUARY QUEST"
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```
2. Di GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Tunggu tab **Actions** selesai (hijau). Situs: `https://USERNAME.github.io/NAMA-REPO/`.

Setiap `git push` ke `main` otomatis membangun ulang dan menerbitkan situs.

## Update di hari lain
```bash
# edit JSON / kode, lalu
npm test && npm run build   # opsional, cek lokal
git add . && git commit -m "Tambah materi ..." && git push
```
Progres belajar tersimpan di browser (localStorage) per perangkat dan per alamat situs, sehingga tidak hilang saat situs diperbarui.

## Satu file HTML
`npm run build:single` menghasilkan `dist/index.html` mandiri.

## Struktur bab & menambah materi (pembaruan)

Data materi ada di dua file JSON di `src/data/`:

- `rangkuman_matematika_aktuaria.json` — bab lama (id 0–3: Anuitas Umum, Pinjaman, Obligasi, ALM & Durasi).
- `rangkuman_matematika_finansial.json` — bab baru dari PPT Matematika Finansial (id 4 Teori Suku Bunga, 5 Tingkat Pengembalian, 6 Anuitas).

Id bab bersifat **tetap** agar progres lama di localStorage tidak bergeser; urutan tampil diatur `CHAPTER_ORDER` di `src/data/materials.ts` (Bab 1–3 = id 4,5,6; Bab 4–7 = id 0–3).

Bidang opsional per rumus: `tex` (LaTeX untuk KaTeX), `kegunaan`, `kapan`, `simbol[{sym,desc,tex?}]`, `serupa[]`.
Bidang opsional per bab: `singkat`, `emoji`, `sumber[]` (id dari `src/data/sources.ts`), `tautan{label,url}`, `submateri[{judul,konsep,rumus,contoh,timeline?}]`.
Rumus/contoh baru yang tidak dipetakan ke submateri otomatis masuk ke "Materi tambahan". Untuk soal latihan bab baru, tambahkan generator di `src/lib/quiz.ts` (`BANK`).

Bab 7 (`struktur_jangka_waktu.json`, id 7) adalah materi **tambahan** di luar PDF/PPT; urutan tampil: Bab 7 = Struktur Jangka Waktu Suku Bunga, Bab 8 = ALM, Durasi & Convexity.

Bab 9 (`pembahasan_eas.json`, id 8): 11 soal Evaluasi Akhir Semester beserta pembahasan, rumus, dan generator soal latihan sejenis.
