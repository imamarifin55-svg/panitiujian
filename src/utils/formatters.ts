import * as XLSX from 'xlsx';
import { ExamRoom, ExamScheduleItem, Student, Supervisor, Teacher } from '../types/exam';

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatDateIndo(isoDate: string, withDay = false): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return isoDate;
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  const dayName = DAYS_ID[dt.getDay()];
  const monthName = MONTHS_ID[m - 1] ?? '';
  const base = `${d} ${monthName} ${y}`;
  return withDay ? `${dayName}, ${base}` : base;
}

export function getDayNameIndo(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return '-';
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  return DAYS_ID[dt.getDay()] ?? '-';
}

export function getUniqueScheduleDates(schedules: ExamScheduleItem[]): string[] {
  const set = new Set<string>();
  schedules.forEach((s) => {
    if (s.date) set.add(s.date);
  });
  return Array.from(set).sort();
}

export function sortSchedules(schedules: ExamScheduleItem[]): ExamScheduleItem[] {
  return [...schedules].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.session !== b.session) return a.session - b.session;
    return a.startTime.localeCompare(b.startTime);
  });
}

export function sortSupervisorsByCode(supervisors: Supervisor[]): Supervisor[] {
  return [...supervisors].sort((a, b) => {
    const aCode = (a.code ?? '').trim();
    const bCode = (b.code ?? '').trim();
    if (!aCode && bCode) return 1;
    if (aCode && !bCode) return -1;
    const cmp = aCode.localeCompare(bCode, 'id', { numeric: true, sensitivity: 'base' });
    if (cmp !== 0) return cmp;
    return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
  });
}

export function sortTeachersBySupervisorCode(
  teachers: Teacher[],
  supervisors: Supervisor[]
): Teacher[] {
  const codeByName = new Map<string, string>();
  sortSupervisorsByCode(supervisors).forEach((sup) => {
    const key = sup.name.trim().toLowerCase();
    if (key && !codeByName.has(key)) {
      codeByName.set(key, (sup.code ?? '').trim());
    }
  });

  return teachers
    .map((teacher, idx) => ({
      teacher,
      idx,
      supCode: codeByName.get(teacher.name.trim().toLowerCase()),
    }))
    .sort((a, b) => {
      const aHas = a.supCode !== undefined;
      const bHas = b.supCode !== undefined;
      if (aHas && !bHas) return -1;
      if (!aHas && bHas) return 1;
      if (aHas && bHas) {
        const aCode = a.supCode ?? '';
        const bCode = b.supCode ?? '';
        if (!aCode && bCode) return 1;
        if (aCode && !bCode) return -1;
        const cmp = aCode.localeCompare(bCode, 'id', { numeric: true, sensitivity: 'base' });
        if (cmp !== 0) return cmp;
      }
      return a.idx - b.idx;
    })
    .map((entry) => entry.teacher);
}

