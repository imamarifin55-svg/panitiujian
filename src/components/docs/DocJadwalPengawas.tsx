import React, { useMemo, useState } from 'react';
import { Printer, Wand2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ExamAppData, ExamRoom, ExamScheduleItem } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import {
  addMinutesToTime,
  autoAssignSupervisors,
  detectSupervisorConflicts,
  formatDateIndo,
  getAssignmentKey,
  sortSchedules,
  sortSupervisorsByCode,
} from '../../utils/formatters';

interface DocJadwalPengawasProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
}

type SupervisorScheduleRow =
  | { kind: 'exam'; item: ExamScheduleItem }
  | { kind: 'break'; id: string; startTime: string; endTime: string };

function formatRoomHeaderLabel(room: ExamRoom, index: number, shortMode: boolean): string {
  if (!shortMode) return room.name;
  const numMatch = room.name.match(/\d+/) ?? room.code.match(/\d+/);
  if (numMatch) {
    return `R.${numMatch[0]}`;
  }
  const cleanCode = room.code.trim();
  if (cleanCode && cleanCode.length <= 5) return cleanCode;
  return `R.${String(index + 1).padStart(2, '0')}`;
}

export const DocJadwalPengawas: React.FC<DocJadwalPengawasProps> = ({ data, onUpdate }) => {
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [shortRoomLabel, setShortRoomLabel] = useState(true);
  const [showBreak, setShowBreak] = useState(true);
  const sortedSchedules = useMemo(() => sortSchedules(data.schedules), [data.schedules]);
  const sortedSupervisors = useMemo(
    () => sortSupervisorsByCode(data.supervisors),
    [data.supervisors]
  );
  const conflicts = useMemo(
    () => detectSupervisorConflicts(sortedSchedules, data.rooms, data.supervisorAssignments),
    [sortedSchedules, data.rooms, data.supervisorAssignments]
  );

  const groupedByDate = useMemo(() => {
    const rawGroups: Array<{ date: string; items: ExamScheduleItem[] }> = [];
    sortedSchedules.forEach((item) => {
      const last = rawGroups[rawGroups.length - 1];
      if (last && last.date === item.date) {
        last.items.push(item);
      } else {
        rawGroups.push({ date: item.date, items: [item] });
      }
    });

    return rawGroups.map((group) => {
      const rows: SupervisorScheduleRow[] = [];
      const hasSession1 = group.items.some((i) => i.session === 1);
      const hasSession2 = group.items.some((i) => i.session === 2);
      let breakInserted = false;

      group.items.forEach((item, idx) => {
        rows.push({ kind: 'exam', item });
        const nextItem = group.items[idx + 1];
        if (
          showBreak &&
          !breakInserted &&
          hasSession1 &&
          hasSession2 &&
          item.session === 1 &&
          nextItem &&
          nextItem.session >= 2
        ) {
          rows.push({
            kind: 'break',
            id: `break_${group.date}`,
            startTime: item.endTime,
            endTime: addMinutesToTime(item.endTime, 30),
          });
          breakInserted = true;
        }
      });

      return { date: group.date, rows };
    });
  }, [sortedSchedules, showBreak]);

  const supervisorLookup = useMemo(() => {
    const map: Record<string, (typeof data.supervisors)[number]> = {};
    data.supervisors.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [data.supervisors]);

  const conflictCellSet = useMemo(() => {
    const set = new Set<string>();
    conflicts.forEach((c) => {
      c.roomIds.forEach((rId) => set.add(getAssignmentKey(c.scheduleId, rId)));
    });
    return set;
  }, [conflicts]);

  const handleAutoAssign = () => {
    const nextMap = autoAssignSupervisors(sortedSchedules, data.rooms, data.supervisors);
    onUpdate((prev) => ({ ...prev, supervisorAssignments: nextMap }));
  };

  const handleAssignCell = (scheduleId: string, roomId: string, supervisorId: string) => {
    const key = getAssignmentKey(scheduleId, roomId);
    onUpdate((prev) => ({
      ...prev,
      supervisorAssignments: {
        ...prev.supervisorAssignments,
        [key]: supervisorId,
      },
    }));
  };

  const isLandscape = orientation === 'landscape';
  const isF4 = data.exam.paperSize === 'F4';
  const paperClass = isLandscape
    ? isF4
      ? 'paper-sheet-landscape max-w-[330mm]'
      : 'paper-sheet-landscape'
    : isF4
    ? 'paper-sheet paper-sheet-f4'
    : 'paper-sheet';

  const printPageCss = isLandscape
    ? `@page { size: ${isF4 ? '330mm 215mm' : 'A4 landscape'}; margin: 8mm 10mm; }`
    : `@page { size: ${isF4 ? '215mm 330mm' : 'A4 portrait'}; margin: 10mm 11mm; }`;

  const manyRooms = data.rooms.length > 8;
  const compactTableText = isLandscape
    ? manyRooms
      ? 'text-[9.5px]'
      : 'text-[10px]'
    : manyRooms
    ? 'text-[8.5px]'
    : 'text-[9.5px]';

  const legendColCount = isLandscape ? 4 : 3;
  const legendColumns = useMemo(() => {
    if (sortedSupervisors.length === 0) return [];
    const cols: (typeof sortedSupervisors)[] = [];
    const perCol = Math.ceil(sortedSupervisors.length / legendColCount);
    for (let c = 0; c < legendColCount; c += 1) {
      const slice = sortedSupervisors.slice(c * perCol, (c + 1) * perCol);
      if (slice.length > 0) cols.push(slice);
    }
    return cols;
  }, [sortedSupervisors, legendColCount]);

  const chairPerson =
    data.committee.find((c) => c.role.toLowerCase().includes('ketua')) ?? data.committee[1];

  return (
    <div className="space-y-5">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">6. Jadwal Pengawas Ruang Ujian</h1>
          <p className="text-xs text-slate-500">
            Tata letak dipadatkan agar muat 1 halaman penuh tanpa terpotong. Pilih orientasi kertas atau singkat label ruang sesuai kebutuhan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={orientation}
            onChange={(e) => setOrientation(e.target.value as 'landscape' | 'portrait')}
            className="px-3 py-2 text-xs font-medium border border-blue-300 bg-blue-50/50 text-blue-950 rounded-lg"
          >
            <option value="landscape">Kertas Landscape · 1 Halaman (Disarankan)</option>
            <option value="portrait">Kertas Portrait · 1 Halaman Padat</option>
          </select>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 px-3 py-2 border border-slate-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={shortRoomLabel}
              onChange={(e) => setShortRoomLabel(e.target.checked)}
              className="rounded border-slate-300"
            />
            Singkat Ruang (R.01)
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 px-3 py-2 border border-slate-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showBreak}
              onChange={(e) => setShowBreak(e.target.checked)}
              className="rounded border-slate-300"
            />
            Istirahat
          </label>
          <button
            type="button"
            onClick={handleAutoAssign}
            className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" /> Bagi Pengawas Otomatis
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

      {/* Conflict Alert */}
      <div className="no-print">
        {conflicts.length > 0 ? (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Terdeteksi {conflicts.length} bentrok jadwal pengawas pada sesi yang sama:
              </p>
              <p className="mt-0.5 text-amber-800">
                Sel bertanda merah menandakan satu guru ditugaskan di lebih dari satu ruang pada waktu yang sama. Klik "Bagi Pengawas Otomatis" atau ubah kode secara manual.
              </p>
            </div>
          </div>
        ) : (
          sortedSchedules.length > 0 &&
          data.rooms.length > 0 && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Tidak ada jadwal pengawas yang bentrok antar ruang.</span>
            </div>
          )
        )}
      </div>

      <div className="overflow-x-auto pb-4">
        <div
          className={`${paperClass} font-doc border border-slate-200 shadow-sm ${
            isLandscape ? 'p-5 sm:p-6 text-[10px]' : 'p-5 sm:p-7 text-[10px]'
          }`}
        >
          <KopSurat school={data.school} compact />

          <div className="text-center mt-2 mb-3">
            <h2 className="font-bold uppercase text-[12.5px]">
              JADWAL PENGAWAS RUANG {data.exam.examTitle}
            </h2>
            <p className="font-bold uppercase text-[11px]">
              {data.school.schoolName} TAHUN PELAJARAN {data.exam.academicYear}
            </p>
          </div>

          <table className={`w-full border-collapse border-2 border-black ${compactTableText}`}>
            <thead>
              <tr className="bg-slate-100">
                <th
                  className={`border border-black border-b-2 border-b-black py-1 px-1.5 text-left ${
                    isLandscape ? 'w-28' : 'w-24'
                  }`}
                  rowSpan={2}
                >
                  Hari / Tanggal
                </th>
                <th className="border border-black border-b-2 border-b-black py-1 px-1 text-center w-8" rowSpan={2}>
                  Jam
                </th>
                <th
                  className={`border border-black border-b-2 border-b-black py-1 px-1 text-center ${
                    isLandscape ? 'w-20' : 'w-[68px]'
                  }`}
                  rowSpan={2}
                >
                  Waktu
                </th>
                <th className="border border-black border-b-2 border-b-black py-1 px-1.5 text-left" rowSpan={2}>
                  Mata Pelajaran
                </th>
                <th
                  className="border border-black py-0.5 px-1 text-center"
                  colSpan={Math.max(1, data.rooms.length)}
                >
                  Kode Pengawas per Ruang Ujian
                </th>
              </tr>
              <tr className="bg-slate-100">
                {data.rooms.length === 0 ? (
                  <th className="border border-black border-b-2 border-b-black py-0.5 px-1 text-center">-</th>
                ) : (
                  data.rooms.map((r, idx) => (
                    <th
                      key={r.id}
                      title={r.name}
                      className={`border border-black border-b-2 border-b-black py-0.5 px-0.5 text-center whitespace-nowrap ${
                        shortRoomLabel
                          ? isLandscape
                            ? 'min-w-[26px]'
                            : 'min-w-[22px]'
                          : 'min-w-[44px]'
                      }`}
                    >
                      {formatRoomHeaderLabel(r, idx, shortRoomLabel)}
                    </th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              {groupedByDate.length === 0 ? (
                <tr>
                  <td
                    colSpan={4 + Math.max(1, data.rooms.length)}
                    className="border border-black py-6 text-center italic"
                  >
                    Belum ada jadwal ujian.
                  </td>
                </tr>
              ) : (
                groupedByDate.map((group, gIdx) =>
                  group.rows.map((row, rIdx) => {
                    const dayDividerClass =
                      gIdx > 0 && rIdx === 0 ? 'border-t-[2.5px] border-t-black' : '';

                    if (row.kind === 'break') {
                      return (
                        <tr key={row.id} className="bg-slate-100/80">
                          {rIdx === 0 && (
                            <td
                              rowSpan={group.rows.length}
                              className={`border border-black ${dayDividerClass} py-1 px-1.5 font-medium align-middle leading-tight`}
                            >
                              {formatDateIndo(group.date, true)}
                            </td>
                          )}
                          <td
                            className={`border border-black ${dayDividerClass} py-0.5 px-1 text-center text-slate-600`}
                          >
                            -
                          </td>
                          <td
                            className={`border border-black ${dayDividerClass} py-0.5 px-1 text-center font-mono-nums whitespace-nowrap font-semibold`}
                          >
                            {row.startTime}–{row.endTime}
                          </td>
                          <td
                            colSpan={1 + Math.max(1, data.rooms.length)}
                            className={`border border-black ${dayDividerClass} py-0.5 px-1.5 text-center font-bold italic uppercase tracking-wider text-[9px]`}
                          >
                            ISTIRAHAT
                          </td>
                        </tr>
                      );
                    }

                    const sch = row.item;
                    return (
                      <tr key={sch.id}>
                        {rIdx === 0 && (
                          <td
                            rowSpan={group.rows.length}
                            className={`border border-black ${dayDividerClass} py-1 px-1.5 font-medium align-middle leading-tight`}
                          >
                            {formatDateIndo(group.date, true)}
                          </td>
                        )}
                        <td
                          className={`border border-black ${dayDividerClass} py-1 px-1 text-center`}
                        >
                          {sch.session}
                        </td>
                        <td
                          className={`border border-black ${dayDividerClass} py-1 px-1 text-center font-mono-nums whitespace-nowrap`}
                        >
                          {sch.startTime}–{sch.endTime}
                        </td>
                        <td
                          className={`border border-black ${dayDividerClass} py-1 px-1.5 leading-tight`}
                        >
                          {sch.subject}
                        </td>
                        {data.rooms.map((room) => {
                          const key = getAssignmentKey(sch.id, room.id);
                          const supId = data.supervisorAssignments[key] ?? '';
                          const sup = supervisorLookup[supId];
                          const hasConflict = conflictCellSet.has(key);

                          return (
                            <td
                              key={room.id}
                              className={`border border-black ${dayDividerClass} px-0.5 py-0.5 text-center font-mono-nums ${
                                hasConflict ? 'bg-rose-100 text-rose-900' : ''
                              }`}
                            >
                              {/* Interactive select on screen, static code on print */}
                              <select
                                value={supId}
                                onChange={(e) => handleAssignCell(sch.id, room.id, e.target.value)}
                                className="no-print w-full text-center text-[10px] font-semibold bg-transparent focus:outline-none cursor-pointer"
                                aria-label={`Pengawas ${room.name} ${sch.subject}`}
                              >
                                <option value="">-</option>
                                {sortedSupervisors.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.code}
                                  </option>
                                ))}
                              </select>
                              <span className="hidden print:inline font-bold">
                                {sup ? sup.code : '-'}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )
              )}
            </tbody>
          </table>

          {/* Legend: Daftar Kode Pengawas */}
          <div className="mt-3 print-avoid-break">
            <p className="font-bold uppercase text-[9.5px] mb-1">
              KETERANGAN KODE PENGAWAS RUANG{shortRoomLabel ? ' (R = RUANG UJIAN)' : ''}:
            </p>
            <div
              className={`grid gap-x-4 gap-y-2 text-[9px] border border-black p-2 ${
                isLandscape
                  ? 'grid-cols-2 sm:grid-cols-4 print:grid-cols-4'
                  : 'grid-cols-2 sm:grid-cols-3 print:grid-cols-3'
              }`}
            >
              {legendColumns.map((col, colIdx) => (
                <div key={`legend-col-${colIdx}`} className="flex flex-col gap-0.5 min-w-0">
                  {col.map((sup) => (
                    <div key={sup.id} className="flex gap-1 min-w-0">
                      <span className="font-mono-nums font-bold w-5 shrink-0">{sup.code}.</span>
                      <span className="truncate">{sup.name}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div
            className={`${
              isLandscape ? 'mt-3' : 'mt-5'
            } grid grid-cols-2 gap-8 text-[10px] print-avoid-break`}
          >
            <div>
              <p>Mengetahui,</p>
              <p className="font-semibold">Kepala Sekolah,</p>
              <div className={isLandscape ? 'h-9' : 'h-12'} />
              <p className="font-bold underline">{data.school.principalName}</p>
              <p>NIP. {data.school.principalNip}</p>
            </div>
            <div className="pl-8 sm:pl-16">
              <p>
                {data.school.city}, {formatDateIndo(data.exam.skDate)}
              </p>
              <p className="font-semibold">Ketua Panitia,</p>
              <div className={isLandscape ? 'h-9' : 'h-12'} />
              <p className="font-bold underline">{chairPerson?.name || '..............................'}</p>
              <p>NIP. {chairPerson?.nip || '..............................'}</p>
            </div>
          </div>
        </div>
      </div>

      <style media="print">{printPageCss}</style>
    </div>
  );
};
