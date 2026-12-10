import React, { useRef, useState } from 'react';
import {
  Upload,
  Trash2,
  Download,
  RotateCcw,
  Plus,
  X,
  Check,
  Save,
  UsersRound,
  MailPlus,
  ArrowRightLeft,
  Copy,
  Link2,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { ExamAppData, ExamTypePreset } from '../types/exam';
import { EXAM_TYPE_LABELS } from '../data/defaultData';
import { PemkabEmblemSVG, SchoolEmblemSVG, PrincipalSignatureStamp } from './KopSurat';
import type { SharedWorkspaceSummary } from '../services/examSync';

export interface WorkspaceCollaborationProps {
  currentUserEmail: string;
  currentUserUid: string;
  activeWorkspaceId: string;
  ownerId: string;
  ownerEmail: string;
  joinCode: string;
  memberEmails: string[];
  sharedWorkspaces: SharedWorkspaceSummary[];
  onAddMemberEmail: (email: string) => Promise<void>;
  onRemoveMemberEmail: (email: string) => Promise<void>;
  onJoinByCode: (code: string) => Promise<void>;
  onRegenerateJoinCode: () => Promise<void>;
  onLeaveSharedWorkspace: () => Promise<void>;
  onSelectWorkspace: (workspaceId: string) => void;
}

interface SetupSchoolPageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
  onSave: () => void;
  onResetSample: () => void;
  onClearAll: () => void;
  onImportJson: (imported: ExamAppData) => void;
  workspaceCollab?: WorkspaceCollaborationProps;
}

