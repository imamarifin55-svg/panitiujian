import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Wand2,
  FileSpreadsheet,
  Search,
  X,
  Shuffle,
  Download,
  Upload,
  RotateCcw,
} from 'lucide-react';
import { ExamAppData, ExamRoom, Student } from '../types/exam';
import { DEFAULT_ROMBELS } from '../data/defaultData';
import {
  STANDARD_RELIGIONS,
  autoDistributeByRombelRoom,
  autoDistributeMixedAllGrades,
  autoDistributeMixedTwoGroups,
  autoDistributeStudents,
  buildRoomsFromRombels,
  downloadStudentExcelTemplate,
  extractGradeLevel,
  findMatchingRoomForRombel,
  generateId,
  normalizeReligionName,
  parseStudentExcelFile,
} from '../utils/formatters';

interface RoomsStudentsPageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
}

export const RoomsStudentsPage: React.FC<RoomsStudentsPageProps> = ({ data, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'students' | 'rombels' | 'rooms'>('students');
  const [search, setSearch] = useState('');
  const [filterRoomId, setFilterRoomId] = useState<string>('ALL');
  const [filterRombel, setFilterRombel] = useState<string>('ALL');

  // Room form
  const [roomCode, setRoomCode] = useState('');
  const [roomName, setRoomName] = useState('');
  const [roomLoc, setRoomLoc] = useState('');
  const [roomCap, setRoomCap] = useState(20);

  // Rombel form
  const [newRombelName, setNewRombelName] = useState('');

  // Student form
  const [stuNisn, setStuNisn] = useState('');
  const [stuName, setStuName] = useState('');
  const [stuClass, setStuClass] = useState(data.rombels[0] ?? '7.1');
  const [stuGender, setStuGender] = useState<'L' | 'P'>('L');
  const [stuReligion, setStuReligion] = useState<string>('Islam');
  const [stuRoomId, setStuRoomId] = useState(data.rooms[0]?.id ?? '');

  // Excel import & room distribution panel
  const excelInputRef = useRef<HTMLInputElement>(null);
  const [showExcelPanel, setShowExcelPanel] = useState(false);
  const [excelImportMode, setExcelImportMode] = useState<'append' | 'replace'>('replace');
  const [showDistributePanel, setShowDistributePanel] = useState(false);
  const [distMode, setDistMode] = useState<'by-rombel-room' | 'mix-two' | 'mix-all' | 'by-class'>('by-rombel-room');
  const [spreadEvenly, setSpreadEvenly] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const availableGrades = useMemo(() => {
    const set = new Set<string>();
    data.students.forEach((s) => set.add(extractGradeLevel(s.className)));
    return Array.from(set).sort();
  }, [data.students]);

  const [gradeA, setGradeA] = useState<string>('');
  const [gradeB, setGradeB] = useState<string>('');

  const resolvedGradeA =
    gradeA && availableGrades.includes(gradeA) ? gradeA : availableGrades[0] ?? '7';
  const resolvedGradeB =
    gradeB && availableGrades.includes(gradeB)
      ? gradeB
      : availableGrades[1] ?? availableGrades[0] ?? '8';

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 5000);
  };

  const roomStudentCounts = useMemo(() => {
    const map: Record<string, number> = {};
    data.students.forEach((s) => {
      map[s.roomId] = (map[s.roomId] ?? 0) + 1;
    });
    return map;
  }, [data.students]);

  const rombelStudentCounts = useMemo(() => {
    const map: Record<string, number> = {};
    data.students.forEach((s) => {
      map[s.className] = (map[s.className] ?? 0) + 1;
    });
    return map;
  }, [data.students]);

  const roomComposition = useMemo(() => {
    return data.rooms.map((room) => {
      const list = data.students.filter((s) => s.roomId === room.id);
      const byGrade: Record<string, number> = {};
      list.forEach((s) => {
        const g = extractGradeLevel(s.className);
        byGrade[g] = (byGrade[g] ?? 0) + 1;
      });
      const total = list.length;
      const summary = Object.entries(byGrade)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([g, count]) => {
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return `Kls ${g}: ${count} (${pct}%)`;
        })
        .join(' · ');
      return { room, total, summary };
    });
  }, [data.rooms, data.students]);

  const roomOrderMap = useMemo(() => {
    const map: Record<string, number> = {};
    data.rooms.forEach((r, idx) => {
      map[r.id] = idx;
    });
    return map;
  }, [data.rooms]);

  const filteredStudents = useMemo(() => {
    return data.students
      .filter((s) => {
        const matchRoom = filterRoomId === 'ALL' || s.roomId === filterRoomId;
        const matchRombel = filterRombel === 'ALL' || s.className === filterRombel;
        const q = search.trim().toLowerCase();
        const matchQuery =
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.participantNumber.toLowerCase().includes(q) ||
          s.nisn.toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q) ||
          (s.religion ?? '').toLowerCase().includes(q);
        return matchRoom && matchRombel && matchQuery;
      })
      .sort((a, b) => {
        if (filterRombel !== 'ALL') {
          return a.name.localeCompare(b.name);
        }
        const ra = roomOrderMap[a.roomId] ?? 999;
        const rb = roomOrderMap[b.roomId] ?? 999;
        if (ra !== rb) return ra - rb;
        return a.seatNumber - b.seatNumber;
      });
  }, [data.students, filterRoomId, filterRombel, search, roomOrderMap]);

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    const nextNum = String(data.rooms.length + 1).padStart(2, '0');
    const newRoom: ExamRoom = {
      id: generateId('room'),
      code: roomCode.trim() || `R-${nextNum}`,
      name: roomName.trim(),
      location: roomLoc.trim() || '-',
      capacity: Math.max(1, Number(roomCap) || 20),
    };
    onUpdate((prev) => ({ ...prev, rooms: [...prev.rooms, newRoom] }));
    setRoomCode('');
    setRoomName('');
    setRoomLoc('');
    setRoomCap(20);
  };

  const handleDeleteRoom = (roomId: string) => {
    onUpdate((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((r) => r.id !== roomId),
      students: prev.students.map((s) => (s.roomId === roomId ? { ...s, roomId: '' } : s)),
    }));
  };

  const handleAddRombel = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newRombelName.trim();
    if (!cleaned) return;
    if (data.rombels.some((r) => r.toLowerCase() === cleaned.toLowerCase())) {
      showNotice(`Rombel ${cleaned} sudah terdaftar.`);
      return;
    }
    onUpdate((prev) => ({
      ...prev,
      rombels: [...prev.rombels, cleaned],
    }));
    setNewRombelName('');
  };

  const handleDeleteRombel = (rombelName: string) => {
    onUpdate((prev) => ({
      ...prev,
      rombels: prev.rombels.filter((r) => r !== rombelName),
    }));
    if (filterRombel === rombelName) setFilterRombel('ALL');
  };

  const handleResetDefaultRombels = () => {
    onUpdate((prev) => ({
      ...prev,
      rombels: DEFAULT_ROMBELS,
    }));
    showNotice('Daftar 12 rombel standar (7.1–7.4, 8.1–8.4, 9.1–9.4) dipulihkan.');
  };

  const handleSyncRoomsWithRombels = () => {
    onUpdate((prev) => {
      const targetRombels = prev.rombels.length > 0 ? prev.rombels : DEFAULT_ROMBELS;
      const syncedRooms = targetRombels.map((rb, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        const existing = prev.rooms[idx];
        return {
          id: existing?.id || `room_${idx + 1}`,
          code: `R-${num}`,
          name: `Ruang ${num}`,
          location: `Ruang Kelas ${rb}`,
          capacity: Math.max(existing?.capacity ?? 36, 36),
        };
      });
      const distributed = autoDistributeByRombelRoom(
        prev.students,
        targetRombels,
        syncedRooms,
        prev.exam.participantNumberPrefix
      );
      return {
        ...prev,
        rombels: targetRombels,
        rooms: syncedRooms,
        students: distributed,
      };
    });
    showNotice(
      `Berhasil membuat ${data.rombels.length} ruang sesuai jumlah rombel (Ruang 01 = ${data.rombels[0] ?? '7.1'}, dst.) dan memetakan semua peserta otomatis.`
    );
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stuName.trim()) return;
    const chosenRombel = stuClass.trim() || data.rombels[0] || '7.1';
    const matchedRoom = findMatchingRoomForRombel(chosenRombel, data.rombels, data.rooms);
    const targetRoomId = stuRoomId || matchedRoom?.id || data.rooms[0]?.id || '';
    const existingInRoom = data.students.filter((s) => s.roomId === targetRoomId).length;
    const seq = String(data.students.length + 1).padStart(3, '0');
    const cleanPrefix = data.exam.participantNumberPrefix.trim() || '12-13-025';

    const normalizedReligion = normalizeReligionName(stuReligion);
    const newStudent: Student = {
      id: generateId('stu'),
      nisn: stuNisn.trim() || '-',
      name: stuName.trim(),
      className: chosenRombel,
      gender: stuGender,
      ...(normalizedReligion ? { religion: normalizedReligion } : {}),
      roomId: targetRoomId,
      seatNumber: existingInRoom + 1,
      participantNumber: `${cleanPrefix}-${seq}`,
    };
    onUpdate((prev) => ({
      ...prev,
      rombels: prev.rombels.includes(chosenRombel)
        ? prev.rombels
        : [...prev.rombels, chosenRombel],
      students: [...prev.students, newStudent],
    }));
    setStuNisn('');
    setStuName('');
  };

  const handleExcelFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const { students: parsed, detectedRombels } = parseStudentExcelFile(buffer, data.rombels);
      if (parsed.length === 0) {
        showNotice(
          'Tidak ditemukan baris siswa yang valid di file Excel. Pastikan menggunakan template dengan kolom NISN, Nama Lengkap, Rombel, L/P, Agama.'
        );
        return;
      }

      const newStudents: Student[] = parsed.map((p, idx) => ({
        id: generateId('stu'),
        nisn: p.nisn,
        name: p.name,
        className: p.className,
        gender: p.gender,
        ...(p.religion ? { religion: p.religion } : {}),
        roomId: data.rooms[0]?.id ?? '',
        seatNumber: idx + 1,
        participantNumber: '',
      }));

      onUpdate((prev) => {
        const mergedRombels = Array.from(new Set([...prev.rombels, ...detectedRombels]));
        const nextRooms =
          prev.rooms.length < mergedRombels.length
            ? buildRoomsFromRombels(mergedRombels, 36)
            : prev.rooms;
        const combined =
          excelImportMode === 'replace' ? newStudents : [...prev.students, ...newStudents];
        const distributed = autoDistributeByRombelRoom(
          combined,
          mergedRombels,
          nextRooms,
          prev.exam.participantNumberPrefix
        );
        return {
          ...prev,
          rombels: mergedRombels,
          rooms: nextRooms,
          students: distributed,
        };
      });

      setShowExcelPanel(false);
      setFilterRombel('ALL');
      showNotice(
        `Berhasil mengimpor ${parsed.length} peserta dari file Excel ke ${detectedRombels.length} rombel (${detectedRombels.join(', ')}).`
      );
    } catch {
      showNotice('Gagal membaca file Excel. Pastikan format file adalah .xlsx atau .xls yang valid.');
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyDistribution = () => {
    if (data.rooms.length === 0 || data.students.length === 0) return;
    if (distMode === 'by-rombel-room') {
      onUpdate((prev) => {
        const targetRombels = prev.rombels.length > 0 ? prev.rombels : DEFAULT_ROMBELS;
        const targetRooms =
          prev.rooms.length < targetRombels.length
            ? buildRoomsFromRombels(targetRombels, 36)
            : prev.rooms;
        return {
          ...prev,
          rooms: targetRooms,
          students: autoDistributeByRombelRoom(
            prev.students,
            targetRombels,
            targetRooms,
            prev.exam.participantNumberPrefix
          ),
        };
      });
      showNotice(
        'Setiap rombel otomatis ditempatkan ke ruangnya masing-masing (Ruang 01 = 7.1, Ruang 02 = 7.2, dst.).'
      );
    } else if (distMode === 'mix-two') {
      if (resolvedGradeA === resolvedGradeB) {
        showNotice('Pilih dua tingkat kelas yang berbeda untuk mode campur 50% : 50%.');
        return;
      }
      onUpdate((prev) => ({
        ...prev,
        students: autoDistributeMixedTwoGroups(
          prev.students,
          prev.rooms,
          prev.exam.participantNumberPrefix,
          resolvedGradeA,
          resolvedGradeB,
          spreadEvenly
        ),
      }));
      showNotice(
        `Peserta berhasil dicampur 50% Kelas ${resolvedGradeA} & 50% Kelas ${resolvedGradeB} secara selang-seling.`
      );
    } else if (distMode === 'mix-all') {
      onUpdate((prev) => ({
        ...prev,
        students: autoDistributeMixedAllGrades(
          prev.students,
          prev.rooms,
          prev.exam.participantNumberPrefix
        ),
      }));
      showNotice('Semua tingkat berhasil dicampur merata secara selang-seling ke seluruh ruang.');
    } else {
      onUpdate((prev) => ({
        ...prev,
        students: autoDistributeStudents(
          prev.students,
          prev.rooms,
          prev.exam.participantNumberPrefix,
          'by-class'
        ),
      }));
      showNotice('Peserta berhasil dibagi berurutan per rombel beserta nomor peserta baru.');
    }
    setShowDistributePanel(false);
  };

  const handleDeleteStudent = (id: string) => {
    onUpdate((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#07225A]">Rombel, Ruang & Data Peserta</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Kelola 12 rombel (7.1–9.4), impor peserta via file Excel, dan atur pembagian ruang ujian.
          </p>
        </div>

        {/* Segmented Control */}
        <div className="inline-flex items-center gap-1 p-1 bg-blue-100/80 border border-blue-200/80 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('students')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'students'
                ? 'bg-[#07225A] text-white shadow-sm'
                : 'text-[#0A2E73] hover:text-[#07225A] hover:bg-white/60'
            }`}
          >
            Peserta Ujian ({data.students.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rombels')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'rombels'
                ? 'bg-[#07225A] text-white shadow-sm'
                : 'text-[#0A2E73] hover:text-[#07225A] hover:bg-white/60'
            }`}
          >
            Rombel ({data.rombels.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rooms')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'rooms'
                ? 'bg-[#07225A] text-white shadow-sm'
                : 'text-[#0A2E73] hover:text-[#07225A] hover:bg-white/60'
            }`}
          >
            Ruang Ujian ({data.rooms.length})
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {activeTab === 'rombels' ? (
        <div className="space-y-6">
          <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <form onSubmit={handleAddRombel} className="flex-1 flex flex-col sm:flex-row gap-3 sm:items-end">
              <div className="flex-1 max-w-xs">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tambah Nama Rombel Baru
                </label>
                <input
                  type="text"
                  value={newRombelName}
                  onChange={(e) => setNewRombelName(e.target.value)}
                  placeholder="Contoh: 7.5 atau 8.5"
                  className="w-full px-3 py-2 text-sm border border-blue-200 rounded-lg focus:outline-none focus:border-[#0C3B8E]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1.5 h-[38px] whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4 text-amber-300" /> Tambah Rombel
              </button>
            </form>
            <button
              type="button"
              onClick={handleResetDefaultRombels}
              className="px-3.5 py-2 text-xs font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Gunakan 12 Rombel Standar (7.1–9.4)
            </button>
          </div>

          <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100 flex items-center justify-between">
              <span className="text-sm font-semibold text-[#07225A]">
                Daftar Rombel ({data.rombels.length} Rombel)
              </span>
              <span className="text-xs text-slate-500">
                Klik "Lihat Siswa" pada rombel untuk menampilkan peserta di rombel tersebut
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F2F7FF] border-b border-blue-100 text-xs font-semibold text-[#0A2E73]">
                    <th className="py-2.5 px-4 w-12 text-center">No</th>
                    <th className="py-2.5 px-4">Nama Rombel</th>
                    <th className="py-2.5 px-4">Tingkat</th>
                    <th className="py-2.5 px-4 text-right">Jumlah Siswa</th>
                    <th className="py-2.5 px-4 w-48 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {data.rombels.map((rb, idx) => (
                    <tr key={rb} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 text-center font-mono-nums text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">Kelas {rb}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        Tingkat {extractGradeLevel(rb)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-nums text-xs font-semibold text-slate-800">
                        {rombelStudentCounts[rb] ?? 0} siswa
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFilterRombel(rb);
                            setFilterRoomId('ALL');
                            setActiveTab('students');
                          }}
                          className="text-xs font-medium text-blue-800 hover:underline"
                        >
                          Lihat Siswa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRombel(rb)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded inline-flex align-middle"
                          title="Hapus rombel"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === 'rooms' ? (
        <div className="space-y-6">
          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#07225A]">
                Pengaturan Standar: 1 Ruang per Rombel ({data.rombels.length} Rombel = {data.rombels.length} Ruang)
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Ruang 01 otomatis untuk siswa kelas {data.rombels[0] ?? '7.1'}, Ruang 02 untuk kelas {data.rombels[1] ?? '7.2'}, dan seterusnya.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSyncRoomsWithRombels}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
            >
              <Wand2 className="w-3.5 h-3.5 text-amber-300" />
              Buat {data.rombels.length} Ruang Sesuai Rombel & Petakan Siswa
            </button>
          </div>

          <form onSubmit={handleAddRoom} className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Tambah Ruang Ujian</h2>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Kode</label>
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  placeholder={`R-${String(data.rooms.length + 1).padStart(2, '0')}`}
                  className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">Nama Ruang</label>
                <input
                  type="text"
                  required
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="Contoh: Ruang 04"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700 mb-1">Lokasi / Kelas</label>
                <input
                  type="text"
                  value={roomLoc}
                  onChange={(e) => setRoomLoc(e.target.value)}
                  placeholder="Kelas 8.2 (Lantai 2)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div className="sm:col-span-3 flex gap-2">
                <div className="w-24">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kapasitas</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={roomCap}
                    onChange={(e) => setRoomCap(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
                  />
                </div>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center justify-center gap-1 h-[38px] self-end whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" /> Tambah
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Kode</th>
                    <th className="py-2.5 px-4">Nama Ruang</th>
                    <th className="py-2.5 px-4">Lokasi / Keterangan</th>
                    <th className="py-2.5 px-4 text-right">Kapasitas</th>
                    <th className="py-2.5 px-4 text-right">Terisi</th>
                    <th className="py-2.5 px-4 w-20 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {data.rooms.map((room) => {
                    const count = roomStudentCounts[room.id] ?? 0;
                    const over = count > room.capacity;
                    return (
                      <tr key={room.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-mono-nums font-semibold text-blue-900">{room.code}</td>
                        <td className="py-3 px-4 font-medium text-slate-900">{room.name}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{room.location}</td>
                        <td className="py-3 px-4 text-right font-mono-nums">
                          <input
                            type="number"
                            min={1}
                            value={room.capacity}
                            onChange={(e) => {
                              const cap = Math.max(1, Number(e.target.value) || 1);
                              onUpdate((prev) => ({
                                ...prev,
                                rooms: prev.rooms.map((r) => (r.id === room.id ? { ...r, capacity: cap } : r)),
                              }));
                            }}
                            className="w-16 px-2 py-1 text-right text-xs font-mono-nums border border-slate-200 rounded"
                          />
                        </td>
                        <td className={`py-3 px-4 text-right font-mono-nums text-xs font-semibold ${over ? 'text-rose-600' : 'text-slate-700'}`}>
                          {count} / {room.capacity}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteRoom(room.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded"
                            title="Hapus ruang"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-blue-200/80 rounded-xl shadow-sm p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDistributePanel((v) => !v)}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 text-amber-300" /> Atur Bagi Ruang (Per Rombel / Campur)
              </button>
              <button
                type="button"
                onClick={() => downloadStudentExcelTemplate(data.rombels)}
                className="px-3.5 py-2 text-xs font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Unduh Template Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={() => setShowExcelPanel((v) => !v)}
                className="px-3.5 py-2 text-xs font-semibold text-[#07225A] bg-amber-50 border border-amber-300 rounded-lg hover:bg-amber-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-amber-700" /> Impor Peserta Excel (.xlsx)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, NISN, rombel..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-blue-200 rounded-lg w-44 focus:outline-none focus:border-[#0C3B8E]"
                />
              </div>
              <select
                value={filterRombel}
                onChange={(e) => setFilterRombel(e.target.value)}
                className="px-3 py-1.5 text-xs border border-blue-200 rounded-lg bg-white focus:outline-none focus:border-[#0C3B8E]"
              >
                <option value="ALL">Semua Rombel ({data.students.length})</option>
                {data.rombels.map((rb) => (
                  <option key={rb} value={rb}>
                    Rombel {rb} ({rombelStudentCounts[rb] ?? 0})
                  </option>
                ))}
              </select>
              <select
                value={filterRoomId}
                onChange={(e) => setFilterRoomId(e.target.value)}
                className="px-3 py-1.5 text-xs border border-blue-200 rounded-lg bg-white focus:outline-none focus:border-[#0C3B8E]"
              >
                <option value="ALL">Semua Ruang</option>
                {data.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({roomStudentCounts[r.id] ?? 0})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Rombel Filter Tabs */}
          <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-3 flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setFilterRombel('ALL')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filterRombel === 'ALL'
                  ? 'bg-gradient-to-r from-[#F5B731] to-[#E5A01D] text-[#061E52] shadow-sm'
                  : 'text-[#0A2E73] hover:bg-blue-50'
              }`}
            >
              Semua ({data.students.length})
            </button>
            {data.rombels.map((rb) => (
              <button
                key={rb}
                type="button"
                onClick={() => setFilterRombel(rb)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filterRombel === rb
                    ? 'bg-gradient-to-r from-[#F5B731] to-[#E5A01D] text-[#061E52] shadow-sm'
                    : 'text-[#0A2E73] hover:bg-blue-50'
                }`}
              >
                {rb} ({rombelStudentCounts[rb] ?? 0})
              </button>
            ))}
          </div>

          {showExcelPanel && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Impor Data Peserta dari File Excel (.xlsx / .xls)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Siswa akan otomatis ditempatkan ke masing-masing Rombel sesuai kolom <strong>Rombel</strong> serta membaca kolom <strong>Agama</strong> untuk Daftar Nilai Pendidikan Agama.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowExcelPanel(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setExcelImportMode('replace')}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    excelImportMode === 'replace'
                      ? 'border-blue-800 bg-blue-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900">Ganti Semua Data Peserta</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Menghapus data contoh/lama dan menggantinya sepenuhnya dengan data dari file Excel.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setExcelImportMode('append')}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    excelImportMode === 'append'
                      ? 'border-blue-800 bg-blue-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900">Tambahkan ke Data yang Ada</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Menambahkan siswa dari file Excel tanpa menghapus peserta yang sudah tersimpan.
                  </p>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => downloadStudentExcelTemplate(data.rombels)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> 1. Unduh Template Excel (.xlsx)
                </button>

                <div className="flex items-center gap-2">
                  <input
                    ref={excelInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleExcelFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => excelInputRef.current?.click()}
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" /> 2. Pilih & Unggah File Excel
                  </button>
                </div>
              </div>
            </div>
          )}

          {showDistributePanel && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Pengaturan Pembagian Ruang & Nomor Peserta Otomatis
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pilih pola duduk peserta di dalam ruang ujian (termasuk mode campur 50% : 50% untuk STS/PSAS).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDistributePanel(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setDistMode('by-rombel-room')}
                  className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    distMode === 'by-rombel-room'
                      ? 'border-blue-800 bg-blue-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900">
                    1 Ruang per Rombel (Default)
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Ruang 01 = {data.rombels[0] ?? '7.1'}, Ruang 02 = {data.rombels[1] ?? '7.2'}, dst. Semua siswa otomatis masuk ruang kelasnya.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setDistMode('mix-two')}
                  className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    distMode === 'mix-two'
                      ? 'border-blue-800 bg-blue-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900">
                    Campur 2 Tingkat 50% : 50%
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Urutan 1 Tingkat A, Urutan 2 Tingkat B, selang-seling agar teman berdekatan berbeda tingkat kelas.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setDistMode('mix-all')}
                  className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    distMode === 'mix-all'
                      ? 'border-blue-800 bg-blue-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900">
                    Campur Semua Tingkat Merata
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Seluruh tingkat ({availableGrades.join(', ') || '-'}) digabung selang-seling ke seluruh ruang.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setDistMode('by-class')}
                  className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    distMode === 'by-class'
                      ? 'border-blue-800 bg-blue-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900">
                    Urut per Rombel (Isi Penuh)
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Peserta disusun berurutan sesuai abjad rombel mengisi kapasitas tiap ruang secara penuh.
                  </p>
                </button>
              </div>

              {distMode === 'mix-two' && (
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Tingkat Pertama (50% · Urutan Ganjil)
                      </label>
                      <select
                        value={resolvedGradeA}
                        onChange={(e) => setGradeA(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {availableGrades.map((g) => (
                          <option key={g} value={g}>
                            Kelas {g} (
                            {data.students.filter((s) => extractGradeLevel(s.className) === g).length}{' '}
                            siswa)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Tingkat Kedua (50% · Urutan Genap)
                      </label>
                      <select
                        value={resolvedGradeB}
                        onChange={(e) => setGradeB(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {availableGrades.map((g) => (
                          <option key={g} value={g}>
                            Kelas {g} (
                            {data.students.filter((s) => extractGradeLevel(s.className) === g).length}{' '}
                            siswa)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={spreadEvenly}
                      onChange={(e) => setSpreadEvenly(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Sebarkan merata ke seluruh ruang (jika hanya ada 2 tingkat peserta)
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDistributePanel(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleApplyDistribution}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Terapkan Pembagian Ruang & Nomor Peserta
                </button>
              </div>
            </div>
          )}

          {/* Ringkasan Komposisi Tingkat per Ruang */}
          {data.rooms.length > 0 && data.students.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
              <span className="font-semibold text-slate-700">Komposisi Ruang:</span>
              {roomComposition.map(({ room, total, summary }) => (
                <div key={room.id} className="text-slate-600">
                  <span className="font-semibold text-slate-900">{room.name}</span>{' '}
                  <span className="font-mono-nums">({total}/{room.capacity})</span>
                  {summary ? <span className="text-slate-500"> · {summary}</span> : null}
                </div>
              ))}
            </div>
          )}

          {/* Add Single Student */}
          <form onSubmit={handleAddStudent} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex flex-wrap gap-3 items-end">
              <div className="w-full sm:w-32">
                <label className="block text-xs font-medium text-slate-700 mb-1">NIS / NISN</label>
                <input
                  type="text"
                  value={stuNisn}
                  onChange={(e) => setStuNisn(e.target.value)}
                  placeholder="009123456"
                  className="w-full px-3 py-1.5 text-sm font-mono-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs font-medium text-slate-700 mb-1">Nama Lengkap Siswa</label>
                <input
                  type="text"
                  required
                  value={stuName}
                  onChange={(e) => setStuName(e.target.value)}
                  placeholder="Nama siswa sesuai ijazah"
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="w-28">
                <label className="block text-xs font-medium text-slate-700 mb-1">Rombel</label>
                <select
                  value={stuClass}
                  onChange={(e) => {
                    const nextClass = e.target.value;
                    setStuClass(nextClass);
                    const matched = findMatchingRoomForRombel(nextClass, data.rombels, data.rooms);
                    if (matched) {
                      setStuRoomId(matched.id);
                    }
                  }}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {data.rombels.map((rb) => (
                    <option key={rb} value={rb}>
                      {rb}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-20">
                <label className="block text-xs font-medium text-slate-700 mb-1">L/P</label>
                <select
                  value={stuGender}
                  onChange={(e) => setStuGender(e.target.value as 'L' | 'P')}
                  className="w-full px-2 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="L">L</option>
                  <option value="P">P</option>
                </select>
              </div>
              <div className="w-32">
                <label className="block text-xs font-medium text-slate-700 mb-1">Agama</label>
                <select
                  value={stuReligion}
                  onChange={(e) => setStuReligion(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">-- Belum Diisi --</option>
                  {STANDARD_RELIGIONS.map((ag) => (
                    <option key={ag} value={ag}>
                      {ag}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-36">
                <label className="block text-xs font-medium text-slate-700 mb-1">Ruang</label>
                <select
                  value={stuRoomId}
                  onChange={(e) => setStuRoomId(e.target.value)}
                  className="w-full px-2 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {data.rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1 h-[34px] whitespace-nowrap cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-amber-300" /> Tambah
              </button>
            </div>
          </form>

          {/* Student Table */}
          <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
            {filteredStudents.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Belum ada peserta di {filterRombel === 'ALL' ? 'daftar ini' : `Rombel ${filterRombel}`}. Tambahkan siswa atau impor dari Excel.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F2F7FF] border-b border-blue-100 text-xs font-semibold text-[#0A2E73]">
                      <th className="py-2.5 px-3 w-12 text-center">No</th>
                      <th className="py-2.5 px-3">No. Peserta</th>
                      <th className="py-2.5 px-3">NISN</th>
                      <th className="py-2.5 px-3">Nama Peserta</th>
                      <th className="py-2.5 px-3">Rombel</th>
                      <th className="py-2.5 px-3 text-center">L/P</th>
                      <th className="py-2.5 px-3">Agama</th>
                      <th className="py-2.5 px-3">Ruang Ujian</th>
                      <th className="py-2.5 px-3 w-14 text-right">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredStudents.map((stu, idx) => {
                      const currentRel = stu.religion ?? '';
                      const isCustomRel =
                        currentRel !== '' &&
                        !STANDARD_RELIGIONS.includes(
                          currentRel as (typeof STANDARD_RELIGIONS)[number]
                        );
                      return (
                        <tr key={stu.id} className="hover:bg-slate-50/60">
                          <td className="py-2 px-3 text-center font-mono-nums text-xs text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={stu.participantNumber}
                              onChange={(e) => {
                                const val = e.target.value;
                                onUpdate((prev) => ({
                                  ...prev,
                                  students: prev.students.map((s) =>
                                    s.id === stu.id ? { ...s, participantNumber: val } : s
                                  ),
                                }));
                              }}
                              className="w-32 px-2 py-1 text-xs font-mono-nums border border-slate-200 rounded"
                            />
                          </td>
                          <td className="py-2 px-3 font-mono-nums text-xs text-slate-600">{stu.nisn}</td>
                          <td className="py-2 px-3 font-medium text-slate-900">{stu.name}</td>
                          <td className="py-2 px-3">
                            <select
                              value={stu.className}
                              onChange={(e) => {
                                const val = e.target.value;
                                const matched = findMatchingRoomForRombel(
                                  val,
                                  data.rombels,
                                  data.rooms
                                );
                                onUpdate((prev) => ({
                                  ...prev,
                                  students: prev.students.map((s) =>
                                    s.id === stu.id
                                      ? {
                                          ...s,
                                          className: val,
                                          roomId: matched ? matched.id : s.roomId,
                                        }
                                      : s
                                  ),
                                }));
                              }}
                              className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                            >
                              {!data.rombels.includes(stu.className) && (
                                <option value={stu.className}>{stu.className}</option>
                              )}
                              {data.rombels.map((rb) => (
                                <option key={rb} value={rb}>
                                  {rb}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-3 text-center text-xs text-slate-600">{stu.gender}</td>
                          <td className="py-2 px-3">
                            <select
                              value={currentRel}
                              onChange={(e) => {
                                const val = e.target.value;
                                onUpdate((prev) => ({
                                  ...prev,
                                  students: prev.students.map((s) =>
                                    s.id === stu.id
                                      ? { ...s, religion: val || undefined }
                                      : s
                                  ),
                                }));
                              }}
                              className={`px-2 py-1 text-xs border rounded bg-white ${
                                currentRel
                                  ? 'border-slate-200 text-slate-800'
                                  : 'border-amber-300 text-amber-700 bg-amber-50/50'
                              }`}
                            >
                              <option value="">-- Pilih Agama --</option>
                              {isCustomRel && <option value={currentRel}>{currentRel}</option>}
                              {STANDARD_RELIGIONS.map((ag) => (
                                <option key={ag} value={ag}>
                                  {ag}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-3">
                            <select
                              value={stu.roomId}
                              onChange={(e) => {
                                const val = e.target.value;
                                onUpdate((prev) => ({
                                  ...prev,
                                  students: prev.students.map((s) =>
                                    s.id === stu.id ? { ...s, roomId: val } : s
                                  ),
                                }));
                              }}
                              className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                            >
                              <option value="">-- Pilih Ruang --</option>
                              {data.rooms.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(stu.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                              title="Hapus peserta"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
