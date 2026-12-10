import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  Search,
  Download,
  Upload,
  FileSpreadsheet,
  GraduationCap,
  Users,
  DoorOpen,
  RotateCcw,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { ExamAppData, NavSection, Student } from '../types/exam';
import {
  STANDARD_RELIGIONS,
  autoDistributeByRombelRoom,
  buildRoomsFromRombels,
  downloadStudentExcelTemplate,
  findMatchingRoomForRombel,
  generateId,
  normalizeReligionName,
  parseStudentExcelFile,
} from '../utils/formatters';

interface StudentsPageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
  onNavigate?: (section: NavSection) => void;
}

const UNSPECIFIED_RELIGION = 'Belum Diisi';

export const StudentsPage: React.FC<StudentsPageProps> = ({ data, onUpdate, onNavigate }) => {
  const students = data.students ?? [];

  // Filters
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [selectedGender, setSelectedGender] = useState<'ALL' | 'L' | 'P'>('ALL');
  const [selectedReligion, setSelectedReligion] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // Create form
  const [stuNisn, setStuNisn] = useState('');
  const [stuName, setStuName] = useState('');
  const [stuClass, setStuClass] = useState(data.rombels[0] ?? '7.1');
  const [stuGender, setStuGender] = useState<'L' | 'P'>('L');
  const [stuReligion, setStuReligion] = useState<string>('Islam');
  const [stuRoomId, setStuRoomId] = useState(data.rooms[0]?.id ?? '');

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Student | null>(null);

  // Excel panel
  const excelInputRef = useRef<HTMLInputElement>(null);
  const [showExcelPanel, setShowExcelPanel] = useState(false);
  const [excelImportMode, setExcelImportMode] = useState<'replace' | 'append'>('replace');
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 5000);
  };

  const roomNameMap = useMemo(() => {
    const map = new Map<string, string>();
    data.rooms.forEach((r) => map.set(r.id, r.name));
    return map;
  }, [data.rooms]);

  const classOptions = useMemo(() => {
    const set = new Set<string>(data.rombels);
    students.forEach((s) => {
      if (s.className?.trim()) set.add(s.className.trim());
    });
    return Array.from(set);
  }, [data.rombels, students]);

  const classStudentCounts = useMemo(() => {
    const map: Record<string, number> = {};
    students.forEach((s) => {
      map[s.className] = (map[s.className] ?? 0) + 1;
    });
    return map;
  }, [students]);

  const religionOptions = useMemo(() => {
    const standard = [...STANDARD_RELIGIONS] as string[];
    const extra = new Set<string>();
    students.forEach((s) => {
      const rel = s.religion?.trim();
      if (rel && !standard.includes(rel)) extra.add(rel);
    });
    return [...standard, ...Array.from(extra).sort((a, b) => a.localeCompare(b, 'id'))];
  }, [students]);

  // Base students filtered by Class dropdown (used for gender & religion summary cards)
  const classScopedStudents = useMemo(() => {
    if (selectedClass === 'ALL') return students;
    return students.filter((s) => s.className === selectedClass);
  }, [students, selectedClass]);

  const summary = useMemo(() => {
    let male = 0;
    let female = 0;
    const religionCounts = new Map<string, number>();

    classScopedStudents.forEach((s) => {
      if (s.gender === 'P') female += 1;
      else male += 1;

      const rel = s.religion?.trim() || UNSPECIFIED_RELIGION;
      religionCounts.set(rel, (religionCounts.get(rel) ?? 0) + 1);
    });

    const orderedReligions: Array<{ label: string; count: number }> = [];
    STANDARD_RELIGIONS.forEach((ag) => {
      const count = religionCounts.get(ag) ?? 0;
      orderedReligions.push({ label: ag, count });
    });
    Array.from(religionCounts.entries())
      .filter(
        ([label]) =>
          label !== UNSPECIFIED_RELIGION &&
          !STANDARD_RELIGIONS.includes(label as (typeof STANDARD_RELIGIONS)[number])
      )
      .sort(([a], [b]) => a.localeCompare(b, 'id'))
      .forEach(([label, count]) => {
        orderedReligions.push({ label, count });
      });

    const unspecifiedCount = religionCounts.get(UNSPECIFIED_RELIGION) ?? 0;

    return {
      total: classScopedStudents.length,
      male,
      female,
      orderedReligions,
      unspecifiedCount,
    };
  }, [classScopedStudents]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const classOrderMap = new Map<string, number>();
    classOptions.forEach((c, idx) => classOrderMap.set(c, idx));

    return classScopedStudents
      .filter((s) => {
        if (selectedGender !== 'ALL' && s.gender !== selectedGender) return false;
        if (selectedReligion !== 'ALL') {
          const rel = s.religion?.trim() || '';
          if (selectedReligion === UNSPECIFIED_RELIGION) {
            if (rel !== '') return false;
          } else if (rel.toLowerCase() !== selectedReligion.toLowerCase()) {
            return false;
          }
        }
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.nisn.toLowerCase().includes(q) ||
          s.participantNumber.toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q) ||
          (s.religion ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const ca = classOrderMap.get(a.className) ?? 999;
        const cb = classOrderMap.get(b.className) ?? 999;
        if (ca !== cb) return ca - cb;
        return a.name.localeCompare(b.name, 'id');
      });
  }, [classScopedStudents, selectedGender, selectedReligion, search, classOptions]);

  const hasActiveFilter =
    selectedClass !== 'ALL' ||
    selectedGender !== 'ALL' ||
    selectedReligion !== 'ALL' ||
    search.trim() !== '';

  const handleResetFilters = () => {
    setSelectedClass('ALL');
    setSelectedGender('ALL');
    setSelectedReligion('ALL');
    setSearch('');
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = stuName.trim().slice(0, 150);
    if (!cleanName) return;

    const chosenClass = (stuClass.trim() || data.rombels[0] || '7.1').slice(0, 30);
    const matchedRoom = findMatchingRoomForRombel(chosenClass, data.rombels, data.rooms);
    const targetRoomId = stuRoomId || matchedRoom?.id || data.rooms[0]?.id || '';
    const existingInRoom = students.filter((s) => s.roomId === targetRoomId).length;
    const seq = String(students.length + 1).padStart(3, '0');
    const cleanPrefix = data.exam.participantNumberPrefix.trim() || '12-13-025';
    const normalizedReligion = normalizeReligionName(stuReligion);

    const newStudent: Student = {
      id: generateId('stu'),
      nisn: (stuNisn.trim() || '-').slice(0, 40),
      name: cleanName,
      className: chosenClass,
      gender: stuGender,
      ...(normalizedReligion ? { religion: normalizedReligion } : {}),
      roomId: targetRoomId,
      seatNumber: existingInRoom + 1,
      participantNumber: `${cleanPrefix}-${seq}`.slice(0, 50),
    };

    onUpdate((prev) => ({
      ...prev,
      rombels: prev.rombels.includes(chosenClass) ? prev.rombels : [...prev.rombels, chosenClass],
      students: [...prev.students, newStudent],
    }));

    setStuNisn('');
    setStuName('');
    showNotice(`Siswa "${cleanName}" berhasil ditambahkan ke kelas ${chosenClass}.`);
  };

  const startEdit = (stu: Student) => {
    setEditingId(stu.id);
    setEditDraft({ ...stu });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft(null);
  };

  const saveEdit = () => {
    if (!editDraft || !editDraft.name.trim()) return;
    const normalizedRel = normalizeReligionName(editDraft.religion ?? '');
    const cleanedClass = (editDraft.className.trim() || data.rombels[0] || '7.1').slice(0, 30);
    const cleaned: Student = {
      ...editDraft,
      participantNumber: editDraft.participantNumber.trim().slice(0, 50),
      nisn: (editDraft.nisn.trim() || '-').slice(0, 40),
      name: editDraft.name.trim().slice(0, 150),
      className: cleanedClass,
      gender: editDraft.gender === 'P' ? 'P' : 'L',
    };
    if (normalizedRel) {
      cleaned.religion = normalizedRel;
    } else {
      delete cleaned.religion;
    }

    onUpdate((prev) => ({
      ...prev,
      rombels: prev.rombels.includes(cleanedClass) ? prev.rombels : [...prev.rombels, cleanedClass],
      students: prev.students.map((s) => (s.id === cleaned.id ? cleaned : s)),
    }));
    setEditingId(null);
    setEditDraft(null);
    showNotice(`Data siswa "${cleaned.name}" berhasil diperbarui.`);
  };

  const handleDeleteStudent = (stu: Student) => {
    onUpdate((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== stu.id),
    }));
    if (editingId === stu.id) cancelEdit();
    showNotice(`Data siswa "${stu.name}" dihapus.`);
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const { students: parsed, detectedRombels } = parseStudentExcelFile(buffer, data.rombels);
      if (parsed.length === 0) {
        showNotice(
          'Tidak ditemukan baris siswa yang valid. Pastikan memakai kolom NISN, Nama Lengkap, Rombel/Kelas, L/P, dan Agama.'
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
      setSelectedClass('ALL');
      showNotice(
        `Berhasil mengimpor ${parsed.length} data siswa ke ${detectedRombels.length} kelas (${detectedRombels.join(', ')}).`
      );
    } catch {
      showNotice('Gagal membaca file Excel. Pastikan format file adalah .xlsx, .xls, atau .csv.');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportExcel = () => {
    if (filteredStudents.length === 0) return;
    const rows = filteredStudents.map((stu, idx) => ({
      No: idx + 1,
      'No. Peserta': stu.participantNumber || '-',
      NISN: stu.nisn,
      'Nama Lengkap': stu.name,
      Kelas: stu.className,
      'L/P': stu.gender,
      Agama: stu.religion || '-',
      'Ruang Ujian': roomNameMap.get(stu.roomId) || '-',
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 6 },
      { wch: 16 },
      { wch: 15 },
      { wch: 30 },
      { wch: 10 },
      { wch: 6 },
      { wch: 14 },
      { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa');
    const classSuffix = selectedClass === 'ALL' ? 'Semua_Kelas' : `Kelas_${selectedClass}`;
    XLSX.writeFile(wb, `Data_Siswa_${classSuffix}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#07225A]">Data Siswa</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Kelola data induk peserta didik lengkap dengan filter kelas serta rincian jenis kelamin dan agama.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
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
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-700" /> Impor Siswa Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredStudents.length === 0}
            className="px-3.5 py-2 text-xs font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Ekspor Data (.xlsx)
          </button>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('rooms-students')}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <DoorOpen className="w-3.5 h-3.5 text-amber-300" /> Atur Ruang Ujian
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* Summary: Total, Gender Breakdown, & Religion Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-3 bg-white border border-blue-200/80 rounded-xl shadow-sm p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#0A2E73]">
              {selectedClass === 'ALL' ? 'Total Seluruh Siswa' : `Total Kelas ${selectedClass}`}
            </span>
            <GraduationCap className="w-4 h-4 text-[#0C3B8E]" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold font-mono-nums text-[#07225A]">
              {summary.total} <span className="text-sm font-medium text-slate-500">Siswa</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {selectedClass === 'ALL'
                ? `Tersebar di ${classOptions.length} kelas`
                : `Dari total ${students.length} siswa di seluruh sekolah`}
            </p>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white border border-blue-200/80 rounded-xl shadow-sm p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#0A2E73]">Rincian Jenis Kelamin</span>
            <Users className="w-4 h-4 text-[#0C3B8E]" />
          </div>
          <div className="grid grid-cols-2 gap-2.5 mt-3">
            <button
              type="button"
              onClick={() => setSelectedGender((prev) => (prev === 'L' ? 'ALL' : 'L'))}
              className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                selectedGender === 'L'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-slate-200 bg-slate-50/60 hover:bg-blue-50/40'
              }`}
            >
              <span className="block text-[11px] font-medium text-slate-600">Laki-laki (L)</span>
              <span className="block text-lg font-bold font-mono-nums text-[#07225A]">
                {summary.male}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedGender((prev) => (prev === 'P' ? 'ALL' : 'P'))}
              className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                selectedGender === 'P'
                  ? 'border-rose-500 bg-rose-50'
                  : 'border-slate-200 bg-slate-50/60 hover:bg-rose-50/40'
              }`}
            >
              <span className="block text-[11px] font-medium text-slate-600">Perempuan (P)</span>
              <span className="block text-lg font-bold font-mono-nums text-rose-700">
                {summary.female}
              </span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-blue-200/80 rounded-xl shadow-sm p-4">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-[#0A2E73]">
              Rincian Agama {selectedClass === 'ALL' ? '(Semua Kelas)' : `(Kelas ${selectedClass})`}
            </span>
            {selectedReligion !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedReligion('ALL')}
                className="text-[11px] font-semibold text-[#0C3B8E] hover:underline cursor-pointer"
              >
                Tampilkan Semua Agama
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {summary.orderedReligions.map(({ label, count }) => {
              const isSelected = selectedReligion === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setSelectedReligion((prev) => (prev === label ? 'ALL' : label))}
                  className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50'
                      : count > 0
                      ? 'border-blue-100 bg-[#F5F9FF]/70 hover:bg-blue-50/60'
                      : 'border-slate-100 bg-slate-50/50 opacity-70 hover:opacity-100'
                  }`}
                >
                  <span className="block text-[11px] font-medium text-slate-600 truncate">
                    {label}
                  </span>
                  <span className="block text-base font-bold font-mono-nums text-[#07225A]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          {summary.unspecifiedCount > 0 && (
            <div className="mt-2 flex items-center justify-between text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
              <span>{summary.unspecifiedCount} siswa belum memiliki data agama.</span>
              <button
                type="button"
                onClick={() =>
                  setSelectedReligion((prev) =>
                    prev === UNSPECIFIED_RELIGION ? 'ALL' : UNSPECIFIED_RELIGION
                  )
                }
                className="font-semibold underline cursor-pointer"
              >
                {selectedReligion === UNSPECIFIED_RELIGION ? 'Tampilkan Semua' : 'Filter Belum Diisi'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Excel Import Panel */}
      {showExcelPanel && (
        <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#07225A]">
                Impor Data Siswa dari File Excel (.xlsx / .xls / .csv)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Gunakan kolom <strong>NISN</strong>, <strong>Nama Lengkap</strong>, <strong>Rombel</strong>, <strong>L/P</strong>, dan <strong>Agama</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowExcelPanel(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setExcelImportMode('replace')}
              className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                excelImportMode === 'replace'
                  ? 'border-blue-800 bg-blue-50/50'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <p className="text-xs font-semibold text-slate-900">Ganti Semua Data Siswa</p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Menghapus data contoh/lama dan menggantinya sepenuhnya dengan data dari file Excel.
              </p>
            </button>
            <button
              type="button"
              onClick={() => setExcelImportMode('append')}
              className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                excelImportMode === 'append'
                  ? 'border-blue-800 bg-blue-50/50'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <p className="text-xs font-semibold text-slate-900">Tambahkan ke Data yang Ada</p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Menambahkan siswa dari file Excel tanpa menghapus siswa yang sudah tersimpan.
              </p>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => downloadStudentExcelTemplate(data.rombels)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> 1. Unduh Template Excel (.xlsx)
            </button>

            <div className="flex items-center gap-2">
              <input
                ref={excelInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleExcelUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => excelInputRef.current?.click()}
                className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-amber-300" /> 2. Pilih & Unggah File Excel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Single Student Form */}
      <form onSubmit={handleAddStudent} className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#07225A]">Tambah Siswa Baru</h2>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="w-full sm:w-32">
            <label className="block text-xs font-medium text-slate-700 mb-1">NIS / NISN</label>
            <input
              type="text"
              maxLength={40}
              value={stuNisn}
              onChange={(e) => setStuNisn(e.target.value)}
              placeholder="009123456"
              className="w-full px-3 py-1.5 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Lengkap Siswa</label>
            <input
              type="text"
              required
              maxLength={150}
              value={stuName}
              onChange={(e) => setStuName(e.target.value)}
              placeholder="Nama siswa sesuai ijazah / dapodik"
              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div className="w-28">
            <label className="block text-xs font-medium text-slate-700 mb-1">Kelas</label>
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
              {classOptions.map((rb) => (
                <option key={rb} value={rb}>
                  {rb}
                </option>
              ))}
            </select>
          </div>
          <div className="w-28">
            <label className="block text-xs font-medium text-slate-700 mb-1">Jenis Kelamin</label>
            <select
              value={stuGender}
              onChange={(e) => setStuGender(e.target.value as 'L' | 'P')}
              className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="L">L (Laki-laki)</option>
              <option value="P">P (Perempuan)</option>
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
              {religionOptions.map((ag) => (
                <option key={ag} value={ag}>
                  {ag}
                </option>
              ))}
            </select>
          </div>
          <div className="w-36">
            <label className="block text-xs font-medium text-slate-700 mb-1">Ruang Ujian</label>
            <select
              value={stuRoomId}
              onChange={(e) => setStuRoomId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">-- Pilih Ruang --</option>
              {data.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="px-4 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1.5 h-[34px] whitespace-nowrap cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-amber-300" /> Tambah Siswa
          </button>
        </div>
      </form>

      {/* Filter Bar & Students Table */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#07225A]">
                Daftar Siswa ({filteredStudents.length}
                {filteredStudents.length !== students.length ? ` dari ${students.length}` : ''} Siswa)
              </span>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-2 py-1 text-[11px] font-medium text-[#0C3B8E] bg-white border border-blue-200 rounded-md hover:bg-blue-50 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Filter
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Dropdown Kelas */}
              <select
                aria-label="Filter Kelas"
                value={selectedClass}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedClass(next);
                  if (next !== 'ALL') {
                    setStuClass(next);
                    const matched = findMatchingRoomForRombel(next, data.rombels, data.rooms);
                    if (matched) setStuRoomId(matched.id);
                  }
                }}
                className="px-3 py-1.5 text-xs font-semibold text-[#07225A] bg-white border border-blue-300 rounded-lg focus:outline-none focus:border-[#0C3B8E]"
              >
                <option value="ALL">Semua Kelas ({students.length})</option>
                {classOptions.map((cls) => (
                  <option key={cls} value={cls}>
                    Kelas {cls} ({classStudentCounts[cls] ?? 0})
                  </option>
                ))}
              </select>

              {/* Dropdown Jenis Kelamin */}
              <select
                aria-label="Filter Jenis Kelamin"
                value={selectedGender}
                onChange={(e) => setSelectedGender(e.target.value as 'ALL' | 'L' | 'P')}
                className="px-3 py-1.5 text-xs bg-white border border-blue-200 rounded-lg text-slate-700 focus:outline-none focus:border-[#0C3B8E]"
              >
                <option value="ALL">Semua L/P</option>
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </select>

              {/* Dropdown Agama */}
              <select
                aria-label="Filter Agama"
                value={selectedReligion}
                onChange={(e) => setSelectedReligion(e.target.value)}
                className="px-3 py-1.5 text-xs bg-white border border-blue-200 rounded-lg text-slate-700 focus:outline-none focus:border-[#0C3B8E]"
              >
                <option value="ALL">Semua Agama</option>
                {religionOptions.map((ag) => (
                  <option key={ag} value={ag}>
                    {ag}
                  </option>
                ))}
                <option value={UNSPECIFIED_RELIGION}>Belum Diisi</option>
              </select>

              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, NISN, kelas..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-white border border-blue-200 rounded-lg w-48 focus:outline-none focus:border-[#0C3B8E]"
                />
              </div>
            </div>
          </div>

          {/* Quick Class Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedClass('ALL')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedClass === 'ALL'
                  ? 'bg-gradient-to-r from-[#F5B731] to-[#E5A01D] text-[#061E52] shadow-xs'
                  : 'bg-white text-[#0A2E73] border border-blue-100 hover:bg-blue-50'
              }`}
            >
              Semua ({students.length})
            </button>
            {classOptions.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => {
                  setSelectedClass(cls);
                  setStuClass(cls);
                  const matched = findMatchingRoomForRombel(cls, data.rombels, data.rooms);
                  if (matched) setStuRoomId(matched.id);
                }}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedClass === cls
                    ? 'bg-gradient-to-r from-[#F5B731] to-[#E5A01D] text-[#061E52] shadow-xs'
                    : 'bg-white text-[#0A2E73] border border-blue-100 hover:bg-blue-50'
                }`}
              >
                {cls} ({classStudentCounts[cls] ?? 0})
              </button>
            ))}
          </div>
        </div>

        {students.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">Belum ada data siswa.</p>
            <p className="text-xs text-slate-500">
              Tambahkan siswa melalui formulir di atas atau impor langsung dari file Excel.
            </p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500 space-y-2">
            <p>Tidak ada siswa yang sesuai dengan filter kelas/jenis kelamin/agama yang dipilih.</p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-1.5 text-xs font-semibold text-[#0C3B8E] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer"
            >
              Tampilkan Semua Siswa
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F2F7FF] border-b border-blue-100 text-xs font-semibold text-[#0A2E73]">
                  <th className="py-2.5 px-3 w-12 text-center">No</th>
                  <th className="py-2.5 px-3">NISN</th>
                  <th className="py-2.5 px-3">No. Peserta</th>
                  <th className="py-2.5 px-3">Nama Lengkap</th>
                  <th className="py-2.5 px-3">Kelas</th>
                  <th className="py-2.5 px-3 text-center">L/P</th>
                  <th className="py-2.5 px-3">Agama</th>
                  <th className="py-2.5 px-3">Ruang Ujian</th>
                  <th className="py-2.5 px-3 w-24 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredStudents.map((stu, idx) => {
                  const isEditing = editingId === stu.id && editDraft;
                  const handleKeyDown = (e: React.KeyboardEvent) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      saveEdit();
                    } else if (e.key === 'Escape') {
                      cancelEdit();
                    }
                  };

                  return (
                    <tr key={stu.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 text-center font-mono-nums text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono-nums text-xs text-slate-600">
                        {isEditing ? (
                          <input
                            type="text"
                            maxLength={40}
                            value={editDraft.nisn}
                            onChange={(e) => setEditDraft({ ...editDraft, nisn: e.target.value })}
                            onKeyDown={handleKeyDown}
                            className="w-28 px-2 py-1 text-xs font-mono-nums border border-blue-300 rounded bg-white"
                          />
                        ) : (
                          stu.nisn || '-'
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono-nums text-xs text-slate-600">
                        {isEditing ? (
                          <input
                            type="text"
                            maxLength={50}
                            value={editDraft.participantNumber}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, participantNumber: e.target.value })
                            }
                            onKeyDown={handleKeyDown}
                            className="w-28 px-2 py-1 text-xs font-mono-nums border border-blue-300 rounded bg-white"
                          />
                        ) : (
                          stu.participantNumber || '-'
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 min-w-[190px]">
                        {isEditing ? (
                          <input
                            type="text"
                            autoFocus
                            maxLength={150}
                            value={editDraft.name}
                            onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                            onKeyDown={handleKeyDown}
                            className="w-full px-2 py-1 text-sm border border-blue-400 rounded bg-white"
                          />
                        ) : (
                          stu.name
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-xs">
                        {isEditing ? (
                          <select
                            value={editDraft.className}
                            onChange={(e) => {
                              const nextClass = e.target.value;
                              const matched = findMatchingRoomForRombel(
                                nextClass,
                                data.rombels,
                                data.rooms
                              );
                              setEditDraft({
                                ...editDraft,
                                className: nextClass,
                                roomId: matched ? matched.id : editDraft.roomId,
                              });
                            }}
                            className="px-2 py-1 text-xs border border-blue-300 rounded bg-white"
                          >
                            {!classOptions.includes(editDraft.className) && (
                              <option value={editDraft.className}>{editDraft.className}</option>
                            )}
                            {classOptions.map((rb) => (
                              <option key={rb} value={rb}>
                                {rb}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-[#07225A] border border-blue-200/80 font-semibold">
                            {stu.className}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center text-xs">
                        {isEditing ? (
                          <select
                            value={editDraft.gender}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, gender: e.target.value as 'L' | 'P' })
                            }
                            className="px-2 py-1 text-xs border border-blue-300 rounded bg-white"
                          >
                            <option value="L">L</option>
                            <option value="P">P</option>
                          </select>
                        ) : (
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-semibold ${
                              stu.gender === 'P'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-sky-50 text-sky-800 border border-sky-200'
                            }`}
                          >
                            {stu.gender}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-xs">
                        {isEditing ? (
                          <select
                            value={editDraft.religion ?? ''}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, religion: e.target.value })
                            }
                            className="px-2 py-1 text-xs border border-blue-300 rounded bg-white"
                          >
                            <option value="">-- Belum Diisi --</option>
                            {religionOptions.map((ag) => (
                              <option key={ag} value={ag}>
                                {ag}
                              </option>
                            ))}
                          </select>
                        ) : stu.religion ? (
                          <span className="text-slate-700 font-medium">{stu.religion}</span>
                        ) : (
                          <span className="text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded text-[11px]">
                            Belum Diisi
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600">
                        {isEditing ? (
                          <select
                            value={editDraft.roomId}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, roomId: e.target.value })
                            }
                            className="px-2 py-1 text-xs border border-blue-300 rounded bg-white"
                          >
                            <option value="">-- Pilih Ruang --</option>
                            {data.rooms.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          roomNameMap.get(stu.roomId) || '-'
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                              title="Simpan perubahan"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={cancelEdit}
                              className="p-1.5 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                              title="Batal"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(stu)}
                              className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-blue-50 rounded cursor-pointer"
                              title="Edit data siswa"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(stu)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                              title="Hapus siswa"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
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
  );
};
