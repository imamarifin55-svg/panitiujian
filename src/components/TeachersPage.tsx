import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  FileSpreadsheet,
  Download,
  Upload,
  Search,
  Users,
  UserCheck,
  RefreshCw,
  ArrowUpDown,
} from 'lucide-react';
import { ExamAppData, NavSection, Teacher } from '../types/exam';
import {
  downloadTeacherExcelTemplate,
  generateId,
  parseTeacherExcelFile,
  sortTeachersBySupervisorCode,
} from '../utils/formatters';

interface TeachersPageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
  onNavigate?: (section: NavSection) => void;
}

export const TeachersPage: React.FC<TeachersPageProps> = ({ data, onUpdate, onNavigate }) => {
  const teachers = data.teachers ?? [];
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [rankOrPosition, setRankOrPosition] = useState('');
  const [subject, setSubject] = useState('');
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Teacher | null>(null);

  const excelInputRef = useRef<HTMLInputElement>(null);
  const [showExcelPanel, setShowExcelPanel] = useState(false);
  const [excelImportMode, setExcelImportMode] = useState<'replace' | 'append'>('replace');
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 5000);
  };

  const committeeByName = useMemo(() => {
    const map = new Map<string, string>();
    data.committee.forEach((c) => {
      const key = c.name.trim().toLowerCase();
      if (key) map.set(key, c.role || 'Panitia');
    });
    return map;
  }, [data.committee]);

  const supervisorByName = useMemo(() => {
    const map = new Map<string, string>();
    data.supervisors.forEach((s) => {
      const key = s.name.trim().toLowerCase();
      if (key) map.set(key, s.code);
    });
    return map;
  }, [data.supervisors]);

  const orderedTeachers = useMemo(
    () => sortTeachersBySupervisorCode(teachers, data.supervisors),
    [teachers, data.supervisors]
  );

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orderedTeachers;
    return orderedTeachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.nip.toLowerCase().includes(q) ||
        (t.rankOrPosition ?? '').toLowerCase().includes(q) ||
        (t.subject ?? '').toLowerCase().includes(q)
    );
  }, [orderedTeachers, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    const item: Teacher = {
      id: generateId('tch'),
      name: cleanName.slice(0, 150),
      nip: (nip.trim() || '-').slice(0, 60),
      ...(rankOrPosition.trim() ? { rankOrPosition: rankOrPosition.trim().slice(0, 150) } : {}),
      ...(subject.trim() ? { subject: subject.trim().slice(0, 120) } : {}),
    };

    onUpdate((prev) => ({
      ...prev,
      teachers: [...(prev.teachers ?? []), item],
    }));

    setName('');
    setNip('');
    setRankOrPosition('');
    setSubject('');
  };

  const handleDelete = (id: string) => {
    onUpdate((prev) => ({
      ...prev,
      teachers: (prev.teachers ?? []).filter((t) => t.id !== id),
    }));
  };

  const startEdit = (teacher: Teacher) => {
    setEditingId(teacher.id);
    setEditDraft({ ...teacher });
  };

  const saveEdit = () => {
    if (!editDraft || !editDraft.name.trim()) return;
    const cleaned: Teacher = {
      ...editDraft,
      name: editDraft.name.trim().slice(0, 150),
      nip: (editDraft.nip.trim() || '-').slice(0, 60),
      ...(editDraft.rankOrPosition?.trim()
        ? { rankOrPosition: editDraft.rankOrPosition.trim().slice(0, 150) }
        : { rankOrPosition: undefined }),
      ...(editDraft.subject?.trim()
        ? { subject: editDraft.subject.trim().slice(0, 120) }
        : { subject: undefined }),
    };

    onUpdate((prev) => ({
      ...prev,
      teachers: (prev.teachers ?? []).map((t) => (t.id === cleaned.id ? cleaned : t)),
    }));
    setEditingId(null);
    setEditDraft(null);
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseTeacherExcelFile(buffer);
      if (parsed.length === 0) {
        showNotice(
          'Tidak ditemukan baris guru yang valid. Pastikan memakai kolom Nama Lengkap & Gelar, NIP / NUPTK, Jabatan Dinas / Pangkat, dan Mata Pelajaran.'
        );
        return;
      }

      const imported: Teacher[] = parsed.map((p) => ({
        id: generateId('tch'),
        name: p.name,
        nip: p.nip,
        ...(p.rankOrPosition ? { rankOrPosition: p.rankOrPosition } : {}),
        ...(p.subject ? { subject: p.subject } : {}),
      }));

      onUpdate((prev) => {
        const existing = prev.teachers ?? [];
        if (excelImportMode === 'replace') {
          return { ...prev, teachers: imported };
        }
        const existingNames = new Set(existing.map((t) => t.name.trim().toLowerCase()));
        const uniqueNew = imported.filter(
          (t) => !existingNames.has(t.name.trim().toLowerCase())
        );
        return {
          ...prev,
          teachers: [...existing, ...uniqueNew],
        };
      });

      setShowExcelPanel(false);
      showNotice(`Berhasil mengimpor ${imported.length} data guru dari file Excel.`);
    } catch {
      showNotice('Gagal membaca file Excel. Pastikan format file adalah .xlsx, .xls, atau .csv.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePullFromExisting = () => {
    let addedCount = 0;
    onUpdate((prev) => {
      const current = [...(prev.teachers ?? [])];
      const byName = new Map<string, number>();
      current.forEach((t, idx) => byName.set(t.name.trim().toLowerCase(), idx));

      prev.committee.forEach((c) => {
        const key = c.name.trim().toLowerCase();
        if (!key) return;
        if (!byName.has(key)) {
          byName.set(key, current.length);
          current.push({
            id: generateId('tch'),
            name: c.name.trim(),
            nip: c.nip.trim() || '-',
            ...(c.rankOrPosition.trim() ? { rankOrPosition: c.rankOrPosition.trim() } : {}),
          });
          addedCount += 1;
        }
      });

      prev.supervisors.forEach((s) => {
        const key = s.name.trim().toLowerCase();
        if (!key) return;
        const existingIdx = byName.get(key);
        if (existingIdx === undefined) {
          byName.set(key, current.length);
          current.push({
            id: generateId('tch'),
            name: s.name.trim(),
            nip: s.nip.trim() || '-',
            ...(s.subject?.trim() ? { subject: s.subject.trim() } : {}),
          });
          addedCount += 1;
        } else if (s.subject && !current[existingIdx].subject) {
          current[existingIdx] = { ...current[existingIdx], subject: s.subject };
        }
      });

      return {
        ...prev,
        teachers: sortTeachersBySupervisorCode(current, prev.supervisors),
      };
    });

    if (addedCount > 0) {
      showNotice(`Berhasil menarik ${addedCount} guru dari Data Panitia & Pengawas.`);
    } else {
      showNotice('Semua nama di Data Panitia & Pengawas sudah ada dalam Data Pokok Guru.');
    }
  };

  const handleSortBySupervisorCode = () => {
    onUpdate((prev) => ({
      ...prev,
      teachers: sortTeachersBySupervisorCode(prev.teachers ?? [], prev.supervisors),
    }));
    showNotice('Urutan Data Pokok Guru berhasil diselaraskan dan disimpan sesuai Kode Pengawas.');
  };

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#07225A]">Data Pokok Guru</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Database induk seluruh guru & staf sekolah untuk dipilih langsung ke dalam Data Panitia dan Data Pengawas Ruang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadTeacherExcelTemplate()}
            className="px-3.5 py-2 text-xs font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Unduh Template Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => setShowExcelPanel((v) => !v)}
            className="px-3.5 py-2 text-xs font-semibold text-[#07225A] bg-amber-50 border border-amber-300 rounded-lg hover:bg-amber-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-700" /> Impor Guru Excel (.xlsx)
          </button>
          {(data.committee.length > 0 || data.supervisors.length > 0) && (
            <button
              type="button"
              onClick={handlePullFromExisting}
              className="px-3.5 py-2 text-xs font-medium text-[#0A2E73] bg-blue-50/70 border border-blue-200 rounded-lg hover:bg-blue-100/70 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              title="Salin nama guru dari Data Panitia dan Data Pengawas yang sudah ada"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Tarik dari Panitia/Pengawas
            </button>
          )}
          {data.supervisors.length > 0 && teachers.length > 0 && (
            <button
              type="button"
              onClick={handleSortBySupervisorCode}
              className="px-3.5 py-2 text-xs font-semibold text-[#07225A] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              title="Simpan urutan Data Pokok Guru sesuai urutan Kode Pengawas"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#0C3B8E]" /> Urutkan Sesuai Kode Pengawas
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* Quick Assignment Shortcut Strip */}
      <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-700 space-y-0.5">
          <p className="font-semibold text-[#07225A]">
            Alur Penggunaan: 1. Isi / Impor Data Pokok Guru → 2. Pilih Panitia & Pengawas
          </p>
          <p>
            Saat ini terdaftar <strong className="text-[#07225A]">{teachers.length} guru</strong> ({data.committee.length} terpilih di Panitia, {data.supervisors.length} terpilih di Pengawas).
          </p>
        </div>
        {onNavigate && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('subject-teachers')}
              className="px-3 py-1.5 text-xs font-semibold text-[#07225A] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              Guru Mapel ({data.subjectTeachers?.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => onNavigate('committee')}
              className="px-3 py-1.5 text-xs font-semibold text-[#07225A] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-[#0C3B8E]" /> Pilih Panitia ({data.committee.length})
            </button>
            <button
              type="button"
              onClick={() => onNavigate('supervisors')}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-amber-300" /> Pilih Pengawas ({data.supervisors.length})
            </button>
          </div>
        )}
      </div>

      {/* Excel Import Panel */}
      {showExcelPanel && (
        <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#07225A]">
                Impor Data Pokok Guru dari File Excel (.xlsx / .xls / .csv)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Gunakan kolom <strong>Nama Lengkap & Gelar</strong>, <strong>NIP / NUPTK</strong>, <strong>Jabatan Dinas / Pangkat</strong>, dan <strong>Mata Pelajaran</strong>.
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
              <p className="text-xs font-semibold text-slate-900">Ganti Semua Data Pokok Guru</p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Menghapus daftar guru contoh/lama dan menggantinya sepenuhnya dengan data dari file Excel.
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
              <p className="text-xs font-semibold text-slate-900">Tambahkan ke Daftar yang Ada</p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Menambahkan guru baru dari file Excel tanpa menghapus daftar guru yang sudah tersimpan (nama ganda dilewati).
              </p>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => downloadTeacherExcelTemplate()}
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
                <Upload className="w-3.5 h-3.5 text-amber-300" /> 2. Pilih File Excel Guru
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Add Form */}
      <form onSubmit={handleAdd} className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#07225A]">Tambah Guru ke Data Pokok</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Lengkap & Gelar
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Siti Aminah, S.Pd."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">NIP / NUPTK</label>
            <input
              type="text"
              value={nip}
              onChange={(e) => setNip(e.target.value)}
              placeholder="19850719 201001 2 011"
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Jabatan Dinas / Pangkat
            </label>
            <input
              type="text"
              value={rankOrPosition}
              onChange={(e) => setRankOrPosition(e.target.value)}
              placeholder="Guru Madya / Pembina"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mata Pelajaran
              </label>
              <input
                type="text"
                list="teachers-master-subjects-list"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Bahasa Indonesia"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
              />
              <datalist id="teachers-master-subjects-list">
                {(data.subjects ?? []).map((sub) => (
                  <option key={sub} value={sub} />
                ))}
              </datalist>
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1 whitespace-nowrap h-[38px] cursor-pointer"
            >
              <Plus className="w-4 h-4 text-amber-300" /> Tambah
            </button>
          </div>
        </div>
      </form>

      {/* Teachers Table */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-sm font-semibold text-[#07225A]">
            Daftar Guru ({filteredTeachers.length}
            {filteredTeachers.length !== teachers.length ? ` dari ${teachers.length}` : ''} Orang)
          </span>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIP, jabatan, mapel..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-blue-200 rounded-lg w-full sm:w-64 focus:outline-none focus:border-[#0C3B8E]"
            />
          </div>
        </div>

        {teachers.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">Belum ada data pokok guru.</p>
            <p className="text-xs text-slate-500">
              Unduh template Excel, impor file daftar guru, atau tambahkan guru secara manual di formulir atas.
            </p>
          </div>
        ) : filteredTeachers.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Tidak ada guru yang cocok dengan kata kunci pencarian "{search}".
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F2F7FF] border-b border-blue-100 text-xs font-semibold text-[#0A2E73]">
                  <th className="py-2.5 px-4 w-12 text-center">No</th>
                  <th className="py-2.5 px-4">Nama Lengkap & NIP</th>
                  <th className="py-2.5 px-4">Jabatan Dinas / Pangkat</th>
                  <th className="py-2.5 px-4">Mata Pelajaran</th>
                  <th className="py-2.5 px-4">Status Tugas Ujian</th>
                  <th className="py-2.5 px-4 w-28 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTeachers.map((teacher, index) => {
                  const isEditing = editingId === teacher.id && editDraft;
                  const key = teacher.name.trim().toLowerCase();
                  const committeeRole = committeeByName.get(key);
                  const supervisorCode = supervisorByName.get(key);

                  return (
                    <tr key={teacher.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 text-center font-mono-nums text-xs text-slate-500">
                        {index + 1}
                      </td>
                      <td className="py-3 px-4 min-w-[210px]">
                        {isEditing ? (
                          <div className="space-y-1.5">
                            <input
                              type="text"
                              value={editDraft.name}
                              onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                              className="w-full px-2 py-1 text-sm border border-slate-300 rounded"
                            />
                            <input
                              type="text"
                              value={editDraft.nip}
                              onChange={(e) => setEditDraft({ ...editDraft, nip: e.target.value })}
                              className="w-full px-2 py-1 text-xs font-mono-nums border border-slate-300 rounded"
                            />
                          </div>
                        ) : (
                          <div>
                            <p className="font-medium text-slate-900">{teacher.name}</p>
                            <p className="text-xs font-mono-nums text-slate-500">
                              NIP. {teacher.nip || '-'}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 min-w-[170px]">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.rankOrPosition ?? ''}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, rankOrPosition: e.target.value })
                            }
                            placeholder="Jabatan dinas..."
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                        ) : (
                          <span className="text-xs text-slate-700">
                            {teacher.rankOrPosition || '-'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 min-w-[140px]">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.subject ?? ''}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, subject: e.target.value })
                            }
                            placeholder="Mata pelajaran..."
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                        ) : (
                          <span className="text-xs text-slate-700">{teacher.subject || '-'}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 min-w-[170px]">
                        <div className="flex flex-wrap gap-1.5">
                          {committeeRole && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-[#07225A] border border-blue-200">
                              Panitia · {committeeRole}
                            </span>
                          )}
                          {supervisorCode && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200">
                              Pengawas · Kode {supervisorCode}
                            </span>
                          )}
                          {!committeeRole && !supervisorCode && (
                            <span className="text-[11px] text-slate-400">Belum ditugaskan</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                              title="Simpan"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setEditDraft(null);
                              }}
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
                              onClick={() => startEdit(teacher)}
                              className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-blue-50 rounded cursor-pointer"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(teacher.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                              title="Hapus"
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
