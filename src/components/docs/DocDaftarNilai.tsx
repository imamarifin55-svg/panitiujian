import React, { useMemo, useState } from 'react';
import { Printer, Download, Save, Check } from 'lucide-react';
import * as XLSX from 'xlsx';
import { ExamAppData } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import { formatDateIndo, sortSchedules } from '../../utils/formatters';

interface DocDaftarNilaiProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
  onSave: () => void;
}

export const DocDaftarNilai: React.FC<DocDaftarNilaiProps> = ({ data, onUpdate, onSave }) => {
  const sortedSchedules = useMemo(() => sortSchedules(data.schedules), [data.schedules]);
  const [groupBy, setGroupBy] = useState<'rombel' | 'room'>('rombel');
  const [selectedRombel, setSelectedRombel] = useState<string>('ALL');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>(
    sortedSchedules[0]?.subject ?? 'Matematika'
  );
  const [teacherName, setTeacherName] = useState<string>('');
  const [teacherNip, setTeacherNip] = useState<string>('');
  const [kktp, setKktp] = useState<number>(75);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const gradesMap = data.grades ?? {};
  const gradeKey = (studentId: string) => `${selectedSubject}__${studentId}`;

  const handleScoreChange = (studentId: string, value: string) => {
    const key = gradeKey(studentId);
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

  const subjects = useMemo(() => {
    const set = new Set<string>();
    sortedSchedules.forEach((s) => {
      if (s.subject) set.add(s.subject);
    });
    return Array.from(set);
  }, [sortedSchedules]);

  const activeSchedule = sortedSchedules.find((s) => s.subject === selectedSubject);

  const sheets = useMemo(() => {
    if (groupBy === 'rombel') {
      const targetRombels =
        selectedRombel === 'ALL'
          ? data.rombels
          : data.rombels.filter((r) => r === selectedRombel);
      return targetRombels.map((rb) => ({
        key: rb,
        titleLabel: `Kelas / Rombel`,
        titleValue: rb,
        students: data.students
          .filter((s) => s.className === rb)
          .sort((a, b) => a.name.localeCompare(b.name)),
      }));
    }
    const targetRooms =
      selectedRoomId === 'ALL'
        ? data.rooms
        : data.rooms.filter((r) => r.id === selectedRoomId);
    return targetRooms.map((room) => ({
      key: room.id,
      titleLabel: `Ruang Ujian`,
      titleValue: `${room.name} (${room.location})`,
      students: data.students
        .filter((s) => s.roomId === room.id)
        .sort((a, b) => a.seatNumber - b.seatNumber),
    }));
  }, [groupBy, selectedRombel, selectedRoomId, data.rombels, data.rooms, data.students]);

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    sheets.forEach((sheet) => {
      const rows = sheet.students.map((stu, idx) => {
        const raw = gradesMap[gradeKey(stu.id)] ?? '';
        const num = raw !== '' && !isNaN(Number(raw)) ? Number(raw) : '';
        const ket =
          num === '' ? '' : num >= kktp ? 'Tuntas' : 'Belum Tuntas';
        return {
          No: idx + 1,
          'No. Peserta': stu.participantNumber || '-',
          NISN: stu.nisn,
          'Nama Peserta Didik': stu.name,
          Rombel: stu.className,
          'L/P': stu.gender,
          Nilai: num,
          Keterangan: ket,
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
      const safeName = sheet.key.replace(/[\\/?*[\]:]/g, '-').slice(0, 28) || 'DaftarNilai';
      XLSX.utils.book_append_sheet(wb, ws, safeName);
    });
    XLSX.writeFile(
      wb,
      `Daftar_Nilai_${selectedSubject.replace(/\s+/g, '_')}.xlsx`
    );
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
              Cetak per Rombel (7.1–9.4) atau per Ruang Ujian. Nilai dapat langsung diketik di tabel atau dicetak kosong.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleManualSave}
              className="px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {savedFeedback ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              {savedFeedback ? 'Nilai Tersimpan' : 'Simpan Nilai'}
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" /> Ekspor Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5 whitespace-nowrap"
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
              value={subjects.includes(selectedSubject) ? selectedSubject : '__CUSTOM__'}
              onChange={(e) => {
                if (e.target.value !== '__CUSTOM__') setSelectedSubject(e.target.value);
              }}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
              <option value="__CUSTOM__">Ketik Manual...</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Guru Mata Pelajaran</label>
            <input
              type="text"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder="Nama Guru Mapel (opsional)"
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">NIP Guru</label>
              <input
                type="text"
                value={teacherNip}
                onChange={(e) => setTeacherNip(e.target.value)}
                placeholder="NIP (opsional)"
                className="w-full px-2 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">KKTP / KKM</label>
              <input
                type="number"
                min={0}
                max={100}
                value={kktp}
                onChange={(e) => setKktp(Number(e.target.value) || 75)}
                className="w-full px-2 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg"
              />
            </div>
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
            const numericScores = sheet.students
              .map((st) => gradesMap[gradeKey(st.id)])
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
                      : <strong>{selectedSubject}</strong>
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 shrink-0">Tanggal Ujian / KKTP</span>
                    <span>
                      : {activeSchedule ? formatDateIndo(activeSchedule.date) : formatDateIndo(data.exam.startDate)} · KKTP: {kktp}
                    </span>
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
                        const rawScore = gradesMap[gradeKey(stu.id)] ?? '';
                        const numScore =
                          rawScore !== '' && !isNaN(Number(rawScore)) ? Number(rawScore) : null;
                        const statusText =
                          numScore === null
                            ? ''
                            : numScore >= kktp
                            ? 'Tuntas'
                            : 'Remedial';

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
                                onChange={(e) => handleScoreChange(stu.id, e.target.value)}
                                placeholder=""
                                className="no-print w-full text-center text-[11px] bg-transparent focus:outline-none focus:bg-blue-50 rounded"
                                aria-label={`Nilai ${stu.name}`}
                              />
                              <span className="hidden print:inline font-semibold">
                                {rawScore}
                              </span>
                            </td>
                            <td className="border border-black py-1.5 px-2 text-center text-[10px]">
                              {statusText}
                            </td>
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
                      {teacherName || '................................................'}
                    </p>
                    <p>NIP. {teacherNip || '..........................................'}</p>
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