export function addMinutesToTime(hhmm: string, minutesToAdd: number): string {
  const [h, m] = (hhmm || '09:00').split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return hhmm;
  const total = h * 60 + m + minutesToAdd;
  const nh = ((Math.floor(total / 60) % 24) + 24) % 24;
  const nm = ((total % 60) + 60) % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function getAssignmentKey(scheduleId: string, roomId: string): string {
  return `${scheduleId}__${roomId}`;
}

export interface SupervisorConflict {
  scheduleId: string;
  supervisorId: string;
  roomIds: string[];
}

export function detectSupervisorConflicts(
  schedules: ExamScheduleItem[],
  rooms: ExamRoom[],
  assignments: Record<string, string>
): SupervisorConflict[] {
  const conflicts: SupervisorConflict[] = [];

  for (const sch of schedules) {
    const bySup: Record<string, string[]> = {};
    for (const room of rooms) {
      const key = getAssignmentKey(sch.id, room.id);
      const supId = assignments[key];
      if (!supId) continue;
      if (!bySup[supId]) bySup[supId] = [];
      bySup[supId].push(room.id);
    }
    for (const [supervisorId, roomIds] of Object.entries(bySup)) {
      if (roomIds.length > 1) {
        conflicts.push({
          scheduleId: sch.id,
          supervisorId,
          roomIds,
        });
      }
    }
  }
  return conflicts;
}

export function autoAssignSupervisors(
  schedules: ExamScheduleItem[],
  rooms: ExamRoom[],
  supervisors: Supervisor[]
): Record<string, string> {
  if (supervisors.length === 0 || rooms.length === 0 || schedules.length === 0) {
    return {};
  }
  const sorted = sortSchedules(schedules);
  const orderedSupervisors = sortSupervisorsByCode(supervisors);
  const result: Record<string, string> = {};
  const dutyCount: Record<string, number> = {};
  orderedSupervisors.forEach((s) => {
    dutyCount[s.id] = 0;
  });

  sorted.forEach((sch, schIndex) => {
    const usedInSession = new Set<string>();
    rooms.forEach((room, roomIndex) => {
      const candidates = [...orderedSupervisors]
        .filter((s) => !usedInSession.has(s.id))
        .sort((a, b) => {
          const diff = (dutyCount[a.id] ?? 0) - (dutyCount[b.id] ?? 0);
          if (diff !== 0) return diff;
          const aRot =
            (orderedSupervisors.indexOf(a) + schIndex + roomIndex) % orderedSupervisors.length;
          const bRot =
            (orderedSupervisors.indexOf(b) + schIndex + roomIndex) % orderedSupervisors.length;
          return aRot - bRot;
        });

      const chosen = candidates[0];
      if (chosen) {
        result[getAssignmentKey(sch.id, room.id)] = chosen.id;
        usedInSession.add(chosen.id);
        dutyCount[chosen.id] = (dutyCount[chosen.id] ?? 0) + 1;
      }
    });
  });

  return result;
}

export function extractGradeLevel(className: string): string {
  const cleaned = className
    .trim()
    .toUpperCase()
    .replace(/^(KELAS|KLS)\s+/i, '');
  if (!cleaned) return 'Lainnya';
  const match = cleaned.match(/^(XII|XI|X|IX|VIII|VII|VI|IV|V|III|II|I|\d+)/);
  if (match) return match[1];
  return cleaned.split(/[\s\-./]+/)[0] || cleaned;
}

export function normalizeRombelName(raw: string, existingRombels: string[]): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^(kelas|kls)\.?\s*/i, '')
    .replace(/,/g, '.')
    .replace(/\s+/g, ' ');
  if (!cleaned) return existingRombels[0] ?? '7.1';
  const matched = existingRombels.find(
    (r) => r.toLowerCase() === cleaned.toLowerCase()
  );
  return matched ?? cleaned;
}

function finalizeRoomAssignments(
  roomBuckets: Record<string, Student[]>,
  rooms: ExamRoom[],
  prefix: string
): Student[] {
  const cleanPrefix = prefix.trim() || '12-13-025';
  const result: Student[] = [];
  let globalSeq = 0;

  rooms.forEach((room) => {
    const list = roomBuckets[room.id] ?? [];
    list.forEach((student, seatIdx) => {
      globalSeq += 1;
      const seqNum = String(globalSeq).padStart(3, '0');
      result.push({
        ...student,
        roomId: room.id,
        seatNumber: seatIdx + 1,
        participantNumber: `${cleanPrefix}-${seqNum}`,
      });
    });
  });

  return result;
}

