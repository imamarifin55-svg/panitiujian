import React, { useState } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, Pencil, Check, X } from 'lucide-react';
import { CommitteeMember, ExamAppData } from '../types/exam';
import { generateId } from '../utils/formatters';

interface CommitteePageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
}

const ROLE_PRESETS = [
  'Penanggung Jawab',
  'Ketua Panitia',
  'Wakil Ketua',
  'Sekretaris',
  'Bendahara',
  'Koordinator Naskah & Soal',
  'Koordinator Ruang & Perlengkapan',
  'Seksi Konsumsi',
  'Anggota / Pembantu Umum',
];

export const CommitteePage: React.FC<CommitteePageProps> = ({ data, onUpdate }) => {
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [rankOrPosition, setRankOrPosition] = useState('');
  const [role, setRole] = useState('Anggota / Pembantu Umum');
  const [duties, setDuties] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<CommitteeMember | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const newMember: CommitteeMember = {
      id: generateId('com'),
      name: name.trim(),
      nip: nip.trim() || '-',
      rankOrPosition: rankOrPosition.trim() || 'Guru / Staf',
      role: role.trim() || 'Anggota',
      duties: duties.trim() || 'Membantu kelancaran pelaksanaan ujian sesuai arahan Ketua Panitia.',
    };
    onUpdate((prev) => ({ ...prev, committee: [...prev.committee, newMember] }));
    setName('');
    setNip('');
    setRankOrPosition('');
    setDuties('');
  };

  const handleDelete = (id: string) => {
    onUpdate((prev) => ({
      ...prev,
      committee: prev.committee.filter((c) => c.id !== id),
    }));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= data.committee.length) return;
    onUpdate((prev) => {
      const next = [...prev.committee];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, committee: next };
    });
  };

  const startEdit = (member: CommitteeMember) => {
    setEditingId(member.id);
    setEditDraft({ ...member });
  };

  const saveEdit = () => {
    if (!editDraft || !editDraft.name.trim()) return;
    onUpdate((prev) => ({
      ...prev,
      committee: prev.committee.map((c) => (c.id === editDraft.id ? editDraft : c)),
    }));
    setEditingId(null);
    setEditDraft(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#07225A]">Data Panitia Ujian</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Susunan ini otomatis dicetak ke Lampiran SK Panitia, Kartu Panitia, dan Daftar Hadir Panitia.
        </p>
      </div>

      {/* Add Form */}
      <form onSubmit={handleAdd} className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#07225A]">Tambah Personel Panitia</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Lengkap & Gelar</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Drs. Ahmad Fauzi"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">NIP / NUPTK</label>
            <input
              type="text"
              value={nip}
              onChange={(e) => setNip(e.target.value)}
              placeholder="19800101 200501 1 001"
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Jabatan Dinas / Pangkat</label>
            <input
              type="text"
              value={rankOrPosition}
              onChange={(e) => setRankOrPosition(e.target.value)}
              placeholder="Wakasek Kurikulum / Penata"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Jabatan dalam Kepanitiaan</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-800"
            >
              {ROLE_PRESETS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <input
              type="text"
              value={duties}
              onChange={(e) => setDuties(e.target.value)}
              placeholder="Uraian tugas di lampiran SK (opsional, otomatis terisi jika kosong)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-300" /> Tambah Panitia
          </button>
        </div>
      </form>

      {/* Table */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#07225A]">
            Daftar Panitia ({data.committee.length} Orang)
          </span>
          <span className="text-xs text-slate-500">Gunakan panah untuk mengurutkan hierarki SK</span>
        </div>

        {data.committee.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">Belum ada data panitia ujian.</p>
            <p className="text-xs text-slate-500 mt-1">
              Tambahkan personel menggunakan formulir di atas untuk mengisi SK, Kartu Panitia, dan Daftar Hadir.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F2F7FF] border-b border-blue-100 text-xs font-semibold text-[#0A2E73]">
                  <th className="py-2.5 px-4 w-12 text-center">No</th>
                  <th className="py-2.5 px-4">Nama & NIP</th>
                  <th className="py-2.5 px-4">Jabatan Dinas</th>
                  <th className="py-2.5 px-4">Jabatan Panitia</th>
                  <th className="py-2.5 px-4">Uraian Tugas</th>
                  <th className="py-2.5 px-4 w-36 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {data.committee.map((member, index) => {
                  const isEditing = editingId === member.id && editDraft;
                  return (
                    <tr key={member.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 text-center font-mono-nums text-xs text-slate-500">
                        {index + 1}
                      </td>
                      <td className="py-3 px-4 min-w-[200px]">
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
                            <p className="font-medium text-slate-900">{member.name}</p>
                            <p className="text-xs font-mono-nums text-slate-500">NIP. {member.nip}</p>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 min-w-[160px]">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.rankOrPosition}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, rankOrPosition: e.target.value })
                            }
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                        ) : (
                          <span className="text-xs text-slate-700">{member.rankOrPosition}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 min-w-[150px]">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.role}
                            onChange={(e) => setEditDraft({ ...editDraft, role: e.target.value })}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                        ) : (
                          <span className="text-xs font-semibold text-blue-900">{member.role}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 min-w-[220px]">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDraft.duties}
                            onChange={(e) => setEditDraft({ ...editDraft, duties: e.target.value })}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                        ) : (
                          <span className="text-xs text-slate-600">{member.duties}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded"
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
                              className="p-1.5 text-slate-500 hover:bg-slate-100 rounded"
                              title="Batal"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleMove(index, -1)}
                              disabled={index === 0}
                              className="p-1.5 text-slate-500 hover:bg-slate-100 rounded disabled:opacity-30"
                              title="Naikkan urutan"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMove(index, 1)}
                              disabled={index === data.committee.length - 1}
                              className="p-1.5 text-slate-500 hover:bg-slate-100 rounded disabled:opacity-30"
                              title="Turunkan urutan"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(member)}
                              className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-blue-50 rounded"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(member.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded"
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
