import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  BookOpen,
  CalendarClock,
  RefreshCw,
} from 'lucide-react';
import { ExamAppData, ExamScheduleItem } from '../types/exam';
import { formatDateIndo, generateId, sortSchedules } from '../utils/formatters';

interface SchedulePageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
}

export const SchedulePage: React.FC<SchedulePageProps> = ({ data, onUpdate }) => {
  const masterSubjects = data.subjects ?? [];
  const sorted = sortSchedules(data.schedules);

  // Master subject input state (independent from exam schedule)
  const [newMasterSubject, setNewMasterSubject] = useState('');
  const [editingSubjectIdx, setEditingSubjectIdx] = useState<number | null>(null);
  const [editingSubjectValue, setEditingSubjectValue] = useState('');
  const [subjectNotice, setSubjectNotice] = useState<string | null>(null);

  // Exam schedule session state
  const [date, setDate] = useState(data.exam.startDate || '2026-12-07');
  const [session, setSession] = useState(1);
  const [startTime, setStartTime] = useState('07:30');
  const [endTime, setEndTime] = useState('09:00');
  const [subjectMode, setSubjectMode] = useState<'select' | 'custom'>(
    masterSubjects.length > 0 ? 'select' : 'custom'
  );
  const [selectedMasterSubject, setSelectedMasterSubject] = useState<string>(
    masterSubjects[0] ?? ''
  );
  const [customSubject, setCustomSubject] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<ExamScheduleItem | null>(null);

  const showSubjectNotice = (msg: string) => {
    setSubjectNotice(msg);
    window.setTimeout(() => setSubjectNotice(null), 4000);
  };

  const scheduledSubjectsLower = useMemo(() => {
    const set = new Set<string>();
    data.schedules.forEach((s) => {
      if (s.subject?.trim()) set.add(s.subject.trim().toLowerCase());
    });
    return set;
  }, [data.schedules]);

  const unimportedScheduleSubjects = useMemo(() => {
    const existingLower = new Set(masterSubjects.map((s) => s.trim().toLowerCase()));
    const missing: string[] = [];
    sorted.forEach((s) => {
      const clean = s.subject.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!existingLower.has(key)) {
        existingLower.add(key);
        missing.push(clean);
      }
    });
    return missing;
  }, [masterSubjects, sorted]);

  const handleAddMasterSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMasterSubject.trim().slice(0, 150);
    if (!clean) return;

    if (masterSubjects.length >= 60) {
      showSubjectNotice('Maksimal 60 mata pelajaran dapat disimpan dalam daftar.');
      return;
    }

    const exists = masterSubjects.some(
      (s) => s.trim().toLowerCase() === clean.toLowerCase()
    );
    if (exists) {
      showSubjectNotice(`Mata pelajaran "${clean}" sudah ada di daftar.`);
      return;
    }

    onUpdate((prev) => ({
      ...prev,
      subjects: [...(prev.subjects ?? []), clean],
    }));

    if (masterSubjects.length === 0) {
      setSelectedMasterSubject(clean);
      setSubjectMode('select');
    }

    setNewMasterSubject('');
    showSubjectNotice(
      `Mata pelajaran "${clean}" ditambahkan ke daftar (tidak menambah sesi jadwal ujian).`
    );
  };

  const handlePullFromSchedules = () => {
    if (unimportedScheduleSubjects.length === 0) return;
    onUpdate((prev) => {
      const current = prev.subjects ?? [];
      const existingLower = new Set(current.map((s) => s.trim().toLowerCase()));
      const additions: string[] = [];
      sortSchedules(prev.schedules).forEach((s) => {
        const clean = s.subject.trim();
        if (!clean) return;
        const key = clean.toLowerCase();
        if (!existingLower.has(key) && current.length + additions.length < 60) {
          existingLower.add(key);
          additions.push(clean);
        }
      });
      return {
        ...prev,
        subjects: [...current, ...additions],
      };
    });
    showSubjectNotice(
      `Berhasil menyalin ${unimportedScheduleSubjects.length} mata pelajaran dari jadwal ujian.`
    );
  };

  const handleSaveMasterSubjectEdit = (idx: number) => {
    const clean = editingSubjectValue.trim().slice(0, 150);
    if (!clean) return;
    const duplicate = masterSubjects.some(
      (s, i) => i !== idx && s.trim().toLowerCase() === clean.toLowerCase()
    );
    if (duplicate) {
      showSubjectNotice(`Mata pelajaran "${clean}" sudah ada di daftar.`);
      return;
    }
    onUpdate((prev) => ({
      ...prev,
      subjects: (prev.subjects ?? []).map((s, i) => (i === idx ? clean : s)),
    }));
    setEditingSubjectIdx(null);
    setEditingSubjectValue('');
  };

  const handleDeleteMasterSubject = (idx: number) => {
    const target = masterSubjects[idx];
    onUpdate((prev) => ({
      ...prev,
      subjects: (prev.subjects ?? []).filter((_, i) => i !== idx),
    }));
    if (editingSubjectIdx === idx) {
      setEditingSubjectIdx(null);
      setEditingSubjectValue('');
    }
    if (selectedMasterSubject === target) {
      const remaining = masterSubjects.filter((_, i) => i !== idx);
      setSelectedMasterSubject(remaining[0] ?? '');
    }
  };

  const effectiveSelectedMaster = masterSubjects.includes(selectedMasterSubject)
    ? selectedMasterSubject
    : masterSubjects[0] ?? '';

  const activeScheduleSubject =
    subjectMode === 'select' && masterSubjects.length > 0
      ? effectiveSelectedMaster.trim()
      : customSubject.trim();

  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScheduleSubject || !date) return;
    const item: ExamScheduleItem = {
      id: generateId('sch'),
      date,
      session: Number(session) || 1,
      startTime,
      endTime,
      subject: activeScheduleSubject,
      gradeScope: '',
    };
    onUpdate((prev) => ({
      ...prev,
      schedules: sortSchedules([...prev.schedules, item]),
    }));
    setCustomSubject('');
  };

  const handleDeleteSchedule = (id: string) => {
    onUpdate((prev) => {
      const nextAssignments = { ...prev.supervisorAssignments };
      Object.keys(nextAssignments).forEach((k) => {
        if (k.startsWith(`${id}__`)) delete nextAssignments[k];
      });
      return {
        ...prev,
        schedules: prev.schedules.filter((s) => s.id !== id),
        supervisorAssignments: nextAssignments,
      };
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#07225A]">
          Daftar Mata Pelajaran & Jadwal Ujian
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Input daftar mata pelajaran sekolah secara terpisah, lalu susun sesi jadwal ujian untuk membentuk Dokumen Jadwal Ujian, Matriks Pengawas, Daftar Hadir, dan Daftar Nilai.
        </p>
      </div>

      {/* Section 1: Master Daftar Mata Pelajaran (Input Mapel Saja) */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-[#0C3B8E] shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <h2 className="text-sm font-semibold text-[#07225A]">
                Input Daftar Mata Pelajaran ({masterSubjects.length} Mapel)
              </h2>
              <p className="text-xs text-slate-600">
                Khusus untuk menyimpan daftar mata pelajaran tanpa langsung menambahkannya ke jadwal ujian.
              </p>
            </div>
          </div>

          {unimportedScheduleSubjects.length > 0 && (
            <button
              type="button"
              onClick={handlePullFromSchedules}
              className="self-start sm:self-center px-3 py-1.5 text-xs font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tarik {unimportedScheduleSubjects.length} Mapel dari Jadwal
            </button>
          )}
        </div>

        <div className="p-5 space-y-4">
          {subjectNotice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
              {subjectNotice}
            </div>
          )}

          <form onSubmit={handleAddMasterSubject} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              required
              value={newMasterSubject}
              onChange={(e) => setNewMasterSubject(e.target.value)}
              placeholder="Ketik nama mata pelajaran (contoh: Bahasa Indonesia, Matematika, PJOK)..."
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 text-amber-300" /> Tambah Mata Pelajaran
            </button>
          </form>

          {masterSubjects.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 bg-slate-50/70 border border-dashed border-slate-200 rounded-lg">
              Belum ada daftar mata pelajaran. Tambahkan nama mata pelajaran di atas agar bisa dipilih cepat di Jadwal Ujian, Guru Mapel, dan Daftar Nilai.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {masterSubjects.map((subj, idx) => {
                const isEditingSubj = editingSubjectIdx === idx;
                const isScheduled = scheduledSubjectsLower.has(subj.trim().toLowerCase());
                return (
                  <div
                    key={`${subj}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/50 hover:border-blue-200 transition-colors"
                  >
                    {isEditingSubj ? (
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        <input
                          type="text"
                          value={editingSubjectValue}
                          onChange={(e) => setEditingSubjectValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveMasterSubjectEdit(idx);
                            } else if (e.key === 'Escape') {
                              setEditingSubjectIdx(null);
                              setEditingSubjectValue('');
                            }
                          }}
                          autoFocus
                          className="flex-1 min-w-0 px-2 py-1 text-xs border border-blue-300 rounded bg-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveMasterSubjectEdit(idx)}
                          className="p-1 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                          title="Simpan"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSubjectIdx(null);
                            setEditingSubjectValue('');
                          }}
                          className="p-1 text-slate-500 hover:bg-slate-200/70 rounded cursor-pointer"
                          title="Batal"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 truncate" title={subj}>
                            <span className="font-mono-nums text-slate-400 mr-1.5">
                              {idx + 1}.
                            </span>
                            {subj}
                          </p>
                          <p className="text-[10px] mt-0.5">
                            {isScheduled ? (
                              <span className="text-emerald-700 font-medium">
                                Sudah masuk jadwal ujian
                              </span>
                            ) : (
                              <span className="text-slate-500">
                                Master mapel (belum dijadwalkan)
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="inline-flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSubjectIdx(idx);
                              setEditingSubjectValue(subj);
                            }}
                            className="p-1 text-slate-400 hover:text-blue-800 hover:bg-blue-50 rounded cursor-pointer"
                            title="Ubah nama mapel"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMasterSubject(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            title="Hapus dari daftar mapel"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Section 2: Add Exam Schedule Session */}
      <form
        onSubmit={handleAddSchedule}
        className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-5 space-y-3"
      >
        <div className="flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-[#0C3B8E]" />
          <h2 className="text-sm font-semibold text-[#07225A]">
            Tambah Sesi Jadwal Ujian
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-2.5 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Jam Ke-</label>
            <select
              value={session === 2 ? 2 : 1}
              onChange={(e) => setSession(Number(e.target.value) === 2 ? 2 : 1)}
              className="w-full px-2.5 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white"
            >
              <option value={1}>Jam ke-1</option>
              <option value={2}>Jam ke-2</option>
            </select>
          </div>
          <div className="sm:col-span-2 grid grid-cols-2 gap-1.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mulai</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-2 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Selesai</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-2 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="sm:col-span-4">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Mata Pelajaran Ujian
              </label>
              {masterSubjects.length > 0 && (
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
            {subjectMode === 'select' && masterSubjects.length > 0 ? (
              <select
                value={effectiveSelectedMaster}
                onChange={(e) => setSelectedMasterSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-800"
              >
                {masterSubjects.map((sub) => (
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
                placeholder="Contoh: Bahasa Indonesia"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            )}
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="w-full justify-center px-3.5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1 h-[38px] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 text-amber-300" /> Tambah Sesi
            </button>
          </div>
        </div>
      </form>

      {/* Section 3: Exam Schedule Table */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100">
          <span className="text-sm font-semibold text-[#07225A]">
            Daftar Jadwal Ujian ({sorted.length} Sesi)
          </span>
        </div>
        {sorted.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada jadwal ujian. Tambahkan sesi jadwal ujian menggunakan formulir di atas.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <datalist id="master-schedule-subjects-list">
              {masterSubjects.map((sub) => (
                <option key={sub} value={sub} />
              ))}
            </datalist>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F2F7FF] border-b border-blue-100 text-xs font-semibold text-[#0A2E73]">
                  <th className="py-2.5 px-4">Hari & Tanggal</th>
                  <th className="py-2.5 px-4 text-center">Jam Ke-</th>
                  <th className="py-2.5 px-4">Waktu</th>
                  <th className="py-2.5 px-4">Mata Pelajaran</th>
                  <th className="py-2.5 px-4 w-28 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sorted.map((item) => {
                  const isEditing = editingId === item.id && editDraft;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 whitespace-nowrap text-xs font-medium text-slate-800">
                        {isEditing ? (
                          <input
                            type="date"
                            value={editDraft.date}
                            onChange={(e) => setEditDraft({ ...editDraft, date: e.target.value })}
                            className="px-2 py-1 text-xs font-mono-nums border border-slate-300 rounded"
                          />
                        ) : (
                          formatDateIndo(item.date, true)
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-center font-mono-nums text-xs">
                        {isEditing ? (
                          <select
                            value={editDraft.session === 2 ? 2 : 1}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                session: Number(e.target.value) === 2 ? 2 : 1,
                              })
                            }
                            className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                          >
                            <option value={1}>1 (Jam ke-1)</option>
                            <option value={2}>2 (Jam ke-2)</option>
                          </select>
                        ) : (
                          item.session
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono-nums text-xs text-slate-600 whitespace-nowrap">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="time"
                              value={editDraft.startTime}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, startTime: e.target.value })
                              }
                              className="px-1.5 py-1 text-xs border border-slate-300 rounded"
                            />
                            <span>-</span>
                            <input
                              type="time"
                              value={editDraft.endTime}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, endTime: e.target.value })
                              }
                              className="px-1.5 py-1 text-xs border border-slate-300 rounded"
                            />
                          </div>
                        ) : (
                          `${item.startTime} – ${item.endTime}`
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {isEditing ? (
                          <input
                            type="text"
                            list="master-schedule-subjects-list"
                            value={editDraft.subject}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, subject: e.target.value })
                            }
                            className="w-full px-2 py-1 text-sm border border-slate-300 rounded"
                          />
                        ) : (
                          item.subject
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onUpdate((prev) => ({
                                  ...prev,
                                  schedules: sortSchedules(
                                    prev.schedules.map((s) =>
                                      s.id === editDraft.id ? editDraft : s
                                    )
                                  ),
                                }));
                                setEditingId(null);
                                setEditDraft(null);
                              }}
                              className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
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
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(item.id);
                                setEditDraft({ ...item });
                              }}
                              className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-blue-50 rounded cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSchedule(item.id)}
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
