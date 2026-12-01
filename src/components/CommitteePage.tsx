import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Pencil,
  Check,
  X,
  Users,
  Search,
  ChevronDown,
  ChevronUp,
  ArrowRight,
} from 'lucide-react';
import { CommitteeMember, ExamAppData, NavSection, Teacher } from '../types/exam';
import { generateId } from '../utils/formatters';

interface CommitteePageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
  onNavigate?: (section: NavSection) => void;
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

const DEFAULT_DUTIES_BY_ROLE: Record<string, string> = {
  'Penanggung Jawab':
    'Bertanggung jawab atas seluruh kebijakan, kelancaran, dan pelaporan pelaksanaan ujian.',
  'Ketua Panitia':
    'Mengkoordinasikan perencanaan, jadwal ujian, pengawas, serta evaluasi pelaksanaan harian.',
  'Wakil Ketua':
    'Membantu Ketua Panitia dalam pengawasan teknis pelaksanaan ujian dan koordinasi seksi.',
  Sekretaris:
    'Menyiapkan administrasi, SK, kartu peserta, daftar hadir, berita acara, dan pengarsipan.',
  Bendahara:
    'Menyusun rencana anggaran biaya ujian, mengelola pencairan, dan menyusun SPJ keuangan.',
  'Koordinator Naskah & Soal':
    'Mengumpulkan, memverifikasi, menggandakan, dan mendistribusikan naskah soal ujian per ruang.',
  'Koordinator Ruang & Perlengkapan':
    'Menata ruang ujian, denah tempat duduk, bel ujian, serta kebersihan dan kesiapan ruang.',
  'Seksi Konsumsi':
    'Menyiapkan dan mendistribusikan konsumsi bagi panitia dan pengawas ruang ujian.',
  'Anggota / Pembantu Umum':
    'Membantu kelancaran pelaksanaan ujian sesuai arahan Ketua Panitia.',
};

