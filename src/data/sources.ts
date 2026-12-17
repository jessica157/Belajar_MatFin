export interface Source {
  id: string
  title: string
  detail: string
  /** utama = isi bab diambil dari sini; referensi = bacaan pendamping */
  kind: 'utama' | 'referensi'
}

export const SOURCES: Record<string, Source> = {
  'ppt-matfin': {
    id: 'ppt-matfin',
    title: 'PPT Matematika Finansial, Departemen Aktuaria ITS',
    detail:
      'Isi bab ini disusun dari “Rangkuman Matematika Finansial — Kuis 1” (Institut Teknologi Sepuluh Nopember, Statistika/Aktuaria; kuis 15 September 2025), yang merangkum PPT materi Matematika Finansial.',
    kind: 'utama',
  },
  vaaler: {
    id: 'vaaler',
    title: 'Mathematical Interest Theory (3rd ed.), Vaaler',
    detail: 'Buku teks teori bunga. Dicantumkan sebagai referensi pendamping; isi bab ini bersumber dari rangkuman PPT di atas.',
    kind: 'referensi',
  },
  actex: {
    id: 'actex',
    title: 'ACTEX Study Manual, SOA Exam FM / CAS Exam 2, Book A10 (2009 Edition)',
    detail:
      'Matthew J. Hassett, Ph.D., ASA; Michael I. Ratliff, Ph.D., ASA; Toni Coombs Garcia; Amy C. Steeby, MBA. Dicantumkan sebagai referensi pendamping; isi bab ini bersumber dari rangkuman PPT di atas.',
    kind: 'referensi',
  },
  'ppt-aktuaria': {
    id: 'ppt-aktuaria',
    title: 'Materi perkuliahan Matematika Aktuaria, Wawan Hafid Syaifudin, PhD, FSAI, Departemen Aktuaria ITS',
    detail: 'Disusun dari rangkuman JSON “Rangkuman Materi Matematika Aktuaria” (sumber berkas: ilovepdf_merged.pdf).',
    kind: 'utama',
  },
  tambahan: {
    id: 'tambahan',
    title: 'Materi tambahan (tidak dari PDF/PPT yang diberikan)',
    detail:
      'Bab ini TIDAK terdapat pada rangkuman PPT Matematika Finansial maupun materi Matematika Aktuaria yang Anda berikan. Isinya disusun sebagai materi tambahan dari teori standar term structure (spot rate, forward rate, par yield, bootstrapping); contoh soal dan angkanya dibuat sendiri dan sudah dihitung ulang. Mohon dicocokkan dengan slide kuliah dan buku rujukan sebelum dipakai belajar.',
    kind: 'utama',
  },
  eas: {
    id: 'eas',
    title: 'Pembahasan Evaluasi Akhir Semester Matematika Finansial',
    detail:
      'Disusun dari berkas pembahasan JSON yang Anda unggah (PDF ujian dua halaman, 11 soal). Redaksi soal disusun ulang dari data “diketahui/ditanyakan” pada berkas tersebut. Semua angka sudah dihitung ulang; satu selisih ditandai pada Hal. 1 No. 1 (115,87, bukan 115,92).',
    kind: 'utama',
  },
}
