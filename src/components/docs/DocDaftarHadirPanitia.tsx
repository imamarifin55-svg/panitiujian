import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { ExamAppData } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import { formatDateIndo, getUniqueScheduleDates } from '../../utils/formatters';

interface DocDaftarHadirPanitiaProps {
  data: ExamAppData;
}

export const DocDaftarHadirPanitia: React.FC<DocDaftarHadirPanitiaProps> = ({ data }) => {
  const examDays = useMemo(() => getUniqueScheduleDates(data.schedules), [data.schedules]);
  const [mode, setMode] = useState<'rekap' | 'per-hari'>('rekap');
  const [selectedDate, setSelectedDate] = useState<string>(examDays[0] || data.exam.startDate);

  const paperClass = data.exam.paperSize === 'F4' ? 'paper-sheet paper-sheet-f4' : 'paper-sheet';
  const chairPerson =
    data.committee.find((c) => c.role.toLowerCase().includes('ketua')) ?? data.committee[1];

  const daysForRekap =
    examDays.length > 0
      ? examDays
      : [data.exam.startDate, data.exam.endDate].filter(Boolean);

  return (
    <div className="space-y-5">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">7. Daftar Hadir Panitia Ujian</h1>
          <p className="text-xs text-slate-500">
            Pilih format rekap semua hari pelaksanaan atau lembar tanda tangan per hari.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setMode('rekap')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                mode === 'rekap' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Rekap Semua Hari
            </button>
            <button
              type="button"
              onClick={() => setMode('per-hari')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                mode === 'per-hari' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Lembar Harian
            </button>
          </div>
          {mode === 'per-hari' && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg"
            />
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

      <div className="overflow-x-auto pb-4">
        <div className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-10 text-[11.5px]`}>
          <KopSurat school={data.school} />

          <div className="text-center mt-4 mb-5">
            <h2 className="font-bold uppercase text-[13.5px]">
              DAFTAR HADIR PANITIA PENYELENGGARA {data.exam.examTitle}
            </h2>
            <p className="font-bold uppercase text-[12px]">
              {data.school.schoolName} TAHUN PELAJARAN {data.exam.academicYear}
            </p>
            <p className="text-[11px] mt-1">
              {mode === 'per-hari'
                ? `Hari / Tanggal: ${formatDateIndo(selectedDate, true)}`
                : `Periode: ${formatDateIndo(data.exam.startDate, true)} s.d. ${formatDateIndo(
                    data.exam.endDate,
                    true
                  )}`}
            </p>
          </div>

          {mode === 'rekap' ? (
            <table className="w-full border-collapse border border-black text-[10.5px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black py-2 px-2 w-8 text-center" rowSpan={2}>
                    No
                  </th>
                  <th className="border border-black py-2 px-2.5 text-left" rowSpan={2}>
                    Nama / NIP
                  </th>
                  <th className="border border-black py-2 px-2.5 text-left w-36" rowSpan={2}>
                    Jabatan Panitia
                  </th>
                  <th
                    className="border border-black py-1 px-2 text-center"
                    colSpan={Math.max(1, daysForRekap.length)}
                  >
                    Tanda Tangan Kehadiran Hari Ke- / Tanggal
                  </th>
                </tr>
                <tr className="bg-slate-100">
                  {daysForRekap.map((d, idx) => (
                    <th key={d} className="border border-black py-1 px-1.5 text-center text-[9.5px] min-w-[68px]">
                      <div>H-{idx + 1}</div>
                      <div className="font-normal">{d.split('-').reverse().slice(0, 2).join('/')}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.committee.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3 + Math.max(1, daysForRekap.length)}
                      className="border border-black py-6 text-center italic"
                    >
                      Belum ada data panitia.
                    </td>
                  </tr>
                ) : (
                  data.committee.map((m, idx) => (
                    <tr key={m.id}>
                      <td className="border border-black py-2.5 px-2 text-center">{idx + 1}</td>
                      <td className="border border-black py-2.5 px-2.5">
                        <p className="font-semibold">{m.name}</p>
                        <p className="text-[9.5px]">NIP. {m.nip}</p>
                      </td>
                      <td className="border border-black py-2.5 px-2.5">{m.role}</td>
                      {daysForRekap.map((d) => (
                        <td key={d} className="border border-black py-2.5 px-1.5 text-[9px] text-slate-400 align-top">
                          {idx + 1}.
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse border border-black text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black py-2 px-2 w-10 text-center">No</th>
                  <th className="border border-black py-2 px-3 text-left">Nama Lengkap</th>
                  <th className="border border-black py-2 px-3 text-left w-40">NIP / NUPTK</th>
                  <th className="border border-black py-2 px-3 text-left w-44">Jabatan Panitia</th>
                  <th className="border border-black py-2 px-3 text-center w-44" colSpan={2}>
                    Tanda Tangan
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.committee.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="border border-black py-6 text-center italic">
                      Belum ada data panitia.
                    </td>
                  </tr>
                ) : (
                  data.committee.map((m, idx) => (
                    <tr key={m.id}>
                      <td className="border border-black py-3 px-2 text-center">{idx + 1}</td>
                      <td className="border border-black py-3 px-3 font-semibold">{m.name}</td>
                      <td className="border border-black py-3 px-3 font-mono-nums text-[10px]">{m.nip}</td>
                      <td className="border border-black py-3 px-3">{m.role}</td>
                      <td className="border border-black py-3 px-2 w-22 text-[10px] align-top">
                        {idx % 2 === 0 ? `${idx + 1}.` : ''}
                      </td>
                      <td className="border border-black py-3 px-2 w-22 text-[10px] align-top">
                        {idx % 2 === 1 ? `${idx + 1}.` : ''}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          <div className="mt-10 grid grid-cols-2 gap-8 text-[11px] print-avoid-break">
            <div>
              <p>Mengetahui,</p>
              <p className="font-semibold">Kepala Sekolah,</p>
              <div className="h-16" />
              <p className="font-bold underline">{data.school.principalName}</p>
              <p>NIP. {data.school.principalNip}</p>
            </div>
            <div className="pl-8 sm:pl-16">
              <p>
                {data.school.city},{' '}
                {formatDateIndo(mode === 'per-hari' ? selectedDate : data.exam.endDate)}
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