export function buildRoomsFromRombels(rombels: string[], capacity = 36): ExamRoom[] {
  const safeCap = Math.max(1, Math.round(capacity) || 36);
  return rombels.map((rb, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return {
      id: `room_${idx + 1}`,
      code: `R-${num}`,
      name: `Ruang ${num}`,
      location: `Ruang Kelas ${rb}`,
      capacity: safeCap,
    };
  });
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findMatchingRoomForRombel(
  className: string,
  rombels: string[],
  rooms: ExamRoom[]
): ExamRoom | undefined {
  if (rooms.length === 0) return undefined;
  const cleanClass = className.trim();
  if (cleanClass) {
    const tokenRegex = new RegExp(`(^|[^a-z0-9])${escapeRegExp(cleanClass)}([^a-z0-9]|$)`, 'i');
    const byLocation = rooms.find(
      (r) => tokenRegex.test(r.location) || tokenRegex.test(r.name)
    );
    if (byLocation) return byLocation;

    const rombelIdx = rombels.findIndex(
      (rb) => rb.trim().toLowerCase() === cleanClass.toLowerCase()
    );
    if (rombelIdx >= 0 && rombelIdx < rooms.length) {
      return rooms[rombelIdx];
    }
  }
  return undefined;
}

export function autoDistributeByRombelRoom(
  students: Student[],
  rombels: string[],
  rooms: ExamRoom[],
  prefix: string
): Student[] {
  if (rooms.length === 0 || students.length === 0) return students;

  const buckets: Record<string, Student[]> = {};
  rooms.forEach((r) => {
    buckets[r.id] = [];
  });

  const sorted = [...students].sort((a, b) => {
    const c = a.className.localeCompare(b.className);
    return c !== 0 ? c : a.name.localeCompare(b.name);
  });

  sorted.forEach((student) => {
    const matched = findMatchingRoomForRombel(student.className, rombels, rooms);
    const fallback = rooms[rooms.length - 1];
    const targetRoom = matched ?? fallback;
    if (targetRoom) {
      buckets[targetRoom.id].push(student);
    }
  });

  return finalizeRoomAssignments(buckets, rooms, prefix);
}

export function autoDistributeStudents(
  students: Student[],
  rooms: ExamRoom[],
  prefix: string,
  mode: 'sequential' | 'by-class' = 'sequential'
): Student[] {
  if (rooms.length === 0 || students.length === 0) return students;

  const ordered = [...students].sort((a, b) => {
    if (mode === 'by-class') {
      const c = a.className.localeCompare(b.className);
      if (c !== 0) return c;
    }
    return a.name.localeCompare(b.name);
  });

  const buckets: Record<string, Student[]> = {};
  rooms.forEach((r) => {
    buckets[r.id] = [];
  });

  let roomIdx = 0;
  ordered.forEach((student) => {
    while (
      roomIdx < rooms.length - 1 &&
      buckets[rooms[roomIdx].id].length >= rooms[roomIdx].capacity
    ) {
      roomIdx += 1;
    }
    buckets[rooms[roomIdx].id].push(student);
  });

  return finalizeRoomAssignments(buckets, rooms, prefix);
}

/**
 * Campur 2 Tingkat 50% : 50% dengan posisi meja selang-seling (Meja 1: A, Meja 2: B, dst.).
 * Siswa di luar gradeA/gradeB (jika ada) ditempatkan ke sisa kursi/ruang berikutnya.
 */
export function autoDistributeMixedTwoGroups(
  students: Student[],
  rooms: ExamRoom[],
  prefix: string,
  gradeA: string,
  gradeB: string,
  spreadEvenly = true
): Student[] {
  if (rooms.length === 0 || students.length === 0) return students;

  const sortFn = (a: Student, b: Student) => {
    const c = a.className.localeCompare(b.className);
    return c !== 0 ? c : a.name.localeCompare(b.name);
  };

  const groupA = students.filter((s) => extractGradeLevel(s.className) === gradeA).sort(sortFn);
  const groupB = students.filter((s) => extractGradeLevel(s.className) === gradeB).sort(sortFn);
  const others = students
    .filter((s) => {
      const g = extractGradeLevel(s.className);
      return g !== gradeA && g !== gradeB;
    })
    .sort(sortFn);

  const buckets: Record<string, Student[]> = {};
  rooms.forEach((r) => {
    buckets[r.id] = [];
  });

  // Interleave groupA & groupB into paired sequence [A1, B1, A2, B2, ...]
  const interleavedPair: Student[] = [];
  let iA = 0;
  let iB = 0;
  while (iA < groupA.length || iB < groupB.length) {
    if (iA < groupA.length) interleavedPair.push(groupA[iA++]);
    if (iB < groupB.length) interleavedPair.push(groupB[iB++]);
  }

  if (spreadEvenly && others.length === 0) {
    // Distribute A and B evenly across all rooms while keeping 50:50 alternating seats per room
    const totalRooms = rooms.length;
    const perRoomA = Math.ceil(groupA.length / totalRooms);
    const perRoomB = Math.ceil(groupB.length / totalRooms);
    let idxA = 0;
    let idxB = 0;

    rooms.forEach((room) => {
      const roomList: Student[] = [];
      let countA = 0;
      let countB = 0;
      while (roomList.length < room.capacity && (idxA < groupA.length || idxB < groupB.length)) {
        const canA = idxA < groupA.length && countA < perRoomA;
        const canB = idxB < groupB.length && countB < perRoomB;
        if (!canA && !canB) break;
        if (canA) {
          roomList.push(groupA[idxA++]);
          countA += 1;
        }
        if (roomList.length < room.capacity && canB) {
          roomList.push(groupB[idxB++]);
          countB += 1;
        }
      }
      buckets[room.id] = roomList;
    });

    // Overflow fallback if any room hit capacity early
    const leftovers = [...groupA.slice(idxA), ...groupB.slice(idxB)];
    let rIdx = 0;
    leftovers.forEach((stu) => {
      while (rIdx < rooms.length - 1 && buckets[rooms[rIdx].id].length >= rooms[rIdx].capacity) {
        rIdx += 1;
      }
      buckets[rooms[rIdx].id].push(stu);
    });
  } else {
    // Fill rooms sequentially with interleaved A & B pairs first, then remaining others
    let roomIdx = 0;
    const combined = [...interleavedPair, ...others];
    combined.forEach((stu) => {
      while (
        roomIdx < rooms.length - 1 &&
        buckets[rooms[roomIdx].id].length >= rooms[roomIdx].capacity
      ) {
        roomIdx += 1;
      }
      buckets[rooms[roomIdx].id].push(stu);
    });
  }

  return finalizeRoomAssignments(buckets, rooms, prefix);
}

/**
 * Campur semua tingkat merata (round-robin selang-seling) ke seluruh ruang.
 */
export function autoDistributeMixedAllGrades(
  students: Student[],
  rooms: ExamRoom[],
  prefix: string
): Student[] {
  if (rooms.length === 0 || students.length === 0) return students;

  const byGrade: Record<string, Student[]> = {};
  students.forEach((s) => {
    const g = extractGradeLevel(s.className);
    if (!byGrade[g]) byGrade[g] = [];
    byGrade[g].push(s);
  });

  const gradeKeys = Object.keys(byGrade).sort();
  gradeKeys.forEach((g) => {
    byGrade[g].sort((a, b) => {
      const c = a.className.localeCompare(b.className);
      return c !== 0 ? c : a.name.localeCompare(b.name);
    });
  });

  const interleaved: Student[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const g of gradeKeys) {
      const next = byGrade[g].shift();
      if (next) {
        interleaved.push(next);
        added = true;
      }
    }
  }

  const buckets: Record<string, Student[]> = {};
  rooms.forEach((r) => {
    buckets[r.id] = [];
  });

  let roomIdx = 0;
  interleaved.forEach((stu) => {
    while (
      roomIdx < rooms.length - 1 &&
      buckets[rooms[roomIdx].id].length >= rooms[roomIdx].capacity
    ) {
      roomIdx += 1;
    }
    buckets[rooms[roomIdx].id].push(stu);
  });

  return finalizeRoomAssignments(buckets, rooms, prefix);
}

