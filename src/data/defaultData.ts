import { ExamAppData, ExamTypePreset } from '../types/exam';
import { autoAssignSupervisors } from '../utils/formatters';

export const DEFAULT_ROMBELS: string[] = [
  '7.1',
  '7.2',
  '7.3',
  '7.4',
  '8.1',
  '8.2',
  '8.3',
  '8.4',
  '9.1',
  '9.2',
  '9.3',
  '9.4',
];

export const EXAM_TYPE_LABELS: Record<ExamTypePreset, { full: string; short: string }> = {
  STS: {
    full: 'SUMATIF TENGAH SEMESTER (STS)',
    short: 'STS',
  },
  SAS: {
    full: 'PENILAIAN SUMATIF AKHIR SEMESTER (PSAS)',
    short: 'PSAS',
  },
  PTS: {
    full: 'PENILAIAN TENGAH SEMESTER (PTS)',
    short: 'PTS',
  },
  PAS: {
    full: 'PENILAIAN AKHIR SEMESTER (PAS)',
    short: 'PAS',
  },
  UTS: {
    full: 'UJIAN TENGAH SEMESTER (UTS)',
    short: 'UTS',
  },
  UAS: {
    full: 'UJIAN AKHIR SEMESTER (UAS)',
    short: 'UAS',
  },
  US: {
    full: 'UJIAN SEKOLAH (US)',
    short: 'US',
  },
  CUSTOM: {
    full: 'UJIAN SEKOLAH TERPADU',
    short: 'UJIAN',
  },
};

const initialSchedules = [
  {
    id: 'sch_1',
    date: '2026-12-07',
    session: 1,
    startTime: '07:30',
    endTime: '09:00',
    subject: 'Pendidikan Agama dan Budi Pekerti',
    gradeScope: 'Kelas 7, 8, 9',
  },
  {
    id: 'sch_2',
    date: '2026-12-07',
    session: 2,
    startTime: '09:30',
    endTime: '11:00',
    subject: 'Bahasa Indonesia',
    gradeScope: 'Kelas 7, 8, 9',
  },
  {
    id: 'sch_3',
    date: '2026-12-08',
    session: 1,
    startTime: '07:30',
    endTime: '09:00',
    subject: 'Matematika',
    gradeScope: 'Kelas 7, 8, 9',
  },
  {
    id: 'sch_4',
    date: '2026-12-08',
    session: 2,
    startTime: '09:30',
    endTime: '11:00',
    subject: 'Pendidikan Pancasila',
    gradeScope: 'Kelas 7, 8, 9',
  },
  {
    id: 'sch_5',
    date: '2026-12-09',
    session: 1,
    startTime: '07:30',
    endTime: '09:00',
    subject: 'Ilmu Pengetahuan Alam (IPA)',
    gradeScope: 'Kelas 7, 8, 9',
  },
  {
    id: 'sch_6',
    date: '2026-12-09',
    session: 2,
    startTime: '09:30',
    endTime: '11:00',
    subject: 'Bahasa Inggris',
    gradeScope: 'Kelas 7, 8, 9',
  },
  {
    id: 'sch_7',
    date: '2026-12-10',
    session: 1,
    startTime: '07:30',
    endTime: '09:00',
    subject: 'Ilmu Pengetahuan Sosial (IPS)',
    gradeScope: 'Kelas 7, 8, 9',
  },
  {
    id: 'sch_8',
    date: '2026-12-10',
    session: 2,
    startTime: '09:30',
    endTime: '11:00',
    subject: 'Informatika & Seni Budaya',
    gradeScope: 'Kelas 7, 8, 9',
  },
];

const initialRooms = [
  { id: 'room_1', code: 'R-01', name: 'Ruang 01', location: 'Ruang Kelas 7.1 (Lantai 1)', capacity: 12 },
  { id: 'room_2', code: 'R-02', name: 'Ruang 02', location: 'Ruang Kelas 7.2 (Lantai 1)', capacity: 12 },
  { id: 'room_3', code: 'R-03', name: 'Ruang 03', location: 'Ruang Kelas 8.1 (Lantai 2)', capacity: 12 },
];

