export type ExamTypePreset =
  | 'STS'
  | 'SAS'
  | 'PTS'
  | 'PAS'
  | 'UTS'
  | 'UAS'
  | 'US'
  | 'CUSTOM';

export interface SchoolConfig {
  institutionHeader: string;
  departmentHeader: string;
  schoolName: string;
  nss: string;
  nis: string;
  npsn: string;
  accreditation: string;
  address: string;
  city: string;
  principalName: string;
  principalNip: string;
  studentAffairsName?: string;
  studentAffairsNip?: string;
  logoDataUrl: string;
  pemkabLogoDataUrl: string;
  principalSignatureDataUrl: string;
  schoolStampDataUrl: string;
}

export interface ExamConfig {
  examType: ExamTypePreset;
  examTitle: string;
  shortTitle: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  startDate: string;
  endDate: string;
  skNumber: string;
  skDate: string;
  skPlace: string;
  paperSize: 'A4' | 'F4';
  participantNumberPrefix: string;
  tataTertib: string[];
}

export interface SKContent {
  menimbang: string[];
  mengingat: string[];
  memperhatikan: string;
  diktumPertama: string;
  diktumKedua: string;
  diktumKetiga: string;
  diktumKeempat: string;
  tembusan: string[];
}

export interface Teacher {
  id: string;
  name: string;
  nip: string;
  rankOrPosition?: string;
  subject?: string;
}

export interface SubjectTeacherAssignment {
  id: string;
  teacherId?: string;
  teacherName: string;
  teacherNip: string;
  subject: string;
  classes: string[];
}

export interface CommitteeMember {
  id: string;
  name: string;
  nip: string;
  rankOrPosition: string;
  role: string;
  duties: string;
}

export interface Supervisor {
  id: string;
  code: string;
  name: string;
  nip: string;
  subject?: string;
}

export interface ExamRoom {
  id: string;
  code: string;
  name: string;
  location: string;
  capacity: number;
}

export interface Student {
  id: string;
  participantNumber: string;
  nisn: string;
  name: string;
  className: string;
  gender: 'L' | 'P';
  religion?: string;
  roomId: string;
  seatNumber: number;
}

export interface ExamScheduleItem {
  id: string;
  date: string;
  session: number;
  startTime: string;
  endTime: string;
  subject: string;
  gradeScope: string;
}

export type CertificateTemplateId =
  | 'modern-executive'
  | 'modern-kurmer'
  | 'modern-minimal-gold'
  | 'modern-emerald'
  | 'classic-smp'
  | 'royal-prestasi';

export interface ChampionCertificate {
  id: string;
  certificateNumber: string;
  studentId?: string;
  studentName: string;
  nisn: string;
  className: string;
  rankLabel: string;
  averageScore?: string;
  homeroomTeacher?: string;
  homeroomNip?: string;
  customNote?: string;
}

export interface ExamDocumentationItem {
  id: string;
  date: string;
  session: number;
  roomId?: string;
  subject: string;
  caption: string;
  imageDataUrl: string;
}

export interface ExamAppData {
  school: SchoolConfig;
  exam: ExamConfig;
  sk: SKContent;
  teachers?: Teacher[];
  subjectTeachers?: SubjectTeacherAssignment[];
  committee: CommitteeMember[];
  supervisors: Supervisor[];
  rombels: string[];
  subjects?: string[];
  rooms: ExamRoom[];
  students: Student[];
  schedules: ExamScheduleItem[];
  // Key: `${scheduleId}__${roomId}` -> supervisorId
  supervisorAssignments: Record<string, string>;
  // Key: `${subject}__${studentId}` -> score string
  grades?: Record<string, string>;
  // Key: className (e.g. '7.1') -> { name, nip }
  homeroomTeachers?: Record<string, { name: string; nip: string }>;
  certificates?: ChampionCertificate[];
  documentations?: ExamDocumentationItem[];
}

export type NavSection =
  | 'overview'
  | 'setup'
  | 'teachers'
  | 'students'
  | 'subject-teachers'
  | 'committee'
  | 'supervisors'
  | 'rooms-students'
  | 'schedules'
  | 'doc-sk'
  | 'doc-kartu-panitia'
  | 'doc-kartu-peserta'
  | 'doc-jadwal-ujian'
  | 'doc-jadwal-pengawas'
  | 'doc-hadir-panitia'
  | 'doc-hadir-pengawas'
  | 'doc-hadir-peserta'
  | 'doc-daftar-nilai'
  | 'doc-ba-pelaksanaan'
  | 'doc-ba-pengawas-panitia'
  | 'doc-ba-panitia-guru'
  | 'doc-cover-laporan'
  | 'doc-piagam-juara'
  | 'doc-kartu-pengawas'
  | 'doc-dokumentasi';