export const CommitteePage: React.FC<CommitteePageProps> = ({ data, onUpdate, onNavigate }) => {
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [rankOrPosition, setRankOrPosition] = useState('');
  const [role, setRole] = useState('Anggota / Pembantu Umum');
  const [duties, setDuties] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<CommitteeMember | null>(null);

  // Master teacher picker state
  const [showPicker, setShowPicker] = useState(true);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);
  const [bulkRole, setBulkRole] = useState('Anggota / Pembantu Umum');
  const [pickerNotice, setPickerNotice] = useState<string | null>(null);

  const teachers = data.teachers ?? [];

  const existingCommitteeNames = useMemo(() => {
    return new Set(data.committee.map((c) => c.name.trim().toLowerCase()));
  }, [data.committee]);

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

  const handleToggleTeacher = (id: string) => {
    setSelectedTeacherIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddSelectedTeachers = () => {
    if (selectedTeacherIds.length === 0) return;
    const picked = teachers.filter((t) => selectedTeacherIds.includes(t.id));
    if (picked.length === 0) return;

    const chosenRole = bulkRole.trim() || 'Anggota / Pembantu Umum';
    const defaultDuty =
      DEFAULT_DUTIES_BY_ROLE[chosenRole] ||
      'Membantu kelancaran pelaksanaan ujian sesuai arahan Ketua Panitia.';

    let addedCount = 0;
    onUpdate((prev) => {
      const existingSet = new Set(prev.committee.map((c) => c.name.trim().toLowerCase()));
      const newMembers: CommitteeMember[] = [];
      picked.forEach((t) => {
        if (existingSet.has(t.name.trim().toLowerCase())) return;
        existingSet.add(t.name.trim().toLowerCase());
        newMembers.push({
          id: generateId('com'),
          name: t.name.trim(),
          nip: t.nip.trim() || '-',
          rankOrPosition:
            t.rankOrPosition?.trim() ||
            (t.subject && t.subject !== '-' ? `Guru ${t.subject}` : 'Guru / Staf'),
          role: chosenRole,
          duties: defaultDuty,
        });
      });
      addedCount = newMembers.length;
      if (newMembers.length === 0) return prev;
      return { ...prev, committee: [...prev.committee, ...newMembers] };
    });

    setSelectedTeacherIds([]);
    if (addedCount > 0) {
      setPickerNotice(`Berhasil menambahkan ${addedCount} guru ke Daftar Panitia sebagai ${chosenRole}.`);
    } else {
      setPickerNotice('Guru yang dipilih sudah terdaftar di Daftar Panitia.');
    }
    window.setTimeout(() => setPickerNotice(null), 4000);
  };

  const handlePrefillFromTeacher = (teacher: Teacher) => {
    setName(teacher.name);
    setNip(teacher.nip);
    setRankOrPosition(
      teacher.rankOrPosition ||
        (teacher.subject && teacher.subject !== '-' ? `Guru ${teacher.subject}` : '')
    );
    setPickerNotice(`Data "${teacher.name}" diisikan ke formulir. Pilih Jabatan Panitia lalu klik Tambah Panitia.`);
    window.setTimeout(() => setPickerNotice(null), 4000);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const chosenRole = role.trim() || 'Anggota';
    const newMember: CommitteeMember = {
      id: generateId('com'),
      name: name.trim(),
      nip: nip.trim() || '-',
      rankOrPosition: rankOrPosition.trim() || 'Guru / Staf',
      role: chosenRole,
      duties:
        duties.trim() ||
        DEFAULT_DUTIES_BY_ROLE[chosenRole] ||
        'Membantu kelancaran pelaksanaan ujian sesuai arahan Ketua Panitia.',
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#07225A]">Data Panitia Ujian</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Pilih guru dari Data Pokok Guru atau tambahkan manual. Susunan ini otomatis dicetak ke Lampiran SK, Kartu Panitia, dan Daftar Hadir.
          </p>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('teachers')}
            className="px-3.5 py-2 text-xs font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 self-start shrink-0 cursor-pointer"
          >
            Kelola Data Pokok Guru ({teachers.length}) <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
          </button>
        )}
      </div>

      {/* Picker from Data Pokok Guru */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setShowPicker((v) => !v)}
          className="w-full px-5 py-3.5 bg-[#F5F9FF]/80 border-b border-blue-100 flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-[#0C3B8E] shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-[#07225A]">
                Pilih dari Data Pokok Guru ({teachers.length} Guru Tersedia)
              </h2>
              <p className="text-xs text-slate-600">
                Centang beberapa guru sekaligus untuk langsung dijadikan Panitia, atau klik "Isi Form" untuk mengatur jabatan satu per satu.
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
                  Data Pokok Guru masih kosong. Impor Excel atau isi daftar guru terlebih dahulu agar bisa langsung dipilih di sini.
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
                      placeholder="Cari nama guru, NIP, jabatan..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-blue-200 rounded-lg focus:outline-none focus:border-[#0C3B8E]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="text-xs font-medium text-slate-700">Jabatan Panitia:</label>
                    <select
                      value={bulkRole}
                      onChange={(e) => setBulkRole(e.target.value)}
                      className="px-3 py-1.5 text-xs border border-blue-200 rounded-lg bg-white focus:outline-none focus:border-[#0C3B8E]"
                    >
                      {ROLE_PRESETS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={selectedTeacherIds.length === 0}
                      onClick={handleAddSelectedTeachers}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-xs disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      + Tambah Terpilih ({selectedTeacherIds.length})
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
                      const alreadyCommittee = existingCommitteeNames.has(
                        teacher.name.trim().toLowerCase()
                      );
                      const checked = selectedTeacherIds.includes(teacher.id);

                      return (
                        <div
                          key={teacher.id}
                          className={`px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs ${
                            alreadyCommittee ? 'bg-slate-50/70' : 'hover:bg-blue-50/40'
                          }`}
                        >
                          <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                            <input
                              type="checkbox"
                              disabled={alreadyCommittee}
                              checked={checked}
                              onChange={() => handleToggleTeacher(teacher.id)}
                              className="w-4 h-4 accent-[#07225A] rounded cursor-pointer disabled:opacity-40"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-slate-900 truncate">
                                  {teacher.name}
                                </span>
                                {alreadyCommittee && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                                    Sudah Panitia
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate">
                                NIP. {teacher.nip || '-'}
                                {teacher.rankOrPosition ? ` · ${teacher.rankOrPosition}` : ''}
                                {teacher.subject && teacher.subject !== '-'
                                  ? ` · Mapel: ${teacher.subject}`
                                  : ''}
                              </p>
                            </div>
                          </label>
                          {!alreadyCommittee && (
                            <button
                              type="button"
                              onClick={() => handlePrefillFromTeacher(teacher)}
                              className="px-2.5 py-1 text-[11px] font-medium text-[#0A2E73] bg-white border border-blue-200 rounded hover:bg-blue-50 shrink-0 cursor-pointer"
                            >
                              Isi Form
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        )}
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
              Pilih guru dari Data Pokok Guru atau tambahkan personel menggunakan formulir di atas.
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
                              onClick={() => handleMove(index, -1)}
                              disabled={index === 0}
                              className="p-1.5 text-slate-500 hover:bg-slate-100 rounded disabled:opacity-30 cursor-pointer"
                              title="Naikkan urutan"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMove(index, 1)}
                              disabled={index === data.committee.length - 1}
                              className="p-1.5 text-slate-500 hover:bg-slate-100 rounded disabled:opacity-30 cursor-pointer"
                              title="Turunkan urutan"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(member)}
                              className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-blue-50 rounded cursor-pointer"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(member.id)}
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
