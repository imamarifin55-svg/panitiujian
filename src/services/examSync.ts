import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_EXAM_DATA, DEFAULT_ROMBELS } from '../data/defaultData';
import { sortSchedules } from '../utils/formatters';
import {
  ChampionCertificate,
  CommitteeMember,
  ExamAppData,
  ExamConfig,
  ExamDocumentationItem,
  ExamRoom,
  ExamScheduleItem,
  ExamTypePreset,
  SchoolConfig,
  SKContent,
  Student,
  SubjectTeacherAssignment,
  Supervisor,
  Teacher,
} from '../types/exam';

export type SubcollectionName =
  | 'teachers'
  | 'subjectTeachers'
  | 'committee'
  | 'supervisors'
  | 'rooms'
  | 'students'
  | 'schedules'
  | 'certificates'
  | 'documentations';

export type ExistingIdsMap = Record<SubcollectionName, Set<string>>;

export interface SharedWorkspaceSummary {
  workspaceId: string;
  ownerId: string;
  ownerEmail: string;
  schoolName: string;
  examShortTitle: string;
  memberEmails: string[];
}

export interface WorkspaceMeta {
  workspaceId: string;
  ownerId: string;
  ownerEmail: string;
  joinCode: string;
  memberEmails: string[];
}

const MAX_BATCH_OPS = 15;

const EXAM_TYPE_PRESETS: ReadonlySet<ExamTypePreset> = new Set([
  'STS',
  'SAS',
  'PTS',
  'PAS',
  'UTS',
  'UAS',
  'US',
  'CUSTOM',
]);

export function createEmptyExistingIdsMap(): ExistingIdsMap {
  return {
    teachers: new Set(),
    subjectTeachers: new Set(),
    committee: new Set(),
    supervisors: new Set(),
    rooms: new Set(),
    students: new Set(),
    schedules: new Set(),
    certificates: new Set(),
    documentations: new Set(),
  };
}

export function sanitizeId(raw: unknown, fallbackPrefix: string, idx: number): string {
  const base = typeof raw === 'string' ? raw.trim() : '';
  const cleaned = base.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  if (cleaned.length >= 1) return cleaned;
  return `${fallbackPrefix}_${idx + 1}`;
}

const utf8Encoder = new TextEncoder();

function truncateUtf8(str: string, maxBytes: number): string {
  if (str.length === 0 || maxBytes <= 0) return '';
  if (utf8Encoder.encode(str).length <= maxBytes) return str;
  let end = Math.min(str.length, maxBytes);
  while (end > 0 && utf8Encoder.encode(str.slice(0, end)).length > maxBytes) {
    end -= Math.max(1, Math.floor((utf8Encoder.encode(str.slice(0, end)).length - maxBytes) / 2));
  }
  return str.slice(0, Math.max(0, end));
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return truncateUtf8(fallback, maxLen);
  return truncateUtf8(val, maxLen);
}

function clampRequiredStr(val: unknown, maxLen: number, fallback: string): string {
  const s = typeof val === 'string' ? val.trim() : '';
  if (!s) return truncateUtf8(fallback, maxLen);
  return truncateUtf8(s, maxLen);
}

function clampStringList(val: unknown, maxItems: number, maxItemLen = 1000): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string')
    .slice(0, maxItems)
    .map((item) => truncateUtf8(item, maxItemLen));
}

function normalizeSubjectsList(val: unknown, maxItems = 60, maxItemLen = 150): string[] {
  if (!Array.isArray(val)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of val) {
    if (result.length >= maxItems) break;
    if (typeof raw !== 'string') continue;
    const trimmed = truncateUtf8(raw.trim(), maxItemLen);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

function sanitizeFlatStringMap(val: unknown, maxKeys: number, maxValLen = 150): Record<string, string> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return {};
  const result: Record<string, string> = {};
  let count = 0;
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (count >= maxKeys) break;
    if (!k) continue;
    if (typeof v === 'string' && v.length > 0) {
      result[k.slice(0, 200)] = v.slice(0, maxValLen);
      count += 1;
    }
  }
  return result;
}

function sanitizeHomeroomMap(
  val: unknown,
  maxKeys = 50
): Record<string, { name: string; nip: string }> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return {};
  const result: Record<string, { name: string; nip: string }> = {};
  let count = 0;
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (count >= maxKeys) break;
    if (!k || !v || typeof v !== 'object' || Array.isArray(v)) continue;
    const obj = v as Record<string, unknown>;
    result[k.slice(0, 50)] = {
      name: clampStr(obj.name, 150, ''),
      nip: clampStr(obj.nip, 60, ''),
    };
    count += 1;
  }
  return result;
}

export function sanitizeMemberEmails(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of val) {
    if (result.length >= 30) break;
    if (typeof item !== 'string') continue;
    const email = item.trim().toLowerCase();
    if (!email || email.length > 200) continue;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;
    if (seen.has(email)) continue;
    seen.add(email);
    result.push(email);
  }
  return result;
}

function sanitizeSchool(school?: Partial<SchoolConfig>): SchoolConfig {
  const base = DEFAULT_EXAM_DATA.school;
  const s = school ?? {};
  return {
    institutionHeader: clampStr(s.institutionHeader ?? base.institutionHeader, 200),
    departmentHeader: clampStr(s.departmentHeader ?? base.departmentHeader, 200),
    schoolName: clampStr(s.schoolName ?? base.schoolName, 200),
    nss: clampStr(s.nss ?? base.nss, 50),
    nis: clampStr(s.nis ?? base.nis, 50),
    npsn: clampStr(s.npsn ?? base.npsn, 50),
    accreditation: clampStr(s.accreditation ?? base.accreditation, 100),
    address: clampStr(s.address ?? base.address, 400),
    city: clampStr(s.city ?? base.city, 100),
    principalName: clampStr(s.principalName ?? base.principalName, 150),
    principalNip: clampStr(s.principalNip ?? base.principalNip, 60),
    ...(typeof s.studentAffairsName === 'string'
      ? { studentAffairsName: clampStr(s.studentAffairsName, 150, '') }
      : {}),
    ...(typeof s.studentAffairsNip === 'string'
      ? { studentAffairsNip: clampStr(s.studentAffairsNip, 60, '') }
      : {}),
    logoDataUrl: clampStr(s.logoDataUrl ?? '', 180000),
    pemkabLogoDataUrl: clampStr(s.pemkabLogoDataUrl ?? '', 180000),
    principalSignatureDataUrl: clampStr(s.principalSignatureDataUrl ?? '', 180000),
    schoolStampDataUrl: clampStr(s.schoolStampDataUrl ?? '', 180000),
  };
}

