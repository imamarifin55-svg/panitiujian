import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { ExamAppData } from '../../types/exam';
import { SchoolEmblemSVG } from '../KopSurat';
import { formatDateIndo, getUniqueScheduleDates } from '../../utils/formatters';

interface DocCoverLaporanProps {
  data: ExamAppData;
}

export const DocCoverLaporan: React.FC<DocCoverLaporanProps> = ({ data }) => {
  const [reportTitle, setReportTitle] = useState('LAPORAN PELAKSANAAN DAN HASIL');
  const [reportSubtitle, setReportSubtitle] = useState(
    'Disusun Sebagai Bentuk Pertanggungjawaban Panitia Penyelenggara kepada Kepala Sekolah'
  );
  const [reportMonthYear, setReportMonthYear] = useState(() => {
    const dt = data.exam.endDate ? new Date(data.exam.endDate) : new Date();
    return dt.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }).toUpperCase();
  });
  const [showDoubleFrame, setShowDoubleFrame] = useState(true);
  const [includeValidationPage, setIncludeValidationPage] = useState(true);

  const chairPerson =
    data.committee.find((c) => c.role.toLowerCase().includes('ketua')) ?? data.committee[1];
  const secretaryPerson =
    data.committee.find((c) => c.role.toLowerCase().includes('sekretaris')) ?? data.committee[2];
  const examDays = useMemo(() => getUniqueScheduleDates(data.schedules), [data.schedules]);

  const paperClass = data.exam.paperSize === 'F4' ? 'paper-sheet paper-sheet-f4' : 'paper-sheet';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-slate-900">
              14. Cover Laporan Pelaksanaan Ujian
            </h1>
            <p className="text-xs text-slate-500">
              Halaman sampul resmi & lembar pengesahan laporan panitia kepada Kepala Sekolah.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-center"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak / PDF
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Judul Sampul Laporan
            </label>
            <input
              type="text"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Keterangan Tujuan Laporan
            </label>
            <input
              type="text"
              value={reportSubtitle}
              onChange={(e) => setReportSubtitle(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Bulan & Tahun Pelaporan
            </label>
            <input
              type="text"
              value={reportMonthYear}
              onChange={(e) => setReportMonthYear(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showDoubleFrame}
              onChange={(e) => setShowDoubleFrame(e.target.checked)}
              className="rounded border-slate-300"
            />
            Bingkai Resmi Ganda
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeValidationPage}
              onChange={(e) => setIncludeValidationPage(e.target.checked)}
              className="rounded border-slate-300"
            />
            Sertakan Halaman 2 (Lembar Pengesahan & Ringkasan Laporan)
          </label>
        </div>
      </div>

      {/* Printable Preview */}
      <div className="overflow-x-auto pb-4 space-y-6">
        {/* Page 1: Cover Laporan */}
        <div
          className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-10 ${
            includeValidationPage ? 'print-page-break' : ''
          }`}
        >
          <div
            className={`min-h-[255mm] flex flex-col justify-between text-center p-6 sm:p-10 ${
              showDoubleFrame ? 'border-4 border-double border-black' : ''
            }`}
          >
            {/* Top Title */}
            <div className="space-y-3 pt-4">
              {data.school.institutionHeader && (
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-700">
                  {data.school.institutionHeader}
                </p>
              )}
              {data.school.departmentHeader && (
                <p className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  {data.school.departmentHeader}
                </p>
              )}
              <div className="pt-8 space-y-2">
                <h2 className="text-xl sm:text-2xl font-bold uppercase tracking-wide text-black">
                  {reportTitle}
                </h2>
                <h3 className="text-lg sm:text-xl font-bold uppercase text-blue-950 max-w-lg mx-auto leading-snug">
                  {data.exam.examTitle}
                </h3>
                <p className="text-base font-bold uppercase tracking-wide pt-1">
                  TAHUN PELAJARAN {data.exam.academicYear}
                </p>
                <p className="text-xs text-slate-700 max-w-md mx-auto pt-2 italic">
                  {reportSubtitle}
                </p>
              </div>
            </div>

            {/* Center School Emblem Only (Symmetrical & Enlarged) */}
            <div className="py-6 flex flex-col items-center justify-center gap-6">
              <div className="flex items-center justify-center mx-auto">
                {data.school.logoDataUrl ? (
                  <img
                    src={data.school.logoDataUrl}
                    alt={`Logo ${data.school.schoolName}`}
                    referrerPolicy="no-referrer"
                    className="w-44 h-44 object-contain mix-blend-multiply"
                  />
                ) : (
                  <SchoolEmblemSVG className="w-44 h-44" />
                )}
              </div>

              {/* Target & Author Box */}
              <div className="w-full max-w-md border-y border-black py-4 my-4 text-xs space-y-2.5 text-left">
                <div className="grid grid-cols-12 gap-2">
                  <span className="col-span-4 font-semibold">Diajukan Kepada</span>
                  <span className="col-span-8">
                    : Yth. Kepala {data.school.schoolName}
                    <br />
                    <span className="ml-2 text-[11px]">({data.school.principalName})</span>
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <span className="col-span-4 font-semibold">Disusun Oleh</span>
                  <span className="col-span-8">
                    : Panitia Penyelenggara {data.exam.shortTitle}
                    <br />
                    <span className="ml-2 text-[11px]">
                      SK Nomor: {data.exam.skNumber || '-'}
                    </span>
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <span className="col-span-4 font-semibold">Tanggal Ujian</span>
                  <span className="col-span-8">
                    : {formatDateIndo(data.exam.startDate)} s.d.{' '}
                    {formatDateIndo(data.exam.endDate)}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom School Footer */}
            <div className="pb-4 space-y-1">
              <p className="text-base font-bold uppercase tracking-wide">
                {data.school.schoolName}
              </p>
              {data.school.address && (
                <p className="text-[11px] text-slate-700 max-w-md mx-auto">
                  {data.school.address}
                </p>
              )}
              <p className="text-xs font-bold uppercase tracking-widest pt-3">
                {data.school.city ? `${data.school.city.toUpperCase()} · ` : ''}
                {reportMonthYear}
              </p>
            </div>
          </div>
        </div>

        {/* Page 2: Lembar Pengesahan & Ringkasan Eksekutif */}
        {includeValidationPage && (
          <div
            className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-12 text-[11.5px] leading-relaxed`}
          >
            <div className="text-center border-b-2 border-black pb-3 mb-6">
              <h2 className="font-bold uppercase text-[14px]">
                LEMBAR PENGESAHAN & RINGKASAN LAPORAN
              </h2>
              <p className="font-bold uppercase text-[12px] mt-0.5">
                {data.exam.examTitle} · TAHUN PELAJARAN {data.exam.academicYear}
              </p>
            </div>

            <p className="text-justify mb-4">
              Laporan pelaksanaan dan hasil {data.exam.examTitle} Tahun Pelajaran{' '}
              {data.exam.academicYear} pada {data.school.schoolName} telah disusun dan disahkan
              sebagai bentuk pertanggungjawaban resmi Panitia Penyelenggara kepada Kepala Sekolah.
            </p>

            {/* Summary Table */}
            <p className="font-bold uppercase text-[11.5px] mb-2">
              A. RINGKASAN DATA PELAKSANAAN UJIAN
            </p>
            <table className="w-full border-collapse border border-black text-[11px] mb-6">
              <tbody>
                <tr>
                  <td className="border border-black py-1.5 px-3 w-64 bg-slate-50 font-semibold">
                    Nomor SK Panitia
                  </td>
                  <td className="border border-black py-1.5 px-3 font-mono-nums">
                    {data.exam.skNumber || '-'} (Tanggal {formatDateIndo(data.exam.skDate)})
                  </td>
                </tr>
                <tr>
                  <td className="border border-black py-1.5 px-3 bg-slate-50 font-semibold">
                    Periode Pelaksanaan
                  </td>
                  <td className="border border-black py-1.5 px-3">
                    {formatDateIndo(data.exam.startDate, true)} s.d.{' '}
                    {formatDateIndo(data.exam.endDate, true)} ({examDays.length} hari efektif ujian)
                  </td>
                </tr>
                <tr>
                  <td className="border border-black py-1.5 px-3 bg-slate-50 font-semibold">
                    Jumlah Panitia & Pengawas
                  </td>
                  <td className="border border-black py-1.5 px-3 font-mono-nums">
                    {data.committee.length} orang Panitia · {data.supervisors.length} orang Guru
                    Pengawas
                  </td>
                </tr>
                <tr>
                  <td className="border border-black py-1.5 px-3 bg-slate-50 font-semibold">
                    Jumlah Rombel & Ruang Ujian
                  </td>
                  <td className="border border-black py-1.5 px-3 font-mono-nums">
                    {data.rombels.length} Rombel ({data.rombels[0]}–
                    {data.rombels[data.rombels.length - 1]}) · {data.rooms.length} Ruang Ujian
                  </td>
                </tr>
                <tr>
                  <td className="border border-black py-1.5 px-3 bg-slate-50 font-semibold">
                    Jumlah Peserta Terdaftar
                  </td>
                  <td className="border border-black py-1.5 px-3 font-mono-nums">
                    {data.students.length} peserta didik
                  </td>
                </tr>
                <tr>
                  <td className="border border-black py-1.5 px-3 bg-slate-50 font-semibold">
                    Jumlah Mata Pelajaran Diujikan
                  </td>
                  <td className="border border-black py-1.5 px-3 font-mono-nums">
                    {data.schedules.length} sesi mata pelajaran
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Checklist Lampiran */}
            <p className="font-bold uppercase text-[11.5px] mb-2">
              B. KELENGKAPAN DOKUMEN LAMPIRAN LAPORAN
            </p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[11px] border border-black p-3.5 mb-8">
              <p>1. SK Panitia & Uraian Tugas</p>
              <p>6. Daftar Hadir Panitia & Pengawas</p>
              <p>2. Kartu Panitia & Kartu Peserta</p>
              <p>7. Daftar Hadir Peserta per Ruang</p>
              <p>3. Jadwal Pelaksanaan Ujian</p>
              <p>8. Berita Acara Pelaksanaan & Serah Terima LJK</p>
              <p>4. Jadwal Pengawas Ruang</p>
              <p>9. Rekapitulasi Daftar Nilai Siswa</p>
              <p>5. Kartu Pengawas Ruang</p>
              <p>10. Dokumentasi Kegiatan Ujian</p>
            </div>

            {/* Validation Signatures */}
            <div className="grid grid-cols-2 gap-8 text-[11px] print-avoid-break">
              <div>
                <p>Ketua Panitia Ujian,</p>
                <div className="h-16" />
                <p className="font-bold underline">
                  {chairPerson?.name || '........................................'}
                </p>
                <p>NIP. {chairPerson?.nip || '..................................'}</p>
              </div>
              <div className="pl-8 sm:pl-16">
                <p>
                  {data.school.city}, {formatDateIndo(data.exam.endDate)}
                </p>
                <p>Sekretaris Panitia,</p>
                <div className="h-16" />
                <p className="font-bold underline">
                  {secretaryPerson?.name || '........................................'}
                </p>
                <p>NIP. {secretaryPerson?.nip || '..................................'}</p>
              </div>
            </div>

            <div className="mt-8 flex justify-center text-center text-[11px] print-avoid-break">
              <div>
                <p>Mengetahui & Mengesahkan,</p>
                <p className="font-semibold">Kepala {data.school.schoolName},</p>
                <div className="h-16" />
                <p className="font-bold underline">{data.school.principalName}</p>
                <p>NIP. {data.school.principalNip}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