export const SetupSchoolPage: React.FC<SetupSchoolPageProps> = ({
  data,
  onUpdate,
  onSave,
  onResetSample,
  onClearAll,
  onImportJson,
  workspaceCollab,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const pemkabLogoInputRef = useRef<HTMLInputElement>(null);
  const sigInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [newRule, setNewRule] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState<'sample' | 'empty' | null>(null);
  const [memberEmailInput, setMemberEmailInput] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [memberBusy, setMemberBusy] = useState(false);
  const [joinBusy, setJoinBusy] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleCopyText = async (text: string, successLabel: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successLabel);
    } catch {
      showToast('Gagal menyalin otomatis. Silakan salin manual.');
    }
  };

  const handleAddMemberEmail = async () => {
    if (!workspaceCollab) return;
    const raw = memberEmailInput.trim().toLowerCase();
    if (!raw || !/^[a-z0-9_.+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(raw)) {
      setMemberError('Masukkan alamat email Google yang valid (misalnya panitia@gmail.com).');
      return;
    }
    if (raw === workspaceCollab.currentUserEmail.trim().toLowerCase()) {
      setMemberError('Email Anda sendiri sudah menjadi pemilik ruang kerja ini.');
      return;
    }
    if (workspaceCollab.memberEmails.includes(raw)) {
      setMemberError('Email tersebut sudah ada di daftar akses bersama.');
      return;
    }
    if (workspaceCollab.memberEmails.length >= 30) {
      setMemberError('Maksimal 30 email anggota per ruang kerja.');
      return;
    }

    setMemberError(null);
    setMemberBusy(true);
    try {
      await workspaceCollab.onAddMemberEmail(raw);
      setMemberEmailInput('');
      showToast(`Email ${raw} berhasil diberi akses ruang kerja.`);
    } catch {
      setMemberError('Gagal menyimpan daftar email ke Firebase. Pastikan koneksi stabil.');
    } finally {
      setMemberBusy(false);
    }
  };

  const handleRemoveMemberEmail = async (emailToRemove: string) => {
    if (!workspaceCollab) return;
    setMemberError(null);
    setMemberBusy(true);
    try {
      await workspaceCollab.onRemoveMemberEmail(emailToRemove);
      showToast(`Akses untuk ${emailToRemove} telah dihapus.`);
    } catch {
      setMemberError('Gagal menghapus email dari daftar akses.');
    } finally {
      setMemberBusy(false);
    }
  };

  const handleJoinCodeSubmit = async () => {
    if (!workspaceCollab) return;
    const clean = joinCodeInput.trim().toUpperCase();
    if (!clean || clean.length < 8) {
      setJoinError('Masukkan kode gabung sekolah yang valid (contoh: SMP-XXXXXXXX).');
      return;
    }
    setJoinError(null);
    setJoinBusy(true);
    try {
      await workspaceCollab.onJoinByCode(clean);
      setJoinCodeInput('');
      showToast('Berhasil terhubung ke Ruang Kerja Bersama!');
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Gagal terhubung ke kode sekolah.');
    } finally {
      setJoinBusy(false);
    }
  };

  const handleSchoolField = (field: keyof ExamAppData['school'], value: string) => {
    onUpdate((prev) => ({
      ...prev,
      school: { ...prev.school, [field]: value },
    }));
  };

  const handleExamField = <K extends keyof ExamAppData['exam']>(
    field: K,
    value: ExamAppData['exam'][K]
  ) => {
    onUpdate((prev) => ({
      ...prev,
      exam: { ...prev.exam, [field]: value },
    }));
  };

  const handleExamTypeChange = (preset: ExamTypePreset) => {
    const label = EXAM_TYPE_LABELS[preset];
    onUpdate((prev) => ({
      ...prev,
      exam: {
        ...prev.exam,
        examType: preset,
        examTitle:
          preset === 'CUSTOM'
            ? prev.exam.examTitle
            : preset === 'US'
            ? label.full
            : `${label.full.replace(/\(([^)]+)\)/, `($1)`)} ${prev.exam.semester.toUpperCase()}`,
        shortTitle:
          preset === 'CUSTOM'
            ? prev.exam.shortTitle
            : preset === 'US'
            ? label.short
            : `${label.short} ${prev.exam.semester.toUpperCase()}`,
      },
    }));
  };

  const compressImageToDataUrl = (
    rawDataUrl: string,
    maxDim = 360,
    maxChars = 150000
  ): Promise<string> =>
    new Promise((resolve) => {
      if (rawDataUrl.startsWith('data:image/svg+xml') && rawDataUrl.length <= maxChars) {
        resolve(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl.slice(0, maxChars));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const pngUrl = canvas.toDataURL('image/png');
        if (pngUrl.length <= maxChars) {
          resolve(pngUrl);
          return;
        }

        const qualities = [0.82, 0.68, 0.52];
        for (const q of qualities) {
          const webpUrl = canvas.toDataURL('image/webp', q);
          if (webpUrl.length <= maxChars) {
            resolve(webpUrl);
            return;
          }
        }
        resolve(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.onerror = () => resolve(rawDataUrl.slice(0, maxChars));
      img.src = rawDataUrl;
    });

  const handleLogoUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoDataUrl' | 'pemkabLogoDataUrl' | 'principalSignatureDataUrl' | 'schoolStampDataUrl',
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Ukuran file gambar maksimal 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const compressed = await compressImageToDataUrl(reader.result);
        handleSchoolField(field, compressed);
        showToast(`${label} berhasil diperbarui.`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-${data.exam.shortTitle.toLowerCase().replace(/\s+/g, '-')}-${data.exam.academicYear.replace('/', '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File backup JSON berhasil diunduh.');
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.school || !parsed.exam) {
          showToast('Format file JSON tidak valid.');
          return;
        }
        onImportJson(parsed);
        showToast('Data backup berhasil dipulihkan.');
      } catch {
        showToast('Gagal membaca file JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddRule = () => {
    if (!newRule.trim()) return;
    handleExamField('tataTertib', [...data.exam.tataTertib, newRule.trim()]);
    setNewRule('');
  };

  const handleRemoveRule = (idx: number) => {
    handleExamField(
      'tataTertib',
      data.exam.tataTertib.filter((_, i) => i !== idx)
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#07225A]">Identitas Sekolah & Pengaturan Ujian</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Data ini digunakan otomatis pada Kop Surat, SK Panitia, Kartu, Jadwal, dan seluruh Daftar Hadir.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {feedback && (
            <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">
              <Check className="w-3.5 h-3.5" />
              <span>{feedback}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              onSave();
              showToast('Identitas sekolah & pengaturan ujian berhasil disimpan.');
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-amber-300" /> Simpan Pengaturan
          </button>
        </div>
      </div>

      {/* Shared Workspace & Cross-Device Collaboration */}
      {workspaceCollab && (
        <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-6 space-y-5">
          <div className="border-b border-blue-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0 mt-0.5">
                <UsersRound className="w-4 h-4 text-[#0C3B8E]" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#07225A]">
                  Ruang Kerja Bersama & Sinkronisasi Tim Panitia
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Tambahkan email Google perangkat lain agar semua perubahan panitia terbaca realtime dalam satu data sekolah yang sama.
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold shrink-0 border ${
                workspaceCollab.activeWorkspaceId === workspaceCollab.currentUserUid
                  ? 'bg-blue-50 text-[#07225A] border-blue-200'
                  : 'bg-amber-50 text-amber-900 border-amber-200'
              }`}
            >
              {workspaceCollab.activeWorkspaceId === workspaceCollab.currentUserUid
                ? 'Pemilik Ruang Kerja'
                : 'Anggota Ruang Kerja Bersama'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-slate-500 font-medium">Akun Sedang Login</p>
              <p className="text-sm font-semibold text-[#07225A] break-all">
                {workspaceCollab.currentUserEmail || workspaceCollab.currentUserUid}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-slate-500 font-medium">Pemilik Data Sekolah Ini</p>
              <p className="text-sm font-semibold text-[#07225A] break-all">
                {workspaceCollab.activeWorkspaceId === workspaceCollab.currentUserUid
                  ? `${workspaceCollab.currentUserEmail || 'Akun Anda'} (Anda sendiri)`
                  : workspaceCollab.ownerEmail || workspaceCollab.ownerId}
              </p>
            </div>
          </div>

          {workspaceCollab.sharedWorkspaces.length > 0 && (
            <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-200 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#07225A]">
                <ArrowRightLeft className="w-3.5 h-3.5 text-[#0C3B8E]" />
                <span>Pindah Ruang Kerja yang Tersedia</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {workspaceCollab.sharedWorkspaces.map((ws) => {
                  const active = workspaceCollab.activeWorkspaceId === ws.workspaceId;
                  return (
                    <button
                      key={ws.workspaceId}
                      type="button"
                      onClick={() => workspaceCollab.onSelectWorkspace(ws.workspaceId)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer text-left ${
                        active
                          ? 'bg-[#07225A] text-white border-[#07225A]'
                          : 'bg-white text-[#07225A] border-blue-200 hover:bg-blue-50'
                      }`}
                    >
                      <span>{ws.schoolName}</span>
                      {ws.ownerEmail && (
                        <span className={`block text-[11px] font-normal ${active ? 'text-sky-200' : 'text-slate-500'}`}>
                          Milik: {ws.ownerEmail}
                        </span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => workspaceCollab.onSelectWorkspace(workspaceCollab.currentUserUid)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer text-left ${
                    workspaceCollab.activeWorkspaceId === workspaceCollab.currentUserUid
                      ? 'bg-[#07225A] text-white border-[#07225A]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span>Ruang Kerja Pribadi Saya</span>
                  <span
                    className={`block text-[11px] font-normal ${
                      workspaceCollab.activeWorkspaceId === workspaceCollab.currentUserUid
                        ? 'text-sky-200'
                        : 'text-slate-500'
                    }`}
                  >
                    {workspaceCollab.currentUserEmail || 'Akun pribadi'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {workspaceCollab.activeWorkspaceId === workspaceCollab.currentUserUid ? (
            <div className="space-y-5">
              {/* Cara 1: Kode & Link Undangan Cepat */}
              <div className="p-4 rounded-lg bg-gradient-to-br from-[#F5F9FF] to-white border border-blue-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#07225A]">
                      Cara 1 (Paling Cepat): Bagikan Kode / Link Undangan Sekolah
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Perangkat lain cukup buka link undangan atau masukkan kode ini setelah login Google dengan email apa saja.
                    </p>
                  </div>
                  {workspaceCollab.joinCode && (
                    <button
                      type="button"
                      disabled={memberBusy}
                      onClick={() => void workspaceCollab.onRegenerateJoinCode()}
                      className="self-start sm:self-center text-[11px] font-semibold text-[#0C3B8E] hover:text-[#07225A] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title="Ganti dengan kode baru (kode lama akan nonaktif)"
                    >
                      <RefreshCw className="w-3 h-3" /> Buat Kode Baru
                    </button>
                  )}
                </div>

                {workspaceCollab.joinCode ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="px-3.5 py-2 rounded-lg bg-white border border-blue-300 font-mono-nums text-sm font-bold tracking-wider text-[#07225A]">
                      {workspaceCollab.joinCode}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(workspaceCollab.joinCode, 'Kode gabung berhasil disalin.')
                      }
                      className="px-3 py-2 text-xs font-semibold text-[#07225A] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#0C3B8E]" /> Salin Kode
                    </button>
                    {typeof window !== 'undefined' && (
                      <button
                        type="button"
                        onClick={() => {
                          const url = new URL(window.location.href);
                          url.search = `?gabung=${encodeURIComponent(workspaceCollab.joinCode)}`;
                          void handleCopyText(url.toString(), 'Link undangan berhasil disalin.');
                        }}
                        className="px-3 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5 text-amber-300" /> Salin Link Undangan
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Menyiapkan kode undangan sekolah...</p>
                )}
              </div>

              {/* Cara 2: Daftar Email Langsung */}
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="member-email-input"
                    className="block text-xs font-semibold text-[#0A2E73] mb-1.5"
                  >
                    Cara 2: Daftarkan Email Google Perangkat Lain Secara Langsung
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="member-email-input"
                      type="email"
                      value={memberEmailInput}
                      onChange={(e) => {
                        setMemberEmailInput(e.target.value);
                        if (memberError) setMemberError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleAddMemberEmail();
                        }
                      }}
                      placeholder="Contoh: guru.panitia@gmail.com"
                      disabled={memberBusy}
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0C3B8E]"
                    />
                    <button
                      type="button"
                      disabled={memberBusy}
                      onClick={() => void handleAddMemberEmail()}
                      className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      <MailPlus className="w-3.5 h-3.5 text-amber-300" />
                      <span>{memberBusy ? 'Menyimpan...' : 'Tambah Akses Email'}</span>
                    </button>
                  </div>
                  {memberError && (
                    <p className="text-xs text-rose-600 mt-1.5">{memberError}</p>
                  )}
                </div>

                {workspaceCollab.memberEmails.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-600">
                      Perangkat / Email yang terhubung ke data sekolah ini ({workspaceCollab.memberEmails.length}):
                    </p>
                    <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden bg-slate-50/50">
                      {workspaceCollab.memberEmails.map((email) => (
                        <div
                          key={email}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                        >
                          <span className="font-medium text-slate-800 break-all">{email}</span>
                          <button
                            type="button"
                            disabled={memberBusy}
                            onClick={() => void handleRemoveMemberEmail(email)}
                            className="text-rose-600 hover:text-rose-800 font-semibold px-2 py-1 rounded hover:bg-rose-50 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            Hapus
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Belum ada perangkat lain yang terhubung. Bagikan kode di atas atau tambahkan email Google perangkat lain agar semua perubahan otomatis sinkron.
                  </p>
                )}
              </div>

              {/* Gabung ke Sekolah Lain (jika perangkat ini mau ikut data perangkat utama) */}
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <label
                  htmlFor="join-code-input"
                  className="block text-xs font-semibold text-[#0A2E73]"
                >
                  Atau Gabung ke Data Sekolah dari Perangkat Utama Lain
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="join-code-input"
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => {
                      setJoinCodeInput(e.target.value.toUpperCase());
                      if (joinError) setJoinError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleJoinCodeSubmit();
                      }
                    }}
                    placeholder="Masukkan kode undangan, misal: SMP-8K4M2P9Q"
                    disabled={joinBusy}
                    className="flex-1 px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0C3B8E]"
                  />
                  <button
                    type="button"
                    disabled={joinBusy}
                    onClick={() => void handleJoinCodeSubmit()}
                    className="px-4 py-2 text-xs font-semibold text-[#07225A] bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{joinBusy ? 'Menghubungkan...' : 'Hubungkan ke Sekolah'}</span>
                  </button>
                </div>
                {joinError && <p className="text-xs text-rose-600">{joinError}</p>}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
              <p>
                Anda sedang terhubung ke Ruang Kerja Bersama. Setiap perubahan pada data sekolah, peserta, pengawas, jadwal, atau nilai langsung sinkron secara realtime ke semua perangkat lain.
              </p>
              <button
                type="button"
                disabled={joinBusy}
                onClick={async () => {
                  setJoinBusy(true);
                  try {
                    await workspaceCollab.onLeaveSharedWorkspace();
                    showToast('Berhasil keluar dari ruang kerja bersama.');
                  } finally {
                    setJoinBusy(false);
                  }
                }}
                className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 shrink-0 cursor-pointer disabled:opacity-50"
              >
                Keluar dari Ruang Bersama
              </button>
            </div>
          )}
        </div>
      )}

      {/* Section 1: School Identity */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-6 space-y-6">
        <div className="border-b border-blue-100 pb-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#07225A]">1. Kop Surat, Logo & Pengesahan Sekolah</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unggah Logo Pemkab & Sekolah untuk Kop Surat, serta Scan Tanda Tangan Kepala Sekolah & Stempel untuk Kartu Panitia dan Kartu Peserta.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Logo Pemkab */}
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 flex items-center justify-center shrink-0">
                  {data.school.pemkabLogoDataUrl ? (
                    <img
                      src={data.school.pemkabLogoDataUrl}
                      alt="Logo Pemkab"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 object-contain mix-blend-multiply"
                    />
                  ) : (
                    <PemkabEmblemSVG className="w-11 h-11" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">Logo Pemkab / Daerah</p>
                  <p className="text-[11px] text-slate-500 truncate">Sisi kiri Kop Surat</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={pemkabLogoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => handleLogoUpload(e, 'pemkabLogoDataUrl', 'Logo Pemkab')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => pemkabLogoInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" /> Unggah
                </button>
                {data.school.pemkabLogoDataUrl && (
                  <button
                    type="button"
                    onClick={() => handleSchoolField('pemkabLogoDataUrl', '')}
                    className="p-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200 bg-white"
                    title="Hapus logo pemkab"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Logo Sekolah */}
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 flex items-center justify-center shrink-0">
                  {data.school.logoDataUrl ? (
                    <img
                      src={data.school.logoDataUrl}
                      alt="Logo Sekolah"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 object-contain mix-blend-multiply"
                    />
                  ) : (
                    <SchoolEmblemSVG className="w-11 h-11" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">Logo Sekolah</p>
                  <p className="text-[11px] text-slate-500 truncate">Sisi kanan Kop & Kartu</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => handleLogoUpload(e, 'logoDataUrl', 'Logo sekolah')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" /> Unggah
                </button>
                {data.school.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => handleSchoolField('logoDataUrl', '')}
                    className="p-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200 bg-white"
                    title="Hapus logo sekolah"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Scan Tanda Tangan Kepala Sekolah */}
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-16 h-12 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0 p-1">
                  {data.school.principalSignatureDataUrl ? (
                    <img
                      src={data.school.principalSignatureDataUrl}
                      alt="Scan Tanda Tangan Kepala Sekolah"
                      referrerPolicy="no-referrer"
                      className="max-w-full max-h-full object-contain mix-blend-multiply"
                    />
                  ) : (
                    <span className="text-[10px] font-medium text-slate-400">TTD Kepsek</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">Scan TTD Kepala Sekolah</p>
                  <p className="text-[11px] text-slate-500 truncate">PNG transparan / latar putih (Kartu)</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={sigInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => handleLogoUpload(e, 'principalSignatureDataUrl', 'Scan TTD Kepala Sekolah')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => sigInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" /> Unggah
                </button>
                {data.school.principalSignatureDataUrl && (
                  <button
                    type="button"
                    onClick={() => handleSchoolField('principalSignatureDataUrl', '')}
                    className="p-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200 bg-white"
                    title="Hapus scan TTD Kepala Sekolah"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Scan Stempel Sekolah */}
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0 p-1">
                  {data.school.schoolStampDataUrl ? (
                    <img
                      src={data.school.schoolStampDataUrl}
                      alt="Scan Stempel Sekolah"
                      referrerPolicy="no-referrer"
                      className="max-w-full max-h-full object-contain mix-blend-multiply"
                    />
                  ) : (
                    <span className="text-[10px] font-medium text-slate-400">Stempel</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">Scan Stempel Sekolah</p>
                  <p className="text-[11px] text-slate-500 truncate">Menimpa TTD pada Kartu Panitia & Peserta</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={stampInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => handleLogoUpload(e, 'schoolStampDataUrl', 'Scan Stempel Sekolah')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => stampInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" /> Unggah
                </button>
                {data.school.schoolStampDataUrl && (
                  <button
                    type="button"
                    onClick={() => handleSchoolField('schoolStampDataUrl', '')}
                    className="p-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200 bg-white"
                    title="Hapus scan stempel sekolah"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {(data.school.principalSignatureDataUrl || data.school.schoolStampDataUrl) && (
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-800">Pratinjau Pengesahan pada Kartu</p>
                <p className="text-[11px] text-slate-500">
                  Tampilan posisi stempel dan tanda tangan Kepala Sekolah di Kartu Panitia dan Kartu Peserta.
                </p>
              </div>
              <div className="text-right text-[10px] text-slate-900 border border-dashed border-slate-300 rounded-md px-5 py-2 bg-white shrink-0">
                <p className="font-semibold">Kepala Sekolah,</p>
                <PrincipalSignatureStamp school={data.school} showDigital={true} heightClass="h-8" />
                <p className="font-bold underline">{data.school.principalName || 'Nama Kepala Sekolah'}</p>
                <p className="text-[9px] font-mono-nums text-slate-700">
                  NIP. {data.school.principalNip || '-'}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kop Baris 1 (Instansi / Pemerintah Daerah / Yayasan)
            </label>
            <input
              type="text"
              value={data.school.institutionHeader}
              onChange={(e) => handleSchoolField('institutionHeader', e.target.value)}
              placeholder="Contoh: PEMERINTAH KABUPATEN NUSANTARA"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kop Baris 2 (Dinas / Kementerian)
            </label>
            <input
              type="text"
              value={data.school.departmentHeader}
              onChange={(e) => handleSchoolField('departmentHeader', e.target.value)}
              placeholder="Contoh: DINAS PENDIDIKAN DAN KEBUDAYAAN"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Sekolah / Madrasah
            </label>
            <input
              type="text"
              value={data.school.schoolName}
              onChange={(e) => handleSchoolField('schoolName', e.target.value)}
              placeholder="Contoh: SMP NEGERI 1 NUSANTARA"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">NSS</label>
              <input
                type="text"
                value={data.school.nss}
                onChange={(e) => handleSchoolField('nss', e.target.value)}
                placeholder="Nomor Statistik Sekolah"
                className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">NIS</label>
              <input
                type="text"
                value={data.school.nis}
                onChange={(e) => handleSchoolField('nis', e.target.value)}
                placeholder="Nomor Identitas Sekolah"
                className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">NPSN</label>
              <input
                type="text"
                value={data.school.npsn}
                onChange={(e) => handleSchoolField('npsn', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Akreditasi</label>
              <input
                type="text"
                value={data.school.accreditation}
                onChange={(e) => handleSchoolField('accreditation', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Alamat Lengkap (Baris Terakhir Kop)</label>
            <input
              type="text"
              value={data.school.address}
              onChange={(e) => handleSchoolField('address', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kota / Kabupaten (untuk Tanda Tangan)</label>
              <input
                type="text"
                value={data.school.city}
                onChange={(e) => handleSchoolField('city', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Kepala Sekolah</label>
              <input
                type="text"
                value={data.school.principalName}
                onChange={(e) => handleSchoolField('principalName', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">NIP Kepala Sekolah</label>
              <input
                type="text"
                value={data.school.principalNip}
                onChange={(e) => handleSchoolField('principalNip', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Wakil Kepala Sekolah (Kesiswaan)</label>
              <input
                type="text"
                maxLength={150}
                value={data.school.studentAffairsName ?? ''}
                onChange={(e) => handleSchoolField('studentAffairsName', e.target.value)}
                placeholder="Opsional — tampil di piagam penghargaan"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">NIP Wakil Kepala Sekolah (Kesiswaan)</label>
              <input
                type="text"
                maxLength={60}
                value={data.school.studentAffairsNip ?? ''}
                onChange={(e) => handleSchoolField('studentAffairsNip', e.target.value)}
                placeholder="Opsional"
                className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Exam Configuration */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-6 space-y-5">
        <div className="border-b border-blue-100 pb-4">
          <h2 className="text-base font-semibold text-[#07225A]">2. Pengaturan Jenis & Periode Ujian</h2>
          <p className="text-xs text-slate-500 mt-0.5">Pilih jenis ujian (UTS/PTS/STS atau UAS/PAS/PSAS) dan nomor surat SK.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Preset Jenis Ujian</label>
            <select
              value={data.exam.examType}
              onChange={(e) => handleExamTypeChange(e.target.value as ExamTypePreset)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            >
              <option value="STS">Sumatif Tengah Semester (STS)</option>
              <option value="SAS">Penilaian Sumatif Akhir Semester (PSAS)</option>
              <option value="PTS">Penilaian Tengah Semester (PTS)</option>
              <option value="PAS">Penilaian Akhir Semester (PAS)</option>
              <option value="UTS">Ujian Tengah Semester (UTS)</option>
              <option value="UAS">Ujian Akhir Semester (UAS)</option>
              <option value="US">Ujian Sekolah (US)</option>
              <option value="CUSTOM">Kustom (Isi Manual)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Semester</label>
            <select
              value={data.exam.semester}
              onChange={(e) => handleExamField('semester', e.target.value as 'Ganjil' | 'Genap')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tahun Pelajaran</label>
            <input
              type="text"
              value={data.exam.academicYear}
              onChange={(e) => handleExamField('academicYear', e.target.value)}
              placeholder="2026/2027"
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Lengkap Ujian (untuk Judul Dokumen)</label>
            <input
              type="text"
              value={data.exam.examTitle}
              onChange={(e) => handleExamField('examTitle', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Singkatan (untuk Kartu)</label>
            <input
              type="text"
              value={data.exam.shortTitle}
              onChange={(e) => handleExamField('shortTitle', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Mulai Ujian</label>
            <input
              type="date"
              value={data.exam.startDate}
              onChange={(e) => handleExamField('startDate', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Selesai Ujian</label>
            <input
              type="date"
              value={data.exam.endDate}
              onChange={(e) => handleExamField('endDate', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Prefiks Nomor Peserta (diikuti -001, -002, dst.)
            </label>
            <input
              type="text"
              value={data.exam.participantNumberPrefix}
              onChange={(e) => handleExamField('participantNumberPrefix', e.target.value)}
              placeholder="12-13-025"
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nomor SK Panitia</label>
            <input
              type="text"
              value={data.exam.skNumber}
              onChange={(e) => handleExamField('skNumber', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Penetapan SK</label>
            <input
              type="date"
              value={data.exam.skDate}
              onChange={(e) => handleExamField('skDate', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Ukuran Kertas Default</label>
            <select
              value={data.exam.paperSize}
              onChange={(e) => handleExamField('paperSize', e.target.value as 'A4' | 'F4')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            >
              <option value="A4">A4 (210 × 297 mm)</option>
              <option value="F4">F4 / Folio (215 × 330 mm)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Section 3: Tata Tertib */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-6 space-y-4">
        <div className="border-b border-blue-100 pb-3">
          <h2 className="text-base font-semibold text-[#07225A]">3. Tata Tertib Peserta Ujian</h2>
          <p className="text-xs text-slate-500 mt-0.5">Dicetak otomatis pada bagian bawah dokumen Jadwal Ujian.</p>
        </div>
        <div className="space-y-2">
          {data.exam.tataTertib.map((rule, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <span className="text-xs font-mono-nums text-slate-400 pt-2.5 w-5 shrink-0">{idx + 1}.</span>
              <input
                type="text"
                value={rule}
                onChange={(e) => {
                  const next = [...data.exam.tataTertib];
                  next[idx] = e.target.value;
                  handleExamField('tataTertib', next);
                }}
                className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
              <button
                type="button"
                onClick={() => handleRemoveRule(idx)}
                className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
                title="Hapus poin"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2 pt-1">
          <input
            type="text"
            value={newRule}
            onChange={(e) => setNewRule(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddRule()}
            placeholder="Tambahkan poin tata tertib baru..."
            className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-800"
          />
          <button
            type="button"
            onClick={handleAddRule}
            className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-300" /> Tambah
          </button>
        </div>
      </div>

      {/* Section 4: Backup & Reset */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-6 space-y-4">
        <div className="border-b border-blue-100 pb-3">
          <h2 className="text-base font-semibold text-[#07225A]">4. Cadangkan & Kelola Data Aplikasi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Semua perubahan tersimpan otomatis di peramban Anda. Gunakan fitur ekspor JSON untuk memindahkan data ke komputer lain.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" /> Ekspor Backup (.json)
          </button>
          <input
            ref={jsonInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJsonFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" /> Impor Backup (.json)
          </button>
          <button
            type="button"
            onClick={() => setConfirmMode('sample')}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" /> Muat Ulang Data Contoh
          </button>
          <button
            type="button"
            onClick={() => setConfirmMode('empty')}
            className="px-4 py-2 text-sm font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" /> Kosongkan Semua Daftar
          </button>
        </div>

        {confirmMode && (
          <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-amber-900">
              {confirmMode === 'sample'
                ? 'Yakin ingin mengganti data saat ini dengan data contoh bawaan?'
                : 'Yakin ingin mengosongkan daftar panitia, pengawas, peserta, dan jadwal? Identitas sekolah tetap disimpan.'}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmMode(null)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmMode === 'sample') {
                    onResetSample();
                    showToast('Data contoh berhasil dimuat ulang.');
                  } else {
                    onClearAll();
                    showToast('Daftar data berhasil dikosongkan.');
                  }
                  setConfirmMode(null);
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sticky Save Bar */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Pastikan menekan tombol simpan setelah memperbarui identitas sekolah, logo, atau nomor SK.
        </p>
        <button
          type="button"
          onClick={() => {
            onSave();
            showToast('Semua pengaturan berhasil disimpan.');
          }}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Save className="w-4 h-4 text-amber-300" /> Simpan Perubahan
        </button>
      </div>
    </div>
  );
};
