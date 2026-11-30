import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { ExamAppData } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import { formatDateIndo, getAssignmentKey, sortSchedules } from '../../utils/formatters';

interface DocDaftarHadirPesertaProps {
  data: ExamAppData;
}

export const DocDaftarHadirPeserta: React.FC<DocDaftarHadirPesertaProps> = ({ data }) => {
  const sortedSchedules = useMemo(() => sortSchedules(data.schedules), [data.schedules]);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>(
    sortedSchedules[0]?.id ?? ''
  );
  const [selectedRoomId, setSelectedRoomId] = useState<string>('ALL');

  const activeSchedule =
    sortedSchedules.find((s) => s.id === selectedScheduleId) ?? sortedSchedules[0];

  const supervisorLookup = useMemo(() => {
    const map: Record<string, (typeof data.supervisors)[number]> = {};
    data.supervisors.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [data.supervisors]);

  const roomsToRender =
    selectedRoomId === 'ALL'
      ? data.rooms
      : data.rooms.filter((r) => r.id === selectedRoomId);

  const paperClass = data.exam.paperSize === 'F4' ? 'paper-sheet paper-sheet-f4' : 'paper-sheet';

  return (
    <div className="space-y-5">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">9. Daftar Hadir Peserta Ujian</h1>
          <p className="text-xs text-slate-500">
            Lembar presensi resmi per ruang & mata pelajaran lengkap dengan rekap kehadiran dan tanda tangan pengawas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={activeSchedule?.id ?? ''}
            onChange={(e) => setSelectedScheduleId(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white max-w-[260px]"
          >
            {sortedSchedules.length === 0 && <option value="">-- Belum ada jadwal --</option>}
            {sortedSchedules.map((s) => (
              <option key={s.id} value={s.id}>
                {formatDateIndo(s.date)} (Jam {s.session}) · {s.subject}
              </option>
            ))}
          </select>
          <select
            value={selectedRoomId}
            onChange={(e) => setSelectedRoomId(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">Semua Ruang ({data.rooms.length} Ruang)</option>
            {data.rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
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
        {roomsToRender.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
            Belum ada ruang ujian yang dikonfigurasi.
          </div>
        ) : (
          roomsToRender.map((room, rIdx) => {
            const roomStudents = data.students
              .filter((st) => st.roomId === room.id)
              .sort((a, b) => a.seatNumber - b.seatNumber);

            const supId = activeSchedule
              ? data.supervisorAssignments[getAssignmentKey(activeSchedule.id, room.id)]
              : '';
            const supervisor = supId ? supervisorLookup[supId] : undefined;

            return (
              <div
                key={room.id}
                className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-10 text-[11px] ${
                  rIdx < roomsToRender.length - 1 ? 'print-page-break' : ''
                }`}
              >
                <KopSurat school={data.school} compact />

                <div className="text-center mt-2 mb-4">
                  <h2 className="font-bold uppercase text-[13px]">
                    DAFTAR HADIR PESERTA {data.exam.examTitle}
                  </h2>
                  <p className="font-bold uppercase text-[11.5px]">
                    {data.school.schoolName} TAHUN PELAJARAN {data.exam.academicYear}
                  </p>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[10.5px] mb-3 border border-black p-2.5 bg-slate-50/50">
                  <div className="flex">
                    <span className="w-28 shrink-0">Ruang Ujian</span>
                    <span>: <strong className="uppercase">{room.name}</strong> ({room.location})</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 shrink-0">Hari / Tanggal</span>
                    <span>: {activeSchedule ? formatDateIndo(activeSchedule.date, true) : '-'}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 shrink-0">Mata Pelajaran</span>
                    <span>: <strong>{activeSchedule ? activeSchedule.subject : '-'}</strong></span>
                  </div>
                  <div className="flex">
                    <span className="w-28 shrink-0">Jam Ke- / Waktu</span>
                    <span>
                      : {activeSchedule ? `Jam ${activeSchedule.session} (${activeSchedule.startTime} – ${activeSchedule.endTime})` : '-'}
                    </span>
                  </div>
                </div>

                {/* Attendance Table */}
                <table className="w-full border-collapse border border-black text-[10.5px]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-black py-1.5 px-1.5 w-8 text-center">No</th>
                      <th className="border border-black py-1.5 px-2 w-28 text-left">No. Peserta</th>
                      <th className="border border-black py-1.5 px-2 text-left">Nama Peserta Didik</th>
                      <th className="border border-black py-1.5 px-2 w-16 text-center">Kelas</th>
                      <th className="border border-black py-1.5 px-1.5 w-12 text-center">Meja</th>
                      <th className="border border-black py-1.5 px-2 text-center w-36" colSpan={2}>
                        Tanda Tangan
                      </th>
                      <th className="border border-black py-1.5 px-2 w-20 text-center">Ket.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roomStudents.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="border border-black py-6 text-center italic">
                          Belum ada peserta yang ditempatkan di {room.name}.
                        </td>
                      </tr>
                    ) : (
                      roomStudents.map((stu, idx) => (
                        <tr key={stu.id}>
                          <td className="border border-black py-1.5 px-1.5 text-center">{idx + 1}</td>
                          <td className="border border-black py-1.5 px-2 font-mono-nums text-[10px]">
                            {stu.participantNumber || '-'}
                          </td>
                          <td className="border border-black py-1.5 px-2 font-medium">{stu.name}</td>
                          <td className="border border-black py-1.5 px-2 text-center">{stu.className}</td>
                          <td className="border border-black py-1.5 px-1.5 text-center font-mono-nums">
                            {stu.seatNumber}
                          </td>
                          <td className="border border-black py-1.5 px-1.5 w-18 text-[9px] text-slate-500">
                            {idx % 2 === 0 ? `${idx + 1}.` : ''}
                          </td>
                          <td className="border border-black py-1.5 px-1.5 w-18 text-[9px] text-slate-500">
                            {idx % 2 === 1 ? `${idx + 1}.` : ''}
                          </td>
                          <td className="border border-black py-1.5 px-2" />
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                {/* Summary & Supervisor Signature */}
                <div className="mt-5 grid grid-cols-12 gap-6 items-start print-avoid-break">
                  <div className="col-span-6 border border-black p-2.5 text-[10px] space-y-1">
                    <p className="font-bold uppercase border-b border-black pb-1 mb-1">
                      Rekapitulasi Kehadiran Peserta
                    </p>
                    <div className="flex justify-between">
                      <span>Jumlah Peserta Terdaftar</span>
                      <span className="font-mono-nums font-bold">{roomStudents.length} orang</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Jumlah Peserta Hadir</span>
                      <span>.............. orang</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Jumlah Peserta Tidak Hadir</span>
                      <span>.............. orang</span>
                    </div>
                    <p className="pt-1 text-[9.5px]">
                      Nomor Peserta Tidak Hadir: ..................................................
                    </p>
                  </div>

                  <div className="col-span-6 pl-4 text-[10.5px]">
                    <p>
                      {data.school.city}, {activeSchedule ? formatDateIndo(activeSchedule.date) : formatDateIndo(data.exam.startDate)}
                    </p>
                    <p className="font-semibold">Pengawas Ruang,</p>
                    <div className="h-14" />
                    <p className="font-bold underline">
                      {supervisor ? supervisor.name : '................................................'}
                    </p>
                    <p>NIP. {supervisor ? supervisor.nip : '..........................................'}</p>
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