export const STANDARD_RELIGIONS = [
  'Islam',
  'Kristen',
  'Katolik',
  'Hindu',
  'Buddha',
  'Konghucu',
] as const;

export function normalizeReligionName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned || cleaned === '-') return '';
  const lower = cleaned.toLowerCase();
  if (lower === 'islam' || lower === 'muslim' || lower === 'isl') return 'Islam';
  if (
    lower === 'kristen' ||
    lower === 'protestan' ||
    lower === 'kristen protestan' ||
    lower === 'kris'
  ) {
    return 'Kristen';
  }
  if (
    lower === 'katolik' ||
    lower === 'khatolik' ||
    lower === 'katholik' ||
    lower === 'kristen katolik'
  ) {
    return 'Katolik';
  }
  if (lower === 'hindu') return 'Hindu';
  if (lower === 'buddha' || lower === 'budha') return 'Buddha';
  if (lower === 'konghucu' || lower === 'khonghucu' || lower === 'kong hu cu') {
    return 'Konghucu';
  }
  return cleaned
    .split(' ')
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
    .join(' ')
    .slice(0, 40);
}

export function downloadStudentExcelTemplate(rombels: string[]): void {
  const sampleRows = [
    {
      No: 1,
      NISN: '009124001',
      'Nama Lengkap': 'Aditya Pratama Putra',
      Rombel: rombels[0] ?? '7.1',
      'L/P': 'L',
      Agama: 'Islam',
    },
    {
      No: 2,
      NISN: '009124002',
      'Nama Lengkap': 'Aisyah Zahra Ramadhani',
      Rombel: rombels[1] ?? '7.2',
      'L/P': 'P',
      Agama: 'Islam',
    },
    {
      No: 3,
      NISN: '008124003',
      'Nama Lengkap': 'Bagas Saputra Wijaya',
      Rombel: rombels[4] ?? '8.1',
      'L/P': 'L',
      Agama: 'Kristen',
    },
    {
      No: 4,
      NISN: '007124004',
      'Nama Lengkap': 'Citra Kirana Dewi',
      Rombel: rombels[8] ?? '9.1',
      'L/P': 'P',
      Agama: 'Katolik',
    },
  ];

  const wb = XLSX.utils.book_new();
  const wsData = XLSX.utils.json_to_sheet(sampleRows);
  wsData['!cols'] = [
    { wch: 6 },
    { wch: 16 },
    { wch: 32 },
    { wch: 12 },
    { wch: 8 },
    { wch: 14 },
  ];
  // Force text format on Rombel and NISN cells in sample rows
  for (let r = 1; r <= sampleRows.length; r++) {
    const nisCell = wsData[XLSX.utils.encode_cell({ r, c: 1 })];
    if (nisCell) nisCell.t = 's';
    const rombelCell = wsData[XLSX.utils.encode_cell({ r, c: 3 })];
    if (rombelCell) {
      rombelCell.t = 's';
      rombelCell.z = '@';
    }
  }
  XLSX.utils.book_append_sheet(wb, wsData, 'Data Peserta');

  const rombelRows = rombels.map((r, idx) => ({
    No: idx + 1,
    'Nama Rombel': r,
    Tingkat: extractGradeLevel(r),
  }));
  const wsRombel = XLSX.utils.json_to_sheet(rombelRows);
  wsRombel['!cols'] = [{ wch: 6 }, { wch: 16 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsRombel, 'Daftar Rombel');

  const religionRows = STANDARD_RELIGIONS.map((ag, idx) => ({
    No: idx + 1,
    Agama: ag,
  }));
  const wsReligion = XLSX.utils.json_to_sheet(religionRows);
  wsReligion['!cols'] = [{ wch: 6 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsReligion, 'Daftar Agama');

  XLSX.writeFile(wb, 'Template_Impor_Peserta_Ujian.xlsx');
}

export interface ParsedExcelStudentsResult {
  students: Omit<Student, 'id' | 'roomId' | 'seatNumber' | 'participantNumber'>[];
  detectedRombels: string[];
}

export function parseStudentExcelFile(
  buffer: ArrayBuffer,
  existingRombels: string[]
): ParsedExcelStudentsResult {
  const wb = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) {
    return { students: [], detectedRombels: [] };
  }
  const sheet = wb.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  const students: Omit<Student, 'id' | 'roomId' | 'seatNumber' | 'participantNumber'>[] = [];
  const rombelSet = new Set<string>();

  for (const row of rows) {
    const entries = Object.entries(row);
    const findVal = (keywords: string[]): string => {
      for (const [k, v] of entries) {
        const kl = k.trim().toLowerCase();
        if (keywords.some((kw) => kl.includes(kw))) {
          return String(v ?? '').trim();
        }
      }
      return '';
    };

    const name = findVal(['nama lengkap', 'nama siswa', 'nama peserta', 'nama']);
    if (!name) continue;

    const nisn = findVal(['nisn', 'nis', 'nomor induk']) || '-';
    const rawRombel = findVal(['rombel', 'kelas', 'kls']);
    const className = normalizeRombelName(rawRombel, existingRombels);
    const rawGender = (findVal(['l/p', 'jk', 'jenis kelamin', 'kelamin', 'gender']) || 'L').toUpperCase();
    const gender: 'L' | 'P' = rawGender.startsWith('P') || rawGender === 'W' ? 'P' : 'L';
    const rawReligion = findVal(['agama', 'religion', 'kepercayaan', 'religi']);
    const religion = normalizeReligionName(rawReligion);

    rombelSet.add(className);
    students.push({
      nisn,
      name,
      className,
      gender,
      ...(religion ? { religion } : {}),
    });
  }

  return {
    students,
    detectedRombels: Array.from(rombelSet),
  };
}

export function parseDelimitedSupervisors(raw: string): Omit<Supervisor, 'id'>[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: Omit<Supervisor, 'id'>[] = [];
  lines.forEach((line, idx) => {
    const sep = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
    const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 1) return;
    const firstLower = cols[0].toLowerCase();
    if (firstLower.includes('nama') || firstLower === 'no') return;
    parsed.push({
      name: cols[0] || 'Guru Pengawas',
      nip: cols[1] || '-',
      code:
        cols.length >= 4
          ? cols[3] || String(idx + 1).padStart(2, '0')
          : cols[2] || String(idx + 1).padStart(2, '0'),
    });
  });
  return parsed;
}

