import React, { useState } from 'react';
import { Printer } from 'lucide-react';
import { ExamAppData, ExamScheduleItem } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import { addMinutesToTime, formatDateIndo, sortSchedules } from '../../utils/formatters';

interface DocJadwalUjianProps {
  data: ExamAppData;
}

type ScheduleRowItem =
  | { kind: 'exam'; item: ExamScheduleItem }
  | { kind: 'break'; id: string; startTime: string; endTime: string };

export const DocJadwalUjian: React.FC<DocJadwalUjianProps> = ({ data }) => {
  const [showBreak, setShowBreak] = useState(true);
  const sorted = sortSchedules(data.schedules);
  const paperClass = data.exam.paperSize === 'F4' ? 'paper-sheet paper-sheet-f4' : 'paper-sheet';

  // Group by date for clean merged cell display
  const groupedByDate: Array<{ date: string; rows: ScheduleRowItem[] }> = [];
  const rawGroups: Array<{ date: string; items: ExamScheduleItem[] }> = [];
  sorted.forEach((item) => {
    const last = rawGroups[rawGroups.length - 1];
    if (last && last.date === item.date) {
      last.items.push(item);
    } else {
      rawGroups.push({ date: item.date, items: [item] });
    }
  });

  rawGroups.forEach((group) => {
    const rows: ScheduleRowItem[] = [];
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

    groupedByDate.push({ date: group.date, rows });
  });

  const chairPerson =
    data.committee.find((c) => c.role.toLowerCase().includes('ketua')) ?? data.committee[1];

  return (
    <div className="space-y-5">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">5. Jadwal Ujian Sekolah</h1>
          <p className="text-xs text-slate-500">
            Jadwal resmi mata pelajaran ujian lengkap dengan Kop Surat, jam istirahat, dan Tata Tertib Peserta.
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
            Waktu Istirahat
          </label>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak / PDF
          </button>
        </div>
      </div>

      <div className="overflow-x-auto pb-4">
        <div className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-12 text-[12px]`}>
          <KopSurat school={data.school} />

          <div className="text-center mt-4 mb-6">
            <h2 className="font-bold uppercase text-[14px]">
              JADWAL PELAKSANAAN {data.exam.examTitle}
            </h2>
            <p className="font-bold uppercase text-[12.5px]">
              {data.school.schoolName} TAHUN PELAJARAN {data.exam.academicYear}
            </p>
            <p className="text-[11px] mt-1">
              Tanggal Pelaksanaan: {formatDateIndo(data.exam.startDate, true)} s.d.{' '}
              {formatDateIndo(data.exam.endDate, true)}
            </p>
          </div>

          <table className="w-full border-collapse border-2 border-black text-[11.5px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black border-b-2 border-b-black py-2 px-2.5 w-10 text-center">No</th>
                <th className="border border-black border-b-2 border-b-black py-2 px-3 text-left w-44">Hari / Tanggal</th>
                <th className="border border-black border-b-2 border-b-black py-2 px-2 w-16 text-center">Jam Ke-</th>
                <th className="border border-black border-b-2 border-b-black py-2 px-3 text-center w-28">Waktu</th>
                <th className="border border-black border-b-2 border-b-black py-2 px-3 text-left">Mata Pelajaran</th>
              </tr>
            </thead>
            <tbody>
              {groupedByDate.length === 0 ? (
                <tr>
                  <td colSpan={5} className="border border-black py-6 text-center italic">
                    Belum ada jadwal mata pelajaran yang dimasukkan.
                  </td>
                </tr>
              ) : (
                groupedByDate.map((group, gIdx) =>
                  group.rows.map((row, rIdx) => {
                    const dayDividerClass =
                      gIdx > 0 && rIdx === 0 ? 'border-t-[2.5px] border-t-black' : '';

                    return (
                      <tr
                        key={row.kind === 'exam' ? row.item.id : row.id}
                        className={row.kind === 'break' ? 'bg-slate-100/80' : ''}
                      >
                        {rIdx === 0 && (
                          <>
                            <td
                              rowSpan={group.rows.length}
                              className={`border border-black ${dayDividerClass} py-2 px-2 text-center align-middle font-semibold`}
                            >
                              {gIdx + 1}
                            </td>
                            <td
                              rowSpan={group.rows.length}
                              className={`border border-black ${dayDividerClass} py-2 px-3 align-middle font-semibold`}
                            >
                              {formatDateIndo(group.date, true)}
                            </td>
                          </>
                        )}
                        {row.kind === 'break' ? (
                          <>
                            <td
                              className={`border border-black ${dayDividerClass} py-1.5 px-2 text-center text-slate-600`}
                            >
                              -
                            </td>
                            <td
                              className={`border border-black ${dayDividerClass} py-1.5 px-3 text-center font-mono-nums text-[11px] whitespace-nowrap font-semibold`}
                            >
                              {row.startTime} – {row.endTime}
                            </td>
                            <td
                              className={`border border-black ${dayDividerClass} py-1.5 px-3 text-center font-bold italic tracking-wider uppercase text-[11px]`}
                            >
                              ISTIRAHAT
                            </td>
                          </>
                        ) : (
                          <>
                            <td
                              className={`border border-black ${dayDividerClass} py-2 px-2 text-center`}
                            >
                              {row.item.session}
                            </td>
                            <td
                              className={`border border-black ${dayDividerClass} py-2 px-3 text-center font-mono-nums text-[11px] whitespace-nowrap`}
                            >
                              {row.item.startTime} – {row.item.endTime}
                            </td>
                            <td
                              className={`border border-black ${dayDividerClass} py-2 px-3 font-medium`}
                            >
                              {row.item.subject}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })
                )
              )}
            </tbody>
          </table>

          {data.exam.tataTertib.length > 0 && (
            <div className="mt-6 border border-black p-4 bg-slate-50/40 print-avoid-break">
              <p className="font-bold uppercase text-[11.5px] mb-1.5">
                TATA TERTIB PESERTA UJIAN:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-[11px]">
                {data.exam.tataTertib.map((rule, i) => (
                  <li key={i}>{rule}</li>
                ))}
              </ol>
            </div>
          )}

          <div className="mt-10 grid grid-cols-2 gap-8 text-[11.5px] print-avoid-break">
            <div>
              <p>Mengetahui,</p>
              <p className="font-semibold">Kepala Sekolah,</p>
              <div className="h-16" />
              <p className="font-bold underline">{data.school.principalName}</p>
              <p>NIP. {data.school.principalNip}</p>
            </div>
            <div className="pl-8 sm:pl-16">
              <p>
                {data.school.city}, {formatDateIndo(data.exam.skDate)}
              </p>
              <p className="font-semibold">Ketua Panitia,</p>
              <div className="h-16" />
              <p className="font-bold underline">{chairPerson?.name || '..............................'}</p>
              <p>NIP. {chairPerson?.nip || '..............................'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
