import React, { useMemo, useState } from 'react';
import { Printer, Download, Save, Check, BookOpen, Users } from 'lucide-react';
import * as XLSX from 'xlsx';
import { ExamAppData, NavSection, Student, SubjectTeacherAssignment } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import { STANDARD_RELIGIONS, formatDateIndo, sortSchedules } from '../../utils/formatters';

interface DocDaftarNilaiProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
  onSave: () => void;
  onNavigate?: (section: NavSection) => void;
}

const UNSPECIFIED_RELIGION = 'Belum Diisi';

function isReligionSubject(subject: string): boolean {
  const lower = subject.trim().toLowerCase();
  return lower.includes('agama') || /\b(pai|pak|pabp|pah|pab|pakh)\b/i.test(lower);
}

function findSubjectTeacher(
  assignments: SubjectTeacherAssignment[],
  subject: string,
  rombel?: string
): SubjectTeacherAssignment | undefined {
  const targetSubj = subject.trim().toLowerCase();
  if (!targetSubj) return undefined;
  const matchingSubject = assignments.filter(
    (a) => a.subject.trim().toLowerCase() === targetSubj
  );
  if (matchingSubject.length === 0) return undefined;

  if (rombel) {
    const targetClass = rombel.trim().toLowerCase();
    const exactMatch = matchingSubject.find((a) =>
      a.classes.some((c) => c.trim().toLowerCase() === targetClass)
    );
    if (exactMatch) return exactMatch;
  }

  return matchingSubject.find((a) => a.classes.length === 0);
}

interface DaftarNilaiSheet {
  key: string;
  shortKey: string;
  subject: string;
  rombel?: string;
  scheduleDate: string;
  titleLabel: string;
  titleValue: string;
  students: Student[];
  isReligionSheet: boolean;
  religionLabel: string;
  showReligionColumn: boolean;
}

