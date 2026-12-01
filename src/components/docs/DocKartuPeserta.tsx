import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { ExamAppData } from '../../types/exam';
import { SchoolEmblemSVG, PrincipalSignatureStamp, CardLogoWatermark } from '../KopSurat';
import { formatDateIndo } from '../../utils/formatters';

interface DocKartuPesertaProps {
  data: ExamAppData;
}

type CardLayoutSize = 'portrait-b2' | 'landscape-b2' | 'a4-grid';

export const DocKartuPeserta: React.FC<DocKartuPesertaProps> = ({ data }) => {
  const [cardSize, setCardSize] = useState<CardLayoutSize>('portrait-b2');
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

  const cardsPerPage = cardSize === 'portrait-b2' ? 4 : cardSize === 'landscape-b2' ? 3 : 8;
  const pages: typeof filtered[] = [];
  for (let i = 0; i < filtered.length; i += cardsPerPage) {
    pages.push(filtered.slice(i, i + cardsPerPage));
  }
  if (pages.length === 0) pages.push([]);

  return (
    <div className="space-y-5">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">3. Kartu Peserta Ujian</h1>
          <p className="text-xs text-slate-500">
            {cardSize === 'portrait-b2'
              ? `Ukuran ID Card Case B2 Portrait (70 × 105 mm) · 4 kartu per halaman A4 (${filtered.length} peserta). Saat cetak PDF/Printer, pilih Skala 100%.`
              : cardSize === 'landscape-b2'
              ? `Ukuran ID Card Case B2 Landscape (105 × 70 mm) · 3 kartu per halaman A4 (${filtered.length} peserta). Saat cetak PDF/Printer, pilih Skala 100%.`
              : `Menampilkan ${filtered.length} kartu peserta ukuran lebar standar A4 (8 kartu per halaman).`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={cardSize}
            onChange={(e) => setCardSize(e.target.value as CardLayoutSize)}
            className="px-3 py-2 text-xs font-medium border border-blue-300 bg-blue-50/50 text-blue-950 rounded-lg"
          >
            <option value="portrait-b2">ID Card B2 Portrait · 70×105 mm (4/hal)</option>
            <option value="landscape-b2">ID Card B2 Landscape · 105×70 mm (3/hal)</option>
            <option value="a4-grid">Standar Lebar A4 (8/hal)</option>
          </select>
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
            className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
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
              className={`paper-sheet border border-slate-200 shadow-sm ${
                cardSize === 'a4-grid' ? 'p-6 sm:p-8' : 'p-5 sm:p-7'
              } ${pageIdx < pages.length - 1 ? 'print-page-break' : ''}`}
            >
              {cardSize === 'portrait-b2' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-6 justify-items-center">
                  {chunk.map((stu) => {
                    const roomInfo = roomLookup[stu.roomId];
                    return (
                      <div
                        key={stu.id}
                        className="relative w-[70mm] h-[105mm] box-border shrink-0 overflow-hidden border-2 border-black rounded-sm bg-white text-black print-avoid-break flex flex-col justify-between"
                      >
                        <CardLogoWatermark
                          school={data.school}
                          show={showWatermark}
                          sizeClass="w-40 h-40"
                        />

                        {/* Mini Kop Portrait B2 */}
                        <div className="relative z-10 px-2.5 py-2 border-b-2 border-black flex items-center gap-2 bg-slate-50">
                          {data.school.logoDataUrl ? (
                            <img
                              src={data.school.logoDataUrl}
                              alt="Logo"
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 object-contain shrink-0 mix-blend-multiply"
                            />
                          ) : (
                            <SchoolEmblemSVG className="w-7 h-7 shrink-0" />
                          )}
                          <div className="flex-1 text-center leading-tight min-w-0">
                            <p className="text-[8.5px] font-bold uppercase truncate">
                              KARTU PESERTA {data.exam.shortTitle}
                            </p>
                            <p className="text-[8px] font-bold uppercase truncate">
                              {data.school.schoolName}
                            </p>
                            <p className="text-[7px] text-slate-700 truncate">
                              TA {data.exam.academicYear} · Semester {data.exam.semester}
                            </p>
                          </div>
                        </div>

                        {/* Body Portrait B2 */}
                        <div className="relative z-10 px-3 py-2 flex-1 flex flex-col items-center justify-center gap-2 min-h-0">
                          {showPhotoBox && (
                            <div className="w-[15mm] h-[20mm] border border-dashed border-slate-500 bg-slate-50/90 flex flex-col items-center justify-center text-[7.5px] text-slate-500 shrink-0 leading-tight">
                              <span>Foto</span>
                              <span>2 × 3</span>
                            </div>
                          )}

                          <div className="w-full text-center py-1 px-2 rounded border border-slate-300 bg-slate-50/90">
                            <p className="text-[6.8px] uppercase tracking-wider text-slate-600 leading-none">
                              Nomor Peserta Ujian
                            </p>
                            <p className="font-mono-nums font-extrabold text-[11px] text-black mt-0.5 leading-tight">
                              {stu.participantNumber || '-'}
                            </p>
                          </div>

                          <table className="w-full text-[8.5px] border-collapse leading-snug">
                            <tbody>
                              <tr>
                                <td className="w-[14mm] py-0.5 text-slate-700 align-top">Nama</td>
                                <td className="w-2 py-0.5 align-top">:</td>
                                <td className="py-0.5 font-bold uppercase leading-tight">
                                  {stu.name}
                                </td>
                              </tr>
                              <tr>
                                <td className="py-0.5 text-slate-700">NISN</td>
                                <td className="py-0.5">:</td>
                                <td className="py-0.5 font-mono-nums">{stu.nisn || '-'}</td>
                              </tr>
                              <tr>
                                <td className="py-0.5 text-slate-700">Kelas</td>
                                <td className="py-0.5">:</td>
                                <td className="py-0.5 font-semibold">{stu.className}</td>
                              </tr>
                              <tr>
                                <td className="py-0.5 text-slate-700">Ruang</td>
                                <td className="py-0.5">:</td>
                                <td className="py-0.5 font-semibold">
                                  {roomInfo ? roomInfo.name : '-'}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        {/* Signature Portrait B2 */}
                        <div className="relative z-10 px-2.5 pb-2 pt-1.5 flex items-end justify-between gap-2 text-[7px] border-t border-slate-300 bg-slate-50/40 leading-tight">
                          <p className="italic text-slate-600 max-w-[23mm]">
                            * Wajib dibawa selama ujian berlangsung.
                          </p>
                          <div className="text-right min-w-0">
                            <p className="truncate">
                              {data.school.city}, {formatDateIndo(data.exam.skDate)}
                            </p>
                            <p className="font-semibold">Kepala Sekolah,</p>
                            <PrincipalSignatureStamp
                              school={data.school}
                              showDigital={showSignatureStamp}
                              heightClass="h-5"
                            />
                            <p className="font-bold underline truncate">{data.school.principalName}</p>
                            <p className="text-[6.5px] font-mono-nums text-slate-700 truncate">
                              NIP. {data.school.principalNip || '-'}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : cardSize === 'landscape-b2' ? (
                <div className="grid grid-cols-1 gap-5 justify-items-center">
                  {chunk.map((stu) => {
                    const roomInfo = roomLookup[stu.roomId];
                    return (
                      <div
                        key={stu.id}
                        className="relative w-[105mm] h-[70mm] box-border shrink-0 overflow-hidden border-2 border-black rounded-sm bg-white text-black print-avoid-break flex flex-col justify-between"
                      >
                        <CardLogoWatermark
                          school={data.school}
                          show={showWatermark}
                          sizeClass="w-36 h-36"
                        />

                        {/* Mini Kop Landscape B2 */}
                        <div className="relative z-10 px-2.5 py-1 border-b-2 border-black flex items-center gap-2 bg-slate-50">
                          {data.school.logoDataUrl ? (
                            <img
                              src={data.school.logoDataUrl}
                              alt="Logo"
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 object-contain shrink-0 mix-blend-multiply"
                            />
                          ) : (
                            <SchoolEmblemSVG className="w-7 h-7 shrink-0" />
                          )}
                          <div className="flex-1 text-center leading-tight min-w-0">
                            <p className="text-[8.5px] font-bold uppercase truncate">
                              KARTU PESERTA {data.exam.shortTitle}
                            </p>
                            <p className="text-[8px] font-bold uppercase truncate">
                              {data.school.schoolName}
                            </p>
                            <p className="text-[7px]">
                              TA {data.exam.academicYear} · Semester {data.exam.semester}
                            </p>
                          </div>
                        </div>

                        {/* Body Landscape B2 */}
                        <div className="relative z-10 px-2.5 py-1.5 flex gap-2.5 items-center flex-1 min-h-0">
                          {showPhotoBox && (
                            <div className="w-[14mm] h-[20mm] border border-dashed border-slate-500 flex flex-col items-center justify-center text-[7px] text-slate-500 shrink-0 leading-tight">
                              <span>Foto</span>
                              <span>2 × 3</span>
                            </div>
                          )}
                          <table className="flex-1 text-[8.5px] border-collapse leading-tight">
                            <tbody>
                              <tr>
                                <td className="w-[18mm] py-0.5 text-slate-700">No. Peserta</td>
                                <td className="w-2 py-0.5">:</td>
                                <td className="py-0.5 font-mono-nums font-bold text-[9px]">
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
                                <td className="py-0.5 text-slate-700">Ruang Ujian</td>
                                <td className="py-0.5">:</td>
                                <td className="py-0.5 font-semibold">
                                  {roomInfo ? roomInfo.name : '-'}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        {/* Signature Landscape B2 */}
                        <div className="relative z-10 px-2.5 pb-1.5 pt-1 flex items-end justify-between text-[7.2px] border-t border-slate-200 leading-tight">
                          <p className="italic text-slate-600 max-w-[40mm]">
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
                              heightClass="h-4"
                            />
                            <p className="font-bold underline">{data.school.principalName}</p>
                            <p className="text-[6.8px] font-mono-nums text-slate-700">
                              NIP. {data.school.principalNip || '-'}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4">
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
                                <td className="py-0.5 text-slate-700">Ruang Ujian</td>
                                <td className="py-0.5">:</td>
                                <td className="py-0.5 font-semibold">
                                  {roomInfo ? roomInfo.name : '-'}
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
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
