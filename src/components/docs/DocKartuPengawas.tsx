import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { ExamAppData } from '../../types/exam';
import { PrincipalSignatureStamp, SchoolEmblemSVG, CardLogoWatermark } from '../KopSurat';
import { formatDateIndo, sortSupervisorsByCode } from '../../utils/formatters';

interface DocKartuPengawasProps {
  data: ExamAppData;
}

type CardLayoutSize = 'portrait-b2' | 'landscape-b2' | 'portrait-ktp' | 'a4-grid';

export const DocKartuPengawas: React.FC<DocKartuPengawasProps> = ({ data }) => {
  const [cardSize, setCardSize] = useState<CardLayoutSize>('portrait-b2');
  const [showPhotoBox, setShowPhotoBox] = useState(true);
  const [showSignatureStamp, setShowSignatureStamp] = useState(true);
  const [showDutySummary, setShowDutySummary] = useState(true);
  const [showWatermark, setShowWatermark] = useState(true);
  const [themeColor, setThemeColor] = useState<'teal' | 'navy' | 'emerald' | 'bw'>('teal');

  const headerBg =
    themeColor === 'teal'
      ? 'bg-teal-900 text-white'
      : themeColor === 'navy'
      ? 'bg-blue-900 text-white'
      : themeColor === 'emerald'
      ? 'bg-emerald-900 text-white'
      : 'bg-slate-900 text-white';

  const roleAccentText =
    themeColor === 'teal'
      ? 'text-teal-950'
      : themeColor === 'navy'
      ? 'text-blue-950'
      : themeColor === 'emerald'
      ? 'text-emerald-950'
      : 'text-slate-950';

  const dutyLookup = useMemo(() => {
    const map: Record<string, { totalSessions: number; roomNames: string[] }> = {};
    const roomMap: Record<string, string> = {};
    data.rooms.forEach((r) => {
      roomMap[r.id] = r.name;
    });

    Object.entries(data.supervisorAssignments).forEach(([key, supId]) => {
      if (!supId) return;
      const [, roomId] = key.split('__');
      if (!map[supId]) {
        map[supId] = { totalSessions: 0, roomNames: [] };
      }
      map[supId].totalSessions += 1;
      const rName = roomMap[roomId];
      if (rName && !map[supId].roomNames.includes(rName)) {
        map[supId].roomNames.push(rName);
      }
    });

    return map;
  }, [data.rooms, data.supervisorAssignments]);

  const sortedSupervisors = useMemo(
    () => sortSupervisorsByCode(data.supervisors),
    [data.supervisors]
  );

  const cardsPerPage =
    cardSize === 'portrait-b2'
      ? 4
      : cardSize === 'landscape-b2'
      ? 3
      : cardSize === 'portrait-ktp'
      ? 9
      : 8;
  const pages: typeof sortedSupervisors[] = [];
  for (let i = 0; i < sortedSupervisors.length; i += cardsPerPage) {
    pages.push(sortedSupervisors.slice(i, i + cardsPerPage));
  }
  if (pages.length === 0) pages.push([]);

  return (
    <div className="space-y-5">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">4. Kartu Tanda Pengenal Pengawas Ruang</h1>
          <p className="text-xs text-slate-500">
            {cardSize === 'portrait-b2'
              ? `Ukuran ID Card Case B2 Portrait (70 × 105 mm) · 4 kartu per halaman A4 (${data.supervisors.length} kartu). Saat cetak PDF/Printer, pilih Skala 100%.`
              : cardSize === 'landscape-b2'
              ? `Ukuran ID Card Case B2 Landscape (105 × 70 mm) · 3 kartu per halaman A4 (${data.supervisors.length} kartu). Saat cetak PDF/Printer, pilih Skala 100%.`
              : cardSize === 'portrait-ktp'
              ? `Mode Nametag Kalung Portrait ukuran standar KTP (54 × 85,6 mm) · 9 kartu per halaman A4 (${data.supervisors.length} kartu).`
              : `Tata letak otomatis 8 kartu lebar standar A4 (${data.supervisors.length} kartu pengawas), lengkap dengan kode pengawas dan ringkasan ruang tugas.`}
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
            <option value="portrait-ktp">Nametag KTP · 54×85,6 mm (9/hal)</option>
            <option value="a4-grid">Standar Lebar A4 (8/hal)</option>
          </select>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 px-3 py-2 border border-slate-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showPhotoBox}
              onChange={(e) => setShowPhotoBox(e.target.checked)}
              className="rounded border-slate-300"
            />
            Kotak Pas Foto 2×3
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 px-3 py-2 border border-slate-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showDutySummary}
              onChange={(e) => setShowDutySummary(e.target.checked)}
              className="rounded border-slate-300"
            />
            Info Ruang Tugas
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
          <select
            value={themeColor}
            onChange={(e) =>
              setThemeColor(e.target.value as 'teal' | 'navy' | 'emerald' | 'bw')
            }
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="teal">Tema Teal Pengawas</option>
            <option value="navy">Tema Biru Akademik</option>
            <option value="emerald">Tema Hijau Madrasah</option>
            <option value="bw">Hitam Putih (Hemat Tinta)</option>
          </select>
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
        {data.supervisors.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
            Belum ada data pengawas. Tambahkan guru pengawas terlebih dahulu pada menu Data Pengawas.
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
                  {chunk.map((sup) => {
                    const duty = dutyLookup[sup.id];
                    return (
                      <div
                        key={sup.id}
                        className="relative w-[70mm] h-[105mm] box-border shrink-0 border-2 border-slate-900 rounded-md overflow-hidden bg-white text-black print-avoid-break flex flex-col justify-between"
                      >
                        <CardLogoWatermark
                          school={data.school}
                          show={showWatermark}
                          sizeClass="w-40 h-40"
                        />

                        {/* Header Portrait B2 */}
                        <div className={`${headerBg} relative z-10 px-3 py-2 border-b border-slate-900 text-center`}>
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-8 h-8 flex items-center justify-center shrink-0">
                              {data.school.logoDataUrl ? (
                                <img
                                  src={data.school.logoDataUrl}
                                  alt="Logo"
                                  referrerPolicy="no-referrer"
                                  className="w-8 h-8 object-contain"
                                />
                              ) : (
                                <SchoolEmblemSVG className="w-8 h-8" />
                              )}
                            </div>
                            <div className="min-w-0 text-left leading-tight">
                              <p className="text-[8.5px] font-bold uppercase truncate">
                                {data.school.schoolName}
                              </p>
                              <p className="text-[7.5px] opacity-90 truncate">
                                {data.exam.shortTitle} · TA {data.exam.academicYear}
                              </p>
                            </div>
                          </div>
                          <div className="mt-1.5 pt-1 border-t border-white/25 flex items-center justify-between px-0.5">
                            <span className="text-[8.8px] font-extrabold tracking-wider uppercase">
                              KARTU PENGAWAS
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-white text-slate-900 font-mono-nums text-[8.5px] font-extrabold leading-none">
                              KODE {sup.code || '-'}
                            </span>
                          </div>
                        </div>

                        {/* Body Portrait B2 */}
                        <div className="relative z-10 px-3 py-1.5 flex-1 flex flex-col items-center justify-center text-center gap-1 min-h-0">
                          {showPhotoBox && (
                            <div className="w-[14mm] h-[18.5mm] border border-dashed border-slate-400 bg-slate-50/90 flex flex-col items-center justify-center text-[7.5px] text-slate-400 shrink-0 leading-tight">
                              <span>Pas Foto</span>
                              <span>2 × 3</span>
                            </div>
                          )}
                          <div className="w-full space-y-1 min-w-0">
                            <p className="font-bold text-[13px] leading-tight text-slate-900 line-clamp-2">
                              {sup.name}
                            </p>
                            <p className="text-[8.5px] font-mono-nums text-slate-600 truncate">
                              NIP. {sup.nip || '-'}
                            </p>
                            {sup.subject && sup.subject !== '-' && (
                              <p className="text-[9px] text-slate-700 truncate">
                                Mapel: {sup.subject}
                              </p>
                            )}
                            <div className="pt-0.5">
                              <span
                                className={`inline-block px-3 py-1 rounded border border-slate-300 bg-slate-50/90 text-[11px] font-extrabold uppercase tracking-wide leading-tight ${roleAccentText}`}
                              >
                                PENGAWAS RUANG
                              </span>
                            </div>
                            {showDutySummary && duty && duty.totalSessions > 0 && (
                              <p className="text-[7.5px] text-slate-600 line-clamp-2 px-1 leading-tight">
                                {duty.totalSessions} sesi: {duty.roomNames.join(', ')}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Footer Portrait B2 */}
                        <div className="relative z-10 px-2.5 pb-2 pt-1.5 border-t border-slate-200 bg-slate-50/40 flex items-end justify-between gap-2 text-[7px] leading-tight">
                          <div className="text-slate-600 max-w-[23mm]">
                            <p>Berlaku:</p>
                            <p className="font-medium text-slate-800">
                              {formatDateIndo(data.exam.startDate)} – {formatDateIndo(data.exam.endDate)}
                            </p>
                          </div>
                          <div className="text-right min-w-0">
                            <p className="truncate">
                              {data.school.city}, {formatDateIndo(data.exam.skDate)}
                            </p>
                            <p className="font-semibold text-slate-800">Kepala Sekolah,</p>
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
                  {chunk.map((sup) => {
                    const duty = dutyLookup[sup.id];
                    return (
                      <div
                        key={sup.id}
                        className="relative w-[105mm] h-[70mm] box-border shrink-0 border-2 border-slate-900 rounded-md overflow-hidden bg-white text-black print-avoid-break flex flex-col justify-between"
                      >
                        <CardLogoWatermark
                          school={data.school}
                          show={showWatermark}
                          sizeClass="w-36 h-36"
                        />

                        {/* Card Header Landscape B2 */}
                        <div
                          className={`${headerBg} relative z-10 px-3 py-1.5 flex items-center gap-2 border-b border-slate-900`}
                        >
                          <div className="w-7 h-7 flex items-center justify-center shrink-0">
                            {data.school.logoDataUrl ? (
                              <img
                                src={data.school.logoDataUrl}
                                alt="Logo"
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 object-contain"
                              />
                            ) : (
                              <SchoolEmblemSVG className="w-7 h-7" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 leading-tight">
                            <p className="text-[9px] font-bold uppercase truncate">
                              {data.school.schoolName}
                            </p>
                            <p className="text-[8px] opacity-90 truncate">
                              KARTU PENGAWAS RUANG · {data.exam.shortTitle} TA {data.exam.academicYear}
                            </p>
                          </div>
                          <div className="px-1.5 py-0.5 rounded bg-white text-slate-900 text-center shrink-0 leading-none border border-slate-300">
                            <span className="block text-[6.5px] font-semibold uppercase text-slate-500">
                              KODE
                            </span>
                            <span className="font-mono-nums text-[10px] font-extrabold">
                              {sup.code || '-'}
                            </span>
                          </div>
                        </div>

                        {/* Card Body Landscape B2 */}
                        <div className="relative z-10 px-3 py-1.5 flex gap-2.5 items-center flex-1 min-h-0">
                          {showPhotoBox && (
                            <div className="w-[14mm] h-[20mm] border border-dashed border-slate-400 bg-slate-50 flex flex-col items-center justify-center text-[7px] text-slate-400 shrink-0 leading-tight">
                              <span>Pas Foto</span>
                              <span>2 × 3</span>
                            </div>
                          )}
                          <div className="flex-1 min-w-0 text-[9px] space-y-0.5 leading-tight">
                            <div>
                              <p className="text-[7px] text-slate-500 uppercase">Nama Pengawas</p>
                              <p className="font-bold text-[12.5px] leading-tight text-slate-900 truncate">
                                {sup.name}
                              </p>
                            </div>
                            <p className="text-[8.5px] font-mono-nums text-slate-700 truncate">
                              NIP: {sup.nip || '-'}
                              {sup.subject && sup.subject !== '-' ? ` · ${sup.subject}` : ''}
                            </p>
                            <div className="pt-1 border-t border-slate-200">
                              <p className={`font-bold text-[11.5px] uppercase ${roleAccentText}`}>
                                PENGAWAS RUANG UJIAN
                              </p>
                              {showDutySummary && duty && duty.totalSessions > 0 && (
                                <p className="text-[8px] text-slate-600 mt-0.5 truncate">
                                  Tugas ({duty.totalSessions} sesi): {duty.roomNames.join(', ')}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Card Footer Landscape B2 */}
                        <div className="relative z-10 px-3 pb-1.5 pt-1 flex items-end justify-between text-[7.2px] border-t border-slate-100 bg-slate-50/40 leading-tight">
                          <div className="text-slate-600">
                            <p>Berlaku selama:</p>
                            <p className="font-medium text-slate-800">
                              {formatDateIndo(data.exam.startDate)} – {formatDateIndo(data.exam.endDate)}
                            </p>
                          </div>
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
              ) : cardSize === 'portrait-ktp' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 print:grid-cols-3 gap-3 justify-items-center">
                  {chunk.map((sup) => {
                    const duty = dutyLookup[sup.id];
                    return (
                      <div
                        key={sup.id}
                        className="relative w-[54mm] h-[85.6mm] border-2 border-slate-900 rounded-md overflow-hidden bg-white text-black print-avoid-break flex flex-col justify-between box-border"
                      >
                        <CardLogoWatermark
                          school={data.school}
                          show={showWatermark}
                          sizeClass="w-36 h-36"
                        />

                        {/* Portrait Nametag Header + Lanyard Slot Guide */}
                        <div className={`${headerBg} relative z-10 px-2.5 pt-1.5 pb-2 border-b border-slate-900 text-center`}>
                          <div
                            className="w-8 h-1.5 rounded-full border border-white/60 bg-white/15 mx-auto mb-1.5"
                            title="Area lubang gantungan tali nametag"
                          />
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-7 h-7 flex items-center justify-center shrink-0">
                              {data.school.logoDataUrl ? (
                                <img
                                  src={data.school.logoDataUrl}
                                  alt="Logo"
                                  referrerPolicy="no-referrer"
                                  className="w-7 h-7 object-contain"
                                />
                              ) : (
                                <SchoolEmblemSVG className="w-7 h-7" />
                              )}
                            </div>
                            <div className="min-w-0 text-left leading-tight">
                              <p className="text-[8px] font-bold uppercase truncate">
                                {data.school.schoolName}
                              </p>
                              <p className="text-[7px] opacity-90 truncate">
                                {data.exam.shortTitle} · TA {data.exam.academicYear}
                              </p>
                            </div>
                          </div>
                          <div className="mt-1.5 pt-1 border-t border-white/25 flex items-center justify-between px-1">
                            <span className="text-[8px] font-extrabold tracking-wider uppercase">
                              KARTU PENGAWAS
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-white text-slate-900 font-mono-nums text-[8px] font-extrabold leading-none">
                              KODE {sup.code || '-'}
                            </span>
                          </div>
                        </div>

                        {/* Portrait Body */}
                        <div className="relative z-10 px-2.5 py-1 flex-1 flex flex-col items-center justify-center text-center gap-1">
                          {showPhotoBox && (
                            <div className="w-[40px] h-[50px] border border-dashed border-slate-400 bg-slate-50/90 flex flex-col items-center justify-center text-[7px] text-slate-400 shrink-0 leading-tight">
                              <span>Pas Foto</span>
                              <span>2 × 3</span>
                            </div>
                          )}
                          <div className="w-full space-y-0.5 min-w-0">
                            <p className="font-bold text-[11.5px] leading-tight text-slate-900 line-clamp-2">
                              {sup.name}
                            </p>
                            <p className="text-[7.8px] font-mono-nums text-slate-600 truncate">
                              NIP. {sup.nip || '-'}
                            </p>
                            <div className="pt-0.5">
                              <span
                                className={`inline-block px-2 py-0.5 rounded border border-slate-300 bg-slate-50/90 text-[10px] font-extrabold uppercase tracking-wide ${roleAccentText}`}
                              >
                                PENGAWAS RUANG
                              </span>
                            </div>
                            {showDutySummary && duty && duty.totalSessions > 0 && (
                              <p className="text-[7px] text-slate-600 truncate px-1">
                                {duty.totalSessions} sesi: {duty.roomNames.join(', ')}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Portrait Footer */}
                        <div className="relative z-10 px-2.5 pb-1.5 pt-1 border-t border-slate-200 bg-slate-50/40 text-center leading-tight">
                          <p className="text-[6.5px] text-slate-600 mb-0.5">
                            Berlaku: {formatDateIndo(data.exam.startDate)} – {formatDateIndo(data.exam.endDate)}
                          </p>
                          <div className="text-[7.2px]">
                            <p className="font-semibold text-slate-800">Kepala Sekolah,</p>
                            <PrincipalSignatureStamp
                              school={data.school}
                              showDigital={showSignatureStamp}
                              heightClass="h-4"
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
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4">
                  {chunk.map((sup) => {
                    const duty = dutyLookup[sup.id];
                    return (
                      <div
                        key={sup.id}
                        className="relative border-2 border-slate-900 rounded-md overflow-hidden bg-white text-black print-avoid-break flex flex-col justify-between"
                      >
                        <CardLogoWatermark
                          school={data.school}
                          show={showWatermark}
                          sizeClass="w-44 h-44"
                        />

                        {/* Card Header */}
                        <div
                          className={`${headerBg} relative z-10 px-3 py-2 flex items-center gap-2.5 border-b border-slate-900`}
                        >
                          <div className="w-8 h-8 flex items-center justify-center shrink-0">
                            {data.school.logoDataUrl ? (
                              <img
                                src={data.school.logoDataUrl}
                                alt="Logo"
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 object-contain"
                              />
                            ) : (
                              <SchoolEmblemSVG className="w-8 h-8" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 leading-tight">
                            <p className="text-[10px] font-bold uppercase truncate">
                              {data.school.schoolName}
                            </p>
                            <p className="text-[9px] opacity-90 truncate">
                              KARTU PENGAWAS RUANG · {data.exam.shortTitle} TA {data.exam.academicYear}
                            </p>
                          </div>
                          <div className="px-2 py-1 rounded bg-white text-slate-900 text-center shrink-0 leading-none border border-slate-300">
                            <span className="block text-[7px] font-semibold uppercase text-slate-500">
                              KODE
                            </span>
                            <span className="font-mono-nums text-xs font-extrabold">
                              {sup.code || '-'}
                            </span>
                          </div>
                        </div>

                        {/* Card Body */}
                        <div className="relative z-10 p-3 flex gap-3 items-start">
                          {showPhotoBox && (
                            <div className="w-16 h-20 border border-dashed border-slate-400 bg-slate-50 flex flex-col items-center justify-center text-[9px] text-slate-400 shrink-0">
                              <span>Pas Foto</span>
                              <span>2 × 3 cm</span>
                            </div>
                          )}
                          <div className="flex-1 min-w-0 text-[11px] space-y-1">
                            <div>
                              <p className="text-[9px] text-slate-500 uppercase">Nama Pengawas</p>
                              <p className="font-bold text-[14px] leading-snug text-slate-900">
                                {sup.name}
                              </p>
                            </div>
                            <div className="grid grid-cols-1 gap-0.5">
                              <p className="text-[10px] font-mono-nums text-slate-700">
                                NIP: {sup.nip || '-'}
                              </p>
                            </div>
                            <div className="pt-1 border-t border-slate-200">
                              <p className="text-[9px] text-slate-500 uppercase">Status Tugas</p>
                              <p className={`font-bold text-[13px] uppercase ${roleAccentText}`}>
                                PENGAWAS RUANG UJIAN
                              </p>
                              {showDutySummary && duty && duty.totalSessions > 0 && (
                                <p className="text-[9.5px] text-slate-600 mt-0.5 truncate">
                                  Tugas ({duty.totalSessions} sesi): {duty.roomNames.join(', ')}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Card Footer */}
                        <div className="relative z-10 px-3 pb-2.5 pt-1 flex items-end justify-between text-[9px] border-t border-slate-100 bg-slate-50/40">
                          <div className="text-slate-600">
                            <p>Berlaku selama:</p>
                            <p className="font-medium text-slate-800">
                              {formatDateIndo(data.exam.startDate)} – {formatDateIndo(data.exam.endDate)}
                            </p>
                          </div>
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
                            <p className="text-[8.5px] font-mono-nums text-slate-700">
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