export function downloadTeacherExcelTemplate(): void {
  const sampleRows = [
    {
      No: 1,
      'Nama Lengkap & Gelar': 'Drs. H. Ahmad Fauzi, M.Pd.',
      'NIP / NUPTK': '19680514 199403 1 007',
      'Jabatan Dinas / Pangkat': 'Kepala Sekolah / Pembina Tk. I',
      'Mata Pelajaran': '-',
    },
    {
      No: 2,
      'Nama Lengkap & Gelar': 'Imam Arifin, S.Pd., M.Pd.',
      'NIP / NUPTK': '19810817 200801 1 012',
      'Jabatan Dinas / Pangkat': 'Wakil Kepala Sekolah / Pembina',
      'Mata Pelajaran': 'Matematika',
    },
    {
      No: 3,
      'Nama Lengkap & Gelar': 'Siti Aminah, S.Pd.',
      'NIP / NUPTK': '19850719 201001 2 011',
      'Jabatan Dinas / Pangkat': 'Guru Bahasa Indonesia / Penata',
      'Mata Pelajaran': 'Bahasa Indonesia',
    },
    {
      No: 4,
      'Nama Lengkap & Gelar': 'Budi Santoso, S.Pd.',
      'NIP / NUPTK': '19820312 200902 1 003',
      'Jabatan Dinas / Pangkat': 'Guru Matematika / Penata Tk. I',
      'Mata Pelajaran': 'Matematika',
    },
  ];

  const wb = XLSX.utils.book_new();
  const wsData = XLSX.utils.json_to_sheet(sampleRows);
  wsData['!cols'] = [
    { wch: 6 },
    { wch: 32 },
    { wch: 24 },
    { wch: 32 },
    { wch: 22 },
  ];

  // Force text format on NIP/NUPTK cells so Excel does not convert long numbers to scientific notation
  for (let r = 1; r <= sampleRows.length; r++) {
    const nipCell = wsData[XLSX.utils.encode_cell({ r, c: 2 })];
    if (nipCell) {
      nipCell.t = 's';
      nipCell.z = '@';
    }
  }
  XLSX.utils.book_append_sheet(wb, wsData, 'Data Pokok Guru');

  const guideRows = [
    { Kolom: 'Nama Lengkap & Gelar', Keterangan: 'Wajib diisi. Nama lengkap guru/staf beserta gelar akademik.' },
    { Kolom: 'NIP / NUPTK', Keterangan: 'Opsional. Disarankan format teks agar angka tidak berubah format di Excel.' },
    { Kolom: 'Jabatan Dinas / Pangkat', Keterangan: 'Opsional. Dipakai otomatis saat guru dipilih menjadi Panitia Ujian.' },
    { Kolom: 'Mata Pelajaran', Keterangan: 'Opsional. Dipakai sebagai keterangan mapel saat guru dipilih menjadi Pengawas Ruang.' },
  ];
  const wsGuide = XLSX.utils.json_to_sheet(guideRows);
  wsGuide['!cols'] = [{ wch: 26 }, { wch: 68 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Petunjuk Pengisian');

  XLSX.writeFile(wb, 'Template_Impor_Data_Guru.xlsx');
}

export function parseTeacherExcelFile(buffer: ArrayBuffer): Omit<Teacher, 'id'>[] {
  const wb = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) return [];

  const sheet = wb.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  const teachers: Omit<Teacher, 'id'>[] = [];
  for (const row of rows) {
    const entries = Object.entries(row);
    const findVal = (keywords: string[]): string => {
      for (const [k, v] of entries) {
        const kl = k.trim().toLowerCase();
        if (keywords.some((kw) => kl.includes(kw))) {
          return String(v ?? '').trim();
        }
      }
      return '';
    };

    const name = findVal(['nama lengkap', 'nama guru', 'nama pegawai', 'nama']);
    if (!name) continue;

    const nip = findVal(['nip', 'nuptk', 'nig', 'nik']) || '-';
    const rankOrPosition = findVal(['jabatan', 'pangkat', 'golongan', 'status']);
    const subject = findVal(['mata pelajaran', 'mapel', 'bidang studi', 'pelajaran']);

    teachers.push({
      name: name.slice(0, 150),
      nip: nip.slice(0, 60),
      ...(rankOrPosition ? { rankOrPosition: rankOrPosition.slice(0, 150) } : {}),
      ...(subject ? { subject: subject.slice(0, 120) } : {}),
    });
  }

  return teachers;
}

