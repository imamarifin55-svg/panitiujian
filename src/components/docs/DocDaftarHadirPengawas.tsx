import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { ExamAppData } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import {
  formatDateIndo,
  getAssignmentKey,
  getUniqueScheduleDates,
  sortSchedules,
  sortSupervisorsByCode,
} from '../../utils/formatters';

interface DocDaftarHadirPengawasProps {
  data: ExamAppData;
}

export const DocDaftarHadirPengawas: React.FC<DocDaftarHadirPengawasProps> = ({ data }) => {
  const examDays = useMemo(() => getUniqueScheduleDates(data.schedules), [data.schedules]);
  const sortedSupervisors = useMemo(
    () => sortSupervisorsByCode(data.supervisors),
    [data.supervisors]
  );
  const [layoutMode, setLayoutMode] = useState<'per-ruang' | 'rekap-pengawas' | 'per-sesi'>('per-ruang');
  const [selectedDay, setSelectedDay] = useState<string>('ALL');

  const supervisorLookup = useMemo(() => {
    const map: Record<string, (typeof data.supervisors)[number]> = {};
    data.supervisors.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [data.supervisors]);

  const sortedSchedules = useMemo(() => sortSchedules(data.schedules), [data.schedules]);

  const daysToRender =
    selectedDay === 'ALL' ? examDays : examDays.filter((d) => d === selectedDay);

  const paperClass = data.exam.paperSize === 'F4' ? 'paper-sheet paper-sheet-f4' : 'paper-sheet';
  const chairPerson =
    data.committee.find((c) => c.role.toLowerCase().includes('ketua')) ?? data.committee[1];

  return (
    <div className="space-y-5">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">8. Daftar Hadir Pengawas Ruang</h1>
          <p className="text-xs text-slate-500">
            {layoutMode === 'per-ruang'
              ? `Mode Ringkas: 1 baris per ruang (${data.rooms.length} baris per hari, Jam 1 & Jam 2 sejajar untuk hemat kertas).`
              : layoutMode === 'rekap-pengawas'
              ? `Mode Rekap Semua Hari: 1 tabel ringkas berisi semua nama pengawas untuk seluruh hari ujian.`
              : `Mode Detail per Sesi: setiap sesi/mapel dan ruang ditampilkan pada baris terpisah.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={layoutMode}
            onChange={(e) =>
              setLayoutMode(e.target.value as 'per-ruang' | 'rekap-pengawas' | 'per-sesi')
            }
            className="px-3 py-2 text-xs font-medium border border-blue-300 bg-blue-50/50 text-blue-950 rounded-lg"
          >
            <option value="per-ruang">Ringkas per Ruang (Hemat Kertas · Jam 1 & 2 Sejajar)</option>
            <option value="rekap-pengawas">Rekap per Pengawas (Semua Hari dalam 1 Tabel)</option>
            <option value="per-sesi">Detail per Sesi (Baris Panjang)</option>
          </select>
          {layoutMode !== 'rekap-pengawas' && (
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">Semua Hari ({examDays.length} Hari)</option>
              {examDays.map((d) => (
                <option key={d} value={d}>
                  {formatDateIndo(d, true)}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak / PDF
          </button>
        </div>
      </div>

      <div className="overflow-x-auto pb-4 space-y-6">
        {layoutMode === 'rekap-pengawas' ? (
          <div className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-10 text-[11px]`}>
            <KopSurat school={data.school} />

            <div className="text-center mt-3 mb-5">
              <h2 className="font-bold uppercase text-[13.5px]">
                REKAP DAFTAR HADIR PENGAWAS RUANG {data.exam.examTitle}
              </h2>
              <p className="font-bold uppercase text-[12px]">
                {data.school.schoolName} TAHUN PELAJARAN {data.exam.academicYear}
              </p>
              <p className="text-[11px] mt-1">
                Periode: {formatDateIndo(data.exam.startDate, true)} s.d.{' '}
                {formatDateIndo(data.exam.endDate, true)}
              </p>
            </div>

            <table className="w-full border-collapse border border-black text-[10px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black py-2 px-1.5 w-8 text-center" rowSpan={2}>
                    No
                  </th>
                  <th className="border border-black py-2 px-1.5 w-12 text-center" rowSpan={2}>
                    Kode
                  </th>
                  <th className="border border-black py-2 px-2.5 text-left" rowSpan={2}>
                    Nama Pengawas & NIP
                  </th>
                  <th
                    className="border border-black py-1 px-2 text-center"
                    colSpan={Math.max(1, examDays.length)}
                  >
                    Tanda Tangan Kehadiran Hari Ke- / Tanggal
                  </th>
                </tr>
                <tr className="bg-slate-100">
                  {examDays.length === 0 ? (
                    <th className="border border-black py-1 px-2 text-center">-</th>
                  ) : (
                    examDays.map((d, idx) => (
                      <th key={d} className="border border-black py-1 px-1.5 text-center min-w-[66px]">
                        <div>H-{idx + 1}</div>
                        <div className="font-normal text-[9px]">
                          {d.split('-').reverse().slice(0, 2).join('/')}
                        </div>
                      </th>
                    ))
                  )}
                </tr>
              </thead>
              <tbody>
                {sortedSupervisors.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3 + Math.max(1, examDays.length)}
                      className="border border-black py-6 text-center italic"
                    >
                      Belum ada data pengawas.
                    </td>
                  </tr>
                ) : (
                  sortedSupervisors.map((sup, idx) => (
                    <tr key={sup.id}>
                      <td className="border border-black py-2 px-1.5 text-center">{idx + 1}</td>
                      <td className="border border-black py-2 px-1.5 text-center font-mono-nums font-bold">
                        {sup.code}
                      </td>
                      <td className="border border-black py-2 px-2.5">
                        <p className="font-semibold">{sup.name}</p>
                        <p className="text-[9px] font-mono-nums">NIP. {sup.nip || '-'}</p>
                      </td>
                      {examDays.map((d) => (
                        <td
                          key={d}
                          className="border border-black py-2 px-1.5 text-[9px] text-slate-400 align-top"
                        >
                          {idx + 1}.
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>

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
                <p className="font-semibold">Ketua Panitia,</p>
                <div className="h-14" />
                <p className="font-bold underline">
                  {chairPerson?.name || '..............................'}
                </p>
                <p>NIP. {chairPerson?.nip || '..............................'}</p>
              </div>
            </div>
          </div>
        ) : daysToRender.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
            Belum ada jadwal ujian. Tambahkan jadwal mata pelajaran terlebih dahulu.
          </div>
        ) : (
          daysToRender.map((day, dIdx) => {
            const daySchedules = sortedSchedules.filter((s) => s.date === day);
            return (
              <div
                key={day}
                className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-10 text-[11px] ${
                  dIdx < daysToRender.length - 1 ? 'print-page-break' : ''
                }`}
              >
                <KopSurat school={data.school} />

                <div className="text-center mt-3 mb-4">
                  <h2 className="font-bold uppercase text-[13.5px]">
                    DAFTAR HADIR PENGAWAS RUANG {data.exam.examTitle}
                  </h2>
                  <p className="font-bold uppercase text-[12px]">
                    {data.school.schoolName} TAHUN PELAJARAN {data.exam.academicYear}
                  </p>
                  <p className="text-[11px] mt-1 font-semibold">
                    Hari / Tanggal: {formatDateIndo(day, true)}
                  </p>
                </div>

                {layoutMode === 'per-ruang' ? (
                  <table className="w-full border-collapse border border-black text-[10px]">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-black py-1.5 px-1.5 w-7 text-center" rowSpan={2}>
                          No
                        </th>
                        <th className="border border-black py-1.5 px-2 w-20 text-center" rowSpan={2}>
                          Ruang
                        </th>
                        {daySchedules.map((sch) => (
                          <th
                            key={sch.id}
                            colSpan={2}
                            className="border border-black py-1 px-2 text-center"
                          >
                            <div>
                              Jam Ke-{sch.session} ({sch.startTime}–{sch.endTime})
                            </div>
                            <div className="font-normal text-[9px] truncate max-w-[220px] mx-auto">
                              {sch.subject}
                            </div>
                          </th>
                        ))}
                      </tr>
                      <tr className="bg-slate-100">
                        {daySchedules.map((sch) => (
                          <React.Fragment key={`${sch.id}-hdr`}>
                            <th className="border border-black py-1 px-2 text-left">
                              Pengawas (Kode & Nama)
                            </th>
                            <th className="border border-black py-1 px-1.5 w-20 text-center">
                              TTD
                            </th>
                          </React.Fragment>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.rooms.length === 0 ? (
                        <tr>
                          <td
                            colSpan={2 + Math.max(1, daySchedules.length * 2)}
                            className="border border-black py-6 text-center italic"
                          >
                            Belum ada ruang ujian.
                          </td>
                        </tr>
                      ) : (
                        data.rooms.map((room, rIdx) => (
                          <tr key={room.id}>
                            <td className="border border-black py-2 px-1.5 text-center">
                              {rIdx + 1}
                            </td>
                            <td className="border border-black py-2 px-2 text-center font-semibold whitespace-nowrap">
                              {room.name}
                            </td>
                            {daySchedules.map((sch) => {
                              const supId =
                                data.supervisorAssignments[getAssignmentKey(sch.id, room.id)] ?? '';
                              const sup = supervisorLookup[supId];
                              return (
                                <React.Fragment key={`${sch.id}_${room.id}`}>
                                  <td className="border border-black py-2 px-2">
                                    {sup ? (
                                      <div className="leading-tight">
                                        <span className="font-mono-nums font-bold mr-1">
                                          [{sup.code}]
                                        </span>
                                        <span className="font-semibold">{sup.name}</span>
                                      </div>
                                    ) : (
                                      <span className="italic text-slate-400">Belum dipilih</span>
                                    )}
                                  </td>
                                  <td className="border border-black py-2 px-1.5 text-[9px] text-slate-400 align-top">
                                    {rIdx + 1}.
                                  </td>
                                </React.Fragment>
                              );
                            })}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full border-collapse border border-black text-[10.5px]">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-black py-2 px-1.5 w-8 text-center">No</th>
                        <th className="border border-black py-2 px-2 w-24 text-center">Jam / Waktu</th>
                        <th className="border border-black py-2 px-2 text-left">Mata Pelajaran</th>
                        <th className="border border-black py-2 px-2 w-20 text-center">Ruang</th>
                        <th className="border border-black py-2 px-2 w-12 text-center">Kode</th>
                        <th className="border border-black py-2 px-2.5 text-left">Nama Pengawas & NIP</th>
                        <th className="border border-black py-2 px-2 w-32 text-center">Tanda Tangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        let rowCounter = 0;
                        return daySchedules.flatMap((sch) =>
                          data.rooms.map((room) => {
                            rowCounter += 1;
                            const supId =
                              data.supervisorAssignments[getAssignmentKey(sch.id, room.id)] ?? '';
                            const sup = supervisorLookup[supId];
                            return (
                              <tr key={`${sch.id}_${room.id}`}>
                                <td className="border border-black py-2 px-1.5 text-center">
                                  {rowCounter}
                                </td>
                                <td className="border border-black py-2 px-2 text-center font-mono-nums text-[9.5px] whitespace-nowrap">
                                  <div>Jam {sch.session}</div>
                                  <div>
                                    {sch.startTime}–{sch.endTime}
                                  </div>
                                </td>
                                <td className="border border-black py-2 px-2">{sch.subject}</td>
                                <td className="border border-black py-2 px-2 text-center font-semibold">
                                  {room.name}
                                </td>
                                <td className="border border-black py-2 px-2 text-center font-mono-nums font-bold">
                                  {sup ? sup.code : '-'}
                                </td>
                                <td className="border border-black py-2 px-2.5">
                                  {sup ? (
                                    <>
                                      <p className="font-semibold">{sup.name}</p>
                                      <p className="text-[9.5px]">NIP. {sup.nip}</p>
                                    </>
                                  ) : (
                                    <span className="italic text-slate-400">Belum ditentukan</span>
                                  )}
                                </td>
                                <td className="border border-black py-2 px-2 text-[9.5px] text-slate-400 align-top">
                                  {rowCounter}.
                                </td>
                              </tr>
                            );
                          })
                        );
                      })()}
                    </tbody>
                  </table>
                )}

                <div className="mt-7 grid grid-cols-2 gap-8 text-[11px] print-avoid-break">
                  <div>
                    <p>Mengetahui,</p>
                    <p className="font-semibold">Kepala Sekolah,</p>
                    <div className="h-14" />
                    <p className="font-bold underline">{data.school.principalName}</p>
                    <p>NIP. {data.school.principalNip}</p>
                  </div>
                  <div className="pl-8 sm:pl-16">
                    <p>
                      {data.school.city}, {formatDateIndo(day)}
                    </p>
                    <p className="font-semibold">Ketua Panitia,</p>
                    <div className="h-14" />
                    <p className="font-bold underline">
                      {chairPerson?.name || '..............................'}
                    </p>
                    <p>NIP. {chairPerson?.nip || '..............................'}</p>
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
