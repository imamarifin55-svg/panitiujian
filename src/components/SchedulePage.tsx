import React, { useState } from 'react';
import { Plus, Trash2, Pencil, Check, X } from 'lucide-react';
import { ExamAppData, ExamScheduleItem } from '../types/exam';
import { formatDateIndo, generateId, sortSchedules } from '../utils/formatters';

interface SchedulePageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
}

export const SchedulePage: React.FC<SchedulePageProps> = ({ data, onUpdate }) => {
  const [date, setDate] = useState(data.exam.startDate || '2026-12-07');
  const [session, setSession] = useState(1);
  const [startTime, setStartTime] = useState('07:30');
  const [endTime, setEndTime] = useState('09:00');
  const [subject, setSubject] = useState('');
  const [gradeScope, setGradeScope] = useState('Kelas VII, VIII, IX');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<ExamScheduleItem | null>(null);

  const sorted = sortSchedules(data.schedules);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !date) return;
    const item: ExamScheduleItem = {
      id: generateId('sch'),
      date,
      session: Number(session) || 1,
      startTime,
      endTime,
      subject: subject.trim(),
      gradeScope: gradeScope.trim() || 'Semua Kelas',
    };
    onUpdate((prev) => ({
      ...prev,
      schedules: sortSchedules([...prev.schedules, item]),
    }));
    setSubject('');
  };

  const handleDelete = (id: string) => {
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
        <h1 className="text-xl font-bold text-[#07225A]">Jadwal Mata Pelajaran Ujian</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Data ini membentuk Dokumen Jadwal Ujian, Matriks Jadwal Pengawas, Daftar Hadir Pengawas, dan Daftar Hadir Peserta per sesi.
        </p>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#07225A]">Tambah Sesi Mata Pelajaran</h2>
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
          <div className="sm:col-span-1">
            <label className="block text-xs font-medium text-slate-700 mb-1">Jam Ke-</label>
            <input
              type="number"
              min={1}
              max={6}
              value={session}
              onChange={(e) => setSession(Number(e.target.value))}
              className="w-full px-2.5 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg"
            />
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
            <label className="block text-xs font-medium text-slate-700 mb-1">Mata Pelajaran</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Contoh: Bahasa Indonesia"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-3 flex gap-2">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">Tingkat / Kelas</label>
              <input
                type="text"
                value={gradeScope}
                onChange={(e) => setGradeScope(e.target.value)}
                placeholder="Kelas VII, VIII, IX"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1 h-[38px] self-end whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 text-amber-300" /> Tambah
            </button>
          </div>
        </div>
      </form>

      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100">
          <span className="text-sm font-semibold text-[#07225A]">
            Daftar Jadwal Ujian ({sorted.length} Sesi)
          </span>
        </div>
        {sorted.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada jadwal ujian. Tambahkan mata pelajaran menggunakan formulir di atas.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F2F7FF] border-b border-blue-100 text-xs font-semibold text-[#0A2E73]">
                  <th className="py-2.5 px-4">Hari & Tanggal</th>
                  <th className="py-2.5 px-4 text-center">Jam Ke-</th>
                  <th className="py-2.5 px-4">Waktu</th>
                  <th className="py-2.5 px-4">Mata Pelajaran</th>
                  <th className="py-2.5 px-4">Tingkat / Kelas</th>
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
                          <input
                            type="number"
                            min={1}
                            value={editDraft.session}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, session: Number(e.target.value) || 1 })
                            }
                            className="w-14 px-2 py-1 text-xs border border-slate-300 rounded text-center"
                          />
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
                              onChange={(e) => setEditDraft({ ...editDraft, startTime: e.target.value })}
                              className="px-1.5 py-1 text-xs border border-slate-300 rounded"
                            />
                            <span>-</span>
                            <input
                              type="time"
                              value={editDraft.endTime}
                              onChange={(e) => setEditDraft({ ...editDraft, endTime: e.target.value })}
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
                            value={editDraft.subject}
                            onChange={(e) => setEditDraft({ ...editDraft, subject: e.target.value })}
                            className="w-full px-2 py-1 text-sm border border-slate-300 rounded"
                          />
                        ) : (
                          item.subject
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.gradeScope}
                            onChange={(e) => setEditDraft({ ...editDraft, gradeScope: e.target.value })}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                        ) : (
                          item.gradeScope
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
                                    prev.schedules.map((s) => (s.id === editDraft.id ? editDraft : s))
                                  ),
                                }));
                                setEditingId(null);
                                setEditDraft(null);
                              }}
                              className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setEditDraft(null);
                              }}
                              className="p-1.5 text-slate-500 hover:bg-slate-100 rounded"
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
                              className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-blue-50 rounded"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded"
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
