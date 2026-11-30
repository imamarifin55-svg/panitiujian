import React, { useMemo, useState } from 'react';
import { Printer, Wand2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ExamAppData, ExamScheduleItem } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import {
  addMinutesToTime,
  autoAssignSupervisors,
  detectSupervisorConflicts,
  formatDateIndo,
  getAssignmentKey,
  sortSchedules,
} from '../../utils/formatters';

interface DocJadwalPengawasProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
}

type SupervisorScheduleRow =
  | { kind: 'exam'; item: ExamScheduleItem }
  | { kind: 'break'; id: string; startTime: string; endTime: string };

export const DocJadwalPengawas: React.FC<DocJadwalPengawasProps> = ({ data, onUpdate }) => {
  const [showBreak, setShowBreak] = useState(true);
  const sortedSchedules = useMemo(() => sortSchedules(data.schedules), [data.schedules]);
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

  const paperClass = data.exam.paperSize === 'F4' ? 'paper-sheet paper-sheet-f4' : 'paper-sheet';

  const chairPerson =
    data.committee.find((c) => c.role.toLowerCase().includes('ketua')) ?? data.committee[1];

  return (
    <div className="space-y-5">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">6. Jadwal Pengawas Ruang Ujian</h1>
          <p className="text-xs text-slate-500">
            Pilih kode pengawas langsung pada tabel atau gunakan tombol pembagian otomatis anti-bentrok.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 px-3 py-2 border border-slate-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showBreak}
              onChange={(e) => setShowBreak(e.target.checked)}
              className="rounded border-slate-300"
            />
            Waktu Istirahat (30 Menit)
          </label>
          <button
            type="button"
            onClick={handleAutoAssign}
            className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5" /> Bagi Pengawas Otomatis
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
        <div className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-10 text-[11px]`}>
          <KopSurat school={data.school} />

          <div className="text-center mt-3 mb-5">
            <h2 className="font-bold uppercase text-[13.5px]">
              JADWAL PENGAWAS RUANG {data.exam.examTitle}
            </h2>
            <p className="font-bold uppercase text-[12px]">
              {data.school.schoolName} TAHUN PELAJARAN {data.exam.academicYear}
            </p>
          </div>

          <table className="w-full border-collapse border border-black text-[10.5px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black py-1.5 px-2 text-left w-36" rowSpan={2}>
                  Hari / Tanggal
                </th>
                <th className="border border-black py-1.5 px-1.5 text-center w-12" rowSpan={2}>
                  Jam
                </th>
                <th className="border border-black py-1.5 px-2 text-center w-24" rowSpan={2}>
                  Waktu
                </th>
                <th className="border border-black py-1.5 px-2 text-left" rowSpan={2}>
                  Mata Pelajaran
                </th>
                <th
                  className="border border-black py-1 px-2 text-center"
                  colSpan={Math.max(1, data.rooms.length)}
                >
                  Kode Pengawas per Ruang Ujian
                </th>
              </tr>
              <tr className="bg-slate-100">
                {data.rooms.length === 0 ? (
                  <th className="border border-black py-1 px-2 text-center">-</th>
                ) : (
                  data.rooms.map((r) => (
                    <th key={r.id} className="border border-black py-1 px-1.5 text-center min-w-[54px]">
                      {r.name}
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
                groupedByDate.map((group) =>
                  group.rows.map((row, rIdx) => {
                    if (row.kind === 'break') {
                      return (
                        <tr key={row.id} className="bg-slate-100/80">
                          {rIdx === 0 && (
                            <td
                              rowSpan={group.rows.length}
                              className="border border-black py-1.5 px-2 font-medium align-middle"
                            >
                              {formatDateIndo(group.date, true)}
                            </td>
                          )}
                          <td className="border border-black py-1 px-1.5 text-center text-slate-600">
                            -
                          </td>
                          <td className="border border-black py-1 px-2 text-center font-mono-nums whitespace-nowrap font-semibold">
                            {row.startTime}–{row.endTime}
                          </td>
                          <td
                            colSpan={1 + Math.max(1, data.rooms.length)}
                            className="border border-black py-1 px-2 text-center font-bold italic uppercase tracking-wider text-[10px]"
                          >
                            ISTIRAHAT (30 Menit)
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
                            className="border border-black py-1.5 px-2 font-medium align-middle"
                          >
                            {formatDateIndo(group.date, true)}
                          </td>
                        )}
                        <td className="border border-black py-1.5 px-1.5 text-center">
                          {sch.session}
                        </td>
                        <td className="border border-black py-1.5 px-2 text-center font-mono-nums whitespace-nowrap">
                          {sch.startTime}–{sch.endTime}
                        </td>
                        <td className="border border-black py-1.5 px-2">{sch.subject}</td>
                        {data.rooms.map((room) => {
                          const key = getAssignmentKey(sch.id, room.id);
                          const supId = data.supervisorAssignments[key] ?? '';
                          const sup = supervisorLookup[supId];
                          const hasConflict = conflictCellSet.has(key);

                          return (
                            <td
                              key={room.id}
                              className={`border border-black p-1 text-center font-mono-nums ${
                                hasConflict ? 'bg-rose-100 text-rose-900' : ''
                              }`}
                            >
                              {/* Interactive select on screen, static code on print */}
                              <select
                                value={supId}
                                onChange={(e) => handleAssignCell(sch.id, room.id, e.target.value)}
                                className="no-print w-full text-center text-[11px] font-semibold bg-transparent focus:outline-none cursor-pointer"
                                aria-label={`Pengawas ${room.name} ${sch.subject}`}
                              >
                                <option value="">-</option>
                                {data.supervisors.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.code}
                                  </option>
                                ))}
                              </select>
                              <span className="hidden print:inline font-bold text-[11px]">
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
          <div className="mt-5 print-avoid-break">
            <p className="font-bold uppercase text-[11px] mb-1.5">
              KETERANGAN KODE PENGAWAS RUANG:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-[10px] border border-black p-3">
              {data.supervisors.map((sup) => (
                <div key={sup.id} className="flex gap-1.5">
                  <span className="font-mono-nums font-bold w-6 shrink-0">{sup.code}.</span>
                  <span className="truncate">{sup.name}</span>
                </div>
              ))}
            </div>
          </div>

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
                {data.school.city}, {formatDateIndo(data.exam.skDate)}
              </p>
              <p className="font-semibold">Ketua Panitia,</p>
              <div className="h-14" />
              <p className="font-bold underline">{chairPerson?.name || '..............................'}</p>
              <p>NIP. {chairPerson?.nip || '..............................'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
