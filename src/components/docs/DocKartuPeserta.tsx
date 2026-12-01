import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { ExamAppData } from '../../types/exam';
import { SchoolEmblemSVG, PrincipalSignatureStamp, CardLogoWatermark } from '../KopSurat';
import { formatDateIndo } from '../../utils/formatters';

interface DocKartuPesertaProps {
  data: ExamAppData;
}

export const DocKartuPeserta: React.FC<DocKartuPesertaProps> = ({ data }) => {
  const [filterRoom, setFilterRoom] = useState('ALL');
  const [filterClass, setFilterClass] = useState('ALL');
  const [showPhotoBox, setShowPhotoBox] = useState(true);
  const [showSignatureStamp, setShowSignatureStamp] = useState(true);
  const [showWatermark, setShowWatermark] = useState(true);

  const classes = useMemo(() => {
    const set = new Set<string>();
    data.students.forEach((s) => {
      if (s.className) set.add(s.className);
    });
    return Array.from(set).sort();
  }, [data.students]);

  const roomLookup = useMemo(() => {
    const map: Record<string, { name: string; location: string }> = {};
    data.rooms.forEach((r) => {
      map[r.id] = { name: r.name, location: r.location };
    });
    return map;
  }, [data.rooms]);

  const filtered = useMemo(() => {
    return data.students.filter((s) => {
      const okRoom = filterRoom === 'ALL' || s.roomId === filterRoom;
      const okClass = filterClass === 'ALL' || s.className === filterClass;
      return okRoom && okClass;
    });
  }, [data.students, filterRoom, filterClass]);

  const pages: typeof filtered[] = [];
  for (let i = 0; i < filtered.length; i += 8) {
    pages.push(filtered.slice(i, i + 8));
  }
  if (pages.length === 0) pages.push([]);

  return (
    <div className="space-y-5">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">3. Kartu Peserta Ujian</h1>
          <p className="text-xs text-slate-500">
            Menampilkan {filtered.length} kartu peserta (8 kartu per halaman A4). Filter per ruang atau kelas sebelum mencetak.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={filterRoom}
            onChange={(e) => setFilterRoom(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">Semua Ruang</option>
            {data.rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c} value={c}>
                Kelas {c}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 px-3 py-2 border border-slate-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showPhotoBox}
              onChange={(e) => setShowPhotoBox(e.target.checked)}
              className="rounded border-slate-300"
            />
            Kotak Foto 2×3
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 px-3 py-2 border border-slate-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showSignatureStamp}
              onChange={(e) => setShowSignatureStamp(e.target.checked)}
              className="rounded border-slate-300"
            />
            Tampilkan TTD & Stempel
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 px-3 py-2 border border-slate-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showWatermark}
              onChange={(e) => setShowWatermark(e.target.checked)}
              className="rounded border-slate-300"
            />
            Watermark Logo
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

      <div className="overflow-x-auto pb-4 space-y-6">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
            Tidak ada peserta yang sesuai filter. Tambahkan peserta pada menu Ruang & Peserta.
          </div>
        ) : (
          pages.map((chunk, pageIdx) => (
            <div
              key={pageIdx}
              className={`paper-sheet border border-slate-200 shadow-sm p-6 sm:p-8 ${
                pageIdx < pages.length - 1 ? 'print-page-break' : ''
              }`}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {chunk.map((stu) => {
                  const roomInfo = roomLookup[stu.roomId];
                  return (
                    <div
                      key={stu.id}
                      className="relative overflow-hidden border-2 border-black rounded-sm bg-white text-black print-avoid-break"
                    >
                      <CardLogoWatermark
                        school={data.school}
                        show={showWatermark}
                        sizeClass="w-44 h-44"
                      />

                      {/* Mini Kop */}
                      <div className="relative z-10 px-3 py-1.5 border-b-2 border-black flex items-center gap-2.5 bg-slate-50">
                        {data.school.logoDataUrl ? (
                          <img
                            src={data.school.logoDataUrl}
                            alt="Logo"
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 object-contain shrink-0 mix-blend-multiply"
                          />
                        ) : (
                          <SchoolEmblemSVG className="w-8 h-8 shrink-0" />
                        )}
                        <div className="flex-1 text-center leading-tight min-w-0">
                          <p className="text-[9.5px] font-bold uppercase truncate">
                            KARTU PESERTA {data.exam.shortTitle}
                          </p>
                          <p className="text-[9px] font-bold uppercase truncate">
                            {data.school.schoolName}
                          </p>
                          <p className="text-[8.5px]">
                            Tahun Pelajaran {data.exam.academicYear} · Semester {data.exam.semester}
                          </p>
                        </div>
                      </div>

                      {/* Body */}
                      <div className="relative z-10 p-3 flex gap-3 items-start">
                        {showPhotoBox && (
                          <div className="w-14 h-[72px] border border-dashed border-slate-500 flex flex-col items-center justify-center text-[8px] text-slate-500 shrink-0">
                            <span>Foto</span>
                            <span>2 × 3</span>
                          </div>
                        )}
                        <table className="flex-1 text-[10px] border-collapse leading-snug">
                          <tbody>
                            <tr>
                              <td className="w-20 py-0.5 text-slate-700">No. Peserta</td>
                              <td className="w-2 py-0.5">:</td>
                              <td className="py-0.5 font-mono-nums font-bold text-[10.5px]">
                                {stu.participantNumber || '-'}
                              </td>
                            </tr>
                            <tr>
                              <td className="py-0.5 text-slate-700">Nama</td>
                              <td className="py-0.5">:</td>
                              <td className="py-0.5 font-bold uppercase">{stu.name}</td>
                            </tr>
                            <tr>
                              <td className="py-0.5 text-slate-700">NIS / NISN</td>
                              <td className="py-0.5">:</td>
                              <td className="py-0.5 font-mono-nums">{stu.nisn}</td>
                            </tr>
                            <tr>
                              <td className="py-0.5 text-slate-700">Kelas</td>
                              <td className="py-0.5">:</td>
                              <td className="py-0.5 font-semibold">{stu.className}</td>
                            </tr>
                            <tr>
                              <td className="py-0.5 text-slate-700">Ruang / Meja</td>
                              <td className="py-0.5">:</td>
                              <td className="py-0.5 font-semibold">
                                {roomInfo ? roomInfo.name : '-'} · No. Meja {stu.seatNumber}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* Signature */}
                      <div className="relative z-10 px-3 pb-2 pt-1 flex items-end justify-between text-[8.5px] border-t border-slate-200">
                        <p className="italic text-slate-600 max-w-[140px]">
                          * Kartu wajib dibawa setiap hari selama ujian berlangsung.
                        </p>
                        <div className="text-right">
                          <p>
                            {data.school.city}, {formatDateIndo(data.exam.skDate)}
                          </p>
                          <p className="font-semibold">Kepala Sekolah,</p>
                          <PrincipalSignatureStamp
                            school={data.school}
                            showDigital={showSignatureStamp}
                            heightClass="h-6"
                          />
                          <p className="font-bold underline">{data.school.principalName}</p>
                          <p className="text-[8px] font-mono-nums text-slate-700">
                            NIP. {data.school.principalNip || '-'}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