const initialSupervisors = [
  { id: 'sup_1', code: '01', name: 'Budi Santoso, S.Pd.', nip: '19820312 200902 1 003', subject: 'Matematika' },
  { id: 'sup_2', code: '02', name: 'Siti Aminah, S.Pd.', nip: '19850719 201001 2 011', subject: 'Bahasa Indonesia' },
  { id: 'sup_3', code: '03', name: 'Hendra Wijaya, M.Pd.', nip: '19791104 200604 1 008', subject: 'IPA Terpadu' },
  { id: 'sup_4', code: '04', name: 'Dewi Lestari, S.Pd.', nip: '19880425 201402 2 004', subject: 'Bahasa Inggris' },
  { id: 'sup_5', code: '05', name: 'Rizky Pratama, S.Kom.', nip: '19910910 201903 1 006', subject: 'Informatika' },
  { id: 'sup_6', code: '06', name: 'Nurul Hidayah, S.Ag.', nip: '19840118 201101 2 009', subject: 'Pendidikan Agama' },
];

const sampleStudentNames: Array<[string, string, 'L' | 'P', string]> = [
  ['009124001', 'Aditya Pratama Putra', 'L', '7.1'],
  ['009124002', 'Aisyah Zahra Ramadhani', 'P', '7.1'],
  ['009124003', 'Bagas Saputra Wijaya', 'L', '7.1'],
  ['009124004', 'Citra Kirana Dewi', 'P', '7.2'],
  ['009124005', 'Daffa Alfarizi', 'L', '7.2'],
  ['009124006', 'Elsa Maharani', 'P', '7.2'],
  ['009124007', 'Fajar Nugroho', 'L', '7.3'],
  ['009124008', 'Gita Permata Sari', 'P', '7.3'],
  ['009124009', 'Hafiz Maulana', 'L', '7.3'],
  ['009124010', 'Intan Nuraini', 'P', '7.4'],
  ['009124011', 'Joko Susilo Wibowo', 'L', '7.4'],
  ['009124012', 'Keisha Aurelia Putri', 'P', '7.4'],
  ['008124013', 'Lukman Hakim', 'L', '8.1'],
  ['008124014', 'Maya Puspita', 'P', '8.1'],
  ['008124015', 'Naufal Firdaus', 'L', '8.1'],
  ['008124016', 'Olivia Kusuma', 'P', '8.2'],
  ['008124017', 'Pandu Wiratama', 'L', '8.2'],
  ['008124018', 'Qonita Salsabila', 'P', '8.2'],
  ['008124019', 'Rafi Akbar Hidayat', 'L', '8.3'],
  ['008124020', 'Salma Azzahra', 'P', '8.3'],
  ['008124021', 'Taufik Hidayatullah', 'L', '8.3'],
  ['008124022', 'Ulya Rahmawati', 'P', '8.4'],
  ['008124023', 'Vino Bastian Putra', 'L', '8.4'],
  ['008124024', 'Wulan Dari Kartika', 'P', '8.4'],
  ['007124025', 'Xavier Ramadhan', 'L', '9.1'],
  ['007124026', 'Yasmine Alifah', 'P', '9.1'],
  ['007124027', 'Zaki Mubarok', 'L', '9.2'],
  ['007124028', 'Anisa Fitria', 'P', '9.2'],
  ['007124029', 'Bintang Samudra', 'L', '9.3'],
  ['007124030', 'Clarissa Putri', 'P', '9.3'],
  ['007124031', 'Dimas Anggara', 'L', '9.4'],
  ['007124032', 'Farah Nabila', 'P', '9.4'],
  ['007124033', 'Galih Permana', 'L', '9.4'],
];

const initialStudents = sampleStudentNames.map(([nisn, name, gender, className], idx) => {
  const roomIndex = Math.min(initialRooms.length - 1, Math.floor(idx / 11));
  const seatNumber = (idx % 11) + 1;
  const room = initialRooms[roomIndex] ?? initialRooms[0];
  const roomNum = String(roomIndex + 1).padStart(2, '0');
  const seq = String(idx + 1).padStart(3, '0');
  return {
    id: `stu_${idx + 1}`,
    nisn,
    name,
    gender,
    className,
    roomId: room.id,
    seatNumber,
    participantNumber: `26-01-${roomNum}-${seq}`,
  };
});