function sanitizeExam(exam?: Partial<ExamConfig>): ExamConfig {
  const base = DEFAULT_EXAM_DATA.exam;
  const e = exam ?? {};
  const examType: ExamTypePreset =
    typeof e.examType === 'string' && EXAM_TYPE_PRESETS.has(e.examType as ExamTypePreset)
      ? (e.examType as ExamTypePreset)
      : base.examType;
  const semester: 'Ganjil' | 'Genap' = e.semester === 'Genap' ? 'Genap' : 'Ganjil';
  const paperSize: 'A4' | 'F4' = e.paperSize === 'F4' ? 'F4' : 'A4';
  return {
    examType,
    examTitle: clampStr(e.examTitle ?? base.examTitle, 200),
    shortTitle: clampStr(e.shortTitle ?? base.shortTitle, 50),
    academicYear: clampStr(e.academicYear ?? base.academicYear, 30),
    semester,
    startDate: clampStr(e.startDate ?? base.startDate, 20),
    endDate: clampStr(e.endDate ?? base.endDate, 20),
    skNumber: clampStr(e.skNumber ?? base.skNumber, 100),
    skDate: clampStr(e.skDate ?? base.skDate, 20),
    skPlace: clampStr(e.skPlace ?? base.skPlace, 100),
    paperSize,
    participantNumberPrefix: clampStr(
      e.participantNumberPrefix ?? base.participantNumberPrefix,
      30
    ),
    tataTertib: clampStringList(e.tataTertib ?? base.tataTertib, 30, 500),
  };
}

function sanitizeSk(sk?: Partial<SKContent>): SKContent {
  const base = DEFAULT_EXAM_DATA.sk;
  const s = sk ?? {};
  return {
    menimbang: clampStringList(s.menimbang ?? base.menimbang, 20, 600),
    mengingat: clampStringList(s.mengingat ?? base.mengingat, 20, 600),
    memperhatikan: clampStr(s.memperhatikan ?? base.memperhatikan, 500),
    diktumPertama: clampStr(s.diktumPertama ?? base.diktumPertama, 1000),
    diktumKedua: clampStr(s.diktumKedua ?? base.diktumKedua, 1000),
    diktumKetiga: clampStr(s.diktumKetiga ?? base.diktumKetiga, 1000),
    diktumKeempat: clampStr(s.diktumKeempat ?? base.diktumKeempat, 1000),
    tembusan: clampStringList(s.tembusan ?? base.tembusan, 20, 300),
  };
}

function buildWorkspacePayload(uid: string, data: ExamAppData) {
  const rombels = clampStringList(
    Array.isArray(data.rombels) && data.rombels.length > 0 ? data.rombels : DEFAULT_ROMBELS,
    50,
    40
  );
  const subjects = normalizeSubjectsList(data.subjects ?? [], 60, 150);
  return {
    ownerId: uid,
    school: sanitizeSchool(data.school),
    exam: sanitizeExam(data.exam),
    sk: sanitizeSk(data.sk),
    rombels,
    subjects,
    supervisorAssignments: sanitizeFlatStringMap(data.supervisorAssignments, 1000, 128),
    grades: sanitizeFlatStringMap(data.grades, 10000, 30),
    homeroomTeachers: sanitizeHomeroomMap(data.homeroomTeachers, 50),
  };
}

function buildTeacherPayload(uid: string, item: Teacher, idx: number) {
  const id = sanitizeId(item.id, 'tch', idx);
  return {
    id,
    ownerId: uid,
    name: clampRequiredStr(item.name, 150, 'Guru'),
    nip: clampStr(item.nip, 60, '-'),
    rankOrPosition: clampStr(item.rankOrPosition ?? '', 150, ''),
    subject: clampStr(item.subject ?? '', 120, ''),
    sortOrder: idx,
  };
}

function buildSubjectTeacherPayload(
  uid: string,
  item: SubjectTeacherAssignment,
  idx: number
) {
  const id = sanitizeId(item.id, 'subt', idx);
  return {
    id,
    ownerId: uid,
    teacherId: item.teacherId ? sanitizeId(item.teacherId, 'tch', 0) : '',
    teacherName: clampRequiredStr(item.teacherName, 150, 'Guru Mata Pelajaran'),
    teacherNip: clampStr(item.teacherNip, 60, '-'),
    subject: clampRequiredStr(item.subject, 150, 'Mata Pelajaran'),
    classes: clampStringList(item.classes ?? [], 50, 40),
    sortOrder: idx,
  };
}

function buildCommitteePayload(uid: string, item: CommitteeMember, idx: number) {
  const id = sanitizeId(item.id, 'com', idx);
  return {
    id,
    ownerId: uid,
    name: clampRequiredStr(item.name, 150, 'Anggota Panitia'),
    nip: clampStr(item.nip, 60, '-'),
    rankOrPosition: clampStr(item.rankOrPosition, 150, ''),
    role: clampStr(item.role, 120, ''),
    duties: clampStr(item.duties, 600, ''),
    sortOrder: idx,
  };
}

function buildSupervisorPayload(uid: string, item: Supervisor, idx: number) {
  const id = sanitizeId(item.id, 'sup', idx);
  return {
    id,
    ownerId: uid,
    code: clampRequiredStr(item.code, 20, String(idx + 1).padStart(2, '0')),
    name: clampRequiredStr(item.name, 150, 'Guru Pengawas'),
    nip: clampStr(item.nip, 60, '-'),
    subject: clampStr(item.subject ?? '', 120, ''),
    sortOrder: idx,
  };
}

function buildRoomPayload(uid: string, item: ExamRoom, idx: number) {
  const id = sanitizeId(item.id, 'room', idx);
  const rawCap = Number(item.capacity);
  const capacity = Number.isFinite(rawCap) ? Math.min(500, Math.max(1, Math.round(rawCap))) : 20;
  return {
    id,
    ownerId: uid,
    code: clampRequiredStr(item.code, 30, `R-${String(idx + 1).padStart(2, '0')}`),
    name: clampRequiredStr(item.name, 100, `Ruang ${String(idx + 1).padStart(2, '0')}`),
    location: clampStr(item.location, 150, ''),
    capacity,
    sortOrder: idx,
  };
}

function buildStudentPayload(uid: string, item: Student, idx: number) {
  const id = sanitizeId(item.id, 'stu', idx);
  const rawSeat = Number(item.seatNumber);
  const seatNumber = Number.isFinite(rawSeat) ? Math.max(0, Math.round(rawSeat)) : 0;
  return {
    id,
    ownerId: uid,
    participantNumber: clampStr(item.participantNumber, 50, ''),
    nisn: clampStr(item.nisn, 40, '-'),
    name: clampRequiredStr(item.name, 150, 'Peserta Didik'),
    className: clampRequiredStr(item.className, 30, '7.1'),
    gender: (item.gender === 'P' ? 'P' : 'L') as 'L' | 'P',
    religion: clampStr(item.religion ?? '', 40, ''),
    roomId: item.roomId ? sanitizeId(item.roomId, 'room', 0) : '',
    seatNumber,
    sortOrder: idx,
  };
}

function buildSchedulePayload(uid: string, item: ExamScheduleItem, idx: number) {
  const id = sanitizeId(item.id, 'sch', idx);
  const rawSess = Number(item.session);
  const session = Number.isFinite(rawSess) ? Math.min(20, Math.max(1, Math.round(rawSess))) : 1;
  return {
    id,
    ownerId: uid,
    date: clampRequiredStr(item.date, 20, '2026-12-07'),
    session,
    startTime: clampRequiredStr(item.startTime, 15, '07:30'),
    endTime: clampRequiredStr(item.endTime, 15, '09:00'),
    subject: clampRequiredStr(item.subject, 150, 'Mata Pelajaran'),
    gradeScope: clampStr(item.gradeScope, 150, 'Kelas 7, 8, 9'),
  };
}

