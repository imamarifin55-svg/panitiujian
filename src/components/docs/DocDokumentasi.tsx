import React, { useMemo, useState } from 'react';
import {
  Camera,
  ImagePlus,
  Printer,
  Trash2,
  Plus,
  CalendarPlus,
  Upload,
  RotateCcw,
  Layers,
  X,
} from 'lucide-react';
import { ExamAppData, ExamDocumentationItem } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import {
  formatDateIndo,
  generateId,
  getAssignmentKey,
  sortSchedules,
} from '../../utils/formatters';

interface DocDokumentasiProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
}

interface DayPhotoSlot {
  slotKey: string;
  date: string;
  session: 1 | 2;
  scheduleId: string;
  roomId: string;
  roomName: string;
  autoSubject: string;
  subject: string;
  isCustomSubject: boolean;
  supervisorName: string;
  autoCaption: string;
  caption: string;
  isCustomCaption: boolean;
  imageDataUrl: string;
  docId?: string;
}

interface RoomPhotoPair {
  pairKey: string;
  date: string;
  roomNumber: number;
  roomId: string;
  roomName: string;
  roomLocation: string;
  isExtraRoom: boolean;
  leftSlot: DayPhotoSlot;
  rightSlot: DayPhotoSlot;
}

interface DayDocumentationGroup {
  date: string;
  dayNumber: number;
  roomPairs: RoomPhotoPair[];
}

interface PrintableDayBlock {
  date: string;
  dayNumber: number;
  roomPairs: RoomPhotoPair[];
}

