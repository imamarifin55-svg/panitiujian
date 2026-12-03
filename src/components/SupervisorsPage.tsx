import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  FileSpreadsheet,
  UserCheck,
  Search,
  ChevronDown,
  ChevronUp,
  ArrowRight,
} from 'lucide-react';
import { ExamAppData, NavSection, Supervisor } from '../types/exam';
import {
  generateId,
  parseDelimitedSupervisors,
  sortSupervisorsByCode,
  sortTeachersBySupervisorCode,
} from '../utils/formatters';

interface SupervisorsPageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
  onNavigate?: (section: NavSection) => void;
}

export const SupervisorsPage: React.FC<SupervisorsPageProps> = ({ data, onUpdate, onNavigate }) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [subject, setSubject] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Supervisor | null>(null);

  // Master teacher picker state
  const [showPicker, setShowPicker] = useState(true);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);
  const [pickerNotice, setPickerNotice] = useState<string | null>(null);

  const teachers = data.teachers ?? [];
  const sortedSupervisors = useMemo(
    () => sortSupervisorsByCode(data.supervisors),
    [data.supervisors]
  );
  const nextCode = String(data.supervisors.length + 1).padStart(2, '0');

  const existingSupervisorCodeByName = useMemo(() => {
    const map = new Map<string, string>();
    data.supervisors.forEach((s) => {
      const k = s.name.trim().toLowerCase();
      if (k) map.set(k, s.code);
    });
    return map;
  }, [data.supervisors]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.nip.toLowerCase().includes(q) ||
        (t.rankOrPosition ?? '').toLowerCase().includes(q) ||
        (t.subject ?? '').toLowerCase().includes(q)
    );
  }, [teachers, teacherSearch]);

  const availableToPick = useMemo(
    () =>
      filteredTeachers.filter(
        (t) => !existingSupervisorCodeByName.has(t.name.trim().toLowerCase())
      ),
    [filteredTeachers, existingSupervisorCodeByName]
  );

  const handleToggleTeacher = (id: string) => {
    setSelectedTeacherIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllAvailable = () => {
    const availIds = availableToPick.map((t) => t.id);
    if (availIds.length === 0) return;
    const allSelected = availIds.every((id) => selectedTeacherIds.includes(id));
    if (allSelected) {
      setSelectedTeacherIds((prev) => prev.filter((id) => !availIds.includes(id)));
    } else {
      setSelectedTeacherIds((prev) => Array.from(new Set([...prev, ...availIds])));
    }
  };

  const handleAddSelectedTeachers = () => {
    if (selectedTeacherIds.length === 0) return;
    const picked = teachers.filter((t) => selectedTeacherIds.includes(t.id));
    if (picked.length === 0) return;

    let addedCount = 0;
    onUpdate((prev) => {
      const existingNames = new Set(prev.supervisors.map((s) => s.name.trim().toLowerCase()));
      let seq = prev.supervisors.length;
      const added: Supervisor[] = [];

      picked.forEach((t) => {
        if (existingNames.has(t.name.trim().toLowerCase())) return;
        existingNames.add(t.name.trim().toLowerCase());
        seq += 1;
        added.push({
          id: generateId('sup'),
          code: String(seq).padStart(2, '0'),
          name: t.name.trim(),
          nip: t.nip.trim() || '-',
          ...(t.subject && t.subject !== '-' ? { subject: t.subject.trim() } : {}),
        });
      });

      addedCount = added.length;
      if (added.length === 0) return prev;
      const nextSupervisors = sortSupervisorsByCode([...prev.supervisors, ...added]);
      return {
        ...prev,
        supervisors: nextSupervisors,
        teachers: sortTeachersBySupervisorCode(prev.teachers ?? [], nextSupervisors),
      };
    });

    setSelectedTeacherIds([]);
    if (addedCount > 0) {
      setPickerNotice(`Berhasil menambahkan ${addedCount} guru sebagai Pengawas Ruang.`);
    } else {
      setPickerNotice('Guru yang dipilih sudah terdaftar sebagai Pengawas Ruang.');
    }
    window.setTimeout(() => setPickerNotice(null), 4000);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: Supervisor = {
      id: generateId('sup'),
      code: code.trim() || nextCode,
      name: name.trim(),
      nip: nip.trim() || '-',
      ...(subject.trim() ? { subject: subject.trim() } : {}),
    };
    onUpdate((prev) => {
      const nextSupervisors = sortSupervisorsByCode([...prev.supervisors, item]);
      return {
        ...prev,
        supervisors: nextSupervisors,
        teachers: sortTeachersBySupervisorCode(prev.teachers ?? [], nextSupervisors),
      };
    });
    setCode('');
    setName('');
    setNip('');
    setSubject('');
  };

  const handleBulkImport = () => {
    const parsed = parseDelimitedSupervisors(bulkText);
    if (parsed.length === 0) return;
    const startIdx = data.supervisors.length;
    const added: Supervisor[] = parsed.map((p, i) => ({
      id: generateId('sup'),
      name: p.name,
      nip: p.nip,
      code: p.code || String(startIdx + i + 1).padStart(2, '0'),
    }));
    onUpdate((prev) => {
      const nextSupervisors = sortSupervisorsByCode([...prev.supervisors, ...added]);
      return {
        ...prev,
        supervisors: nextSupervisors,
        teachers: sortTeachersBySupervisorCode(prev.teachers ?? [], nextSupervisors),
      };
    });
    setBulkText('');
    setShowBulk(false);
  };

  const handleSaveEdit = () => {
    if (!editDraft) return;
    onUpdate((prev) => {
      const nextSupervisors = sortSupervisorsByCode(
        prev.supervisors.map((s) => (s.id === editDraft.id ? editDraft : s))
      );
      return {
        ...prev,
        supervisors: nextSupervisors,
        teachers: sortTeachersBySupervisorCode(prev.teachers ?? [], nextSupervisors),
      };
    });
    setEditingId(null);
    setEditDraft(null);
  };

  const handleAutoRecode = () => {
    onUpdate((prev) => {
      const nextSupervisors = sortSupervisorsByCode(prev.supervisors).map((s, idx) => ({
        ...s,
        code: String(idx + 1).padStart(2, '0'),
      }));
      return {
        ...prev,
        supervisors: nextSupervisors,
        teachers: sortTeachersBySupervisorCode(prev.teachers ?? [], nextSupervisors),
      };
    });
  };

  const handleDelete = (id: string) => {
    onUpdate((prev) => {
      const nextAssignments = { ...prev.supervisorAssignments };
      Object.keys(nextAssignments).forEach((k) => {
        if (nextAssignments[k] === id) delete nextAssignments[k];
      });
      return {
        ...prev,
        supervisors: prev.supervisors.filter((s) => s.id !== id),
        supervisorAssignments: nextAssignments,
      };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#07225A]">Data Pengawas Ruang</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Pilih guru dari Data Pokok Guru atau tambahkan manual beserta kode pengawas untuk Jadwal & Daftar Hadir Pengawas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('teachers')}
              className="px-3 py-2 text-xs font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              Data Pokok Guru ({teachers.length}) <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
            </button>
          )}
          <button
            type="button"
            onClick={handleAutoRecode}
            className="px-3 py-2 text-xs font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 whitespace-nowrap cursor-pointer"
            title="Menomori ulang kode seluruh pengawas menjadi 01, 02, 03..."
          >
            Penomoran Ulang Kode (01, 02...)
          </button>
          <button
            type="button"
            onClick={() => setShowBulk((v) => !v)}
            className="px-3 py-2 text-xs font-semibold text-[#0A2E73] bg-amber-50 border border-amber-300 rounded-lg hover:bg-amber-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-700" /> Impor Massal (CSV)
          </button>
        </div>
      </div>

      {/* Picker from Data Pokok Guru */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setShowPicker((v) => !v)}
          className="w-full px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100 flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-4 h-4 text-[#0C3B8E] shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-[#07225A]">
                Pilih Pengawas dari Data Pokok Guru ({teachers.length} Guru Tersedia)
              </h2>
              <p className="text-xs text-slate-600">
                Centang guru yang bertugas mengawas ujian, lalu klik "+ Tambah Pengawas Terpilih". Kode pengawas otomatis diberikan berurutan.
              </p>
            </div>
          </div>
          {showPicker ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {showPicker && (
          <div className="p-5 space-y-4">
            {pickerNotice && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                {pickerNotice}
              </div>
            )}

            {teachers.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <span className="text-slate-600">
                  Data Pokok Guru masih kosong. Impor Excel atau isi daftar guru terlebih dahulu di menu Data Pokok Guru.
                </span>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('teachers')}
                    className="px-3 py-1.5 font-semibold text-white bg-[#07225A] rounded-lg hover:bg-[#0C3B8E] shrink-0 cursor-pointer"
                  >
                    Buka Menu Data Guru
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={teacherSearch}
                      onChange={(e) => setTeacherSearch(e.target.value)}
                      placeholder="Cari nama guru, NIP, mapel..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-blue-200 rounded-lg focus:outline-none focus:border-[#0C3B8E]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={availableToPick.length === 0}
                      onClick={handleToggleSelectAllAvailable}
                      className="px-3 py-1.5 text-xs font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-45 cursor-pointer"
                    >
                      Pilih Semua Belum Pengawas ({availableToPick.length})
                    </button>
                    <button
                      type="button"
                      disabled={selectedTeacherIds.length === 0}
                      onClick={handleAddSelectedTeachers}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-xs disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      + Tambah Pengawas Terpilih ({selectedTeacherIds.length})
                    </button>
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                  {filteredTeachers.length === 0 ? (
                    <p className="p-4 text-center text-xs text-slate-500">
                      Tidak ada guru yang cocok dengan pencarian.
                    </p>
                  ) : (
                    filteredTeachers.map((teacher) => {
                      const supCode = existingSupervisorCodeByName.get(
                        teacher.name.trim().toLowerCase()
                      );
                      const alreadySupervisor = Boolean(supCode);
                      const checked = selectedTeacherIds.includes(teacher.id);

                      return (
                        <label
                          key={teacher.id}
                          className={`px-3.5 py-2.5 flex items-center gap-3 text-xs cursor-pointer ${
                            alreadySupervisor ? 'bg-slate-50/70' : 'hover:bg-blue-50/40'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={alreadySupervisor}
                            checked={checked}
                            onChange={() => handleToggleTeacher(teacher.id)}
                            className="w-4 h-4 accent-[#07225A] rounded cursor-pointer disabled:opacity-40"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-slate-900 truncate">
                                {teacher.name}
                              </span>
                              {supCode && (
                                <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200 rounded">
                                  Sudah Pengawas · Kode {supCode}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 truncate">
                              NIP. {teacher.nip || '-'}
                              {teacher.subject && teacher.subject !== '-'
                                ? ` · Mapel: ${teacher.subject}`
                                : ''}
                              {teacher.rankOrPosition ? ` · ${teacher.rankOrPosition}` : ''}
                            </p>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {showBulk && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Impor Pengawas dari Excel / CSV</h2>
            <button type="button" onClick={() => setShowBulk(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600">
            Tempel (paste) baris data dari Excel atau ketik dengan pemisah koma/titik koma/tab:
            <span className="font-mono-nums text-slate-800 ml-1">Nama Guru, NIP, Kode</span>
          </p>
          <textarea
            rows={5}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={`Contoh:\nDrs. Hendra Kusuma\t19780101 200501 1 002\t07\nAni Suryani, S.Pd.\t19890312 201502 2 001\t08`}
            className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBulk(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleBulkImport}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm cursor-pointer"
            >
              Proses & Tambahkan
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleAdd} className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-5">
        <h2 className="text-sm font-semibold text-[#07225A] mb-3">Tambah Pengawas Manual</h2>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Kode</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={nextCode}
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Guru & Gelar</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Budi Santoso, S.Pd."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">NIP / NUPTK</label>
            <input
              type="text"
              value={nip}
              onChange={(e) => setNip(e.target.value)}
              placeholder="19820312 200902 1 003"
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div className="sm:col-span-3 flex gap-2">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">Mata Pelajaran</label>
              <input
                type="text"
                list="supervisors-master-subjects-list"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Opsional"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
              />
              <datalist id="supervisors-master-subjects-list">
                {(data.subjects ?? []).map((sub) => (
                  <option key={sub} value={sub} />
                ))}
              </datalist>
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1 whitespace-nowrap self-end h-[38px] cursor-pointer"
            >
              <Plus className="w-4 h-4 text-amber-300" /> Tambah
            </button>
          </div>
        </div>
      </form>

      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <span className="text-sm font-semibold text-[#07225A]">
            Daftar Pengawas ({sortedSupervisors.length} Guru)
          </span>
          <span className="text-[11px] text-slate-600">
            Klik angka kode atau ikon pensil untuk mengubah kode DUK — daftar otomatis tersusun urut setelah disimpan.
          </span>
        </div>
        {sortedSupervisors.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada data pengawas. Pilih guru dari Data Pokok Guru atau tambahkan pengawas di atas.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F2F7FF] border-b border-blue-100 text-xs font-semibold text-[#0A2E73]">
                  <th className="py-2.5 px-4 w-24">Kode</th>
                  <th className="py-2.5 px-4">Nama Lengkap</th>
                  <th className="py-2.5 px-4">NIP / NUPTK</th>
                  <th className="py-2.5 px-4">Mata Pelajaran</th>
                  <th className="py-2.5 px-4 w-28 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedSupervisors.map((sup) => {
                  const isEditing = editingId === sup.id && editDraft;
                  const handleEditKeyDown = (e: React.KeyboardEvent) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveEdit();
                    } else if (e.key === 'Escape') {
                      setEditingId(null);
                      setEditDraft(null);
                    }
                  };
                  return (
                    <tr key={sup.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 font-mono-nums font-semibold text-blue-900">
                        {isEditing ? (
                          <input
                            type="text"
                            autoFocus
                            value={editDraft.code}
                            onChange={(e) => setEditDraft({ ...editDraft, code: e.target.value })}
                            onKeyDown={handleEditKeyDown}
                            className="w-16 px-2 py-1 text-xs border border-blue-400 rounded bg-white focus:outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(sup.id);
                              setEditDraft({ ...sup });
                            }}
                            className="px-2 py-0.5 rounded bg-blue-50 hover:bg-blue-100 border border-blue-200/70 font-mono-nums font-bold text-blue-900 cursor-pointer"
                            title="Klik untuk ubah kode pengawas"
                          >
                            {sup.code}
                          </button>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.name}
                            onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                            onKeyDown={handleEditKeyDown}
                            className="w-full px-2 py-1 text-sm border border-slate-300 rounded"
                          />
                        ) : (
                          sup.name
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono-nums text-xs text-slate-600">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.nip}
                            onChange={(e) => setEditDraft({ ...editDraft, nip: e.target.value })}
                            onKeyDown={handleEditKeyDown}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                        ) : (
                          sup.nip
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.subject ?? ''}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, subject: e.target.value })
                            }
                            onKeyDown={handleEditKeyDown}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                        ) : (
                          sup.subject || '-'
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={handleSaveEdit}
                              className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                              title="Simpan & Urutkan"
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
                              onClick={() => {
                                setEditingId(sup.id);
                                setEditDraft({ ...sup });
                              }}
                              className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-blue-50 rounded cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(sup.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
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
