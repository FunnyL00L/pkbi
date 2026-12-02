import { QnaCategoryOption } from '../types';

/**
 * Opsi kategori topik QnA resmi (enum skema Firestore `/cmsFaqs.categoryId`).
 * Seluruh data konten aktual (Desa, Agenda, Keluarga Asuh, Posyandu, Artikel,
 * Pamflet Catin, Penyakit IMS, Video, Infografis, dan FAQ) dimuat langsung dari Firebase Firestore.
 */
export const QNA_CATEGORY_OPTIONS: QnaCategoryOption[] = [
  {
    id: 'kesehatan-reproduksi',
    label: 'Konsultasi terkait permasalahan kesehatan reproduksi',
    description:
      'Pertanyaan seputar haid, keputihan, higienitas organ intim, kontrasepsi, dan pencegahan IMS.',
  },
  {
    id: 'kesehatan-mental',
    label: 'Konsultasi terkait kesehatan mental',
    description:
      'Ruang aman untuk bercerita seputar stres, kecemasan, tekanan remaja, atau kesehatan emosi pasangan.',
  },
  {
    id: 'layanan-catin',
    label: 'Konsultasi terkait layanan dan skrining calon pengantin',
    description:
      'Informasi jadwal Puskesmas, syarat berkas, pencegahan anemia/KEK, serta sertifikat pranikah.',
  },
  {
    id: 'pertanyaan-lainnya',
    label: 'Pertanyaan lainnya',
    description:
      'Informasi umum seputar Project ECCD PKBI Buleleng, jadwal mobil layanan desa, & Desa Harmony.',
  },
];