function buildCertificatePayload(uid: string, item: ChampionCertificate, idx: number) {
  const id = sanitizeId(item.id, 'cert', idx);
  return {
    id,
    ownerId: uid,
    certificateNumber: clampStr(item.certificateNumber, 100, ''),
    studentId: item.studentId ? sanitizeId(item.studentId, 'stu', 0) : '',
    studentName: clampRequiredStr(item.studentName, 150, 'Peserta Didik'),
    nisn: clampStr(item.nisn, 40, '-'),
    className: clampRequiredStr(item.className, 30, '7.1'),
    rankLabel: clampRequiredStr(item.rankLabel, 50, 'Juara I'),
    averageScore: clampStr(item.averageScore ?? '', 20, ''),
    homeroomTeacher: clampStr(item.homeroomTeacher ?? '', 150, ''),
    homeroomNip: clampStr(item.homeroomNip ?? '', 60, ''),
    customNote: clampStr(item.customNote ?? '', 500, ''),
    sortOrder: idx,
  };
}

function buildDocumentationPayload(uid: string, item: ExamDocumentationItem, idx: number) {
  const id = sanitizeId(item.id, 'doc', idx);
  const rawSess = Number(item.session);
  const session = Number.isFinite(rawSess) ? Math.min(20, Math.max(1, Math.round(rawSess))) : 1;
  return {
    id,
    ownerId: uid,
    date: clampRequiredStr(item.date, 20, '2026-12-07'),
    session,
    roomId: item.roomId ? sanitizeId(item.roomId, 'room', 0) : '',
    subject: clampStr(item.subject ?? '', 150, ''),
    caption: clampStr(item.caption ?? '', 300, ''),
    imageDataUrl: clampStr(item.imageDataUrl ?? '', 180000, ''),
    sortOrder: idx,
  };
}

export function normalizeExamDataForCloud(data: ExamAppData): ExamAppData {
  // Remap room IDs first so student.roomId and supervisorAssignments stay linked cleanly
  const roomIdMap = new Map<string, string>();
  const rooms = (data.rooms ?? []).map((r, idx) => {
    const cleanId = sanitizeId(r.id, 'room', idx);
    roomIdMap.set(r.id, cleanId);
    return { ...r, id: cleanId };
  });

  const scheduleIdMap = new Map<string, string>();
  const schedules = (data.schedules ?? []).map((s, idx) => {
    const cleanId = sanitizeId(s.id, 'sch', idx);
    scheduleIdMap.set(s.id, cleanId);
    return { ...s, id: cleanId };
  });

  const supervisorIdMap = new Map<string, string>();
  const supervisors = (data.supervisors ?? []).map((s, idx) => {
    const cleanId = sanitizeId(s.id, 'sup', idx);
    supervisorIdMap.set(s.id, cleanId);
    return { ...s, id: cleanId };
  });

  const studentIdMap = new Map<string, string>();
  const students = (data.students ?? []).map((s, idx) => {
    const cleanId = sanitizeId(s.id, 'stu', idx);
    studentIdMap.set(s.id, cleanId);
    return {
      ...s,
      id: cleanId,
      ...(s.religion?.trim() ? { religion: s.religion.trim() } : {}),
      roomId: s.roomId ? roomIdMap.get(s.roomId) ?? sanitizeId(s.roomId, 'room', 0) : '',
    };
  });

  const teacherIdMap = new Map<string, string>();
  const teachers = (data.teachers ?? []).map((t, idx) => {
    const cleanId = sanitizeId(t.id, 'tch', idx);
    teacherIdMap.set(t.id, cleanId);
    return { ...t, id: cleanId };
  });

  const subjectTeachers = (data.subjectTeachers ?? []).map((st, idx) => ({
    ...st,
    id: sanitizeId(st.id, 'subt', idx),
    ...(st.teacherId
      ? { teacherId: teacherIdMap.get(st.teacherId) ?? sanitizeId(st.teacherId, 'tch', 0) }
      : {}),
    classes: clampStringList(st.classes ?? [], 50, 40),
  }));

  const committee = (data.committee ?? []).map((c, idx) => ({
    ...c,
    id: sanitizeId(c.id, 'com', idx),
  }));

  const certificates = (data.certificates ?? []).map((c, idx) => ({
    ...c,
    id: sanitizeId(c.id, 'cert', idx),
    studentId: c.studentId ? studentIdMap.get(c.studentId) ?? sanitizeId(c.studentId, 'stu', 0) : undefined,
  }));

  const documentations = (data.documentations ?? []).map((docItem, idx) => ({
    ...docItem,
    id: sanitizeId(docItem.id, 'doc', idx),
    roomId: docItem.roomId
      ? roomIdMap.get(docItem.roomId) ?? sanitizeId(docItem.roomId, 'room', 0)
      : '',
    imageDataUrl: clampStr(docItem.imageDataUrl ?? '', 180000, ''),
  }));

  const supervisorAssignments: Record<string, string> = {};
  for (const [k, v] of Object.entries(data.supervisorAssignments ?? {})) {
    const [schRaw, roomRaw] = k.split('__');
    if (!schRaw || !roomRaw || !v) continue;
    const cleanSch = scheduleIdMap.get(schRaw) ?? sanitizeId(schRaw, 'sch', 0);
    const cleanRoom = roomIdMap.get(roomRaw) ?? sanitizeId(roomRaw, 'room', 0);
    const cleanSup = supervisorIdMap.get(v) ?? sanitizeId(v, 'sup', 0);
    supervisorAssignments[`${cleanSch}__${cleanRoom}`] = cleanSup;
  }

  return {
    school: sanitizeSchool(data.school),
    exam: sanitizeExam(data.exam),
    sk: sanitizeSk(data.sk),
    rombels: clampStringList(
      Array.isArray(data.rombels) && data.rombels.length > 0 ? data.rombels : DEFAULT_ROMBELS,
      50,
      40
    ),
    subjects: normalizeSubjectsList(data.subjects ?? [], 60, 150),
    teachers,
    subjectTeachers,
    committee,
    supervisors,
    rooms,
    students,
    schedules,
    supervisorAssignments,
    grades: sanitizeFlatStringMap(data.grades, 10000, 30),
    homeroomTeachers: sanitizeHomeroomMap(data.homeroomTeachers, 50),
    certificates,
    documentations,
  };
}

