import React from 'react';
import {
  FileText,
  IdCard,
  CreditCard,
  CalendarDays,
  Grid2x2Check,
  ClipboardCheck,
  UserCheck,
  UsersRound,
  FileSpreadsheet,
  FileCheck2,
  ArrowLeftRight,
  BookOpenCheck,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Award,
  BadgeCheck,
  Copy,
  Link2,
  KeyRound,
  ArrowRightLeft,
  Check,
  Camera,
} from 'lucide-react';
import { ExamAppData, NavSection } from '../types/exam';
import { detectSupervisorConflicts, formatDateIndo, getUniqueScheduleDates } from '../utils/formatters';
import type { WorkspaceCollaborationProps } from './SetupSchoolPage';

interface OverviewPageProps {
  data: ExamAppData;
  onNavigate: (section: NavSection) => void;
  workspaceCollab?: WorkspaceCollaborationProps;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  data,
  onNavigate,
  workspaceCollab,
}) => {
  const [joinCodeInput, setJoinCodeInput] = React.useState('');
  const [joinBusy, setJoinBusy] = React.useState(false);
  const [joinError, setJoinError] = React.useState<string | null>(null);
  const [collabNotice, setCollabNotice] = React.useState<string | null>(null);

  const showCollabNotice = (msg: string) => {
    setCollabNotice(msg);
    window.setTimeout(() => setCollabNotice(null), 3000);
  };

  const handleCopy = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showCollabNotice(msg);
    } catch {
      showCollabNotice('Gagal menyalin otomatis. Salin kode secara manual.');
    }
  };

  const handleQuickJoin = async () => {
    if (!workspaceCollab) return;
    const clean = joinCodeInput.trim().toUpperCase();
    if (!clean || clean.length < 8) {
      setJoinError('Masukkan kode undangan yang valid (contoh: SMP-XXXXXXXX).');
      return;
    }
    setJoinError(null);
    setJoinBusy(true);
    try {
      await workspaceCollab.onJoinByCode(clean);
      setJoinCodeInput('');
      showCollabNotice('Berhasil terhubung ke Ruang Kerja Bersama!');
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Gagal menghubungkan ke ruang kerja.');
    } finally {
      setJoinBusy(false);
    }
  };

  const isOwner = workspaceCollab
    ? workspaceCollab.activeWorkspaceId === workspaceCollab.currentUserUid
    : true;
  const conflicts = detectSupervisorConflicts(data.schedules, data.rooms, data.supervisorAssignments);
  const examDays = getUniqueScheduleDates(data.schedules);
  const unassignedStudents = data.students.filter((s) => !s.roomId || !s.participantNumber).length;

  const readinessItems = [
    {
      label: 'Identitas Sekolah & Ujian',
      detail: `${data.school.schoolName} · ${data.exam.shortTitle} TA ${data.exam.academicYear}`,
      ready: Boolean(data.school.schoolName && data.exam.examTitle && data.school.principalName),
      target: 'setup' as NavSection,
    },
    {
      label: 'Data Pokok Guru (Induk)',
      detail: `${data.teachers?.length ?? 0} guru terdaftar untuk dipilih ke Panitia & Pengawas`,
      ready: (data.teachers?.length ?? 0) > 0,
      target: 'teachers' as NavSection,
    },
    {
      label: 'Guru Mata Pelajaran & Kelas',
      detail: `${data.subjectTeachers?.length ?? 0} pembagian guru mapel (otomatis mengisi Daftar Nilai)`,
      ready: (data.subjectTeachers?.length ?? 0) > 0,
      target: 'subject-teachers' as NavSection,
    },
    {
      label: 'Susunan Panitia Ujian',
      detail: `${data.committee.length} personel terdaftar`,
      ready: data.committee.length > 0,
      target: 'committee' as NavSection,
    },
    {
      label: 'Data Pengawas Ruang',
      detail: `${data.supervisors.length} guru pengawas`,
      ready: data.supervisors.length > 0,
      target: 'supervisors' as NavSection,
    },
    {
      label: 'Ruang & Peserta Ujian',
      detail: `${data.rooms.length} ruang · ${data.students.length} peserta${unassignedStudents > 0 ? ` (${unassignedStudents} belum diatur ruang)` : ''}`,
      ready: data.rooms.length > 0 && data.students.length > 0 && unassignedStudents === 0,
      target: 'rooms-students' as NavSection,
    },
    {
      label: 'Mata Pelajaran & Jadwal Ujian',
      detail: `${(data.subjects ?? []).length} mata pelajaran · ${data.schedules.length} sesi ujian dalam ${examDays.length} hari`,
      ready: data.schedules.length > 0,
      target: 'schedules' as NavSection,
    },
    {
      label: 'Pemetaan Jadwal Pengawas',
      detail: conflicts.length > 0 ? `${conflicts.length} bentrok jadwal pengawas terdeteksi` : 'Tidak ada jadwal bentrok',
      ready: data.schedules.length > 0 && data.rooms.length > 0 && conflicts.length === 0,
      target: 'doc-jadwal-pengawas' as NavSection,
    },
  ];

  const documentLinks: Array<{
    id: NavSection;
    number: string;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    meta: string;
  }> = [
    {
      id: 'doc-sk',
      number: '01',
      title: 'SK Panitia Ujian',
      desc: 'Surat Keputusan Kepala Sekolah lengkap dengan konsiderans, diktum, dan lampiran susunan panitia serta uraian tugas.',
      icon: FileText,
      meta: `No. ${data.exam.skNumber || '-'} · ${data.committee.length} Panitia`,
    },
    {
      id: 'doc-kartu-panitia',
      number: '02',
      title: 'Kartu Panitia',
      desc: 'Kartu tanda pengenal resmi panitia ujian ukuran ID Card Case B2 (70 × 105 mm) siap cetak dengan jabatan dan pengesahan.',
      icon: IdCard,
      meta: `${data.committee.length} Kartu Panitia`,
    },
    {
      id: 'doc-kartu-peserta',
      number: '03',
      title: 'Kartu Peserta Ujian',
      desc: 'Kartu peserta ujian ukuran ID Card Case B2 (70 × 105 mm) lengkap dengan nomor peserta, kelas, ruang, dan pengesahan kepala sekolah.',
      icon: CreditCard,
      meta: `${data.students.length} Kartu Peserta`,
    },
    {
      id: 'doc-kartu-pengawas',
      number: '04',
      title: 'Kartu Pengawas Ruang',
      desc: 'Kartu tanda pengenal pengawas ukuran ID Card Case B2 (70 × 105 mm) lengkap dengan kode pengawas, ruang tugas, serta TTD & stempel.',
      icon: BadgeCheck,
      meta: `${data.supervisors.length} Kartu Pengawas`,
    },
    {
      id: 'doc-jadwal-ujian',
      number: '05',
      title: 'Jadwal Ujian',
      desc: 'Jadwal pelaksanaan mata pelajaran per hari dan sesi, dilengkapi kop surat resmi dan tata tertib peserta ujian.',
      icon: CalendarDays,
      meta: `${examDays.length} Hari · ${data.schedules.length} Sesi`,
    },
    {
      id: 'doc-jadwal-pengawas',
      number: '06',
      title: 'Jadwal Pengawas Ruang',
      desc: 'Matriks pembagian tugas mengawas per ruang dan sesi beserta generator otomatis, deteksi bentrok, dan daftar kode guru.',
      icon: Grid2x2Check,
      meta: `${data.supervisors.length} Pengawas · ${data.rooms.length} Ruang`,
    },
    {
      id: 'doc-hadir-panitia',
      number: '07',
      title: 'Daftar Hadir Panitia',
      desc: 'Lembar presensi panitia harian maupun rekapitulasi selama periode pelaksanaan ujian sekolah.',
      icon: ClipboardCheck,
      meta: `${data.committee.length} Baris Tanda Tangan`,
    },
    {
      id: 'doc-hadir-pengawas',
      number: '08',
      title: 'Daftar Hadir Pengawas',
      desc: 'Formulir daftar hadir pengawas ruang per hari dan sesi sesuai plotting ruang tugas masing-masing.',
      icon: UserCheck,
      meta: `${examDays.length} Hari Pelaksanaan`,
    },
    {
      id: 'doc-hadir-peserta',
      number: '09',
      title: 'Daftar Hadir Peserta Ujian',
      desc: 'Presensi peserta ujian per ruang dan per mata pelajaran dengan rekap jumlah hadir, tidak hadir, serta pengesahan pengawas.',
      icon: UsersRound,
      meta: `${data.rooms.length} Ruang · Cetak per Sesi`,
    },
    {
      id: 'doc-daftar-nilai',
      number: '10',
      title: 'Daftar Nilai Siswa',
      desc: 'Lembar daftar nilai ujian per rombel (7.1–9.4) atau per ruang untuk satu maupun semua mata pelajaran, lengkap dengan rata-rata dan ekspor Excel.',
      icon: FileSpreadsheet,
      meta: `${data.rombels?.length ?? 12} Rombel · ${data.students.length} Siswa`,
    },
    {
      id: 'doc-ba-pelaksanaan',
      number: '11',
      title: 'Berita Acara Pelaksanaan Ujian',
      desc: 'Berita acara pelaksanaan ujian per ruang dan sesi mata pelajaran lengkap dengan rekap hadir/absen dan pengesahan pengawas.',
      icon: FileCheck2,
      meta: `${data.rooms.length} Ruang · Per Sesi`,
    },
    {
      id: 'doc-ba-pengawas-panitia',
      number: '12',
      title: 'BA LJK: Pengawas → Panitia',
      desc: 'Berita acara serah terima berkas LJK & naskah soal dari Pengawas Ruang kepada Panitia Ujian per sesi.',
      icon: ArrowLeftRight,
      meta: 'Serah Terima per Sesi',
    },
    {
      id: 'doc-ba-panitia-guru',
      number: '13',
      title: 'BA LJK: Panitia → Guru Mapel',
      desc: 'Berita acara penyerahan berkas LJK hasil ujian dari Panitia kepada Guru Mata Pelajaran untuk dikoreksi.',
      icon: ArrowLeftRight,
      meta: 'Rincian per Rombel / Ruang',
    },
    {
      id: 'doc-cover-laporan',
      number: '14',
      title: 'Cover Laporan Ujian',
      desc: 'Halaman sampul resmi & lembar pengesahan laporan hasil pelaksanaan ujian yang ditujukan kepada Kepala Sekolah.',
      icon: BookOpenCheck,
      meta: 'Sampul + Lembar Pengesahan',
    },
    {
      id: 'doc-piagam-juara',
      number: '15',
      title: 'Piagam Juara Kelas (SMP)',
      desc: 'Piagam penghargaan juara kelas bertema pendidikan SMP dengan 6 pilihan template (4 desain modern + 2 klasik) A4 Landscape & hitung juara otomatis dari nilai.',
      icon: Award,
      meta: `${data.certificates?.length ?? 0} Piagam · 6 Template SMP`,
    },
    {
      id: 'doc-dokumentasi',
      number: '16',
      title: 'Dokumentasi Kegiatan',
      desc: 'Upload foto dokumentasi kegiatan ujian per hari (asumsi 2 mapel / 2 foto per hari) dengan kompresi otomatis & cetak lampiran laporan siap PDF.',
      icon: Camera,
      meta: `${(data.documentations ?? []).filter((d) => Boolean(d.imageDataUrl)).length} Foto · ${examDays.length} Hari`,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Summary */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-[#07225A] via-[#1552BF] to-[#F5B731]" />
        <div className="p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-blue-100">
          <div>
            <p className="text-xs font-semibold text-[#0C3B8E]">
              {data.school.schoolName} · Tahun Pelajaran {data.exam.academicYear} · Semester {data.exam.semester}
            </p>
            <h1 className="text-2xl font-bold text-[#07225A] mt-1 text-balance">
              {data.exam.examTitle}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Periode pelaksanaan: {formatDateIndo(data.exam.startDate, true)} s.d.{' '}
              {formatDateIndo(data.exam.endDate, true)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('setup')}
              className="px-4 py-2 text-sm font-medium text-[#0A2E73] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Atur Sekolah & Ujian
            </button>
            <button
              type="button"
              onClick={() => onNavigate('doc-sk')}
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm transition-all whitespace-nowrap cursor-pointer"
            >
              Buka & Cetak SK Panitia
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 p-6 bg-[#F5F9FF]/75">
          <div>
            <p className="text-xs font-semibold text-[#0C3B8E]/80">Personel Panitia</p>
            <p className="text-2xl font-bold text-[#07225A] mt-1 font-mono-nums">
              {data.committee.length}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Terdaftar dalam SK</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#0C3B8E]/80">Pengawas Ruang</p>
            <p className="text-2xl font-bold text-[#07225A] mt-1 font-mono-nums">
              {data.supervisors.length}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Guru & kode pengawas</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#0C3B8E]/80">Peserta & Ruang</p>
            <p className="text-2xl font-bold text-[#07225A] mt-1 font-mono-nums">
              {data.students.length} <span className="text-sm font-normal text-slate-500">/ {data.rooms.length} ruang</span>
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Terdistribusi ke ruang ujian</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#0C3B8E]/80">Jadwal Mata Pelajaran</p>
            <p className="text-2xl font-bold text-[#07225A] mt-1 font-mono-nums">
              {data.schedules.length} <span className="text-sm font-normal text-slate-500">sesi</span>
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{examDays.length} hari pelaksanaan</p>
          </div>
        </div>
      </div>

      {/* Multi-Device Realtime Sync Card */}
      {workspaceCollab && (
        <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-[#F5F9FF]/80 border-b border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white border border-blue-200 flex items-center justify-center shrink-0 mt-0.5">
                <UsersRound className="w-4 h-4 text-[#0C3B8E]" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-[#07225A]">
                    Sinkronisasi Multi-Perangkat (Realtime)
                  </h2>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                      isOwner
                        ? 'bg-blue-50 text-[#07225A] border-blue-200'
                        : 'bg-amber-50 text-amber-900 border-amber-200'
                    }`}
                  >
                    {isOwner ? 'Pemilik Ruang Kerja' : 'Anggota Ruang Kerja Bersama'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {isOwner
                    ? `Akun: ${workspaceCollab.currentUserEmail || workspaceCollab.currentUserUid} · ${workspaceCollab.memberEmails.length} perangkat/email terhubung`
                    : `Terhubung ke data sekolah milik ${workspaceCollab.ownerEmail || workspaceCollab.ownerId} — perubahan langsung sinkron antar perangkat.`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {collabNotice && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg">
                  <Check className="w-3.5 h-3.5" />
                  <span>{collabNotice}</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => onNavigate('setup')}
                className="px-3 py-1.5 text-xs font-semibold text-[#07225A] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                Kelola Tim & Email <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {isOwner ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="p-4 rounded-lg bg-[#F5F9FF]/70 border border-blue-200/80 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-[#07225A]">
                      Undang Perangkat Lain (Gunakan Kode atau Link)
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Perangkat lain cukup buka Link Undangan atau masukkan kode ini setelah login Google dengan email apa saja.
                    </p>
                  </div>
                  {workspaceCollab.joinCode ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1.5 rounded-lg bg-white border border-blue-300 font-mono-nums text-sm font-bold tracking-wider text-[#07225A]">
                        {workspaceCollab.joinCode}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(workspaceCollab.joinCode, 'Kode undangan disalin.')
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-[#07225A] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5 text-[#0C3B8E]" /> Salin Kode
                      </button>
                      {typeof window !== 'undefined' && (
                        <button
                          type="button"
                          onClick={() => {
                            const url = new URL(window.location.href);
                            url.search = `?gabung=${encodeURIComponent(workspaceCollab.joinCode)}`;
                            void handleCopy(url.toString(), 'Link undangan disalin.');
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5 text-amber-300" /> Salin Link Undangan
                        </button>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Menyiapkan kode undangan sekolah...</p>
                  )}
                </div>

                <div className="p-4 rounded-lg bg-slate-50/70 border border-slate-200 space-y-2.5">
                  <label
                    htmlFor="overview-join-code"
                    className="block text-xs font-semibold text-[#07225A]"
                  >
                    Atau Gabung ke Data Sekolah dari Perangkat Utama Lain
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="overview-join-code"
                      type="text"
                      value={joinCodeInput}
                      onChange={(e) => {
                        setJoinCodeInput(e.target.value.toUpperCase());
                        if (joinError) setJoinError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleQuickJoin();
                        }
                      }}
                      placeholder="Contoh: SMP-8K4M2P9Q"
                      disabled={joinBusy}
                      className="flex-1 px-3 py-1.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0C3B8E]"
                    />
                    <button
                      type="button"
                      disabled={joinBusy}
                      onClick={() => void handleQuickJoin()}
                      className="px-3.5 py-1.5 text-xs font-semibold text-[#07225A] bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{joinBusy ? 'Menghubungkan...' : 'Hubungkan'}</span>
                    </button>
                  </div>
                  {joinError && <p className="text-xs text-rose-600">{joinError}</p>}
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-amber-50/60 border border-amber-200">
                <div className="text-xs text-amber-950 space-y-0.5">
                  <p className="font-semibold">Mode Kolaborasi Aktif</p>
                  <p>
                    Setiap perubahan data sekolah, peserta, pengawas, jadwal, maupun nilai yang Anda simpan langsung terbaca di perangkat utama dan perangkat panitia lainnya.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => workspaceCollab.onSelectWorkspace(workspaceCollab.currentUserUid)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#07225A] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" /> Ruang Kerja Pribadi
                  </button>
                  <button
                    type="button"
                    disabled={joinBusy}
                    onClick={async () => {
                      setJoinBusy(true);
                      try {
                        await workspaceCollab.onLeaveSharedWorkspace();
                        showCollabNotice('Berhasil keluar dari ruang kerja bersama.');
                      } finally {
                        setJoinBusy(false);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                  >
                    Keluar Ruang Bersama
                  </button>
                </div>
              </div>
            )}

            {isOwner && workspaceCollab.sharedWorkspaces.length > 0 && (
              <div className="pt-2 border-t border-blue-100 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[#07225A] inline-flex items-center gap-1.5 mr-1">
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#0C3B8E]" /> Pindah ke Sekolah Bersama:
                </span>
                {workspaceCollab.sharedWorkspaces.map((ws) => (
                  <button
                    key={ws.workspaceId}
                    type="button"
                    onClick={() => workspaceCollab.onSelectWorkspace(ws.workspaceId)}
                    className="px-2.5 py-1 rounded-md font-semibold bg-blue-50 text-[#07225A] border border-blue-200 hover:bg-blue-100 cursor-pointer"
                  >
                    {ws.schoolName}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Data Readiness Table */}
      <div className="bg-white border border-blue-200/80 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-[#F5F9FF]/80 border-b border-blue-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#07225A]">Kelengkapan Master Data Terpadu</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Ubah data sekali di menu Master Data, seluruh 16 dokumen cetak akan diperbarui otomatis.
            </p>
          </div>
        </div>
        <div className="divide-y divide-blue-100/70">
          {readinessItems.map((item) => (
            <div
              key={item.label}
              className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F5F9FF]/60 transition-colors"
            >
              <div className="flex items-start sm:items-center gap-3">
                {item.ready ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5 sm:mt-0" />
                )}
                <div>
                  <p className="text-sm font-medium text-slate-900">{item.label}</p>
                  <p className="text-xs text-slate-500">{item.detail}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(item.target)}
                className="self-start sm:self-center text-xs font-semibold text-[#0C3B8E] hover:text-[#07225A] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                Kelola Data <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#07225A]">16 Dokumen Administrasi Siap Cetak</h2>
          <p className="text-sm text-slate-600">
            Pilih dokumen untuk pratinjau ukuran kertas A4/F4, penyesuaian filter rombel/ruang/hari, atau cetak langsung ke PDF.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {documentLinks.map((doc) => {
            const Icon = doc.icon;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => onNavigate(doc.id)}
                className="text-left bg-white border border-blue-200/80 rounded-xl p-5 hover:border-[#F5B731] hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-mono-nums font-bold text-amber-600">
                      {doc.number}.
                    </span>
                    <Icon className="w-4 h-4 text-blue-400 group-hover:text-[#07225A] transition-colors" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 group-hover:text-[#07225A]">
                    {doc.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{doc.desc}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-blue-100/80 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500 truncate">{doc.meta}</span>
                  <span className="text-xs font-semibold text-[#0C3B8E] group-hover:text-[#07225A] inline-flex items-center gap-1 shrink-0">
                    Buka <ArrowRight className="w-3 h-3 text-amber-600" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
