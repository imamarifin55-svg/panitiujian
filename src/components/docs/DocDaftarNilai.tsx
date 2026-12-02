import React, { useMemo, useState } from 'react';
import { Printer, Download, Save, Check, BookOpen } from 'lucide-react';
import * as XLSX from 'xlsx';
import { ExamAppData, NavSection, SubjectTeacherAssignment } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import { formatDateIndo, sortSchedules } from '../../utils/formatters';

interface DocDaftarNilaiProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
  onSave: () => void;
  onNavigate?: (section: NavSection) => void;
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

  const [groupBy, setGroupBy] = useState<'rombel' | 'room'>('rombel');
  const [selectedRombel, setSelectedRombel] = useState<string>('ALL');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>(
    sortedSchedules[0]?.subject ?? 'ALL'
  );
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

  const scheduleBySubject = useMemo(() => {
    const map: Record<string, (typeof sortedSchedules)[number]> = {};
    sortedSchedules.forEach((s) => {
      if (s.subject && !map[s.subject]) {
        map[s.subject] = s;
      }
    });
    return map;
  }, [sortedSchedules]);

  const sheets = useMemo(() => {
    if (groupBy === 'rombel') {
      const targetRombels =
        selectedRombel === 'ALL'
          ? data.rombels
          : data.rombels.filter((r) => r === selectedRombel);
      return targetRombels.flatMap((rb) => {
        const students = data.students
          .filter((s) => s.className === rb)
          .sort((a, b) => a.name.localeCompare(b.name));
        return targetSubjects.map((subj) => ({
          key: `${rb}__${subj}`,
          shortKey: `${rb}_${subj}`,
          subject: subj,
          rombel: rb,
          scheduleDate: scheduleBySubject[subj]?.date ?? data.exam.startDate,
          titleLabel: 'Kelas / Rombel',
          titleValue: rb,
          students,
        }));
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
      return targetSubjects.map((subj) => ({
        key: `${room.id}__${subj}`,
        shortKey: `${room.code || room.name}_${subj}`,
        subject: subj,
        rombel: roomRombel,
        scheduleDate: scheduleBySubject[subj]?.date ?? data.exam.startDate,
        titleLabel: 'Ruang Ujian',
        titleValue: `${room.name} (${room.location})`,
        students,
      }));
    });
  }, [
    groupBy,
    selectedRombel,
    selectedRoomId,
    targetSubjects,
    scheduleBySubject,
    data.rombels,
    data.rooms,
    data.students,
    data.exam.startDate,
  ]);

  const handleExportExcel = () => {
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
          Nilai: num,
          Keterangan: '',
        };
      });
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [
        { wch: 5 },
        { wch: 16 },
        { wch: 14 },
        { wch: 30 },
        { wch: 10 },
        { wch: 6 },
        { wch: 10 },
        { wch: 16 },
      ];
      let baseName =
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
    XLSX.writeFile(wb, `Daftar_Nilai_${fileLabel}.xlsx`);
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
              Cetak per Rombel (7.1–9.4) atau per Ruang Ujian, termasuk opsi Semua Mapel. Nilai dapat langsung diketik di tabel atau dicetak kosong.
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
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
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
      </div>

      {/* Printable Sheets */}
      <div className="overflow-x-auto pb-4 space-y-6">
        {sheets.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
            Belum ada data rombel atau ruang yang dipilih.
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
                      <th className="border border-black py-1.5 px-2 w-20 text-center">Nilai</th>
                      <th className="border border-black py-1.5 px-2 w-28 text-center">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sheet.students.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="border border-black py-6 text-center italic">
                          Belum ada peserta pada {sheet.titleValue}.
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
                          <td colSpan={6} className="border border-black py-1.5 px-2 text-right">
                            Nilai Rata-rata Kelas
                          </td>
                          <td className="border border-black py-1.5 px-2 text-center font-mono-nums">
                            {avg}
                          </td>
                          <td className="border border-black py-1.5 px-2" />
                        </tr>
                        <tr className="bg-slate-50">
                          <td colSpan={6} className="border border-black py-1 px-2 text-right">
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