function compressDocumentationImage(
  file: File,
  maxDim = 800,
  targetChars = 95000,
  hardMaxChars = 175000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('File foto tidak valid.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl.slice(0, hardMaxChars));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const webpQualities = [0.76, 0.62, 0.48];
        for (const q of webpQualities) {
          const url = canvas.toDataURL('image/webp', q);
          if (url.length <= targetChars) {
            resolve(url);
            return;
          }
        }

        const jpegQualities = [0.7, 0.54, 0.4];
        for (const q of jpegQualities) {
          const url = canvas.toDataURL('image/jpeg', q);
          if (url.length <= hardMaxChars) {
            resolve(url);
            return;
          }
        }

        resolve(canvas.toDataURL('image/jpeg', 0.35).slice(0, hardMaxChars));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function paginatePrintPairs(
  groups: DayDocumentationGroup[],
  pairsPerPage: 1 | 2 | 3
): PrintableDayBlock[][] {
  if (groups.length === 0) return [];

  const pages: PrintableDayBlock[][] = [];
  let currentPage: PrintableDayBlock[] = [];
  let currentPairCount = 0;

  groups.forEach((group) => {
    if (group.roomPairs.length === 0) return;

    let cursor = 0;
    while (cursor < group.roomPairs.length) {
      const remainingOnPage = pairsPerPage - currentPairCount;
      if (remainingOnPage <= 0) {
        pages.push(currentPage);
        currentPage = [];
        currentPairCount = 0;
      }

      const takeCount = Math.min(
        pairsPerPage - currentPairCount,
        group.roomPairs.length - cursor
      );
      const slice = group.roomPairs.slice(cursor, cursor + takeCount);

      currentPage.push({
        date: group.date,
        dayNumber: group.dayNumber,
        roomPairs: slice,
      });
      currentPairCount += slice.length;
      cursor += takeCount;

      if (currentPairCount >= pairsPerPage) {
        pages.push(currentPage);
        currentPage = [];
        currentPairCount = 0;
      }
    }
  });

  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  return pages;
}

export const DocDokumentasi: React.FC<DocDokumentasiProps> = ({ data, onUpdate }) => {
  const docs = data.documentations ?? [];
  const sortedSchedules = useMemo(() => sortSchedules(data.schedules), [data.schedules]);

  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('ALL');
  const [pairsPerPage, setPairsPerPage] = useState<1 | 2 | 3>(2);
  const [showEmptySlotsOnPrint, setShowEmptySlotsOnPrint] = useState<boolean>(true);
  const [customDates, setCustomDates] = useState<string[]>([]);
  const [newCustomDate, setNewCustomDate] = useState<string>(
    data.exam.startDate || '2026-12-07'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4000);
  };

  const dayGroups: DayDocumentationGroup[] = useMemo(() => {
    const dateSet = new Set<string>();
    sortedSchedules.forEach((s) => {
      if (s.date) dateSet.add(s.date);
    });
    docs.forEach((d) => {
      if (d.date) dateSet.add(d.date);
    });
    customDates.forEach((dt) => {
      if (dt) dateSet.add(dt);
    });

    if (dateSet.size === 0 && data.exam.startDate) {
      dateSet.add(data.exam.startDate);
    }

    const orderedDates = Array.from(dateSet).sort();
    const defaultRoomId = data.rooms[0]?.id ?? '';

    const buildResolvedSlot = (
      dateStr: string,
      sess: 1 | 2,
      matchedDoc: ExamDocumentationItem | undefined,
      pairRoomId: string,
      pairKey: string
    ): DayPhotoSlot => {
      const daySchedules = sortedSchedules.filter((s) => s.date === dateStr);
      const matchedSched =
        daySchedules.find((s) => s.session === sess) ?? daySchedules[sess - 1];

      const autoSubject = matchedSched?.subject?.trim() ?? '';
      const rawDocSubject = matchedDoc?.subject?.trim() ?? '';
      const isCustomSubject = Boolean(rawDocSubject && rawDocSubject !== autoSubject);
      const resolvedSubject = isCustomSubject ? rawDocSubject : autoSubject;

      const resolvedRoom = data.rooms.find((r) => r.id === pairRoomId);
      const effectiveRoomId = resolvedRoom?.id ?? pairRoomId;
      const roomName = resolvedRoom?.name ?? '';

      const assignedSupId =
        matchedSched && effectiveRoomId
          ? data.supervisorAssignments[getAssignmentKey(matchedSched.id, effectiveRoomId)] ?? ''
          : '';
      const assignedSup = data.supervisors.find((s) => s.id === assignedSupId);
      const supervisorName = assignedSup?.name?.trim() ?? '';

      const autoCaption = supervisorName
        ? roomName
          ? `Pengawas: ${supervisorName} (${roomName})`
          : `Pengawas: ${supervisorName}`
        : `Dokumentasi Kegiatan ${data.exam.shortTitle} Jam ke-${sess}${
            roomName ? ` (${roomName})` : ''
          }`;

      const rawDocCaption = matchedDoc?.caption?.trim() ?? '';
      const isLegacyAutoCaption =
        !rawDocCaption ||
        rawDocCaption.startsWith(`Pelaksanaan ${data.exam.shortTitle} Sesi `) ||
        rawDocCaption.startsWith(`Dokumentasi Kegiatan ${data.exam.shortTitle} Sesi `);
      const isCustomCaption = Boolean(rawDocCaption && !isLegacyAutoCaption);
      const resolvedCaption = isCustomCaption ? rawDocCaption : autoCaption;

      return {
        slotKey: matchedDoc?.id ?? `${pairKey}__jam${sess}`,
        date: dateStr,
        session: sess,
        scheduleId: matchedSched?.id ?? '',
        roomId: effectiveRoomId,
        roomName,
        autoSubject,
        subject: resolvedSubject,
        isCustomSubject,
        supervisorName,
        autoCaption,
        caption: resolvedCaption,
        isCustomCaption,
        imageDataUrl: matchedDoc?.imageDataUrl ?? '',
        docId: matchedDoc?.id,
      };
    };

    return orderedDates.map((dateStr, idx) => {
      const dayDocs = docs.filter((d) => d.date === dateStr);

      // Group docs into paired room slots (1 room pair = Left Jam ke-1 & Right Jam ke-2)
      interface PairBucket {
        pairKey: string;
        roomId: string;
        jam1Doc?: ExamDocumentationItem;
        jam2Doc?: ExamDocumentationItem;
      }

      const buckets: PairBucket[] = [];

      dayDocs.forEach((docItem) => {
        const sess: 1 | 2 = docItem.session >= 2 ? 2 : 1;
        const validRoom = docItem.roomId && data.rooms.some((r) => r.id === docItem.roomId);
        const rId = validRoom ? (docItem.roomId as string) : defaultRoomId;

        let target = buckets.find(
          (b) => b.roomId === rId && (sess === 1 ? !b.jam1Doc : !b.jam2Doc)
        );
        if (!target) {
          target = {
            pairKey: `${dateStr}__${rId || 'default'}__${buckets.length}`,
            roomId: rId,
          };
          buckets.push(target);
        }
        if (sess === 1) {
          target.jam1Doc = docItem;
        } else {
          target.jam2Doc = docItem;
        }
      });

      if (buckets.length === 0) {
        buckets.push({
          pairKey: `${dateStr}__${defaultRoomId || 'default'}__0`,
          roomId: defaultRoomId,
        });
      }

      const roomPairs: RoomPhotoPair[] = buckets.map((b, pIdx) => {
        const roomObj = data.rooms.find((r) => r.id === b.roomId);
        const roomName = roomObj?.name || `Ruang ${String(pIdx + 1).padStart(2, '0')}`;
        const roomLocation = roomObj?.location || '';
        return {
          pairKey: b.pairKey,
          date: dateStr,
          roomNumber: pIdx + 1,
          roomId: b.roomId,
          roomName,
          roomLocation,
          isExtraRoom: pIdx > 0,
          leftSlot: buildResolvedSlot(dateStr, 1, b.jam1Doc, b.roomId, b.pairKey),
          rightSlot: buildResolvedSlot(dateStr, 2, b.jam2Doc, b.roomId, b.pairKey),
        };
      });

      return {
        date: dateStr,
        dayNumber: idx + 1,
        roomPairs,
      };
    });
  }, [
    sortedSchedules,
    docs,
    customDates,
    data.exam.startDate,
    data.exam.shortTitle,
    data.rooms,
    data.supervisors,
    data.supervisorAssignments,
  ]);

  const effectiveDateFilter =
    selectedDateFilter === 'ALL' || dayGroups.some((g) => g.date === selectedDateFilter)
      ? selectedDateFilter
      : 'ALL';

  const visibleGroups = useMemo(() => {
    if (effectiveDateFilter === 'ALL') return dayGroups;
    return dayGroups.filter((g) => g.date === effectiveDateFilter);
  }, [dayGroups, effectiveDateFilter]);

  const upsertSlot = (
    slot: DayPhotoSlot,
    patch: Partial<
      Pick<ExamDocumentationItem, 'roomId' | 'subject' | 'caption' | 'imageDataUrl'>
    >
  ) => {
    onUpdate((prev) => {
      const list = [...(prev.documentations ?? [])];
      const existingIdx = slot.docId ? list.findIndex((d) => d.id === slot.docId) : -1;

      if (existingIdx >= 0) {
        const current = list[existingIdx];
        list[existingIdx] = {
          ...current,
          session: slot.session,
          roomId: patch.roomId !== undefined ? patch.roomId : current.roomId ?? slot.roomId,
          ...patch,
        };
      } else {
        list.push({
          id: generateId('doc'),
          date: slot.date,
          session: slot.session,
          roomId: patch.roomId !== undefined ? patch.roomId : slot.roomId,
          subject: (patch.subject ?? '').slice(0, 150),
          caption: (patch.caption ?? '').slice(0, 300),
          imageDataUrl: patch.imageDataUrl ?? '',
        });
      }
      return {
        ...prev,
        documentations: list,
      };
    });
  };

  const handleChangePairRoom = (pair: RoomPhotoPair, nextRoomId: string) => {
    onUpdate((prev) => {
      const list = [...(prev.documentations ?? [])];
      const updateOrInsert = (slot: DayPhotoSlot) => {
        const idx = slot.docId ? list.findIndex((d) => d.id === slot.docId) : -1;
        if (idx >= 0) {
          list[idx] = {
            ...list[idx],
            roomId: nextRoomId,
            caption: slot.isCustomCaption ? list[idx].caption : '',
          };
        } else {
          list.push({
            id: generateId('doc'),
            date: pair.date,
            session: slot.session,
            roomId: nextRoomId,
            subject: '',
            caption: '',
            imageDataUrl: '',
          });
        }
      };
      updateOrInsert(pair.leftSlot);
      updateOrInsert(pair.rightSlot);
      return {
        ...prev,
        documentations: list,
      };
    });
  };

  const handleAddNextRoomPair = (group: DayDocumentationGroup) => {
    const usedRoomIds = new Set(group.roomPairs.map((p) => p.roomId));
    const remainingRooms = data.rooms.filter((r) => !usedRoomIds.has(r.id));
    if (remainingRooms.length === 0) {
      showNotice(
        `Semua ${data.rooms.length} ruang pada hari ini sudah ditambahkan (${data.rooms.length * 2} slot foto).`
      );
      return;
    }

    const nextRoom = remainingRooms[0];
    onUpdate((prev) => {
      const list = [...(prev.documentations ?? [])];
      // Ensure first room pair is persisted so ordering stays consistent
      const firstPair = group.roomPairs[0];
      if (firstPair) {
        if (!firstPair.leftSlot.docId) {
          list.push({
            id: generateId('doc'),
            date: group.date,
            session: 1,
            roomId: firstPair.roomId,
            subject: '',
            caption: '',
            imageDataUrl: '',
          });
        }
        if (!firstPair.rightSlot.docId) {
          list.push({
            id: generateId('doc'),
            date: group.date,
            session: 2,
            roomId: firstPair.roomId,
            subject: '',
            caption: '',
            imageDataUrl: '',
          });
        }
      }

      list.push(
        {
          id: generateId('doc'),
          date: group.date,
          session: 1,
          roomId: nextRoom.id,
          subject: '',
          caption: '',
          imageDataUrl: '',
        },
        {
          id: generateId('doc'),
          date: group.date,
          session: 2,
          roomId: nextRoom.id,
          subject: '',
          caption: '',
          imageDataUrl: '',
        }
      );

      return {
        ...prev,
        documentations: list,
      };
    });

    showNotice(
      `Slot foto ${nextRoom.name} (Jam ke-1 & Jam ke-2) ditambahkan pada ${formatDateIndo(group.date)}.`
    );
  };

  const handleAddAllRemainingRooms = (group: DayDocumentationGroup) => {
    const usedRoomIds = new Set(group.roomPairs.map((p) => p.roomId));
    const remainingRooms = data.rooms.filter((r) => !usedRoomIds.has(r.id));
    if (remainingRooms.length === 0) {
      showNotice(`Semua ${data.rooms.length} ruang sudah tersedia.`);
      return;
    }

    onUpdate((prev) => {
      const list = [...(prev.documentations ?? [])];
      const firstPair = group.roomPairs[0];
      if (firstPair) {
        if (!firstPair.leftSlot.docId) {
          list.push({
            id: generateId('doc'),
            date: group.date,
            session: 1,
            roomId: firstPair.roomId,
            subject: '',
            caption: '',
            imageDataUrl: '',
          });
        }
        if (!firstPair.rightSlot.docId) {
          list.push({
            id: generateId('doc'),
            date: group.date,
            session: 2,
            roomId: firstPair.roomId,
            subject: '',
            caption: '',
            imageDataUrl: '',
          });
        }
      }

      remainingRooms.forEach((rm) => {
        list.push(
          {
            id: generateId('doc'),
            date: group.date,
            session: 1,
            roomId: rm.id,
            subject: '',
            caption: '',
            imageDataUrl: '',
          },
          {
            id: generateId('doc'),
            date: group.date,
            session: 2,
            roomId: rm.id,
            subject: '',
            caption: '',
            imageDataUrl: '',
          }
        );
      });

      return {
        ...prev,
        documentations: list,
      };
    });

    showNotice(
      `Semua ${data.rooms.length} ruang (${data.rooms.length * 2} slot foto Jam ke-1 & Jam ke-2) disiapkan untuk ${formatDateIndo(group.date)}.`
    );
  };

  const handleRemoveRoomPair = (pair: RoomPhotoPair) => {
    const idsToRemove = new Set<string>();
    if (pair.leftSlot.docId) idsToRemove.add(pair.leftSlot.docId);
    if (pair.rightSlot.docId) idsToRemove.add(pair.rightSlot.docId);
    if (idsToRemove.size === 0) return;

    onUpdate((prev) => ({
      ...prev,
      documentations: (prev.documentations ?? []).filter((d) => !idsToRemove.has(d.id)),
    }));
    showNotice(`Slot dokumentasi ${pair.roomName} (${formatDateIndo(pair.date)}) dihapus.`);
  };

  const handlePhotoUpload = async (file: File, slot: DayPhotoSlot) => {
    setUploadingKey(slot.slotKey);
    try {
      const compressed = await compressDocumentationImage(file);
      upsertSlot(slot, { imageDataUrl: compressed, roomId: slot.roomId });
      showNotice(
        `Foto ${slot.roomName || 'Ruang'} · Jam ke-${slot.session} (${formatDateIndo(slot.date)}) berhasil diupload.`
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal mengupload foto dokumentasi.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleRemovePhoto = (slot: DayPhotoSlot) => {
    if (!slot.docId) return;
    upsertSlot(slot, { imageDataUrl: '' });
    showNotice(`Foto Jam ke-${slot.session} (${slot.roomName || 'Ruang'}) dihapus.`);
  };

  const handleAddCustomDate = () => {
    if (!newCustomDate) return;
    if (dayGroups.some((g) => g.date === newCustomDate)) {
      showNotice(`Tanggal ${formatDateIndo(newCustomDate)} sudah ada dalam daftar dokumentasi.`);
      return;
    }
    setCustomDates((prev) => [...prev, newCustomDate]);
    showNotice(
      `Hari kegiatan ${formatDateIndo(newCustomDate)} ditambahkan (Kiri: Jam ke-1, Kanan: Jam ke-2).`
    );
  };

  const uploadedCount = useMemo(
    () => docs.filter((d) => Boolean(d.imageDataUrl)).length,
    [docs]
  );

  const printableGroups = useMemo(() => {
    return visibleGroups
      .map((group) => {
        const filteredPairs = showEmptySlotsOnPrint
          ? group.roomPairs
          : group.roomPairs.filter(
              (p) => Boolean(p.leftSlot.imageDataUrl || p.rightSlot.imageDataUrl)
            );
        return { ...group, roomPairs: filteredPairs };
      })
      .filter((g) => g.roomPairs.length > 0);
  }, [visibleGroups, showEmptySlotsOnPrint]);

  const printPages = useMemo(
    () => paginatePrintPairs(printableGroups, pairsPerPage),
    [printableGroups, pairsPerPage]
  );

  const chairPerson =
    data.committee.find((c) => c.role.toLowerCase().includes('ketua')) ?? data.committee[1];

  const paperClass = data.exam.paperSize === 'F4' ? 'paper-sheet paper-sheet-f4' : 'paper-sheet';

  const renderSlotCard = (slot: DayPhotoSlot, positionLabel: string) => {
    const isUploading = uploadingKey === slot.slotKey;

    return (
      <div className="border border-slate-200 rounded-xl p-3.5 bg-white space-y-3 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-4 h-4 text-[#0C3B8E] shrink-0" />
            <span className="text-xs font-bold text-[#07225A] truncate">
              {positionLabel} · Jam ke-{slot.session}
              {slot.subject ? ` : ${slot.subject}` : ''}
            </span>
          </div>
          {slot.imageDataUrl && (
            <button
              type="button"
              onClick={() => handleRemovePhoto(slot)}
              className="text-[11px] font-medium text-rose-600 hover:text-rose-800 inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Hapus Foto
            </button>
          )}
        </div>

        <label
          className={`relative block rounded-lg border-2 border-dashed overflow-hidden cursor-pointer transition-colors ${
            slot.imageDataUrl
              ? 'border-blue-200 bg-white'
              : 'border-slate-300 hover:border-[#0C3B8E] bg-slate-50/40 hover:bg-blue-50/30'
          }`}
        >
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handlePhotoUpload(file, slot);
              }
              e.target.value = '';
            }}
          />
          {slot.imageDataUrl ? (
            <div className="relative group">
              <img
                src={slot.imageDataUrl}
                alt={slot.caption || `Dokumentasi Jam ke-${slot.session}`}
                className="w-full h-44 object-cover"
              />
              <div className="absolute inset-0 bg-[#07225A]/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="px-3 py-1.5 rounded-lg bg-white text-[#07225A] text-xs font-semibold inline-flex items-center gap-1.5 shadow">
                  <Upload className="w-3.5 h-3.5" /> Ganti Foto
                </span>
              </div>
            </div>
          ) : (
            <div className="h-40 flex flex-col items-center justify-center text-center px-4">
              <ImagePlus className="w-6 h-6 text-slate-400 mb-1.5" />
              <p className="text-xs font-semibold text-slate-700">
                {isUploading
                  ? 'Mengompres & menyimpan foto...'
                  : `Upload Foto Jam ke-${slot.session} (${slot.roomName || 'Ruang'})`}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                JPG, PNG, atau WEBP
              </p>
            </div>
          )}
        </label>

        <div className="space-y-2">
          <div>
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <label className="block text-[11px] font-medium text-slate-600">
                Mata Pelajaran (Jam ke-{slot.session})
              </label>
              {slot.isCustomSubject && slot.autoSubject ? (
                <button
                  type="button"
                  onClick={() => upsertSlot(slot, { subject: '' })}
                  className="text-[10px] font-medium text-[#0C3B8E] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" /> Ikuti Jadwal
                </button>
              ) : slot.autoSubject ? (
                <span className="text-[10px] text-slate-500">
                  Otomatis dari Jadwal
                </span>
              ) : null}
            </div>
            <input
              type="text"
              value={slot.subject}
              onChange={(e) => upsertSlot(slot, { subject: e.target.value })}
              placeholder={slot.autoSubject || 'Otomatis dari jadwal pelajaran'}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0C3B8E]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <label className="block text-[11px] font-medium text-slate-600">
                Keterangan Foto (Pengawas {slot.roomName})
              </label>
              {slot.isCustomCaption ? (
                <button
                  type="button"
                  onClick={() => upsertSlot(slot, { caption: '' })}
                  className="text-[10px] font-medium text-[#0C3B8E] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" /> Ikuti Jadwal Mengawas
                </button>
              ) : slot.supervisorName ? (
                <span className="text-[10px] text-emerald-700 font-medium">
                  Otomatis Jadwal Mengawas
                </span>
              ) : (
                <span className="text-[10px] text-amber-700">
                  Pengawas belum diatur
                </span>
              )}
            </div>
            <input
              type="text"
              value={slot.caption}
              onChange={(e) => upsertSlot(slot, { caption: e.target.value })}
              placeholder="Otomatis terisi nama guru pengawas"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0C3B8E]"
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="no-print bg-white border border-blue-200/80 rounded-xl shadow-sm p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-[#07225A]">
              16. Dokumentasi Kegiatan {data.exam.shortTitle}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Per ruang memiliki 2 foto berpasangan: <strong>Sebelah Kiri (Jam ke-1)</strong> &amp; <strong>Sebelah Kanan (Jam ke-2)</strong> dengan mapel dan guru pengawas otomatis. Tambahkan ruang lain hingga seluruh {data.rooms.length} ruang ({data.rooms.length * 2} foto/hari).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-[#07225A] font-mono-nums">
              {uploadedCount} Foto Terupload · {dayGroups.length} Hari · {data.rooms.length} Ruang
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-amber-300" /> Cetak Dokumentasi / PDF
            </button>
          </div>
        </div>

        {notice && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 items-end">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Filter Hari Pelaksanaan
            </label>
            <select
              value={effectiveDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">Semua Hari ({dayGroups.length} Hari)</option>
              {dayGroups.map((g) => (
                <option key={g.date} value={g.date}>
                  Hari ke-{g.dayNumber} · {formatDateIndo(g.date, true)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Tata Letak Cetak ({data.exam.paperSize})
            </label>
            <select
              value={pairsPerPage}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPairsPerPage(v === 1 ? 1 : v === 3 ? 3 : 2);
              }}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value={2}>2 Ruang / Halaman (4 Foto Standar)</option>
              <option value={3}>3 Ruang / Halaman (6 Foto Hemat Kertas)</option>
              <option value={1}>1 Ruang / Halaman (2 Foto Besar)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Tambah Hari Kegiatan Lainnya
            </label>
            <div className="flex gap-1.5">
              <input
                type="date"
                value={newCustomDate}
                onChange={(e) => setNewCustomDate(e.target.value)}
                className="flex-1 min-w-0 px-2 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={handleAddCustomDate}
                className="px-2.5 py-1.5 text-xs font-semibold text-[#07225A] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                title="Tambah hari dokumentasi tambahan"
              >
                <CalendarPlus className="w-3.5 h-3.5" /> Tambah
              </button>
            </div>
          </div>

          <div className="flex items-center h-[32px]">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showEmptySlotsOnPrint}
                onChange={(e) => setShowEmptySlotsOnPrint(e.target.checked)}
                className="rounded border-slate-300 accent-[#07225A]"
              />
              Tampilkan slot belum terupload di cetak
            </label>
          </div>
        </div>
      </div>

      {/* Interactive Upload Grid per Day -> Room Pairs (Left: Jam 1, Right: Jam 2) */}
      <div className="no-print space-y-5">
        {visibleGroups.map((group) => {
          const usedRoomIds = new Set(group.roomPairs.map((p) => p.roomId));
          const remainingRoomCount = data.rooms.filter((r) => !usedRoomIds.has(r.id)).length;
          const totalPhotoCount = group.roomPairs.length * 2;

          return (
            <div
              key={group.date}
              className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden"
            >
              <div className="px-5 py-3 bg-[#F5F9FF]/80 border-b border-blue-100 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="px-2.5 py-1 rounded-md bg-[#07225A] text-white text-xs font-bold font-mono-nums">
                    Hari {group.dayNumber}
                  </span>
                  <h2 className="text-sm font-bold text-[#07225A]">
                    {formatDateIndo(group.date, true)}
                  </h2>
                  <span className="text-[11px] font-medium text-slate-600 font-mono-nums">
                    ({group.roomPairs.length} Ruang · {totalPhotoCount} Slot Foto)
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={remainingRoomCount === 0}
                    onClick={() => handleAddNextRoomPair(group)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-45 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {remainingRoomCount === 0
                      ? `Semua ${data.rooms.length} Ruang Ditambahkan`
                      : 'Tambah Ruang Lain (2 Foto)'}
                  </button>
                  {remainingRoomCount > 1 && (
                    <button
                      type="button"
                      onClick={() => handleAddAllRemainingRooms(group)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#07225A] hover:bg-[#0C3B8E] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      title={`Tambahkan sekaligus sisa ${remainingRoomCount} ruang agar genap ${data.rooms.length * 2} foto`}
                    >
                      <Layers className="w-3.5 h-3.5 text-amber-300" />
                      Tambah Semua {data.rooms.length} Ruang ({data.rooms.length * 2} Foto)
                    </button>
                  )}
                </div>
              </div>

              <div className="p-5 space-y-4">
                {group.roomPairs.map((pair) => (
                  <div
                    key={pair.pairKey}
                    className="border border-blue-200/70 rounded-xl bg-slate-50/70 overflow-hidden"
                  >
                    {/* Room Selector Bar for this Left/Right Pair */}
                    <div className="px-4 py-2.5 bg-blue-50/60 border-b border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-[#0C3B8E] text-white text-[11px] font-bold font-mono-nums shrink-0">
                          Ruang #{pair.roomNumber}
                        </span>
                        <select
                          value={pair.roomId}
                          onChange={(e) => handleChangePairRoom(pair, e.target.value)}
                          className="flex-1 max-w-md px-2.5 py-1 text-xs font-semibold text-[#07225A] bg-white border border-blue-200 rounded-lg focus:outline-none focus:border-[#0C3B8E]"
                        >
                          {data.rooms.length === 0 ? (
                            <option value="">Belum ada data ruang ujian</option>
                          ) : (
                            data.rooms.map((rm) => (
                              <option key={rm.id} value={rm.id}>
                                {rm.name}
                                {rm.location ? ` (${rm.location})` : ''}
                              </option>
                            ))
                          )}
                        </select>
                      </div>

                      {pair.isExtraRoom && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRoomPair(pair)}
                          className="self-start sm:self-center text-[11px] font-medium text-rose-600 hover:text-rose-800 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Hapus Ruang Ini
                        </button>
                      )}
                    </div>

                    {/* Side-by-Side Pair: Left = Jam ke-1, Right = Jam ke-2 */}
                    <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                      {renderSlotCard(pair.leftSlot, 'Kiri')}
                      {renderSlotCard(pair.rightSlot, 'Kanan')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Printable Report Preview */}
      <div className="space-y-6 pb-4">
        <div className="no-print flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#07225A]">
            Pratinjau Cetak Laporan Dokumentasi ({printPages.length} Halaman)
          </h2>
          <p className="text-xs text-slate-500">
            Ukuran kertas mengikuti pengaturan sekolah ({data.exam.paperSize}).
          </p>
        </div>

        {printPages.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Belum ada foto dokumentasi untuk ditampilkan pada pratinjau cetak. Upload foto terlebih dahulu atau aktifkan opsi tampilkan slot kosong.
          </div>
        ) : (
          <div className="overflow-x-auto space-y-6">
            {printPages.map((pageBlocks, pageIdx) => {
              const isLastPage = pageIdx === printPages.length - 1;
              const photoHeightClass =
                pairsPerPage === 1
                  ? 'h-[66mm]'
                  : pairsPerPage === 3
                  ? 'h-[35mm]'
                  : 'h-[44mm]';

              return (
                <div
                  key={`doc-page-${pageIdx}`}
                  className={`${paperClass} font-doc border border-slate-200 shadow-sm p-7 sm:p-9 text-[11px] ${
                    !isLastPage ? 'print-page-break' : ''
                  }`}
                >
                  <KopSurat school={data.school} compact />

                  {pageIdx === 0 && (
                    <div className="text-center mt-2 mb-3">
                      <h2 className="font-bold uppercase text-[13px]">
                        DOKUMENTASI KEGIATAN {data.exam.examTitle}
                      </h2>
                      <p className="font-bold uppercase text-[11.5px]">
                        {data.school.schoolName} TAHUN PELAJARAN {data.exam.academicYear}
                      </p>
                    </div>
                  )}

                  <div className="space-y-3.5">
                    {pageBlocks.map((block, blockIdx) => (
                      <div
                        key={`print-day-${block.date}-${blockIdx}`}
                        className="border border-black rounded-sm overflow-hidden"
                      >
                        <div className="bg-slate-100 border-b border-black px-3 py-1.5">
                          <span className="font-bold text-[11px] uppercase">
                            Hari ke-{block.dayNumber} : {formatDateIndo(block.date, true)}
                          </span>
                        </div>

                        <div className="p-2.5 space-y-2.5">
                          {block.roomPairs.map((pair) => (
                            <div
                              key={`print-pair-${pair.pairKey}`}
                              className="border border-slate-400 rounded-xs overflow-hidden print-avoid-break bg-white"
                            >
                              <div className="bg-slate-50 border-b border-slate-300 px-2.5 py-0.5 text-[9.5px]">
                                <span className="font-bold text-black">
                                  {pair.roomName}
                                  {pair.roomLocation ? ` (${pair.roomLocation})` : ''}
                                </span>
                              </div>

                              <div className="p-2 grid grid-cols-2 gap-3">
                                {[pair.leftSlot, pair.rightSlot].map((slot) => (
                                  <div
                                    key={`print-slot-${slot.slotKey}`}
                                    className="flex flex-col gap-1"
                                  >
                                    <div
                                      className={`w-full overflow-hidden border border-slate-300 bg-slate-50 flex items-center justify-center ${photoHeightClass}`}
                                    >
                                      {slot.imageDataUrl ? (
                                        <img
                                          src={slot.imageDataUrl}
                                          alt={slot.caption || `Foto Jam ke-${slot.session}`}
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <span className="text-[9.5px] text-slate-400 italic">
                                          [ Foto {pair.roomName} · Jam ke-{slot.session} ]
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[9.5px] leading-snug">
                                      <p className="font-bold text-black">
                                        Jam ke-{slot.session}
                                        {slot.subject ? ` : ${slot.subject}` : ''}
                                      </p>
                                      <p className="text-slate-700 mt-0.5">
                                        {slot.caption ||
                                          `Dokumentasi kegiatan ${data.exam.shortTitle} jam ke-${slot.session}`}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {isLastPage && (
                    <div className="mt-5 grid grid-cols-2 gap-8 text-[11px] print-avoid-break">
                      <div>
                        <p>Mengetahui,</p>
                        <p className="font-semibold">Kepala Sekolah,</p>
                        <div className="h-12" />
                        <p className="font-bold underline">{data.school.principalName}</p>
                        <p>NIP. {data.school.principalNip}</p>
                      </div>
                      <div className="pl-8 sm:pl-16">
                        <p>
                          {data.school.city}, {formatDateIndo(data.exam.endDate)}
                        </p>
                        <p className="font-semibold">Ketua Panitia Ujian,</p>
                        <div className="h-12" />
                        <p className="font-bold underline">
                          {chairPerson?.name || '........................................'}
                        </p>
                        <p>NIP. {chairPerson?.nip || '..................................'}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
