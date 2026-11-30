import React, { useState } from 'react';
import { Plus, Trash2, Pencil, Check, X, FileSpreadsheet } from 'lucide-react';
import { ExamAppData, Supervisor } from '../types/exam';
import { generateId, parseDelimitedSupervisors } from '../utils/formatters';

interface SupervisorsPageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
}

export const SupervisorsPage: React.FC<SupervisorsPageProps> = ({ data, onUpdate }) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Supervisor | null>(null);

  const nextCode = String(data.supervisors.length + 1).padStart(2, '0');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: Supervisor = {
      id: generateId('sup'),
      code: code.trim() || nextCode,
      name: name.trim(),
      nip: nip.trim() || '-',
    };
    onUpdate((prev) => ({ ...prev, supervisors: [...prev.supervisors, item] }));
    setCode('');
    setName('');
    setNip('');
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
    onUpdate((prev) => ({ ...prev, supervisors: [...prev.supervisors, ...added] }));
    setBulkText('');
    setShowBulk(false);
  };

  const handleAutoRecode = () => {
    onUpdate((prev) => ({
      ...prev,
      supervisors: prev.supervisors.map((s, idx) => ({
        ...s,
        code: String(idx + 1).padStart(2, '0'),
      })),
    }));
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
            Daftar guru pengawas beserta kode yang digunakan pada Jadwal Pengawas dan Daftar Hadir Pengawas.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleAutoRecode}
            className="px-3 py-2 text-xs font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 whitespace-nowrap cursor-pointer"
          >
            Urutkan Kode (01, 02...)
          </button>
          <button
            type="button"
            onClick={() => setShowBulk((v) => !v)}
            className="px-3 py-2 text-xs font-semibold text-[#0A2E73] bg-amber-50 border border-amber-300 rounded-lg hover:bg-amber-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-700" /> Impor Massal (Excel/CSV)
          </button>
        </div>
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
        <h2 className="text-sm font-semibold text-[#07225A] mb-3">Tambah Pengawas Baru</h2>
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
          <div className="sm:col-span-5">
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
          <div className="sm:col-span-5 flex gap-2">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">NIP / NUPTK</label>
              <input
                type="text"
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="19820312 200902 1 003"
                className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
              />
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
        <div className="px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100">
          <span className="text-sm font-semibold text-[#07225A]">
            Daftar Pengawas ({data.supervisors.length} Guru)
          </span>
        </div>
        {data.supervisors.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada data pengawas. Tambahkan guru pengawas di atas atau impor dari Excel.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F2F7FF] border-b border-blue-100 text-xs font-semibold text-[#0A2E73]">
                  <th className="py-2.5 px-4 w-20">Kode</th>
                  <th className="py-2.5 px-4">Nama Lengkap</th>
                  <th className="py-2.5 px-4">NIP / NUPTK</th>
                  <th className="py-2.5 px-4 w-28 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {data.supervisors.map((sup) => {
                  const isEditing = editingId === sup.id && editDraft;
                  return (
                    <tr key={sup.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 font-mono-nums font-semibold text-blue-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.code}
                            onChange={(e) => setEditDraft({ ...editDraft, code: e.target.value })}
                            className="w-16 px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                        ) : (
                          sup.code
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.name}
                            onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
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
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                        ) : (
                          sup.nip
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
                                  supervisors: prev.supervisors.map((s) =>
                                    s.id === editDraft.id ? editDraft : s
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
                                setEditingId(sup.id);
                                setEditDraft({ ...sup });
                              }}
                              className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-blue-50 rounded"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(sup.id)}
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