export const DEFAULT_EXAM_DATA: ExamAppData = {
  school: {
    institutionHeader: 'PEMERINTAH KABUPATEN NUSANTARA',
    departmentHeader: 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
    schoolName: 'SMP NEGERI 1 NUSANTARA',
    nss: '201020304001',
    nis: '200010',
    npsn: '20109988',
    accreditation: 'Terakreditasi A',
    address: 'Jl. Pendidikan No. 45, Kec. Nusantara, Kab. Nusantara 55281',
    city: 'Nusantara',
    principalName: 'Drs. H. Ahmad Fauzi, M.Pd.',
    principalNip: '19680514 199403 1 007',
    logoDataUrl: '',
    pemkabLogoDataUrl: '',
    principalSignatureDataUrl: '',
    schoolStampDataUrl: '',
  },
  exam: {
    examType: 'STS',
    examTitle: 'SUMATIF TENGAH SEMESTER (STS) GANJIL',
    shortTitle: 'STS GANJIL',
    academicYear: '2026/2027',
    semester: 'Ganjil',
    startDate: '2026-12-07',
    endDate: '2026-12-10',
    skNumber: '421.3/148/SMPN1/XI/2026',
    skDate: '2026-11-25',
    skPlace: 'Nusantara',
    paperSize: 'A4',
    participantNumberPrefix: '26-01',
    tataTertib: [
      'Peserta wajib hadir di ruang ujian 15 menit sebelum tanda bel masuk dibunyikan.',
      'Peserta wajib membawa dan mengenakan Kartu Peserta Ujian selama ujian berlangsung.',
      'Tas, buku catatan, dan perangkat komunikasi (HP/Smartwatch) dikumpulkan di depan kelas.',
      'Peserta mulai mengerjakan soal setelah tanda bel mulai dibunyikan dan mengisi daftar hadir.',
      'Peserta dilarang bekerja sama, menyontek, atau mengganggu ketenangan ruang ujian.',
    ],
  },
  sk: {
    menimbang: [
      'bahwa dalam rangka mengevaluasi capaian pembelajaran peserta didik pada tahun pelajaran 2026/2027, perlu diselenggarakan Sumatif Tengah Semester (STS);',
      'bahwa agar pelaksanaan kegiatan sebagaimana dimaksud pada huruf a berjalan tertib, lancar, objektif, dan akuntabel, dipandang perlu membentuk Panitia Penyelenggara Ujian Sekolah;',
      'bahwa pendidik dan tenaga kependidikan yang namanya tercantum dalam lampiran keputusan ini dipandang cakap dan memenuhi syarat untuk melaksanakan tugas kepanitiaan dimaksud.',
    ],
    mengingat: [
      'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;',
      'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan sebagaimana telah diubah dengan Peraturan Pemerintah Nomor 4 Tahun 2022;',
      'Peraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi Nomor 21 Tahun 2022 tentang Standar Penilaian Pendidikan pada Pendidikan Anak Usia Dini, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah;',
      'Kalender Pendidikan Tahun Pelajaran 2026/2027 dan Program Kerja Sekolah.',
    ],
    memperhatikan: 'Hasil Rapat Dewan Guru dan Tenaga Kependidikan tentang Persiapan Pelaksanaan Ujian Semester.',
    diktumPertama:
      'Membentuk Panitia Penyelenggara dan Pengawas Ruang Ujian dengan susunan personalia sebagaimana tercantum pada Lampiran I keputusan ini.',
    diktumKedua:
      'Menugaskan kepada panitia dan pengawas sebagaimana dimaksud pada Diktum KESATU untuk mempersiapkan, melaksanakan, mengawasi, dan melaporkan seluruh rangkaian kegiatan ujian secara bertanggung jawab.',
    diktumKetiga:
      'Segala biaya yang timbul akibat diterbitkannya keputusan ini dibebankan pada anggaran sekolah (BOS/RKAS) yang relevan sesuai ketentuan peraturan perundang-undangan.',
    diktumKeempat:
      'Keputusan ini berlaku sejak tanggal ditetapkan, dan apabila di kemudian hari terdapat kekeliruan akan diadakan perbaikan sebagaimana mestinya.',
    tembusan: [
      'Kepala Dinas Pendidikan dan Kebudayaan Kabupaten setempat',
      'Pengawas Pembina Sekolah',
      'Arsip',
    ],
  },
  committee: [
    {
      id: 'com_1',
      name: 'Drs. H. Ahmad Fauzi, M.Pd.',
      nip: '19680514 199403 1 007',
      rankOrPosition: 'Kepala Sekolah / Pembina Tk. I',
      role: 'Penanggung Jawab',
      duties: 'Bertanggung jawab atas seluruh kebijakan, kelancaran, dan pelaporan pelaksanaan ujian.',
    },
    {
      id: 'com_2',
      name: 'Imam Arifin, S.Pd., M.Pd.',
      nip: '19810817 200801 1 012',
      rankOrPosition: 'Wakil Kepala Sekolah Bidang Kurikulum',
      role: 'Ketua Panitia',
      duties: 'Mengkoordinasikan perencanaan, jadwal ujian, pengawas, serta evaluasi pelaksanaan harian.',
    },
    {
      id: 'com_3',
      name: 'Ratna Sari Dewi, S.Pd.',
      nip: '19870214 201101 2 014',
      rankOrPosition: 'Guru Bahasa Inggris / Penata',
      role: 'Sekretaris',
      duties: 'Menyiapkan administrasi, SK, kartu peserta, daftar hadir, berita acara, dan pengarsipan.',
    },
    {
      id: 'com_4',
      name: 'Sri Wahyuni, S.E.',
      nip: '19830921 201001 2 005',
      rankOrPosition: 'Kepala Tata Usaha',
      role: 'Bendahara',
      duties: 'Menyusun rencana anggaran biaya ujian, mengelola pencairan, dan menyusun SPJ keuangan.',
    },
    {
      id: 'com_5',
      name: 'Agus Setiawan, S.Pd.',
      nip: '19860603 201402 1 002',
      rankOrPosition: 'Guru IPA',
      role: 'Koordinator Naskah & Soal',
      duties: 'Mengumpulkan, memverifikasi, menggandakan, dan mendistribusikan naskah soal ujian per ruang.',
    },
    {
      id: 'com_6',
      name: 'Fajar Kurniawan, S.Pd.',
      nip: '19901211 201903 1 004',
      rankOrPosition: 'Guru PJOK',
      role: 'Koordinator Ruang & Perlengkapan',
      duties: 'Menata ruang ujian, denah tempat duduk, nomor meja, bel ujian, dan kebersihan ruang.',
    },
  ],
  supervisors: initialSupervisors,
  rombels: DEFAULT_ROMBELS,
  rooms: initialRooms,
  students: initialStudents,
  schedules: initialSchedules,
  supervisorAssignments: autoAssignSupervisors(initialSchedules, initialRooms, initialSupervisors),
  grades: {},
  homeroomTeachers: {
    '7.1': { name: 'Siti Aminah, S.Pd.', nip: '19850719 201001 2 011' },
    '8.1': { name: 'Budi Santoso, S.Pd.', nip: '19820312 200902 1 003' },
    '9.1': { name: 'Hendra Wijaya, M.Pd.', nip: '19791104 200604 1 008' },
  },
  certificates: [
    {
      id: 'cert_1',
      certificateNumber: '421.3/001/PIAGAM/SMPN1/2026',
      studentId: 'stu_2',
      studentName: 'Aisyah Zahra Ramadhani',
      nisn: '009124002',
      className: '7.1',
      rankLabel: 'Juara I',
      averageScore: '92.8',
      homeroomTeacher: 'Siti Aminah, S.Pd.',
      homeroomNip: '19850719 201001 2 011',
    },
    {
      id: 'cert_2',
      certificateNumber: '421.3/002/PIAGAM/SMPN1/2026',
      studentId: 'stu_14',
      studentName: 'Maya Puspita',
      nisn: '008124014',
      className: '8.1',
      rankLabel: 'Juara I',
      averageScore: '91.5',
      homeroomTeacher: 'Budi Santoso, S.Pd.',
      homeroomNip: '19820312 200902 1 003',
    },
    {
      id: 'cert_3',
      certificateNumber: '421.3/003/PIAGAM/SMPN1/2026',
      studentId: 'stu_26',
      studentName: 'Yasmine Alifah',
      nisn: '007124026',
      className: '9.1',
      rankLabel: 'Juara I',
      averageScore: '93.4',
      homeroomTeacher: 'Hendra Wijaya, M.Pd.',
      homeroomNip: '19791104 200604 1 008',
    },
  ],
};

export function createEmptyExamData(): ExamAppData {
  return {
    ...DEFAULT_EXAM_DATA,
    committee: [],
    supervisors: [],
    rombels: DEFAULT_ROMBELS,
    rooms: [
      { id: 'room_1', code: 'R-01', name: 'Ruang 01', location: 'Ruang Kelas 7.1', capacity: 20 },
    ],
    students: [],
    schedules: [],
    supervisorAssignments: {},
    grades: {},
    certificates: [],
  };
}
