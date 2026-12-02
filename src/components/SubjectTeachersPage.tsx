import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  Search,
  BookOpen,
  FileSpreadsheet,
  BookUser,
} from 'lucide-react';
import { ExamAppData, NavSection, SubjectTeacherAssignment } from '../types/exam';
import { generateId, sortSchedules } from '../utils/formatters';

interface SubjectTeachersPageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
  onNavigate?: (section: NavSection) => void;
}

export const SubjectTeachersPage: React.FC<SubjectTeachersPageProps> = ({
  data,
  onUpdate,
  onNavigate,
}) => {
  const assignments = data.subjectTeachers ?? [];
  const teachers = data.teachers ?? [];
  const rombels = data.rombels ?? [];

  const scheduleSubjects = useMemo(() => {
    const set = new Set<string>();
    (data.subjects ?? []).forEach((subj) => {
      if (subj?.trim()) set.add(subj.trim());
    });
    sortSchedules(data.schedules).forEach((s) => {
      if (s.subject?.trim()) set.add(s.subject.trim());
    });
    return Array.from(set);
  }, [data.subjects, data.schedules]);

  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [teacherName, setTeacherName] = useState<string>('');
  const [teacherNip, setTeacherNip] = useState<string>('');
  const [subjectMode, setSubjectMode] = useState<'select' | 'custom'>(
    scheduleSubjects.length > 0 ? 'select' : 'custom'
  );
  const [subjectValue, setSubjectValue] = useState<string>(scheduleSubjects[0] ?? '');
  const [customSubject, setCustomSubject] = useState<string>('');
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);

  const [search, setSearch] = useState('');
  const [filterSubject, setFilterSubject] = useState<string>('ALL');
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<SubjectTeacherAssignment | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4500);
  };

  const handlePickTeacher = (teacherId: string) => {
    setSelectedTeacherId(teacherId);
    if (!teacherId) return;
    const found = teachers.find((t) => t.id === teacherId);
    if (!found) return;
    setTeacherName(found.name);
    setTeacherNip(found.nip || '-');
    if (found.subject && found.subject !== '-') {
      const matchedScheduleSubj = scheduleSubjects.find(
        (s) => s.toLowerCase() === found.subject?.trim().toLowerCase()
      );
      if (matchedScheduleSubj) {
        setSubjectMode('select');
        setSubjectValue(matchedScheduleSubj);
      }
    }
  };

  const toggleClass = (rombel: string) => {
    setSelectedClasses((prev) =>
      prev.includes(rombel) ? prev.filter((c) => c !== rombel) : [...prev, rombel]
    );
  };

  const applyQuickClassPreset = (mode: 'all' | '7' | '8' | '9' | 'clear') => {
    if (mode === 'clear') {
      setSelectedClasses([]);
      return;
    }
    if (mode === 'all') {
      setSelectedClasses([...rombels]);
      return;
    }
    setSelectedClasses(rombels.filter((r) => r.trim().startsWith(mode)));
  };

  const activeSubject =
    subjectMode === 'select' && scheduleSubjects.length > 0
      ? subjectValue.trim()
      : customSubject.trim();

  // Map existing assignments for quick conflict hint in form
  const classOwnerForActiveSubject = useMemo(() => {
    const map = new Map<string, string>();
    if (!activeSubject) return map;
    const targetLower = activeSubject.toLowerCase();
    assignments.forEach((a) => {
      if (a.subject.trim().toLowerCase() === targetLower) {
        a.classes.forEach((cls) => {
          map.set(cls, a.teacherName);
        });
      }
    });
    return map;
  }, [assignments, activeSubject]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = teacherName.trim();
    const cleanSubject = activeSubject;
    if (!cleanName || !cleanSubject) return;

    const orderedClasses = rombels.filter((r) => selectedClasses.includes(r));
    const finalClasses =
      orderedClasses.length > 0 ? orderedClasses : [...selectedClasses];

    if (finalClasses.length === 0) {
      showNotice('Pilih minimal 1 kelas / rombel yang diampu oleh guru tersebut.');
      return;
    }

    const item: SubjectTeacherAssignment = {
      id: generateId('subt'),
      ...(selectedTeacherId ? { teacherId: selectedTeacherId } : {}),
      teacherName: cleanName.slice(0, 150),
      teacherNip: (teacherNip.trim() || '-').slice(0, 60),
      subject: cleanSubject.slice(0, 150),
      classes: finalClasses,
    };

    onUpdate((prev) => ({
      ...prev,
      subjectTeachers: [...(prev.subjectTeachers ?? []), item],
    }));

    setSelectedTeacherId('');
    setTeacherName('');
    setTeacherNip('');
    setCustomSubject('');
    setSelectedClasses([]);
    showNotice(
      `Berhasil menyimpan ${cleanName} sebagai pengampu ${cleanSubject} (${finalClasses.join(', ')}).`
    );
  };

  const handleDelete = (id: string) => {
    onUpdate((prev) => ({
      ...prev,
      subjectTeachers: (prev.subjectTeachers ?? []).filter((a) => a.id !== id),
    }));
  };

  const startEdit = (item: SubjectTeacherAssignment) => {
    setEditingId(item.id);
    setEditDraft({ ...item, classes: [...item.classes] });
  };

  const toggleEditClass = (rombel: string) => {
    if (!editDraft) return;
    const exists = editDraft.classes.includes(rombel);
    const nextRaw = exists
      ? editDraft.classes.filter((c) => c !== rombel)
      : [...editDraft.classes, rombel];
    const ordered = rombels.filter((r) => nextRaw.includes(r));
    setEditDraft({
      ...editDraft,
      classes: ordered.length > 0 ? ordered : nextRaw,
    });
  };

  const saveEdit = () => {
    if (!editDraft || !editDraft.teacherName.trim() || !editDraft.subject.trim()) return;
    const cleaned: SubjectTeacherAssignment = {
      ...editDraft,
      teacherName: editDraft.teacherName.trim().slice(0, 150),
      teacherNip: (editDraft.teacherNip.trim() || '-').slice(0, 60),
      subject: editDraft.subject.trim().slice(0, 150),
      classes: editDraft.classes,
    };
    onUpdate((prev) => ({
      ...prev,
      subjectTeachers: (prev.subjectTeachers ?? []).map((a) =>
        a.id === cleaned.id ? cleaned : a
      ),
    }));
    setEditingId(null);
    setEditDraft(null);
  };

  const allAssignedSubjects = useMemo(() => {
    const set = new Set<string>();
    assignments.forEach((a) => {
      if (a.subject) set.add(a.subject);
    });
    return Array.from(set);
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assignments.filter((a) => {
      if (filterSubject !== 'ALL' && a.subject !== filterSubject) return false;
      if (!q) return true;
      return (
        a.teacherName.toLowerCase().includes(q) ||
        a.teacherNip.toLowerCase().includes(q) ||
        a.subject.toLowerCase().includes(q) ||
        a.classes.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [assignments, filterSubject, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#07225A]">
            Guru Mata Pelajaran (Pengampu Kelas)
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Atur pembagian guru pengampu untuk setiap mata pelajaran dan kelas. Nama dan NIP guru akan terisi otomatis di dokumen <strong>Daftar Nilai Siswa</strong>.
          </p>
        </div>

        {onNavigate && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('teachers')}
              className="px-3.5 py-2 text-xs font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <BookUser className="w-3.5 h-3.5" /> Data Pokok Guru ({teachers.length})
            </button>
            <button
              type="button"
              onClick={() => onNavigate('doc-daftar-nilai')}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-amber-300" /> Buka Daftar Nilai Siswa
            </button>
          </div>
        )}
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* Add Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-5 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <BookOpen className="w-4 h-4 text-[#0C3B8E]" />
          <h2 className="text-sm font-semibold text-[#07225A]">
            Tambah Pembagian Guru Mata Pelajaran
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Ambil dari Data Pokok Guru
            </label>
            <select
              value={selectedTeacherId}
              onChange={(e) => handlePickTeacher(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-blue-200 bg-blue-50/40 rounded-lg focus:outline-none focus:border-blue-800"
            >
              <option value="">-- Pilih Guru (atau ketik manual) --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.subject && t.subject !== '-' ? ` (${t.subject})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Guru <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder="Contoh: Siti Aminah, S.Pd."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">NIP Guru</label>
            <input
              type="text"
              value={teacherNip}
              onChange={(e) => setTeacherNip(e.target.value)}
              placeholder="19850719 201001 2 011"
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Mata Pelajaran Diampu <span className="text-rose-600">*</span>
              </label>
              {scheduleSubjects.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSubjectMode((m) => (m === 'select' ? 'custom' : 'select'))
                  }
                  className="text-[11px] font-medium text-[#0C3B8E] hover:underline cursor-pointer"
                >
                  {subjectMode === 'select' ? 'Ketik Manual' : 'Pilih dari Daftar Mapel'}
                </button>
              )}
            </div>
            {subjectMode === 'select' && scheduleSubjects.length > 0 ? (
              <select
                value={subjectValue}
                onChange={(e) => setSubjectValue(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-800"
              >
                {scheduleSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                placeholder="Nama mata pelajaran..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
              />
            )}
          </div>
        </div>

        {/* Classes / Rombels Selector */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-slate-700">
              Kelas / Rombel yang Diampu ({selectedClasses.length} terpilih)
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyQuickClassPreset('all')}
                className="px-2.5 py-1 text-[11px] font-medium text-[#0A2E73] bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer"
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => applyQuickClassPreset('7')}
                className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200 cursor-pointer"
              >
                Kelas 7
              </button>
              <button
                type="button"
                onClick={() => applyQuickClassPreset('8')}
                className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200 cursor-pointer"
              >
                Kelas 8
              </button>
              <button
                type="button"
                onClick={() => applyQuickClassPreset('9')}
                className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200 cursor-pointer"
              >
                Kelas 9
              </button>
              <button
                type="button"
                onClick={() => applyQuickClassPreset('clear')}
                className="px-2.5 py-1 text-[11px] font-medium text-slate-500 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Kosongkan
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {rombels.map((rb) => {
              const checked = selectedClasses.includes(rb);
              const existingOwner = classOwnerForActiveSubject.get(rb);
              return (
                <button
                  key={rb}
                  type="button"
                  onClick={() => toggleClass(rb)}
                  title={
                    existingOwner
                      ? `Sudah diampu oleh ${existingOwner}`
                      : `Pilih Kelas ${rb}`
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    checked
                      ? 'bg-[#07225A] text-white border-[#07225A] shadow-xs'
                      : existingOwner
                      ? 'bg-amber-50/70 text-amber-900 border-amber-200 hover:bg-amber-100/70'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span>Kelas {rb}</span>
                  {existingOwner && !checked && (
                    <span className="text-[10px] text-amber-700">•</span>
                  )}
                </button>
              );
            })}
          </div>
          {Array.from(classOwnerForActiveSubject.keys()).length > 0 && (
            <p className="text-[11px] text-slate-500">
              Catatan: Kelas bertanda titik kuning (•) sudah memiliki guru pengampu untuk mapel{' '}
              <strong>{activeSubject}</strong>.
            </p>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-300" /> Simpan Guru Mata Pelajaran
          </button>
        </div>
      </form>

      {/* Table */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-sm font-semibold text-[#07225A]">
            Daftar Guru Pengampu Mapel ({filteredAssignments.length}
            {filteredAssignments.length !== assignments.length
              ? ` dari ${assignments.length}`
              : ''}{' '}
            Penugasan)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-blue-200 rounded-lg bg-white"
            >
              <option value="ALL">Semua Mapel ({allAssignedSubjects.length})</option>
              {allAssignedSubjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama guru, mapel, kelas..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-blue-200 rounded-lg w-full sm:w-56 focus:outline-none focus:border-[#0C3B8E]"
              />
            </div>
          </div>
        </div>

        {assignments.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">
              Belum ada pembagian guru mata pelajaran.
            </p>
            <p className="text-xs text-slate-500">
              Tambahkan guru pengampu, mata pelajaran, dan kelasnya melalui formulir di atas agar Daftar Nilai Siswa terisi otomatis.
            </p>
          </div>
        ) : filteredAssignments.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Tidak ada data yang cocok dengan filter atau pencarian saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F2F7FF] border-b border-blue-100 text-xs font-semibold text-[#0A2E73]">
                  <th className="py-2.5 px-4 w-12 text-center">No</th>
                  <th className="py-2.5 px-4">Nama Guru & NIP</th>
                  <th className="py-2.5 px-4">Mata Pelajaran Diampu</th>
                  <th className="py-2.5 px-4">Kelas / Rombel</th>
                  <th className="py-2.5 px-4 w-28 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAssignments.map((item, idx) => {
                  const isEditing = editingId === item.id && editDraft;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 text-center font-mono-nums text-xs text-slate-500 align-top">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 min-w-[210px] align-top">
                        {isEditing ? (
                          <div className="space-y-1.5">
                            <input
                              type="text"
                              value={editDraft.teacherName}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, teacherName: e.target.value })
                              }
                              className="w-full px-2 py-1 text-sm border border-slate-300 rounded"
                            />
                            <input
                              type="text"
                              value={editDraft.teacherNip}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, teacherNip: e.target.value })
                              }
                              placeholder="NIP..."
                              className="w-full px-2 py-1 text-xs font-mono-nums border border-slate-300 rounded"
                            />
                          </div>
                        ) : (
                          <div>
                            <p className="font-medium text-slate-900">{item.teacherName}</p>
                            <p className="text-xs font-mono-nums text-slate-500">
                              NIP. {item.teacherNip || '-'}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 min-w-[190px] align-top">
                        {isEditing ? (
                          <div className="space-y-1.5">
                            <input
                              type="text"
                              list="schedule-subject-options"
                              value={editDraft.subject}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, subject: e.target.value })
                              }
                              className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                            />
                            <datalist id="schedule-subject-options">
                              {scheduleSubjects.map((sub) => (
                                <option key={sub} value={sub} />
                              ))}
                            </datalist>
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-[#07225A] border border-blue-200">
                            {item.subject}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 min-w-[240px] align-top">
                        {isEditing ? (
                          <div className="flex flex-wrap gap-1.5">
                            {rombels.map((rb) => {
                              const active = editDraft.classes.includes(rb);
                              return (
                                <button
                                  key={rb}
                                  type="button"
                                  onClick={() => toggleEditClass(rb)}
                                  className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                                    active
                                      ? 'bg-[#07225A] text-white border-[#07225A]'
                                      : 'bg-white text-slate-600 border-slate-300'
                                  }`}
                                >
                                  {rb}
                                </button>
                              );
                            })}
                          </div>
                        ) : item.classes.length === 0 ? (
                          <span className="text-xs text-slate-400 italic">Semua kelas</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {item.classes.map((cls) => (
                              <span
                                key={cls}
                                className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-800 border border-slate-200"
                              >
                                {cls}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap align-top">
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
                              onClick={() => startEdit(item)}
                              className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-blue-50 rounded cursor-pointer"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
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
