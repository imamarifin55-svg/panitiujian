import React, { useState } from 'react';
import { Printer, SlidersHorizontal } from 'lucide-react';
import { ExamAppData } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import { formatDateIndo, sortSupervisorsByCode } from '../../utils/formatters';

interface DocSKPanitiaProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
}

export const DocSKPanitia: React.FC<DocSKPanitiaProps> = ({ data, onUpdate }) => {
  const [showEditor, setShowEditor] = useState(false);
  const [includeSupervisorsInLampiran, setIncludeSupervisorsInLampiran] = useState(true);

  const paperClass = data.exam.paperSize === 'F4' ? 'paper-sheet paper-sheet-f4' : 'paper-sheet';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">1. Surat Keputusan (SK) Panitia Ujian</h1>
          <p className="text-xs text-slate-500">
            Terdiri dari Surat Keputusan (Hal. 1) dan Lampiran Susunan Panitia & Pengawas (Hal. 2).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 px-3 py-2 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={includeSupervisorsInLampiran}
              onChange={(e) => setIncludeSupervisorsInLampiran(e.target.checked)}
              className="rounded border-slate-300"
            />
            Sertakan Daftar Pengawas di Lampiran
          </label>
          <button
            type="button"
            onClick={() => setShowEditor((v) => !v)}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {showEditor ? 'Tutup Editor Teks SK' : 'Sesuaikan Teks SK'}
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

      {/* Inline Editor */}
      {showEditor && (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Sesuaikan Klausul Surat Keputusan</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Menimbang (1 poin per baris)
              </label>
              <textarea
                rows={5}
                value={data.sk.menimbang.join('\n')}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    sk: { ...prev.sk, menimbang: e.target.value.split('\n').filter(Boolean) },
                  }))
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mengingat (1 dasar hukum per baris)
              </label>
              <textarea
                rows={5}
                value={data.sk.mengingat.join('\n')}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    sk: { ...prev.sk, mengingat: e.target.value.split('\n').filter(Boolean) },
                  }))
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Memperhatikan</label>
              <input
                type="text"
                value={data.sk.memperhatikan}
                onChange={(e) =>
                  onUpdate((prev) => ({ ...prev, sk: { ...prev.sk, memperhatikan: e.target.value } }))
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tembusan (1 baris per penerima)
              </label>
              <input
                type="text"
                value={data.sk.tembusan.join('; ')}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    sk: {
                      ...prev.sk,
                      tembusan: e.target.value
                        .split(';')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    },
                  }))
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Diktum KESATU</label>
              <textarea
                rows={2}
                value={data.sk.diktumPertama}
                onChange={(e) =>
                  onUpdate((prev) => ({ ...prev, sk: { ...prev.sk, diktumPertama: e.target.value } }))
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Diktum KEDUA</label>
              <textarea
                rows={2}
                value={data.sk.diktumKedua}
                onChange={(e) =>
                  onUpdate((prev) => ({ ...prev, sk: { ...prev.sk, diktumKedua: e.target.value } }))
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Printable Document */}
      <div className="overflow-x-auto pb-4">
        {/* Page 1: Main SK */}
        <div
          className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-12 text-[12px] leading-relaxed print-page-break`}
        >
          <KopSurat school={data.school} />

          <div className="text-center mt-4 mb-5">
            <p className="font-bold uppercase tracking-wide text-[13px]">
              KEPUTUSAN KEPALA {data.school.schoolName}
            </p>
            <p className="text-[12px]">Nomor: {data.exam.skNumber || '-'}</p>
            <p className="font-bold uppercase mt-3 text-[12px]">TENTANG</p>
            <p className="font-bold uppercase mt-1 text-[12px] max-w-xl mx-auto">
              PEMBENTUKAN PANITIA PENYELENGGARA DAN PENGAWAS RUANG {data.exam.examTitle} TAHUN PELAJARAN{' '}
              {data.exam.academicYear}
            </p>
          </div>

          <p className="font-bold mb-2">KEPALA {data.school.schoolName},</p>

          <table className="w-full border-collapse text-[11.5px] align-top">
            <tbody>
              <tr>
                <td className="w-28 font-semibold py-1 pr-2 align-top">Menimbang</td>
                <td className="w-4 py-1 align-top">:</td>
                <td className="py-1">
                  <ol className="list-none space-y-1">
                    {data.sk.menimbang.map((m, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span className="w-4 shrink-0">{String.fromCharCode(97 + idx)}.</span>
                        <span className="text-justify">{m}</span>
                      </li>
                    ))}
                  </ol>
                </td>
              </tr>
              <tr>
                <td className="w-28 font-semibold py-2 pr-2 align-top">Mengingat</td>
                <td className="w-4 py-2 align-top">:</td>
                <td className="py-2">
                  <ol className="list-none space-y-1">
                    {data.sk.mengingat.map((m, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span className="w-4 shrink-0">{idx + 1}.</span>
                        <span className="text-justify">{m}</span>
                      </li>
                    ))}
                  </ol>
                </td>
              </tr>
              {data.sk.memperhatikan && (
                <tr>
                  <td className="w-28 font-semibold py-1 pr-2 align-top">Memperhatikan</td>
                  <td className="w-4 py-1 align-top">:</td>
                  <td className="py-1 text-justify">{data.sk.memperhatikan}</td>
                </tr>
              )}
            </tbody>
          </table>

          <p className="text-center font-bold tracking-widest uppercase my-4">MEMUTUSKAN:</p>

          <table className="w-full border-collapse text-[11.5px] align-top">
            <tbody>
              <tr>
                <td className="w-28 font-semibold py-1 pr-2 align-top">Menetapkan</td>
                <td className="w-4 py-1 align-top">:</td>
                <td className="py-1 font-semibold">
                  KEPUTUSAN KEPALA {data.school.schoolName} TENTANG PANITIA PENYELENGGARA DAN PENGAWAS RUANG{' '}
                  {data.exam.examTitle} TAHUN PELAJARAN {data.exam.academicYear}.
                </td>
              </tr>
              <tr>
                <td className="w-28 font-semibold py-1.5 pr-2 align-top">KESATU</td>
                <td className="w-4 py-1.5 align-top">:</td>
                <td className="py-1.5 text-justify">{data.sk.diktumPertama}</td>
              </tr>
              <tr>
                <td className="w-28 font-semibold py-1.5 pr-2 align-top">KEDUA</td>
                <td className="w-4 py-1.5 align-top">:</td>
                <td className="py-1.5 text-justify">{data.sk.diktumKedua}</td>
              </tr>
              <tr>
                <td className="w-28 font-semibold py-1.5 pr-2 align-top">KETIGA</td>
                <td className="w-4 py-1.5 align-top">:</td>
                <td className="py-1.5 text-justify">{data.sk.diktumKetiga}</td>
              </tr>
              <tr>
                <td className="w-28 font-semibold py-1.5 pr-2 align-top">KEEMPAT</td>
                <td className="w-4 py-1.5 align-top">:</td>
                <td className="py-1.5 text-justify">{data.sk.diktumKeempat}</td>
              </tr>
            </tbody>
          </table>

          <div className="mt-8 flex justify-end">
            <div className="w-64 text-[11.5px]">
              <div className="flex justify-between">
                <span>Ditetapkan di</span>
                <span>: {data.exam.skPlace || data.school.city}</span>
              </div>
              <div className="flex justify-between border-b border-black pb-1 mb-2">
                <span>Pada tanggal</span>
                <span>: {formatDateIndo(data.exam.skDate)}</span>
              </div>
              <p className="font-semibold">Kepala Sekolah,</p>
              <div className="h-16" />
              <p className="font-bold underline">{data.school.principalName}</p>
              <p>NIP. {data.school.principalNip}</p>
            </div>
          </div>

          {data.sk.tembusan.length > 0 && (
            <div className="mt-6 text-[10.5px]">
              <p className="font-semibold underline">Tembusan disampaikan kepada Yth.:</p>
              <ol className="list-decimal list-inside mt-0.5 space-y-0.5">
                {data.sk.tembusan.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Page 2: Lampiran I */}
        <div
          className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-12 text-[11.5px] leading-relaxed mt-6 print:mt-0`}
        >
          <div className="flex justify-end mb-4">
            <div className="text-[11px] max-w-sm">
              <p className="font-bold">LAMPIRAN I</p>
              <p>Keputusan Kepala {data.school.schoolName}</p>
              <p>Nomor : {data.exam.skNumber}</p>
              <p>Tanggal : {formatDateIndo(data.exam.skDate)}</p>
            </div>
          </div>

          <div className="text-center mb-5">
            <p className="font-bold uppercase text-[12.5px]">
              SUSUNAN PANITIA PENYELENGGARA {data.exam.examTitle}
            </p>
            <p className="font-bold uppercase text-[12px]">
              {data.school.schoolName} TAHUN PELAJARAN {data.exam.academicYear}
            </p>
          </div>

          <table className="w-full border-collapse border border-black text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black py-1.5 px-2 w-8 text-center">No</th>
                <th className="border border-black py-1.5 px-2 text-left">Nama / NIP</th>
                <th className="border border-black py-1.5 px-2 text-left">Jabatan Dinas</th>
                <th className="border border-black py-1.5 px-2 text-left">Jabatan Panitia</th>
                <th className="border border-black py-1.5 px-2 text-left">Uraian Tugas</th>
              </tr>
            </thead>
            <tbody>
              {data.committee.length === 0 ? (
                <tr>
                  <td colSpan={5} className="border border-black py-4 text-center italic">
                    Belum ada data panitia yang ditambahkan.
                  </td>
                </tr>
              ) : (
                data.committee.map((m, idx) => (
                  <tr key={m.id}>
                    <td className="border border-black py-1.5 px-2 text-center align-top">{idx + 1}</td>
                    <td className="border border-black py-1.5 px-2 align-top">
                      <p className="font-semibold">{m.name}</p>
                      <p className="text-[10px]">NIP. {m.nip}</p>
                    </td>
                    <td className="border border-black py-1.5 px-2 align-top">{m.rankOrPosition}</td>
                    <td className="border border-black py-1.5 px-2 align-top font-semibold">{m.role}</td>
                    <td className="border border-black py-1.5 px-2 align-top">{m.duties}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {includeSupervisorsInLampiran && data.supervisors.length > 0 && (
            <div className="mt-6 print-avoid-break">
              <p className="font-bold uppercase text-[11.5px] mb-2">
                DAFTAR PENGAWAS RUANG UJIAN
              </p>
              <table className="w-full border-collapse border border-black text-[11px]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-black py-1.5 px-2 w-8 text-center">No</th>
                    <th className="border border-black py-1.5 px-2 w-16 text-center">Kode</th>
                    <th className="border border-black py-1.5 px-2 text-left">Nama Guru Pengawas</th>
                    <th className="border border-black py-1.5 px-2 text-left">NIP / NUPTK</th>
                    <th className="border border-black py-1.5 px-2 text-left">Guru Mata Pelajaran</th>
                  </tr>
                </thead>
                <tbody>
                  {sortSupervisorsByCode(data.supervisors).map((s, idx) => (
                    <tr key={s.id}>
                      <td className="border border-black py-1 px-2 text-center">{idx + 1}</td>
                      <td className="border border-black py-1 px-2 text-center font-semibold">{s.code}</td>
                      <td className="border border-black py-1 px-2">{s.name}</td>
                      <td className="border border-black py-1 px-2">{s.nip}</td>
                      <td className="border border-black py-1 px-2">{s.subject}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-8 flex justify-end print-avoid-break">
            <div className="w-64 text-[11.5px]">
              <p>
                {data.exam.skPlace || data.school.city}, {formatDateIndo(data.exam.skDate)}
              </p>
              <p className="font-semibold">Kepala Sekolah,</p>
              <div className="h-16" />
              <p className="font-bold underline">{data.school.principalName}</p>
              <p>NIP. {data.school.principalNip}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