export const DocDaftarNilai: React.FC<DocDaftarNilaiProps> = ({
  data,
  onUpdate,
  onSave,
  onNavigate,
}) => {
  const sortedSchedules = useMemo(() => sortSchedules(data.schedules), [data.schedules]);

  const subjects = useMemo(() => {
    const set = new Set<string>();
    sortedSchedules.forEach((s) => {
      if (s.subject?.trim()) set.add(s.subject.trim());
    });
    (data.subjects ?? []).forEach((subj) => {
      if (subj?.trim()) set.add(subj.trim());
    });
    return Array.from(set);
  }, [sortedSchedules, data.subjects]);

  const availableReligions = useMemo(() => {
    const standardOrder = [...STANDARD_RELIGIONS] as string[];
    const present = new Set<string>();
    data.students.forEach((s) => {
      const rel = s.religion?.trim();
      if (rel) present.add(rel);
    });
    const combined = Array.from(new Set([...standardOrder, ...present]));
    return combined.sort((a, b) => {
      const ia = standardOrder.indexOf(a);
      const ib = standardOrder.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b, 'id');
    });
  }, [data.students]);

  const missingReligionCount = useMemo(
    () => data.students.filter((s) => !s.religion?.trim()).length,
    [data.students]
  );

  const [groupBy, setGroupBy] = useState<'rombel' | 'room'>('rombel');
  const [selectedRombel, setSelectedRombel] = useState<string>('ALL');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>(
    sortedSchedules[0]?.subject ?? 'ALL'
  );
  // 'split' = pisah otomatis per agama, 'whole' = utuh 1 kelas, atau nama agama spesifik
  const [religionMode, setReligionMode] = useState<string>('split');
  const [teacherName, setTeacherName] = useState<string>('');
  const [teacherNip, setTeacherNip] = useState<string>('');
  const [savedFeedback, setSavedFeedback] = useState(false);

  const gradesMap = data.grades ?? {};
  const gradeKey = (subject: string, studentId: string) => `${subject}__${studentId}`;

  const handleScoreChange = (subject: string, studentId: string, value: string) => {
    const key = gradeKey(subject, studentId);
    onUpdate((prev) => ({
      ...prev,
      grades: {
        ...(prev.grades ?? {}),
        [key]: value,
      },
    }));
  };

  const handleManualSave = () => {
    onSave();
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const effectiveSubject =
    selectedSubject === 'ALL' || subjects.includes(selectedSubject)
      ? selectedSubject
      : subjects[0] ?? 'ALL';

  const targetSubjects = useMemo(() => {
    if (effectiveSubject === 'ALL') {
      return subjects.length > 0 ? subjects : ['Mata Pelajaran'];
    }
    return [effectiveSubject];
  }, [effectiveSubject, subjects]);

  const hasReligionInTarget = useMemo(
    () => targetSubjects.some(isReligionSubject),
    [targetSubjects]
  );

  const scheduleBySubject = useMemo(() => {
    const map: Record<string, (typeof sortedSchedules)[number]> = {};
    sortedSchedules.forEach((s) => {
      if (s.subject && !map[s.subject]) {
        map[s.subject] = s;
      }
    });
    return map;
  }, [sortedSchedules]);

  const sheets = useMemo<DaftarNilaiSheet[]>(() => {
    const standardOrder = [...STANDARD_RELIGIONS] as string[];
    const isSingleSelection =
      groupBy === 'rombel' ? selectedRombel !== 'ALL' : selectedRoomId !== 'ALL';

    const buildSheetsForUnit = (
      unitKey: string,
      unitShort: string,
      titleLabel: string,
      titleValue: string,
      rombel: string | undefined,
      students: Student[]
    ): DaftarNilaiSheet[] => {
      return targetSubjects.flatMap((subj) => {
        const scheduleDate = scheduleBySubject[subj]?.date ?? data.exam.startDate;
        const religionSubj = isReligionSubject(subj);

        if (!religionSubj || religionMode === 'whole') {
          return [
            {
              key: `${unitKey}__${subj}`,
              shortKey: `${unitShort}_${subj}`,
              subject: subj,
              rombel,
              scheduleDate,
              titleLabel,
              titleValue,
              students,
              isReligionSheet: religionSubj,
              religionLabel: religionSubj ? 'Semua Agama (Utuh 1 Kelas)' : '',
              showReligionColumn: religionSubj,
            },
          ];
        }

        if (religionMode === 'split') {
          if (students.length === 0) {
            return [
              {
                key: `${unitKey}__${subj}__empty`,
                shortKey: `${unitShort}_${subj}`,
                subject: subj,
                rombel,
                scheduleDate,
                titleLabel,
                titleValue,
                students: [],
                isReligionSheet: true,
                religionLabel: 'Semua Agama',
                showReligionColumn: false,
              },
            ];
          }

          const grouped = new Map<string, Student[]>();
          students.forEach((stu) => {
            const rel = stu.religion?.trim() || UNSPECIFIED_RELIGION;
            const list = grouped.get(rel);
            if (list) list.push(stu);
            else grouped.set(rel, [stu]);
          });

          const sortedKeys = Array.from(grouped.keys()).sort((a, b) => {
            if (a === UNSPECIFIED_RELIGION) return 1;
            if (b === UNSPECIFIED_RELIGION) return -1;
            const ia = standardOrder.indexOf(a);
            const ib = standardOrder.indexOf(b);
            if (ia !== -1 && ib !== -1) return ia - ib;
            if (ia !== -1) return -1;
            if (ib !== -1) return 1;
            return a.localeCompare(b, 'id');
          });

          return sortedKeys.map((relName) => ({
            key: `${unitKey}__${subj}__${relName}`,
            shortKey: `${unitShort}_Agama_${relName}`,
            subject: subj,
            rombel,
            scheduleDate,
            titleLabel,
            titleValue,
            students: grouped.get(relName) ?? [],
            isReligionSheet: true,
            religionLabel: relName,
            showReligionColumn: false,
          }));
        }

        // Specific religion filter
        const filtered = students.filter(
          (stu) => (stu.religion?.trim() || '').toLowerCase() === religionMode.toLowerCase()
        );
        if (filtered.length === 0 && !isSingleSelection) {
          return [];
        }
        return [
          {
            key: `${unitKey}__${subj}__${religionMode}`,
            shortKey: `${unitShort}_Agama_${religionMode}`,
            subject: subj,
            rombel,
            scheduleDate,
            titleLabel,
            titleValue,
            students: filtered,
            isReligionSheet: true,
            religionLabel: religionMode,
            showReligionColumn: false,
          },
        ];
      });
    };

    if (groupBy === 'rombel') {
      const targetRombels =
        selectedRombel === 'ALL'
          ? data.rombels
          : data.rombels.filter((r) => r === selectedRombel);
      return targetRombels.flatMap((rb) => {
        const students = data.students
          .filter((s) => s.className === rb)
          .sort((a, b) => a.name.localeCompare(b.name));
        return buildSheetsForUnit(rb, rb, 'Kelas / Rombel', rb, rb, students);
      });
    }

    const targetRooms =
      selectedRoomId === 'ALL'
        ? data.rooms
        : data.rooms.filter((r) => r.id === selectedRoomId);
    return targetRooms.flatMap((room) => {
      const students = data.students
        .filter((s) => s.roomId === room.id)
        .sort((a, b) => a.seatNumber - b.seatNumber);
      const uniqueClasses = Array.from(
        new Set(students.map((s) => s.className).filter(Boolean))
      );
      const roomRombel =
        uniqueClasses.length === 1
          ? uniqueClasses[0]
          : data.rombels.find((rb) =>
              room.location.toLowerCase().includes(rb.toLowerCase())
            );
      return buildSheetsForUnit(
        room.id,
        room.code || room.name,
        'Ruang Ujian',
        `${room.name} (${room.location})`,
        roomRombel,
        students
      );
    });
  }, [
    groupBy,
    selectedRombel,
    selectedRoomId,
    targetSubjects,
    religionMode,
    scheduleBySubject,
    data.rombels,
    data.rooms,
    data.students,
    data.exam.startDate,
  ]);

  const handleExportExcel = () => {
    if (sheets.length === 0) return;
    const wb = XLSX.utils.book_new();
    const usedNames = new Set<string>();
    sheets.forEach((sheet, idx) => {
      const rows = sheet.students.map((stu, stuIdx) => {
        const raw = gradesMap[gradeKey(sheet.subject, stu.id)] ?? '';
        const num = raw !== '' && !isNaN(Number(raw)) ? Number(raw) : '';
        return {
          No: stuIdx + 1,
          'No. Peserta': stu.participantNumber || '-',
          NISN: stu.nisn,
          'Nama Peserta Didik': stu.name,
          Rombel: stu.className,
          'L/P': stu.gender,
          ...(sheet.isReligionSheet ? { Agama: stu.religion || '-' } : {}),
          Nilai: num,
          Keterangan: '',
        };
      });
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = sheet.isReligionSheet
        ? [
            { wch: 5 },
            { wch: 16 },
            { wch: 14 },
            { wch: 30 },
            { wch: 10 },
            { wch: 6 },
            { wch: 13 },
            { wch: 10 },
            { wch: 16 },
          ]
        : [
            { wch: 5 },
            { wch: 16 },
            { wch: 14 },
            { wch: 30 },
            { wch: 10 },
            { wch: 6 },
            { wch: 10 },
            { wch: 16 },
          ];
      const baseName =
        sheet.shortKey.replace(/[\\/?*[\]:]/g, '-').slice(0, 27) || `Nilai_${idx + 1}`;
      let safeName = baseName;
      let suffix = 2;
      while (usedNames.has(safeName)) {
        const suffixStr = `_${suffix++}`;
        safeName = `${baseName.slice(0, 31 - suffixStr.length)}${suffixStr}`;
      }
      usedNames.add(safeName);
      XLSX.utils.book_append_sheet(wb, ws, safeName);
    });
    const fileLabel =
      effectiveSubject === 'ALL'
        ? 'Semua_Mapel'
        : effectiveSubject.replace(/\s+/g, '_');
    const religionSuffix =
      hasReligionInTarget && religionMode !== 'whole'
        ? `_${religionMode === 'split' ? 'Per_Agama' : religionMode.replace(/\s+/g, '_')}`
        : '';
    XLSX.writeFile(wb, `Daftar_Nilai_${fileLabel}${religionSuffix}.xlsx`);
  };

  const paperClass = data.exam.paperSize === 'F4' ? 'paper-sheet paper-sheet-f4' : 'paper-sheet';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-slate-900">10. Daftar Nilai Siswa</h1>
            <p className="text-xs text-slate-500">
              Cetak per Rombel (7.1–9.4) atau per Ruang Ujian, termasuk opsi Semua Mapel &amp; pemisahan otomatis per Agama untuk Pendidikan Agama.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('subject-teachers')}
                className="px-3.5 py-2 text-xs font-medium text-[#0A2E73] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" /> Atur Guru Mapel ({data.subjectTeachers?.length ?? 0})
              </button>
            )}
            <button
              type="button"
              onClick={handleManualSave}
              className="px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {savedFeedback ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              {savedFeedback ? 'Nilai Tersimpan' : 'Simpan Nilai'}
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={sheets.length === 0}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Ekspor Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Cetak / PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Kelompokkan Berdasarkan</label>
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value as 'rombel' | 'room')}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="rombel">Per Rombel (Kelas 7.1–9.4)</option>
              <option value="room">Per Ruang Ujian</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              {groupBy === 'rombel' ? 'Pilih Rombel' : 'Pilih Ruang'}
            </label>
            {groupBy === 'rombel' ? (
              <select
                value={selectedRombel}
                onChange={(e) => setSelectedRombel(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">Semua Rombel ({data.rombels.length})</option>
                {data.rombels.map((rb) => (
                  <option key={rb} value={rb}>
                    Kelas {rb}
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">Semua Ruang ({data.rooms.length})</option>
                {data.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Mata Pelajaran</label>
            <select
              value={effectiveSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">Semua Mapel ({subjects.length})</option>
              {subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Guru Mapel (Opsional / Timpa Otomatis)
            </label>
            <input
              type="text"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder="Otomatis dari menu Guru Mapel"
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              NIP Guru (Opsional / Timpa)
            </label>
            <input
              type="text"
              value={teacherNip}
              onChange={(e) => setTeacherNip(e.target.value)}
              placeholder="Otomatis dari menu Guru Mapel"
              className="w-full px-2.5 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {/* Mode Pendidikan Agama */}
        {hasReligionInTarget && (
          <div className="pt-2 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-blue-50/70 border border-blue-200/80 rounded-lg px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold text-[#0A2E73]">
                Mode Pendidikan Agama:
              </span>
              <select
                value={religionMode}
                onChange={(e) => setReligionMode(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-medium border border-blue-300 rounded-lg bg-white text-slate-800"
              >
                <option value="split">Pisah Khusus per Agama (Otomatis dari Data Siswa)</option>
                <option value="whole">Utuh 1 Kelas (Semua Agama Digabung)</option>
                {availableReligions.map((rel) => (
                  <option key={rel} value={rel}>
                    Khusus Agama {rel}
                  </option>
                ))}
              </select>
            </div>

            {missingReligionCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-800">
                <span>
                  {missingReligionCount} siswa belum memiliki kolom Agama (silakan lengkapi atau unggah ulang Excel dengan kolom Agama).
                </span>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('rooms-students')}
                    className="px-2.5 py-1 font-semibold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-md inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Users className="w-3 h-3" /> Lengkapi Data Siswa
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Printable Sheets */}
      <div className="overflow-x-auto pb-4 space-y-6">
        {sheets.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
            {hasReligionInTarget && religionMode !== 'split' && religionMode !== 'whole'
              ? `Tidak ditemukan peserta beragama ${religionMode} pada filter kelas/ruang yang dipilih.`
              : 'Belum ada data rombel atau ruang yang dipilih.'}
          </div>
        ) : (
          sheets.map((sheet, sIdx) => {
            const matchedSubjectTeacher = findSubjectTeacher(
              data.subjectTeachers ?? [],
              sheet.subject,
              sheet.rombel
            );
            const resolvedTeacherName =
              teacherName.trim() || matchedSubjectTeacher?.teacherName || '';
            const resolvedTeacherNip =
              teacherNip.trim() || matchedSubjectTeacher?.teacherNip || '';

            const numericScores = sheet.students
              .map((st) => gradesMap[gradeKey(sheet.subject, st.id)])
              .filter((v) => v !== undefined && v !== '' && !isNaN(Number(v)))
              .map(Number);

            const hasAnyScore = numericScores.length > 0;
            const sum = numericScores.reduce((acc, n) => acc + n, 0);
            const avg = hasAnyScore ? (sum / numericScores.length).toFixed(1) : '';
            const max = hasAnyScore ? Math.max(...numericScores) : '';
            const min = hasAnyScore ? Math.min(...numericScores) : '';
            const totalCols = sheet.showReligionColumn ? 9 : 8;
            const summaryCols = sheet.showReligionColumn ? 7 : 6;

            return (
              <div
                key={sheet.key}
                className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-10 text-[11px] ${
                  sIdx < sheets.length - 1 ? 'print-page-break' : ''
                }`}
              >
                <KopSurat school={data.school} compact />

                <div className="text-center mt-2 mb-4">
                  <h2 className="font-bold uppercase text-[13px]">
                    DAFTAR NILAI PESERTA DIDIK {data.exam.examTitle}
                  </h2>
                  <p className="font-bold uppercase text-[11.5px]">
                    {data.school.schoolName} TAHUN PELAJARAN {data.exam.academicYear}
                  </p>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[10.5px] mb-3 border border-black p-2.5 bg-slate-50/50">
                  <div className="flex">
                    <span className="w-32 shrink-0">{sheet.titleLabel}</span>
                    <span>
                      : <strong>{sheet.titleValue}</strong>
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 shrink-0">Semester / Tahun</span>
                    <span>
                      : {data.exam.semester} / {data.exam.academicYear}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 shrink-0">Mata Pelajaran</span>
                    <span>
                      : <strong>{sheet.subject}</strong>
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 shrink-0">Tanggal Ujian</span>
                    <span>: {formatDateIndo(sheet.scheduleDate)}</span>
                  </div>
                  {sheet.isReligionSheet && (
                    <div className="flex col-span-2">
                      <span className="w-32 shrink-0">Agama</span>
                      <span>
                        : <strong>{sheet.religionLabel}</strong>
                      </span>
                    </div>
                  )}
                </div>

                {/* Grades Table */}
                <table className="w-full border-collapse border border-black text-[10.5px]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-black py-1.5 px-1.5 w-8 text-center">No</th>
                      <th className="border border-black py-1.5 px-2 w-28 text-left">No. Peserta</th>
                      <th className="border border-black py-1.5 px-2 w-24 text-left">NISN</th>
                      <th className="border border-black py-1.5 px-2 text-left">Nama Peserta Didik</th>
                      <th className="border border-black py-1.5 px-1.5 w-14 text-center">Rombel</th>
                      <th className="border border-black py-1.5 px-1.5 w-10 text-center">L/P</th>
                      {sheet.showReligionColumn && (
                        <th className="border border-black py-1.5 px-2 w-20 text-center">Agama</th>
                      )}
                      <th className="border border-black py-1.5 px-2 w-20 text-center">Nilai</th>
                      <th className="border border-black py-1.5 px-2 w-28 text-center">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sheet.students.length === 0 ? (
                      <tr>
                        <td colSpan={totalCols} className="border border-black py-6 text-center italic">
                          {sheet.isReligionSheet &&
                          religionMode !== 'split' &&
                          religionMode !== 'whole'
                            ? `Tidak ada peserta beragama ${sheet.religionLabel} pada ${sheet.titleValue}.`
                            : `Belum ada peserta pada ${sheet.titleValue}.`}
                        </td>
                      </tr>
                    ) : (
                      sheet.students.map((stu, idx) => {
                        const rawScore = gradesMap[gradeKey(sheet.subject, stu.id)] ?? '';

                        return (
                          <tr key={stu.id}>
                            <td className="border border-black py-1.5 px-1.5 text-center">
                              {idx + 1}
                            </td>
                            <td className="border border-black py-1.5 px-2 font-mono-nums text-[10px]">
                              {stu.participantNumber || '-'}
                            </td>
                            <td className="border border-black py-1.5 px-2 font-mono-nums text-[10px]">
                              {stu.nisn}
                            </td>
                            <td className="border border-black py-1.5 px-2 font-medium">
                              {stu.name}
                            </td>
                            <td className="border border-black py-1.5 px-1.5 text-center">
                              {stu.className}
                            </td>
                            <td className="border border-black py-1.5 px-1.5 text-center">
                              {stu.gender}
                            </td>
                            {sheet.showReligionColumn && (
                              <td className="border border-black py-1.5 px-2 text-center text-[10px]">
                                {stu.religion || '-'}
                              </td>
                            )}
                            <td className="border border-black py-1 px-1.5 text-center font-mono-nums">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={rawScore}
                                onChange={(e) => handleScoreChange(sheet.subject, stu.id, e.target.value)}
                                placeholder=""
                                className="no-print w-full text-center text-[11px] bg-transparent focus:outline-none focus:bg-blue-50 rounded"
                                aria-label={`Nilai ${stu.name} ${sheet.subject}`}
                              />
                              <span className="hidden print:inline font-semibold">
                                {rawScore}
                              </span>
                            </td>
                            <td className="border border-black py-1.5 px-2 text-center text-[10px]" />
                          </tr>
                        );
                      })
                    )}
                    {sheet.students.length > 0 && (
                      <>
                        <tr className="bg-slate-50 font-semibold">
                          <td colSpan={summaryCols} className="border border-black py-1.5 px-2 text-right">
                            Nilai Rata-rata Kelas
                          </td>
                          <td className="border border-black py-1.5 px-2 text-center font-mono-nums">
                            {avg}
                          </td>
                          <td className="border border-black py-1.5 px-2" />
                        </tr>
                        <tr className="bg-slate-50">
                          <td colSpan={summaryCols} className="border border-black py-1 px-2 text-right">
                            Nilai Tertinggi / Terendah
                          </td>
                          <td className="border border-black py-1 px-2 text-center font-mono-nums">
                            {hasAnyScore ? `${max} / ${min}` : ''}
                          </td>
                          <td className="border border-black py-1 px-2" />
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>

                {/* Signature Block */}
                <div className="mt-8 grid grid-cols-2 gap-8 text-[11px] print-avoid-break">
                  <div>
                    <p>Mengetahui,</p>
                    <p className="font-semibold">Kepala Sekolah,</p>
                    <div className="h-14" />
                    <p className="font-bold underline">{data.school.principalName}</p>
                    <p>NIP. {data.school.principalNip}</p>
                  </div>
                  <div className="pl-8 sm:pl-16">
                    <p>
                      {data.school.city}, {formatDateIndo(data.exam.endDate)}
                    </p>
                    <p className="font-semibold">Guru Mata Pelajaran,</p>
                    <div className="h-14" />
                    <p className="font-bold underline">
                      {resolvedTeacherName || '................................................'}
                    </p>
                    <p>
                      NIP.{' '}
                      {resolvedTeacherNip ||
                        (resolvedTeacherName
                          ? '-'
                          : '..........................................')}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