export function computeExamDataFingerprint(uid: string, data: ExamAppData): string {
  const norm = normalizeExamDataForCloud(data);
  return JSON.stringify({
    workspace: buildWorkspacePayload(uid, norm),
    teachers: (norm.teachers ?? []).map((t, i) => buildTeacherPayload(uid, t, i)),
    subjectTeachers: (norm.subjectTeachers ?? []).map((st, i) =>
      buildSubjectTeacherPayload(uid, st, i)
    ),
    committee: norm.committee.map((c, i) => buildCommitteePayload(uid, c, i)),
    supervisors: norm.supervisors.map((s, i) => buildSupervisorPayload(uid, s, i)),
    rooms: norm.rooms.map((r, i) => buildRoomPayload(uid, r, i)),
    students: norm.students.map((s, i) => buildStudentPayload(uid, s, i)),
    schedules: norm.schedules.map((s, i) => buildSchedulePayload(uid, s, i)),
    certificates: (norm.certificates ?? []).map((c, i) => buildCertificatePayload(uid, c, i)),
    documentations: (norm.documentations ?? []).map((d, i) =>
      buildDocumentationPayload(uid, d, i)
    ),
  });
}

type BatchAction = (batch: ReturnType<typeof writeBatch>) => void;

async function commitBatchActions(actions: BatchAction[], errorPath: string): Promise<void> {
  if (actions.length === 0) return;
  for (let i = 0; i < actions.length; i += MAX_BATCH_OPS) {
    const chunk = actions.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(db);
    chunk.forEach((fn) => fn(batch));
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, errorPath);
    }
  }
}

function collectSeedSubcollectionActions(
  uid: string,
  norm: ExamAppData
): { actions: BatchAction[]; seededIds: ExistingIdsMap } {
  const actions: BatchAction[] = [];
  const seededIds = createEmptyExistingIdsMap();

  (norm.teachers ?? []).forEach((item, idx) => {
    const payload = buildTeacherPayload(uid, item, idx);
    seededIds.teachers.add(payload.id);
    const ref = doc(db, 'workspaces', uid, 'teachers', payload.id);
    actions.push((batch) =>
      batch.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    );
  });

  (norm.subjectTeachers ?? []).forEach((item, idx) => {
    const payload = buildSubjectTeacherPayload(uid, item, idx);
    seededIds.subjectTeachers.add(payload.id);
    const ref = doc(db, 'workspaces', uid, 'subjectTeachers', payload.id);
    actions.push((batch) =>
      batch.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    );
  });

  norm.committee.forEach((item, idx) => {
    const payload = buildCommitteePayload(uid, item, idx);
    seededIds.committee.add(payload.id);
    const ref = doc(db, 'workspaces', uid, 'committee', payload.id);
    actions.push((batch) =>
      batch.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    );
  });

  norm.supervisors.forEach((item, idx) => {
    const payload = buildSupervisorPayload(uid, item, idx);
    seededIds.supervisors.add(payload.id);
    const ref = doc(db, 'workspaces', uid, 'supervisors', payload.id);
    actions.push((batch) =>
      batch.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    );
  });

  norm.rooms.forEach((item, idx) => {
    const payload = buildRoomPayload(uid, item, idx);
    seededIds.rooms.add(payload.id);
    const ref = doc(db, 'workspaces', uid, 'rooms', payload.id);
    actions.push((batch) =>
      batch.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    );
  });

  norm.students.forEach((item, idx) => {
    const payload = buildStudentPayload(uid, item, idx);
    seededIds.students.add(payload.id);
    const ref = doc(db, 'workspaces', uid, 'students', payload.id);
    actions.push((batch) =>
      batch.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    );
  });

  norm.schedules.forEach((item, idx) => {
    const payload = buildSchedulePayload(uid, item, idx);
    seededIds.schedules.add(payload.id);
    const ref = doc(db, 'workspaces', uid, 'schedules', payload.id);
    actions.push((batch) =>
      batch.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    );
  });

  (norm.certificates ?? []).forEach((item, idx) => {
    const payload = buildCertificatePayload(uid, item, idx);
    seededIds.certificates.add(payload.id);
    const ref = doc(db, 'workspaces', uid, 'certificates', payload.id);
    actions.push((batch) =>
      batch.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    );
  });

  (norm.documentations ?? []).forEach((item, idx) => {
    const payload = buildDocumentationPayload(uid, item, idx);
    seededIds.documentations.add(payload.id);
    const ref = doc(db, 'workspaces', uid, 'documentations', payload.id);
    actions.push((batch) =>
      batch.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    );
  });

  return { actions, seededIds };
}

function hasAnySubcollectionItems(data: ExamAppData): boolean {
  return (
    (data.teachers?.length ?? 0) > 0 ||
    (data.subjectTeachers?.length ?? 0) > 0 ||
    (data.committee?.length ?? 0) > 0 ||
    (data.supervisors?.length ?? 0) > 0 ||
    (data.rooms?.length ?? 0) > 0 ||
    (data.students?.length ?? 0) > 0 ||
    (data.schedules?.length ?? 0) > 0 ||
    (data.certificates?.length ?? 0) > 0 ||
    (data.documentations?.length ?? 0) > 0
  );
}

export async function seedMissingSubcollectionsToFirestore(
  uid: string,
  seedData: ExamAppData
): Promise<ExistingIdsMap> {
  const norm = normalizeExamDataForCloud(seedData);
  const { actions, seededIds } = collectSeedSubcollectionActions(uid, norm);
  await commitBatchActions(actions, `workspaces/${uid}/seed`);
  return seededIds;
}

export async function seedWorkspaceToFirestore(
  uid: string,
  initialData: ExamAppData,
  ownerEmail?: string
): Promise<ExistingIdsMap> {
  const norm = normalizeExamDataForCloud(initialData);
  const workspaceRef = doc(db, 'workspaces', uid);

  // Guard against race conditions if workspace already exists on server
  try {
    const existingServerSnap = await getDocFromServer(workspaceRef);
    if (existingServerSnap.exists()) {
      return createEmptyExistingIdsMap();
    }
  } catch {
    // Proceed to create if server check was inconclusive
  }

  // Step 1: Create root workspace document FIRST so subcollection security rule `isWorkspaceAuthorized(uid)` passes.
  try {
    await setDoc(workspaceRef, {
      ...buildWorkspacePayload(uid, norm),
      memberEmails: [],
      ownerEmail: clampStr(ownerEmail ?? '', 200, ''),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${uid}`);
  }

  // Step 2: Write all subcollection documents in chunked batches.
  const { actions, seededIds } = collectSeedSubcollectionActions(uid, norm);
  await commitBatchActions(actions, `workspaces/${uid}/seed`);
  return seededIds;
}

function generateRandomJoinCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `SMP-${suffix}`;
}

export async function ensureWorkspaceJoinCode(
  workspaceId: string,
  currentJoinCode: string,
  ownerEmail: string,
  schoolName: string
): Promise<string> {
  const cleanOwnerEmail = clampStr(ownerEmail.trim().toLowerCase(), 200, '');
  const cleanSchoolName = clampStr(schoolName.trim() || 'Ruang Kerja Sekolah', 200, 'Ruang Kerja Sekolah');
  const existingCode = currentJoinCode.trim().toUpperCase();

  if (existingCode && /^[A-Z0-9_-]{8,32}$/.test(existingCode)) {
    const codeRef = doc(db, 'joinCodes', existingCode);
    try {
      const snap = await getDoc(codeRef);
      if (snap.exists() && snap.data()?.active === true) {
        return existingCode;
      }
      if (!snap.exists()) {
        await setDoc(codeRef, {
          code: existingCode,
          workspaceId,
          ownerId: workspaceId,
          ownerEmail: cleanOwnerEmail,
          schoolName: cleanSchoolName,
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return existingCode;
      }
    } catch {
      // Fall through to generate a fresh code if needed
    }
  }

  const newCode = generateRandomJoinCode();
  const batch = writeBatch(db);
  batch.set(doc(db, 'joinCodes', newCode), {
    code: newCode,
    workspaceId,
    ownerId: workspaceId,
    ownerEmail: cleanOwnerEmail,
    schoolName: cleanSchoolName,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'workspaces', workspaceId), {
    joinCode: newCode,
    ...(cleanOwnerEmail ? { ownerEmail: cleanOwnerEmail } : {}),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `joinCodes/${newCode}`);
  }
  return newCode;
}

export async function regenerateWorkspaceJoinCode(
  workspaceId: string,
  oldJoinCode: string,
  ownerEmail: string,
  schoolName: string
): Promise<string> {
  const cleanOwnerEmail = clampStr(ownerEmail.trim().toLowerCase(), 200, '');
  const cleanSchoolName = clampStr(schoolName.trim() || 'Ruang Kerja Sekolah', 200, 'Ruang Kerja Sekolah');
  const newCode = generateRandomJoinCode();
  const batch = writeBatch(db);
  batch.set(doc(db, 'joinCodes', newCode), {
    code: newCode,
    workspaceId,
    ownerId: workspaceId,
    ownerEmail: cleanOwnerEmail,
    schoolName: cleanSchoolName,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'workspaces', workspaceId), {
    joinCode: newCode,
    ...(cleanOwnerEmail ? { ownerEmail: cleanOwnerEmail } : {}),
    updatedAt: serverTimestamp(),
  });
  if (oldJoinCode && /^[A-Z0-9_-]{8,32}$/.test(oldJoinCode.trim().toUpperCase())) {
    batch.delete(doc(db, 'joinCodes', oldJoinCode.trim().toUpperCase()));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `joinCodes/${newCode}`);
  }
  return newCode;
}

async function upsertMemberAndEmailLink(
  workspaceId: string,
  memberEmail: string,
  addedByUid: string,
  ownerEmail: string,
  schoolName: string,
  joinCodeUsed?: string
): Promise<void> {
  const cleanEmail = memberEmail.trim().toLowerCase();
  const cleanOwnerEmail = clampStr(ownerEmail.trim().toLowerCase(), 200, '');
  const cleanSchoolName = clampStr(schoolName.trim() || 'Ruang Kerja Sekolah', 200, 'Ruang Kerja Sekolah');

  const memberRef = doc(db, 'workspaces', workspaceId, 'members', cleanEmail);
  const linkRef = doc(db, 'emailLinks', cleanEmail);

  const [memberSnap, linkSnap] = await Promise.all([getDoc(memberRef), getDoc(linkRef)]);

  const batch = writeBatch(db);
  if (!memberSnap.exists()) {
    batch.set(memberRef, {
      email: cleanEmail,
      workspaceId,
      ownerId: workspaceId,
      role: 'editor',
      addedBy: addedByUid,
      ...(joinCodeUsed ? { joinCode: joinCodeUsed } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (!linkSnap.exists()) {
    batch.set(linkRef, {
      email: cleanEmail,
      workspaceId,
      ownerId: workspaceId,
      ownerEmail: cleanOwnerEmail,
      schoolName: cleanSchoolName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(linkRef, {
      workspaceId,
      ownerId: workspaceId,
      ownerEmail: cleanOwnerEmail,
      schoolName: cleanSchoolName,
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
}

export async function addWorkspaceMemberEmail(
  workspaceId: string,
  memberEmail: string,
  currentMembers: string[],
  ownerUid: string,
  ownerEmail: string,
  schoolName: string
): Promise<string[]> {
  const cleanEmail = memberEmail.trim().toLowerCase();
  if (!/^[a-z0-9_.+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanEmail)) {
    throw new Error('INVALID_EMAIL');
  }
  const nextMembers = sanitizeMemberEmails([...currentMembers, cleanEmail]);
  try {
    await upsertMemberAndEmailLink(workspaceId, cleanEmail, ownerUid, ownerEmail, schoolName);
    await updateDoc(doc(db, 'workspaces', workspaceId), {
      memberEmails: nextMembers,
      ...(ownerEmail.trim()
        ? { ownerEmail: clampStr(ownerEmail.trim().toLowerCase(), 200, '') }
        : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}/members/${cleanEmail}`);
  }
  return nextMembers;
}

export async function removeWorkspaceMemberEmail(
  workspaceId: string,
  memberEmail: string,
  currentMembers: string[]
): Promise<string[]> {
  const cleanEmail = memberEmail.trim().toLowerCase();
  const nextMembers = sanitizeMemberEmails(currentMembers.filter((e) => e !== cleanEmail));
  try {
    const linkRef = doc(db, 'emailLinks', cleanEmail);
    const linkSnap = await getDoc(linkRef);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'workspaces', workspaceId, 'members', cleanEmail));
    if (linkSnap.exists() && linkSnap.data()?.workspaceId === workspaceId) {
      batch.delete(linkRef);
    }
    batch.update(doc(db, 'workspaces', workspaceId), {
      memberEmails: nextMembers,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/members/${cleanEmail}`);
  }
  return nextMembers;
}

export async function joinWorkspaceByCode(
  rawCode: string,
  userEmail: string,
  userUid: string
): Promise<SharedWorkspaceSummary> {
  const cleanCode = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{8,32}$/.test(cleanCode)) {
    throw new Error('Format kode undangan tidak valid.');
  }
  const cleanEmail = userEmail.trim().toLowerCase();
  if (!/^[a-z0-9_.+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanEmail)) {
    throw new Error('Akun harus memiliki email Google terverifikasi.');
  }

  let codeSnap;
  try {
    codeSnap = await getDoc(doc(db, 'joinCodes', cleanCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `joinCodes/${cleanCode}`);
  }

  if (!codeSnap.exists() || codeSnap.data()?.active !== true) {
    throw new Error('Kode undangan tidak ditemukan atau sudah dinonaktifkan.');
  }

  const d = codeSnap.data();
  const targetWorkspaceId = String(d.workspaceId ?? '');
  const ownerId = String(d.ownerId ?? targetWorkspaceId);
  const ownerEmail = String(d.ownerEmail ?? '');
  const schoolName = String(d.schoolName ?? 'Ruang Kerja Sekolah');

  if (!targetWorkspaceId) {
    throw new Error('Data kode undangan tidak lengkap.');
  }

  if (targetWorkspaceId !== userUid) {
    try {
      await upsertMemberAndEmailLink(
        targetWorkspaceId,
        cleanEmail,
        userUid,
        ownerEmail,
        schoolName,
        cleanCode
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `workspaces/${targetWorkspaceId}/members/${cleanEmail}`
      );
    }
  }

  return {
    workspaceId: targetWorkspaceId,
    ownerId,
    ownerEmail,
    schoolName,
    examShortTitle: 'Ujian',
    memberEmails: [],
  };
}

export async function leaveSharedWorkspace(workspaceId: string, userEmail: string): Promise<void> {
  const cleanEmail = userEmail.trim().toLowerCase();
  if (!cleanEmail) return;
  try {
    const linkRef = doc(db, 'emailLinks', cleanEmail);
    const linkSnap = await getDoc(linkRef);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'workspaces', workspaceId, 'members', cleanEmail));
    if (linkSnap.exists() && linkSnap.data()?.workspaceId === workspaceId) {
      batch.delete(linkRef);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `workspaces/${workspaceId}/members/${cleanEmail}`
    );
  }
}

export async function syncLegacyMemberEmails(
  workspaceId: string,
  legacyEmails: string[],
  ownerUid: string,
  ownerEmail: string,
  schoolName: string
): Promise<void> {
  for (const email of legacyEmails) {
    try {
      await upsertMemberAndEmailLink(workspaceId, email, ownerUid, ownerEmail, schoolName);
    } catch {
      // Ignore individual legacy migration errors
    }
  }
}

export function subscribeToWorkspaceMembers(
  workspaceId: string,
  onUpdate: (emails: string[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'workspaces', workspaceId, 'members'),
    where('ownerId', '==', workspaceId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const emails = snap.docs
        .map((d) => String(d.data()?.email ?? d.id).trim().toLowerCase())
        .filter(Boolean);
      onUpdate(sanitizeMemberEmails(emails));
    },
    () => {
      // Ignore member list read error for non-owners
    }
  );
}

export function subscribeToSharedWorkspaces(
  userEmail: string,
  currentUid: string,
  onUpdate: (workspaces: SharedWorkspaceSummary[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const normalized = userEmail.trim().toLowerCase();
  if (!normalized || !/^[a-z0-9_.+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(normalized)) {
    onUpdate([]);
    return () => {};
  }

  return onSnapshot(
    doc(db, 'emailLinks', normalized),
    (snap) => {
      if (!snap.exists()) {
        onUpdate([]);
        return;
      }
      const d = snap.data();
      const targetWorkspaceId = String(d.workspaceId ?? '');
      if (!targetWorkspaceId || targetWorkspaceId === currentUid) {
        onUpdate([]);
        return;
      }
      onUpdate([
        {
          workspaceId: targetWorkspaceId,
          ownerId: String(d.ownerId ?? targetWorkspaceId),
          ownerEmail: String(d.ownerEmail ?? ''),
          schoolName: String(d.schoolName ?? 'Ruang Kerja Sekolah'),
          examShortTitle: 'Ujian',
          memberEmails: [],
        },
      ]);
    },
    (err) => {
      if (onError) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

function diffSubcollection<T extends { id: string }, P extends { id: string; ownerId: string }>(
  uid: string,
  subName: SubcollectionName,
  nextItems: T[],
  prevItems: T[] | null,
  existingIds: Set<string>,
  buildPayload: (uid: string, item: T, idx: number) => P,
  actions: BatchAction[]
): Set<string> {
  const nextIds = new Set<string>();
  const prevPayloadById = new Map<string, string>();
  if (prevItems) {
    prevItems.forEach((item, idx) => {
      const p = buildPayload(uid, item, idx);
      prevPayloadById.set(p.id, JSON.stringify(p));
    });
  }

  nextItems.forEach((item, idx) => {
    const payload = buildPayload(uid, item, idx);
    nextIds.add(payload.id);
    const ref = doc(db, 'workspaces', uid, subName, payload.id);

    if (!existingIds.has(payload.id)) {
      actions.push((batch) =>
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      return;
    }

    const prevJson = prevPayloadById.get(payload.id);
    const nextJson = JSON.stringify(payload);
    if (!prevJson || prevJson !== nextJson) {
      const { id: _ignoreId, ownerId: _ignoreOwner, ...mutableFields } = payload;
      actions.push((batch) =>
        batch.update(ref, {
          ...mutableFields,
          updatedAt: serverTimestamp(),
        })
      );
    }
  });

  existingIds.forEach((existingId) => {
    if (!nextIds.has(existingId)) {
      const ref = doc(db, 'workspaces', uid, subName, existingId);
      actions.push((batch) => batch.delete(ref));
    }
  });

  return nextIds;
}

export async function syncExamDataToFirestore(
  uid: string,
  nextData: ExamAppData,
  prevSyncedData: ExamAppData | null,
  existingIds: ExistingIdsMap
): Promise<{ nextIds: ExistingIdsMap; fingerprint: string; normalizedData: ExamAppData }> {
  const norm = normalizeExamDataForCloud(nextData);
  const actions: BatchAction[] = [];

  const nextWorkspace = buildWorkspacePayload(uid, norm);
  const prevWorkspace = prevSyncedData
    ? buildWorkspacePayload(uid, normalizeExamDataForCloud(prevSyncedData))
    : null;

  if (!prevWorkspace || JSON.stringify(nextWorkspace) !== JSON.stringify(prevWorkspace)) {
    const wsRef = doc(db, 'workspaces', uid);
    const { ownerId: _ignoreOwner, ...mutableWsFields } = nextWorkspace;
    actions.push((batch) =>
      batch.update(wsRef, {
        ...mutableWsFields,
        updatedAt: serverTimestamp(),
      })
    );
  }

  const prevNorm = prevSyncedData ? normalizeExamDataForCloud(prevSyncedData) : null;

  const nextIds: ExistingIdsMap = {
    teachers: diffSubcollection(
      uid,
      'teachers',
      norm.teachers ?? [],
      prevNorm?.teachers ?? null,
      existingIds.teachers,
      buildTeacherPayload,
      actions
    ),
    subjectTeachers: diffSubcollection(
      uid,
      'subjectTeachers',
      norm.subjectTeachers ?? [],
      prevNorm?.subjectTeachers ?? null,
      existingIds.subjectTeachers,
      buildSubjectTeacherPayload,
      actions
    ),
    committee: diffSubcollection(
      uid,
      'committee',
      norm.committee,
      prevNorm?.committee ?? null,
      existingIds.committee,
      buildCommitteePayload,
      actions
    ),
    supervisors: diffSubcollection(
      uid,
      'supervisors',
      norm.supervisors,
      prevNorm?.supervisors ?? null,
      existingIds.supervisors,
      buildSupervisorPayload,
      actions
    ),
    rooms: diffSubcollection(
      uid,
      'rooms',
      norm.rooms,
      prevNorm?.rooms ?? null,
      existingIds.rooms,
      buildRoomPayload,
      actions
    ),
    students: diffSubcollection(
      uid,
      'students',
      norm.students,
      prevNorm?.students ?? null,
      existingIds.students,
      buildStudentPayload,
      actions
    ),
    schedules: diffSubcollection(
      uid,
      'schedules',
      norm.schedules,
      prevNorm?.schedules ?? null,
      existingIds.schedules,
      buildSchedulePayload,
      actions
    ),
    certificates: diffSubcollection(
      uid,
      'certificates',
      norm.certificates ?? [],
      prevNorm?.certificates ?? null,
      existingIds.certificates,
      buildCertificatePayload,
      actions
    ),
    documentations: diffSubcollection(
      uid,
      'documentations',
      norm.documentations ?? [],
      prevNorm?.documentations ?? null,
      existingIds.documentations,
      buildDocumentationPayload,
      actions
    ),
  };

  await commitBatchActions(actions, `workspaces/${uid}`);
  return {
    nextIds,
    fingerprint: computeExamDataFingerprint(uid, norm),
    normalizedData: norm,
  };
}

function docSortOrder(d: DocumentData): number {
  return typeof d.sortOrder === 'number' && Number.isFinite(d.sortOrder) ? d.sortOrder : 0;
}

function mapTeacherDoc(d: DocumentData): Teacher {
  return {
    id: String(d.id ?? ''),
    name: String(d.name ?? ''),
    nip: String(d.nip ?? '-'),
    ...(typeof d.rankOrPosition === 'string' && d.rankOrPosition
      ? { rankOrPosition: d.rankOrPosition }
      : {}),
    ...(typeof d.subject === 'string' && d.subject ? { subject: d.subject } : {}),
  };
}

function mapSubjectTeacherDoc(d: DocumentData): SubjectTeacherAssignment {
  return {
    id: String(d.id ?? ''),
    ...(typeof d.teacherId === 'string' && d.teacherId ? { teacherId: d.teacherId } : {}),
    teacherName: String(d.teacherName ?? ''),
    teacherNip: String(d.teacherNip ?? '-'),
    subject: String(d.subject ?? ''),
    classes: clampStringList(d.classes, 50, 40),
  };
}

function mapCommitteeDoc(d: DocumentData): CommitteeMember {
  return {
    id: String(d.id ?? ''),
    name: String(d.name ?? ''),
    nip: String(d.nip ?? '-'),
    rankOrPosition: String(d.rankOrPosition ?? ''),
    role: String(d.role ?? ''),
    duties: String(d.duties ?? ''),
  };
}

function mapSupervisorDoc(d: DocumentData): Supervisor {
  return {
    id: String(d.id ?? ''),
    code: String(d.code ?? ''),
    name: String(d.name ?? ''),
    nip: String(d.nip ?? '-'),
    ...(typeof d.subject === 'string' && d.subject ? { subject: d.subject } : {}),
  };
}

function mapRoomDoc(d: DocumentData): ExamRoom {
  return {
    id: String(d.id ?? ''),
    code: String(d.code ?? ''),
    name: String(d.name ?? ''),
    location: String(d.location ?? ''),
    capacity: typeof d.capacity === 'number' ? d.capacity : 20,
  };
}

function mapStudentDoc(d: DocumentData): Student {
  return {
    id: String(d.id ?? ''),
    participantNumber: String(d.participantNumber ?? ''),
    nisn: String(d.nisn ?? '-'),
    name: String(d.name ?? ''),
    className: String(d.className ?? '7.1'),
    gender: d.gender === 'P' ? 'P' : 'L',
    ...(typeof d.religion === 'string' && d.religion.trim()
      ? { religion: d.religion.trim() }
      : {}),
    roomId: String(d.roomId ?? ''),
    seatNumber: typeof d.seatNumber === 'number' ? d.seatNumber : 0,
  };
}

function mapScheduleDoc(d: DocumentData): ExamScheduleItem {
  return {
    id: String(d.id ?? ''),
    date: String(d.date ?? ''),
    session: typeof d.session === 'number' ? d.session : 1,
    startTime: String(d.startTime ?? ''),
    endTime: String(d.endTime ?? ''),
    subject: String(d.subject ?? ''),
    gradeScope: String(d.gradeScope ?? ''),
  };
}

function mapCertificateDoc(d: DocumentData): ChampionCertificate {
  return {
    id: String(d.id ?? ''),
    certificateNumber: String(d.certificateNumber ?? ''),
    ...(typeof d.studentId === 'string' && d.studentId ? { studentId: d.studentId } : {}),
    studentName: String(d.studentName ?? ''),
    nisn: String(d.nisn ?? '-'),
    className: String(d.className ?? '7.1'),
    rankLabel: String(d.rankLabel ?? 'Juara I'),
    ...(typeof d.averageScore === 'string' && d.averageScore
      ? { averageScore: d.averageScore }
      : {}),
    ...(typeof d.homeroomTeacher === 'string' && d.homeroomTeacher
      ? { homeroomTeacher: d.homeroomTeacher }
      : {}),
    ...(typeof d.homeroomNip === 'string' && d.homeroomNip
      ? { homeroomNip: d.homeroomNip }
      : {}),
    ...(typeof d.customNote === 'string' && d.customNote ? { customNote: d.customNote } : {}),
  };
}

function mapDocumentationDoc(d: DocumentData): ExamDocumentationItem {
  return {
    id: String(d.id ?? ''),
    date: String(d.date ?? ''),
    session: typeof d.session === 'number' ? d.session : 1,
    ...(typeof d.roomId === 'string' && d.roomId ? { roomId: d.roomId } : {}),
    subject: String(d.subject ?? ''),
    caption: String(d.caption ?? ''),
    imageDataUrl: String(d.imageDataUrl ?? ''),
  };
}

export interface WorkspaceRealtimeCallbacks {
  allowSeed?: boolean;
  ownerEmail?: string;
  getSeedData: () => ExamAppData;
  onRemoteData: (payload: {
    data: ExamAppData;
    existingIds: ExistingIdsMap;
    fingerprint: string;
    meta: WorkspaceMeta;
  }) => void;
  onSyncState: (state: 'connecting' | 'synced' | 'syncing' | 'error') => void;
  onError: (err: Error) => void;
}

export function subscribeToWorkspaceRealtime(
  workspaceId: string,
  callbacks: WorkspaceRealtimeCallbacks
): Unsubscribe {
  const allowSeed = callbacks.allowSeed !== false;
  let cancelled = false;
  let isSeeding = false;
  let seedAttempted = false;
  let subcollectionHealAttempted = false;

  let workspaceReady = false;
  let workspaceDocData: DocumentData | null = null;

  const subReady: Record<SubcollectionName, boolean> = {
    teachers: false,
    subjectTeachers: false,
    committee: false,
    supervisors: false,
    rooms: false,
    students: false,
    schedules: false,
    certificates: false,
    documentations: false,
  };

  const subDocs: Record<SubcollectionName, Array<{ id: string; data: DocumentData }>> = {
    teachers: [],
    subjectTeachers: [],
    committee: [],
    supervisors: [],
    rooms: [],
    students: [],
    schedules: [],
    certificates: [],
    documentations: [],
  };

  const tryEmitAssembled = () => {
    if (cancelled || isSeeding || !workspaceReady || !workspaceDocData) return;
    const allSubsReady = Object.values(subReady).every(Boolean);
    if (!allSubsReady) return;

    const allSubcollectionsEmpty = Object.values(subDocs).every((docs) => docs.length === 0);
    if (allowSeed && allSubcollectionsEmpty && !subcollectionHealAttempted) {
      const seedData = callbacks.getSeedData();
      if (hasAnySubcollectionItems(seedData)) {
        subcollectionHealAttempted = true;
        isSeeding = true;
        callbacks.onSyncState('syncing');
        void seedMissingSubcollectionsToFirestore(workspaceId, seedData)
          .catch((err) => {
            if (!cancelled) {
              callbacks.onSyncState('error');
              callbacks.onError(err instanceof Error ? err : new Error(String(err)));
            }
          })
          .finally(() => {
            isSeeding = false;
            tryEmitAssembled();
          });
        return;
      }
    }

    const existingIds: ExistingIdsMap = {
      teachers: new Set(subDocs.teachers.map((d) => d.id)),
      subjectTeachers: new Set(subDocs.subjectTeachers.map((d) => d.id)),
      committee: new Set(subDocs.committee.map((d) => d.id)),
      supervisors: new Set(subDocs.supervisors.map((d) => d.id)),
      rooms: new Set(subDocs.rooms.map((d) => d.id)),
      students: new Set(subDocs.students.map((d) => d.id)),
      schedules: new Set(subDocs.schedules.map((d) => d.id)),
      certificates: new Set(subDocs.certificates.map((d) => d.id)),
      documentations: new Set(subDocs.documentations.map((d) => d.id)),
    };

    const teachers = [...subDocs.teachers]
      .sort((a, b) => docSortOrder(a.data) - docSortOrder(b.data))
      .map((d) => mapTeacherDoc(d.data));

    const subjectTeachers = [...subDocs.subjectTeachers]
      .sort((a, b) => docSortOrder(a.data) - docSortOrder(b.data))
      .map((d) => mapSubjectTeacherDoc(d.data));

    const committee = [...subDocs.committee]
      .sort((a, b) => docSortOrder(a.data) - docSortOrder(b.data))
      .map((d) => mapCommitteeDoc(d.data));

    const supervisors = [...subDocs.supervisors]
      .sort((a, b) => docSortOrder(a.data) - docSortOrder(b.data))
      .map((d) => mapSupervisorDoc(d.data));

    const rooms = [...subDocs.rooms]
      .sort((a, b) => docSortOrder(a.data) - docSortOrder(b.data))
      .map((d) => mapRoomDoc(d.data));

    const students = [...subDocs.students]
      .sort((a, b) => docSortOrder(a.data) - docSortOrder(b.data))
      .map((d) => mapStudentDoc(d.data));

    const schedules = sortSchedules(subDocs.schedules.map((d) => mapScheduleDoc(d.data)));

    const certificates = [...subDocs.certificates]
      .sort((a, b) => docSortOrder(a.data) - docSortOrder(b.data))
      .map((d) => mapCertificateDoc(d.data));

    const documentations = [...subDocs.documentations]
      .sort((a, b) => docSortOrder(a.data) - docSortOrder(b.data))
      .map((d) => mapDocumentationDoc(d.data));

    const assembled: ExamAppData = {
      school: sanitizeSchool(workspaceDocData.school as Partial<SchoolConfig>),
      exam: sanitizeExam(workspaceDocData.exam as Partial<ExamConfig>),
      sk: sanitizeSk(workspaceDocData.sk as Partial<SKContent>),
      rombels:
        Array.isArray(workspaceDocData.rombels) && workspaceDocData.rombels.length > 0
          ? clampStringList(workspaceDocData.rombels, 50, 40)
          : DEFAULT_ROMBELS,
      subjects: Array.isArray(workspaceDocData.subjects)
        ? normalizeSubjectsList(workspaceDocData.subjects, 60, 150)
        : normalizeSubjectsList(
            schedules.map((s) => s.subject),
            60,
            150
          ),
      teachers,
      subjectTeachers,
      committee,
      supervisors,
      rooms,
      students,
      schedules,
      supervisorAssignments: sanitizeFlatStringMap(
        workspaceDocData.supervisorAssignments,
        1000,
        128
      ),
      grades: sanitizeFlatStringMap(workspaceDocData.grades, 10000, 30),
      homeroomTeachers: sanitizeHomeroomMap(workspaceDocData.homeroomTeachers, 50),
      certificates,
      documentations,
    };

    callbacks.onSyncState('synced');
    callbacks.onRemoteData({
      data: assembled,
      existingIds,
      fingerprint: computeExamDataFingerprint(workspaceId, assembled),
      meta: {
        workspaceId,
        ownerId: String(workspaceDocData.ownerId ?? workspaceId),
        ownerEmail: String(workspaceDocData.ownerEmail ?? ''),
        joinCode: String(workspaceDocData.joinCode ?? ''),
        memberEmails: sanitizeMemberEmails(workspaceDocData.memberEmails),
      },
    });
  };

  const reportError = (err: unknown, op: OperationType, path: string) => {
    if (cancelled) return;
    callbacks.onSyncState('error');
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  callbacks.onSyncState('connecting');

  const unsubs: Unsubscribe[] = [];

  // 1. Root workspace listener
  const wsPath = `workspaces/${workspaceId}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'workspaces', workspaceId),
      async (snap) => {
        if (cancelled) return;
        if (!snap.exists()) {
          if (snap.metadata.fromCache) return;
          workspaceDocData = null;
          workspaceReady = false;
          if (!allowSeed) {
            callbacks.onSyncState('error');
            callbacks.onError(new Error('WORKSPACE_NOT_FOUND'));
            return;
          }
          if (!seedAttempted) {
            seedAttempted = true;
            isSeeding = true;
            callbacks.onSyncState('syncing');
            try {
              await seedWorkspaceToFirestore(
                workspaceId,
                callbacks.getSeedData(),
                callbacks.ownerEmail
              );
            } catch (err) {
              if (!cancelled) {
                callbacks.onSyncState('error');
                callbacks.onError(err instanceof Error ? err : new Error(String(err)));
              }
            } finally {
              isSeeding = false;
              tryEmitAssembled();
            }
          }
          return;
        }
        workspaceDocData = snap.data();
        workspaceReady = true;
        tryEmitAssembled();
      },
      (err) => reportError(err, OperationType.GET, wsPath)
    )
  );

  // 2. Subcollection listeners (all query with where('ownerId', '==', workspaceId) to satisfy allow list rules)
  const subNames: SubcollectionName[] = [
    'teachers',
    'subjectTeachers',
    'committee',
    'supervisors',
    'rooms',
    'students',
    'schedules',
    'certificates',
    'documentations',
  ];

  subNames.forEach((subName) => {
    const subPath = `workspaces/${workspaceId}/${subName}`;
    const q = query(
      collection(db, 'workspaces', workspaceId, subName),
      where('ownerId', '==', workspaceId)
    );
    unsubs.push(
      onSnapshot(
        q,
        (snap) => {
          if (cancelled) return;
          subDocs[subName] = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
          subReady[subName] = true;
          tryEmitAssembled();
        },
        (err) => reportError(err, OperationType.LIST, subPath)
      )
    );
  });

  return () => {
    cancelled = true;
    unsubs.forEach((u) => u());
  };
}
