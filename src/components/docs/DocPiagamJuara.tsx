import React, { useMemo, useState } from 'react';
import {
  Printer,
  Plus,
  Trash2,
  Sparkles,
  Award,
  Save,
  Check,
  Edit3,
  X,
  Users,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  CertificateTemplateId,
  ChampionCertificate,
  ExamAppData,
} from '../../types/exam';
import {
  PemkabEmblemSVG,
  PrincipalSignatureStamp,
  SchoolEmblemSVG,
} from '../KopSurat';
import { formatDateIndo } from '../../utils/formatters';

interface DocPiagamJuaraProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
  onSave: () => void;
}

interface TemplateOption {
  id: CertificateTemplateId;
  name: string;
  subtitle: string;
  swatchBg: string;
  swatchBorder: string;
  swatchAccent: string;
}

const CERTIFICATE_TEMPLATES: TemplateOption[] = [
  {
    id: 'modern-executive',
    name: 'Modern Eksekutif Biru & Emas',
    subtitle: 'Pita Diagonal Asimetris · Lencana Emas Geometris',
    swatchBg: 'bg-slate-900',
    swatchBorder: 'border-amber-400',
    swatchAccent: 'bg-blue-500',
  },
  {
    id: 'modern-kurmer',
    name: 'Modern Kurikulum Merdeka',
    subtitle: 'Pita Samping Geometris · Gaya Sekolah Penggerak',
    swatchBg: 'bg-sky-800',
    swatchBorder: 'border-amber-400',
    swatchAccent: 'bg-cyan-400',
  },
  {
    id: 'modern-minimal-gold',
    name: 'Minimalis Swiss Emas Mewah',
    subtitle: 'Bersih & Elegan · Siku Arsitektural & Tipografi Kontras',
    swatchBg: 'bg-white',
    swatchBorder: 'border-amber-600',
    swatchAccent: 'bg-slate-900',
  },
  {
    id: 'modern-emerald',
    name: 'Modern Zamrud & Mint SMP',
    subtitle: 'Gelombang Sudut Berlapis · Sorotan Nama Elegan',
    swatchBg: 'bg-emerald-900',
    swatchBorder: 'border-teal-400',
    swatchAccent: 'bg-amber-400',
  },
  {
    id: 'classic-smp',
    name: 'Klasik Resmi Biru Putih',
    subtitle: 'Bingkai Ganda Tradisional · Gaya Resmi SMP',
    swatchBg: 'bg-blue-950',
    swatchBorder: 'border-amber-500',
    swatchAccent: 'bg-amber-500',
  },
  {
    id: 'royal-prestasi',
    name: 'Klasik Medali Maroon',
    subtitle: 'Bingkai Klasik · Maroon & Emas Antik',
    swatchBg: 'bg-rose-950',
    swatchBorder: 'border-yellow-600',
    swatchAccent: 'bg-yellow-600',
  },
];

const RANK_OPTIONS = [
  'Juara I',
  'Juara II',
  'Juara III',
  'Juara Harapan I',
  'Juara Umum Jenjang',
  'Siswa Berprestasi Akademik',
];

const CornerClassicSVG: React.FC<{
  color: string;
  accent: string;
  positionClass: string;
}> = ({ color, accent, positionClass }) => (
  <svg
    viewBox="0 0 100 100"
    className={`w-20 h-20 pointer-events-none select-none absolute ${positionClass}`}
    fill="none"
    aria-hidden="true"
  >
    <path d="M4 4H68L56 16H16V56L4 68V4Z" fill={color} />
    <path d="M10 10H52L44 18H18V44L10 52V10Z" stroke={accent} strokeWidth="2.5" />
    <circle cx="22" cy="22" r="4" fill={accent} />
    <path d="M4 82L16 70V88H4V82Z" fill={accent} opacity="0.7" />
    <path d="M82 4L70 16H88V4H82Z" fill={accent} opacity="0.7" />
  </svg>
);

const ModernDiagonalCornerSVG: React.FC<{
  darkColor: string;
  midColor: string;
  goldColor: string;
  flip?: boolean;
}> = ({ darkColor, midColor, goldColor, flip = false }) => (
  <svg
    viewBox="0 0 220 140"
    className={`w-40 h-28 pointer-events-none select-none absolute ${
      flip ? 'bottom-0 right-0 rotate-180' : 'top-0 left-0'
    }`}
    fill="none"
    aria-hidden="true"
  >
    <path d="M0 0H180L110 48L0 120V0Z" fill={darkColor} />
    <path d="M0 0H142L86 36L0 92V0Z" fill={midColor} opacity="0.92" />
    <path d="M0 98L94 37L150 0H163L101 41L0 108V98Z" fill={goldColor} />
    <path d="M0 118L112 46L183 0H188L115 48L0 124V118Z" fill={goldColor} opacity="0.55" />
  </svg>
);

const ModernEmeraldWaveSVG: React.FC<{
  darkColor: string;
  midColor: string;
  goldColor: string;
  flip?: boolean;
}> = ({ darkColor, midColor, goldColor, flip = false }) => (
  <svg
    viewBox="0 0 260 120"
    className={`w-48 h-24 pointer-events-none select-none absolute ${
      flip ? 'bottom-0 left-0 rotate-180' : 'top-0 right-0'
    }`}
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M260 0H52C98 28 152 24 192 58C222 84 242 96 260 106V0Z"
      fill={darkColor}
    />
    <path
      d="M260 0H98C136 24 176 20 208 50C234 74 246 82 260 88V0Z"
      fill={midColor}
      opacity="0.88"
    />
    <path
      d="M72 0C114 26 160 23 198 56C226 80 244 92 260 100"
      stroke={goldColor}
      strokeWidth="2.5"
    />
  </svg>
);

const ModernDotPatternSVG: React.FC<{ id: string; color?: string }> = ({
  id,
  color = '#94A3B8',
}) => (
  <svg
    className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-[0.18]"
    aria-hidden="true"
  >
    <defs>
      <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1" fill={color} />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill={`url(#${id})`} />
  </svg>
);

const LaurelMedalSVG: React.FC<{
  rankLabel: string;
  primaryColor: string;
  goldColor: string;
}> = ({ rankLabel, primaryColor, goldColor }) => {
  const shortRank = rankLabel.toUpperCase();
  return (
    <div className="relative inline-flex flex-col items-center justify-center">
      <svg
        viewBox="0 0 160 88"
        className="w-36 h-20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M52 72C32 64 20 46 22 22C30 28 36 38 36 50C42 42 46 32 45 20C54 30 58 44 54 58"
          stroke={goldColor}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M108 72C128 64 140 46 138 22C130 28 124 38 124 50C118 42 114 32 115 20C106 30 102 44 106 58"
          stroke={goldColor}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="80" cy="42" r="28" fill={primaryColor} stroke={goldColor} strokeWidth="3" />
        <circle cx="80" cy="42" r="23" stroke="#FFFFFF" strokeWidth="1" strokeDasharray="3 2" opacity="0.7" />
        <path
          d="M80 20L83 26.5L90 27.5L85 32.3L86.2 39L80 35.8L73.8 39L75 32.3L70 27.5L77 26.5L80 20Z"
          fill={goldColor}
        />
        <path d="M66 64L58 84L72 78L80 85L80 68" fill={primaryColor} stroke={goldColor} strokeWidth="1.2" />
        <path d="M94 64L102 84L88 78L80 85L80 68" fill={primaryColor} stroke={goldColor} strokeWidth="1.2" />
      </svg>
      <span
        className="mt-1 px-4 py-0.5 text-[10px] font-bold tracking-widest uppercase border"
        style={{
          color: primaryColor,
          borderColor: goldColor,
          backgroundColor: '#FFFBEB',
        }}
      >
        {shortRank}
      </span>
    </div>
  );
};

const ModernRankMedallionSVG: React.FC<{
  rankLabel: string;
  primaryColor: string;
  secondaryColor: string;
  goldColor: string;
}> = ({ rankLabel, primaryColor, secondaryColor, goldColor }) => {
  return (
    <div className="inline-flex items-center gap-3.5 px-5 py-2 rounded-xl border bg-white/95 shadow-xs"
      style={{ borderColor: goldColor }}
    >
      <svg viewBox="0 0 56 56" className="w-11 h-11 shrink-0" fill="none" aria-hidden="true">
        <polygon
          points="28,3 48,14 48,38 28,49 8,38 8,14"
          fill={primaryColor}
          stroke={goldColor}
          strokeWidth="2.5"
        />
        <polygon
          points="28,8 43,17 43,35 28,44 13,35 13,17"
          stroke={secondaryColor}
          strokeWidth="1.2"
          opacity="0.7"
        />
        <path
          d="M28 15L30.8 21.2L37.5 22L32.5 26.6L33.9 33.2L28 29.8L22.1 33.2L23.5 26.6L18.5 22L25.2 21.2L28 15Z"
          fill={goldColor}
        />
      </svg>
      <div className="text-left leading-tight">
        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-slate-500">
          PERINGKAT PRESTASI
        </p>
        <p
          className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wide"
          style={{ color: primaryColor }}
        >
          {rankLabel}
        </p>
      </div>
    </div>
  );
};

export const DocPiagamJuara: React.FC<DocPiagamJuaraProps> = ({
  data,
  onUpdate,
  onSave,
}) => {
  const certificates = data.certificates ?? [];
  const [templateId, setTemplateId] = useState<CertificateTemplateId>('modern-executive');
  const [filterRombel, setFilterRombel] = useState<string>('ALL');
  const [issueDate, setIssueDate] = useState<string>(
    data.exam.endDate || data.exam.skDate || new Date().toISOString().slice(0, 10)
  );
  const [showSignatureStamp, setShowSignatureStamp] = useState(true);
  const [showScore, setShowScore] = useState(true);
  const [showCertNumber, setShowCertNumber] = useState(true);
  const [fullBleedPrint, setFullBleedPrint] = useState(true);
  const defaultStudentAffairs = data.committee.find(
    (c) =>
      c.rankOrPosition.toLowerCase().includes('kesiswaan') ||
      c.role.toLowerCase().includes('kesiswaan')
  );
  const studentAffairsName =
    data.school.studentAffairsName !== undefined
      ? data.school.studentAffairsName
      : defaultStudentAffairs?.name ?? '';
  const studentAffairsNip =
    data.school.studentAffairsNip !== undefined
      ? data.school.studentAffairsNip
      : defaultStudentAffairs?.nip ?? '';

  const handleStudentAffairsChange = (
    field: 'studentAffairsName' | 'studentAffairsNip',
    value: string
  ) => {
    const maxLen = field === 'studentAffairsName' ? 150 : 60;
    onUpdate((prev) => ({
      ...prev,
      school: {
        ...prev.school,
        [field]: value.slice(0, maxLen),
      },
    }));
  };
  const [awardReasonPrefix, setAwardReasonPrefix] = useState(
    'Atas ketekunan, kedisiplinan, dan prestasi akademik terbaik dengan meraih peringkat:'
  );
  const [showHomeroomPanel, setShowHomeroomPanel] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const homeroomMap = data.homeroomTeachers ?? {};

  const findHomeroomForRombel = (rombel: string) => {
    if (!rombel) return undefined;
    if (homeroomMap[rombel]) return homeroomMap[rombel];
    const normalized = rombel.trim().toLowerCase();
    const matchedKey = Object.keys(homeroomMap).find(
      (k) => k.trim().toLowerCase() === normalized
    );
    return matchedKey ? homeroomMap[matchedKey] : undefined;
  };

  const handleHomeroomChange = (rombel: string, field: 'name' | 'nip', value: string) => {
    if (isFormOpen && formRombel.trim().toLowerCase() === rombel.trim().toLowerCase()) {
      if (field === 'name') setFormHomeroom(value);
      else setFormHomeroomNip(value);
    }
    onUpdate((prev) => {
      const prevMap = prev.homeroomTeachers ?? {};
      const currentEntry = prevMap[rombel] ?? { name: '', nip: '' };
      const updatedEntry = { ...currentEntry, [field]: value };
      const nextCerts = (prev.certificates ?? []).map((c) => {
        if (c.className !== rombel) return c;
        return {
          ...c,
          homeroomTeacher: field === 'name' ? value || undefined : c.homeroomTeacher,
          homeroomNip: field === 'nip' ? value || undefined : c.homeroomNip,
        };
      });
      return {
        ...prev,
        homeroomTeachers: {
          ...prevMap,
          [rombel]: updatedEntry,
        },
        certificates: nextCerts,
      };
    });
  };

  // Add / Edit Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formRombel, setFormRombel] = useState<string>(data.rombels[0] ?? '7.1');
  const [formStudentId, setFormStudentId] = useState<string>('');
  const [formStudentName, setFormStudentName] = useState<string>('');
  const [formNisn, setFormNisn] = useState<string>('');
  const [formRank, setFormRank] = useState<string>('Juara I');
  const [formAverage, setFormAverage] = useState<string>('');
  const [formCertNumber, setFormCertNumber] = useState<string>('');
  const [formHomeroom, setFormHomeroom] = useState<string>('');
  const [formHomeroomNip, setFormHomeroomNip] = useState<string>('');

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const studentsInFormRombel = useMemo(
    () =>
      data.students
        .filter((s) => s.className === formRombel)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [data.students, formRombel]
  );

  const filteredCertificates = useMemo(() => {
    if (filterRombel === 'ALL') return certificates;
    return certificates.filter((c) => c.className === filterRombel);
  }, [certificates, filterRombel]);

  const openNewForm = () => {
    const defaultRombel =
      filterRombel !== 'ALL' ? filterRombel : data.rombels[0] ?? '7.1';
    const nextIdx = certificates.length + 1;
    const year = new Date(issueDate || Date.now()).getFullYear();
    setEditingId(null);
    setFormRombel(defaultRombel);
    setFormStudentId('');
    setFormStudentName('');
    setFormNisn('');
    setFormRank('Juara I');
    setFormAverage('');
    setFormCertNumber(`421.3/${String(nextIdx).padStart(3, '0')}/PIAGAM/${year}`);
    const defaultHomeroom = findHomeroomForRombel(defaultRombel);
    setFormHomeroom(defaultHomeroom?.name ?? '');
    setFormHomeroomNip(defaultHomeroom?.nip ?? '');
    setIsFormOpen(true);
  };

  const openEditForm = (cert: ChampionCertificate) => {
    const mappedHomeroom = findHomeroomForRombel(cert.className);
    setEditingId(cert.id);
    setFormRombel(cert.className);
    setFormStudentId(cert.studentId ?? '');
    setFormStudentName(cert.studentName);
    setFormNisn(cert.nisn);
    setFormRank(cert.rankLabel);
    setFormAverage(cert.averageScore ?? '');
    setFormCertNumber(cert.certificateNumber);
    setFormHomeroom(cert.homeroomTeacher || mappedHomeroom?.name || '');
    setFormHomeroomNip(cert.homeroomNip || mappedHomeroom?.nip || '');
    setIsFormOpen(true);
  };

  const handleSelectStudentFromRombel = (stuId: string) => {
    setFormStudentId(stuId);
    const stu = data.students.find((s) => s.id === stuId);
    if (stu) {
      setFormStudentName(stu.name);
      setFormNisn(stu.nisn);
      const mapped = findHomeroomForRombel(stu.className || formRombel);
      if (mapped) {
        if (!formHomeroom.trim()) setFormHomeroom(mapped.name ?? '');
        if (!formHomeroomNip.trim()) setFormHomeroomNip(mapped.nip ?? '');
      }
    }
  };

  const handleSaveCertificateItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStudentName.trim()) {
      showToast('Nama peserta didik wajib diisi.');
      return;
    }

    const payload: ChampionCertificate = {
      id: editingId ?? `cert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      certificateNumber:
        formCertNumber.trim() ||
        `421.3/${String(certificates.length + 1).padStart(3, '0')}/PIAGAM`,
      studentId: formStudentId || undefined,
      studentName: formStudentName.trim(),
      nisn: formNisn.trim() || '-',
      className: formRombel,
      rankLabel: formRank.trim() || 'Juara I',
      averageScore: formAverage.trim() || undefined,
      homeroomTeacher: formHomeroom.trim() || undefined,
      homeroomNip: formHomeroomNip.trim() || undefined,
    };

    onUpdate((prev) => {
      const existing = prev.certificates ?? [];
      const next = editingId
        ? existing.map((item) => (item.id === editingId ? payload : item))
        : [...existing, payload];
      return { ...prev, certificates: next };
    });

    setIsFormOpen(false);
    showToast(
      editingId
        ? 'Data piagam berhasil diperbarui.'
        : 'Penerima piagam berhasil ditambahkan.'
    );
  };

  const handleDeleteCertificate = (id: string) => {
    onUpdate((prev) => ({
      ...prev,
      certificates: (prev.certificates ?? []).filter((c) => c.id !== id),
    }));
    showToast('Piagam dihapus dari daftar.');
  };

  const handleClearCertificates = () => {
    onUpdate((prev) => ({
      ...prev,
      certificates: [],
    }));
    showToast('Daftar penerima piagam dikosongkan.');
  };

  // Auto-generate Juara I, II, III per rombel based on data.grades
  const handleAutoRankFromGrades = () => {
    const gradesMap = data.grades ?? {};
    const subjects = Array.from(
      new Set(data.schedules.map((s) => s.subject).filter(Boolean))
    );
    const targetRombels =
      filterRombel === 'ALL' ? data.rombels : [filterRombel];
    const year = new Date(issueDate || Date.now()).getFullYear();

    const generated: ChampionCertificate[] = [];
    let seq = 1;
    let usedActualGrades = false;

    targetRombels.forEach((rb) => {
      const stuList = data.students.filter((s) => s.className === rb);
      if (stuList.length === 0) return;

      const scored = stuList.map((stu) => {
        let total = 0;
        let count = 0;
        subjects.forEach((subj) => {
          const val = gradesMap[`${subj}__${stu.id}`];
          if (val !== undefined && val !== '' && !isNaN(Number(val))) {
            total += Number(val);
            count += 1;
          }
        });
        if (count > 0) usedActualGrades = true;
        return {
          stu,
          count,
          avg: count > 0 ? total / count : 0,
        };
      });

      scored.sort((a, b) => b.avg - a.avg || a.stu.name.localeCompare(b.stu.name));
      const topThree = scored.slice(0, 3);
      const rankNames = ['Juara I', 'Juara II', 'Juara III'];

      const rombelHomeroom = homeroomMap[rb];
      topThree.forEach((item, idx) => {
        const safeRb = rb.replace(/[^a-zA-Z0-9_-]/g, '_');
        generated.push({
          id: `cert_auto_${safeRb}_${idx}_${Date.now()}`,
          certificateNumber: `421.3/${String(seq).padStart(3, '0')}/PIAGAM/${year}`,
          studentId: item.stu.id,
          studentName: item.stu.name,
          nisn: item.stu.nisn,
          className: rb,
          rankLabel: rankNames[idx] ?? `Peringkat ${idx + 1}`,
          averageScore: item.count > 0 ? item.avg.toFixed(1) : undefined,
          homeroomTeacher: rombelHomeroom?.name?.trim() || undefined,
          homeroomNip: rombelHomeroom?.nip?.trim() || undefined,
        });
        seq += 1;
      });
    });

    if (generated.length === 0) {
      showToast('Belum ada data siswa pada rombel yang dipilih.');
      return;
    }

    onUpdate((prev) => {
      if (filterRombel === 'ALL') {
        return { ...prev, certificates: generated };
      }
      const kept = (prev.certificates ?? []).filter(
        (c) => c.className !== filterRombel
      );
      return { ...prev, certificates: [...kept, ...generated] };
    });

    showToast(
      usedActualGrades
        ? `Berhasil menyusun ${generated.length} piagam Juara I–III berdasarkan rekap Daftar Nilai.`
        : `${generated.length} piagam Juara I–III dibuat (nilai belum diisi di menu 9. Daftar Nilai, silakan lengkapi nilai atau edit manual).`
    );
  };

  // Render individual certificate sheet according to selected SMP template
  const renderCertificateCard = (cert: ChampionCertificate, idx: number, total: number) => {
    const isLast = idx === total - 1;
    const examPeriodText = `${data.exam.examTitle} · Semester ${data.exam.semester} · Tahun Pelajaran ${data.exam.academicYear}`;
    const isModernTemplate = templateId.startsWith('modern-');

    const theme = (() => {
      switch (templateId) {
        case 'modern-executive':
          return {
            paperBg: '#FFFFFF',
            outerBorder: '#0F274D',
            innerBorder: '#CBD5E1',
            titleColor: '#0F274D',
            accentColor: '#D97706',
            primaryHex: '#0F274D',
            secondaryHex: '#1D4ED8',
            goldHex: '#D97706',
            nameColor: '#0F172A',
            ribbonBg: 'bg-slate-900 text-amber-300',
          };
        case 'modern-kurmer':
          return {
            paperBg: '#FFFFFF',
            outerBorder: '#0F4C81',
            innerBorder: '#BAE6FD',
            titleColor: '#0F4C81',
            accentColor: '#F59E0B',
            primaryHex: '#0F4C81',
            secondaryHex: '#0284C7',
            goldHex: '#D97706',
            nameColor: '#0F172A',
            ribbonBg: 'bg-sky-800 text-white',
          };
        case 'modern-minimal-gold':
          return {
            paperBg: '#FCFBF8',
            outerBorder: '#1E293B',
            innerBorder: '#B45309',
            titleColor: '#0F172A',
            accentColor: '#B45309',
            primaryHex: '#0F172A',
            secondaryHex: '#475569',
            goldHex: '#B45309',
            nameColor: '#0F172A',
            ribbonBg: 'bg-amber-700 text-white',
          };
        case 'modern-emerald':
          return {
            paperBg: '#FFFFFF',
            outerBorder: '#064E3B',
            innerBorder: '#99F6E4',
            titleColor: '#064E3B',
            accentColor: '#D97706',
            primaryHex: '#064E3B',
            secondaryHex: '#0D9488',
            goldHex: '#D97706',
            nameColor: '#064E3B',
            ribbonBg: 'bg-emerald-900 text-amber-200',
          };
        case 'royal-prestasi':
          return {
            paperBg: '#FFFFFF',
            outerBorder: '#7F1D1D',
            innerBorder: '#CA8A04',
            titleColor: '#7F1D1D',
            accentColor: '#CA8A04',
            primaryHex: '#7F1D1D',
            secondaryHex: '#991B1B',
            goldHex: '#CA8A04',
            nameColor: '#450A0A',
            ribbonBg: 'bg-rose-950 text-amber-100',
          };
        case 'classic-smp':
        default:
          return {
            paperBg: '#FFFFFF',
            outerBorder: '#1E3A8A',
            innerBorder: '#B45309',
            titleColor: '#1E3A8A',
            accentColor: '#B45309',
            primaryHex: '#1E3A8A',
            secondaryHex: '#1D4ED8',
            goldHex: '#B45309',
            nameColor: '#0F172A',
            ribbonBg: 'bg-blue-900 text-white',
          };
      }
    })();

    const SignatureFooter = (
      <div className="relative z-10 grid grid-cols-3 items-start gap-4 pt-3 text-[10.5px] text-slate-900 leading-snug">
        {/* Left: Wakil Kepala Sekolah Bidang Kesiswaan */}
        <div className="text-center -mt-5">
          <p className="text-slate-700">&nbsp;</p>
          <p className="font-semibold">
            Wakil Kepala Sekolah
            <br />
            Bidang Kesiswaan,
          </p>
          <div className="h-11" />
          <p className="font-bold underline">
            {studentAffairsName.trim() || '........................................'}
          </p>
          <p className="font-mono-nums text-[9.5px]">
            NIP. {studentAffairsNip.trim() || '..................................'}
          </p>
        </div>

        {/* Center Lower: Mengetahui Kepala Sekolah */}
        <div className="text-center pt-9">
          <p className="text-slate-700">Mengetahui,</p>
          <p className="font-semibold">Kepala Sekolah,</p>
          <PrincipalSignatureStamp
            school={data.school}
            showDigital={showSignatureStamp}
            heightClass="h-11"
          />
          <p className="font-bold underline">{data.school.principalName}</p>
          <p className="font-mono-nums text-[9.5px]">
            NIP. {data.school.principalNip}
          </p>
        </div>

        {/* Right: Wali Kelas */}
        <div className="text-center -mt-5">
          <p>
            {data.school.city}, {formatDateIndo(issueDate)}
          </p>
          <p className="font-semibold">Wali Kelas {cert.className},</p>
          <div className="h-14" />
          <p className="font-bold underline">
            {cert.homeroomTeacher ||
              homeroomMap[cert.className]?.name ||
              '........................................'}
          </p>
          <p className="font-mono-nums text-[9.5px]">
            NIP.{' '}
            {cert.homeroomNip ||
              homeroomMap[cert.className]?.nip ||
              '..................................'}
          </p>
        </div>
      </div>
    );

    const SchoolHeaderBlock = (
      <div className="relative z-10 flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="w-[74px] h-[74px] flex items-center justify-center shrink-0">
          {data.school.pemkabLogoDataUrl ? (
            <img
              src={data.school.pemkabLogoDataUrl}
              alt="Logo Pemkab"
              referrerPolicy="no-referrer"
              className="w-[70px] h-[70px] object-contain mix-blend-multiply"
            />
          ) : (
            <PemkabEmblemSVG className="w-[70px] h-[70px]" />
          )}
        </div>

        <div className="text-center leading-snug flex-1">
          {data.school.institutionHeader && (
            <p className="text-[14px] font-bold uppercase tracking-wide text-slate-800">
              {data.school.institutionHeader}
            </p>
          )}
          {data.school.departmentHeader && (
            <p className="text-[14px] font-bold uppercase tracking-wide text-slate-800">
              {data.school.departmentHeader}
            </p>
          )}
          <h2
            className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wide mt-0.5"
            style={{ color: theme.titleColor }}
          >
            {data.school.schoolName}
          </h2>
          {(data.school.nss || data.school.nis || data.school.npsn || data.school.accreditation) && (
            <p className="text-[9.5px] font-medium text-slate-600 mt-0.5">
              {[
                [
                  data.school.nss ? `NSS: ${data.school.nss}` : '',
                  data.school.nis ? `NIS: ${data.school.nis}` : '',
                  data.school.npsn ? `NPSN: ${data.school.npsn}` : '',
                ]
                  .filter(Boolean)
                  .join(' / '),
                data.school.accreditation,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          {data.school.address && (
            <p className="text-[9.5px] text-slate-500 mt-0.5">{data.school.address}</p>
          )}
        </div>

        <div className="w-[74px] h-[74px] flex items-center justify-center shrink-0">
          {data.school.logoDataUrl ? (
            <img
              src={data.school.logoDataUrl}
              alt={`Logo ${data.school.schoolName}`}
              referrerPolicy="no-referrer"
              className="w-[70px] h-[70px] object-contain mix-blend-multiply"
            />
          ) : (
            <SchoolEmblemSVG className="w-[70px] h-[70px]" />
          )}
        </div>
      </div>
    );

    const WatermarkLayer = (
      <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.04]">
        {data.school.logoDataUrl ? (
          <img
            src={data.school.logoDataUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-80 h-80 object-contain grayscale"
          />
        ) : (
          <SchoolEmblemSVG className="w-80 h-80" />
        )}
      </div>
    );

    const sheetShellClass = fullBleedPrint
      ? 'paper-sheet-landscape w-[297mm] min-w-[297mm] max-w-[297mm] h-[210mm] border border-slate-200 shadow-sm overflow-hidden print:w-[297mm] print:min-w-0 print:h-[209.5mm] print:border-0 print:shadow-none'
      : 'paper-sheet-landscape w-[297mm] min-w-[297mm] max-w-[297mm] h-[210mm] p-[5mm] border border-slate-200 shadow-sm overflow-hidden print:w-full print:min-w-0 print:h-[199.5mm] print:p-0 print:border-0 print:shadow-none';

    // Special structural layout for Modern Kurikulum Merdeka (Left Geometric Spine)
    if (templateId === 'modern-kurmer') {
      return (
        <div
          key={cert.id}
          className={`${sheetShellClass} font-sans ${!isLast ? 'print-page-break' : ''}`}
          style={{ backgroundColor: '#FFFFFF' }}
        >
          <div className="relative w-full h-full flex overflow-hidden bg-white">
            {/* Left Vertical Architectural Spine */}
            <div
              className="w-20 shrink-0 relative flex flex-col items-center justify-between py-7 text-white overflow-hidden"
              style={{
                background: `linear-gradient(180deg, ${theme.primaryHex} 0%, ${theme.secondaryHex} 100%)`,
              }}
            >
              <svg
                viewBox="0 0 80 420"
                className="absolute inset-0 w-full h-full pointer-events-none opacity-25"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <polygon points="0,0 80,60 80,140 0,80" fill="#FFFFFF" />
                <polygon points="0,180 80,120 80,200 0,260" fill={theme.accentColor} />
                <polygon points="0,310 80,250 80,330 0,390" fill="#FFFFFF" />
              </svg>
              <div className="relative z-10 w-10 h-10 rounded-full bg-white/15 border border-white/40 flex items-center justify-center">
                <Award className="w-5 h-5 text-amber-300" />
              </div>
              <p
                className="relative z-10 text-[10px] font-display font-bold tracking-[0.28em] uppercase text-white/90 whitespace-nowrap"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                KURIKULUM MERDEKA · PRESTASI SMP
              </p>
              <div className="relative z-10 w-2 h-12 rounded-full bg-amber-400" />
            </div>

            {/* Right Main Content Area */}
            <div className="relative flex-1 flex flex-col justify-between px-10 py-7 overflow-hidden">
              <ModernDotPatternSVG id={`dots-kurmer-${cert.id}`} color="#0284C7" />
              {WatermarkLayer}
              {SchoolHeaderBlock}

              <div className="relative z-10 my-auto py-3 text-center space-y-2.5">
                <div className="space-y-1">
                  <p className="text-[10px] font-display font-bold uppercase tracking-[0.28em] text-sky-700">
                    SERTIFIKAT APRESIASI AKADEMIK
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wider text-slate-900">
                    PIAGAM PENGHARGAAN
                  </h1>
                  {showCertNumber && (
                    <p className="text-[11px] font-mono-nums text-slate-500">
                      No. {cert.certificateNumber}
                    </p>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-slate-600 pt-1">
                  Diberikan dengan bangga oleh {data.school.schoolName} kepada:
                </p>

                <div className="py-1.5">
                  <div className="inline-block px-8 py-2 rounded-xl bg-sky-50/80 border border-sky-200">
                    <p className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-slate-900">
                      {cert.studentName}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-700 mt-2 font-medium">
                    <span className="font-mono-nums">
                      NISN: <strong>{cert.nisn || '-'}</strong>
                    </span>
                    <span className="text-slate-300">|</span>
                    <span>
                      Rombel: <strong>Kelas {cert.className}</strong>
                    </span>
                    {showScore && cert.averageScore && (
                      <>
                        <span className="text-slate-300">|</span>
                        <span className="font-mono-nums">
                          Rata-rata Nilai: <strong>{cert.averageScore}</strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-600 max-w-2xl mx-auto">
                  {awardReasonPrefix}
                </p>

                <div className="flex flex-col items-center justify-center pt-0.5">
                  <ModernRankMedallionSVG
                    rankLabel={cert.rankLabel}
                    primaryColor={theme.primaryHex}
                    secondaryColor={theme.secondaryHex}
                    goldColor={theme.goldHex}
                  />
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-800 mt-2">
                    KELAS {cert.className} · {examPeriodText}
                  </p>
                </div>
              </div>

              {SignatureFooter}
            </div>
          </div>
        </div>
      );
    }

    // Modern Swiss Minimalist Gold (modern-minimal-gold)
    if (templateId === 'modern-minimal-gold') {
      return (
        <div
          key={cert.id}
          className={`${sheetShellClass} font-sans ${!isLast ? 'print-page-break' : ''}`}
          style={{ backgroundColor: theme.paperBg }}
        >
          <div
            className="relative w-full h-full flex flex-col justify-between p-[5mm]"
            style={{ backgroundColor: theme.paperBg }}
          >
            {/* Thin Architectural Outer Hairline + Gold Corner Brackets */}
            <div className="relative flex-1 flex flex-col justify-between px-10 py-6 border border-slate-300 overflow-hidden">
              {/* Architectural Corner L-Brackets */}
              <span className="absolute top-2.5 left-2.5 w-8 h-8 border-t-4 border-l-4 border-amber-700" />
              <span className="absolute top-2.5 right-2.5 w-8 h-8 border-t-4 border-r-4 border-amber-700" />
              <span className="absolute bottom-2.5 left-2.5 w-8 h-8 border-b-4 border-l-4 border-amber-700" />
              <span className="absolute bottom-2.5 right-2.5 w-8 h-8 border-b-4 border-r-4 border-amber-700" />

              {WatermarkLayer}
              {SchoolHeaderBlock}

              <div className="relative z-10 text-center my-auto py-3 space-y-2.5">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-3">
                    <span className="h-px w-10 bg-amber-700" />
                    <span className="text-[10px] font-display font-bold uppercase tracking-[0.28em] text-amber-800">
                      PENGHARGAAN PRESTASI SISWA
                    </span>
                    <span className="h-px w-10 bg-amber-700" />
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-[0.14em] text-slate-900">
                    PIAGAM PENGHARGAAN
                  </h1>
                  {showCertNumber && (
                    <p className="text-[11px] font-mono-nums text-slate-500">
                      Nomor: {cert.certificateNumber}
                    </p>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-slate-600">
                  Dianugerahkan kepada peserta didik terbaik:
                </p>

                <div className="py-1">
                  <p className="font-doc text-3xl sm:text-4xl font-bold tracking-wide text-slate-900 inline-block px-8 pb-1.5 border-b-2 border-amber-700">
                    {cert.studentName}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-700 mt-2">
                    <span className="font-mono-nums">
                      NISN: <strong>{cert.nisn || '-'}</strong>
                    </span>
                    <span className="text-amber-700">◆</span>
                    <span>
                      Kelas: <strong>{cert.className}</strong>
                    </span>
                    {showScore && cert.averageScore && (
                      <>
                        <span className="text-amber-700">◆</span>
                        <span className="font-mono-nums">
                          Rata-rata: <strong>{cert.averageScore}</strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-600 max-w-2xl mx-auto">
                  {awardReasonPrefix}
                </p>

                <div className="flex flex-col items-center justify-center pt-0.5">
                  <ModernRankMedallionSVG
                    rankLabel={cert.rankLabel}
                    primaryColor={theme.primaryHex}
                    secondaryColor={theme.secondaryHex}
                    goldColor={theme.goldHex}
                  />
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-800 mt-2">
                    KELAS {cert.className} · {examPeriodText}
                  </p>
                </div>
              </div>

              {SignatureFooter}
            </div>
          </div>
        </div>
      );
    }

    // Modern Executive (diagonal ribbons) & Modern Emerald (layered waves) + Classic Templates
    return (
      <div
        key={cert.id}
        className={`${sheetShellClass} ${
          isModernTemplate ? 'font-sans' : 'font-doc'
        } ${!isLast ? 'print-page-break' : ''}`}
        style={{ backgroundColor: theme.paperBg }}
      >
        <div
          className="relative w-full h-full flex flex-col justify-between p-[4mm] overflow-hidden"
          style={{ backgroundColor: theme.paperBg }}
        >
          {isModernTemplate && (
            <ModernDotPatternSVG
              id={`dots-${templateId}-${cert.id}`}
              color={theme.secondaryHex}
            />
          )}

          {/* Modern Executive Full-Bleed Diagonal Ribbons */}
          {templateId === 'modern-executive' && (
            <>
              <ModernDiagonalCornerSVG
                darkColor={theme.primaryHex}
                midColor={theme.secondaryHex}
                goldColor={theme.goldHex}
              />
              <ModernDiagonalCornerSVG
                darkColor={theme.primaryHex}
                midColor={theme.secondaryHex}
                goldColor={theme.goldHex}
                flip
              />
            </>
          )}

          {/* Modern Emerald Full-Bleed Layered Corner Waves */}
          {templateId === 'modern-emerald' && (
            <>
              <ModernEmeraldWaveSVG
                darkColor={theme.primaryHex}
                midColor={theme.secondaryHex}
                goldColor={theme.goldHex}
              />
              <ModernEmeraldWaveSVG
                darkColor={theme.primaryHex}
                midColor={theme.secondaryHex}
                goldColor={theme.goldHex}
                flip
              />
            </>
          )}

          {/* Outer Frame */}
          <div
            className="relative z-10 flex-1 flex flex-col justify-between p-2.5 overflow-hidden"
            style={{
              border: isModernTemplate
                ? `2px solid ${theme.outerBorder}`
                : `4px solid ${theme.outerBorder}`,
            }}
          >
            {/* Inner Frame */}
            <div
              className="relative flex-1 flex flex-col justify-between px-10 py-6 overflow-hidden"
              style={{
                border: `1.5px solid ${theme.innerBorder}`,
              }}
            >
              {/* Classic Corner Ornaments */}
              {(templateId === 'classic-smp' || templateId === 'royal-prestasi') && (
                <>
                  <CornerClassicSVG
                    color={theme.outerBorder}
                    accent={theme.innerBorder}
                    positionClass="top-0 left-0"
                  />
                  <CornerClassicSVG
                    color={theme.outerBorder}
                    accent={theme.innerBorder}
                    positionClass="top-0 right-0 rotate-90"
                  />
                  <CornerClassicSVG
                    color={theme.outerBorder}
                    accent={theme.innerBorder}
                    positionClass="bottom-0 right-0 rotate-180"
                  />
                  <CornerClassicSVG
                    color={theme.outerBorder}
                    accent={theme.innerBorder}
                    positionClass="bottom-0 left-0 -rotate-90"
                  />
                </>
              )}

              {WatermarkLayer}
              {SchoolHeaderBlock}

              {/* Center Body */}
              <div className="relative z-10 text-center my-auto py-3 space-y-2.5">
                <div>
                  <h1
                    className={`${
                      isModernTemplate ? 'font-display font-extrabold' : 'font-bold'
                    } text-3xl sm:text-4xl uppercase tracking-[0.16em]`}
                    style={{ color: theme.titleColor }}
                  >
                    PIAGAM PENGHARGAAN
                  </h1>
                  {showCertNumber && (
                    <p className="text-[11px] font-mono-nums text-slate-600 mt-1">
                      Nomor: {cert.certificateNumber}
                    </p>
                  )}
                  <div className="flex items-center justify-center gap-3 mt-2">
                    <span
                      className="h-px w-20"
                      style={{ backgroundColor: theme.accentColor }}
                    />
                    <span
                      className={`px-3.5 py-0.5 text-[10px] font-bold uppercase tracking-widest rounded-sm ${theme.ribbonBg}`}
                    >
                      PRESTASI AKADEMIK PESERTA DIDIK SMP
                    </span>
                    <span
                      className="h-px w-20"
                      style={{ backgroundColor: theme.accentColor }}
                    />
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 pt-1">
                  Kepala {data.school.schoolName} dengan bangga memberikan penghargaan kepada:
                </p>

                {/* Student Name */}
                <div className="py-1">
                  <p
                    className={`font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wide inline-block px-8 pb-1 border-b-2 ${
                      templateId === 'modern-emerald' ? 'bg-emerald-50/70 rounded-t-lg pt-1' : ''
                    }`}
                    style={{
                      color: theme.nameColor,
                      borderColor: theme.accentColor,
                    }}
                  >
                    {cert.studentName}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-700 mt-1.5 font-medium">
                    <span className="font-mono-nums">
                      NIS / NISN: <strong>{cert.nisn || '-'}</strong>
                    </span>
                    <span className="text-slate-400">·</span>
                    <span>
                      Kelas / Rombel: <strong>Kelas {cert.className}</strong>
                    </span>
                    {showScore && cert.averageScore && (
                      <>
                        <span className="text-slate-400">·</span>
                        <span className="font-mono-nums">
                          Nilai Rata-rata: <strong>{cert.averageScore}</strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Reason + Rank Medallion */}
                <p className="text-xs text-slate-700 max-w-2xl mx-auto leading-relaxed">
                  {awardReasonPrefix}
                </p>

                <div className="flex flex-col items-center justify-center pt-0.5">
                  {isModernTemplate ? (
                    <ModernRankMedallionSVG
                      rankLabel={cert.rankLabel}
                      primaryColor={theme.primaryHex}
                      secondaryColor={theme.secondaryHex}
                      goldColor={theme.goldHex}
                    />
                  ) : (
                    <LaurelMedalSVG
                      rankLabel={cert.rankLabel}
                      primaryColor={theme.primaryHex}
                      goldColor={theme.goldHex}
                    />
                  )}
                  <p className="text-xs sm:text-[13px] font-bold uppercase tracking-wide text-slate-900 mt-2">
                    KELAS {cert.className} · {examPeriodText}
                  </p>
                  {cert.customNote && (
                    <p className="text-[11px] italic text-slate-600 mt-0.5">
                      {cert.customNote}
                    </p>
                  )}
                </div>
              </div>

              {SignatureFooter}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5 print:space-y-0">
      {/* Force A4 Landscape ONLY when DocPiagamJuara is active */}
      <style media="print">{`@page { size: A4 landscape; margin: ${fullBleedPrint ? '0' : '5mm'}; }`}</style>

      {/* Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-blue-800" />
              15. Piagam Penghargaan Juara Kelas (SMP)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih template piagam bertema pendidikan SMP, ambil juara otomatis dari Daftar Nilai atau isi manual, lalu cetak dalam format A4 Landscape.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {feedback && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <Check className="w-3.5 h-3.5" />
                {feedback}
              </span>
            )}
            <button
              type="button"
              onClick={handleAutoRankFromGrades}
              className="px-3.5 py-2 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" /> Hitung Juara I–III dari Nilai
            </button>
            <button
              type="button"
              onClick={openNewForm}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Penerima
            </button>
            <button
              type="button"
              onClick={() => {
                onSave();
                showToast('Daftar piagam berhasil disimpan.');
              }}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" /> Simpan
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" /> Cetak Piagam ({filteredCertificates.length})
            </button>
          </div>
        </div>

        {/* Template Picker */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-800">
            Pilih Desain Template Piagam SMP (4 Desain Modern + 2 Klasik)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {CERTIFICATE_TEMPLATES.map((tpl) => {
              const active = templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplateId(tpl.id)}
                  className={`p-3 rounded-xl border text-left transition-all flex items-start gap-3 ${
                    active
                      ? 'border-blue-800 bg-blue-50/50 ring-2 ring-blue-800/15'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-10 h-7 rounded border-2 ${tpl.swatchBg} ${tpl.swatchBorder} shrink-0 flex items-center justify-center mt-0.5`}
                  >
                    <span className={`w-3 h-1 rounded-sm ${tpl.swatchAccent}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {tpl.name}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                      {tpl.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter & Display Settings */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Filter Rombel / Kelas
            </label>
            <select
              value={filterRombel}
              onChange={(e) => setFilterRombel(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">Semua Rombel ({certificates.length} piagam)</option>
              {data.rombels.map((rb) => {
                const count = certificates.filter((c) => c.className === rb).length;
                return (
                  <option key={rb} value={rb}>
                    Kelas {rb} ({count})
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Tanggal Penetapan Piagam
            </label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Redaksi Pengantar Prestasi
            </label>
            <input
              type="text"
              value={awardReasonPrefix}
              onChange={(e) => setAwardReasonPrefix(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Nama Wakil Kepala Sekolah Bidang Kesiswaan
            </label>
            <input
              type="text"
              maxLength={150}
              value={studentAffairsName}
              onChange={(e) => handleStudentAffairsChange('studentAffairsName', e.target.value)}
              placeholder="Contoh: Drs. Ahmad Suryadi, M.Pd. (kosongkan untuk isi manual)"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              NIP Wakil Kepala Sekolah Bidang Kesiswaan
            </label>
            <input
              type="text"
              maxLength={60}
              value={studentAffairsNip}
              onChange={(e) => handleStudentAffairsChange('studentAffairsNip', e.target.value)}
              placeholder="19790512 200501 1 004"
              className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {/* Dedicated Wali Kelas per Rombel Settings */}
        <div className="border border-slate-200 rounded-xl bg-slate-50/70 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowHomeroomPanel((v) => !v)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-100/70 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-800 shrink-0" />
              <span className="text-xs font-semibold text-slate-800">
                Pengaturan Nama & NIP Wali Kelas per Rombel
              </span>
              <span className="text-[11px] text-slate-500">
                ({data.rombels.filter((rb) => homeroomMap[rb]?.name?.trim()).length}/{data.rombels.length} kelas terisi — otomatis tampil di tanda tangan kanan piagam)
              </span>
            </div>
            {showHomeroomPanel ? (
              <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
            )}
          </button>

          {showHomeroomPanel && (
            <div className="px-4 pb-4 pt-2 border-t border-slate-200 bg-white">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {(filterRombel === 'ALL' ? data.rombels : [filterRombel]).map((rb) => {
                  const entry = homeroomMap[rb] ?? { name: '', nip: '' };
                  return (
                    <div
                      key={rb}
                      className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5"
                    >
                      <p className="text-[11px] font-bold text-blue-950">Wali Kelas {rb}</p>
                      <input
                        type="text"
                        value={entry.name}
                        onChange={(e) => handleHomeroomChange(rb, 'name', e.target.value)}
                        placeholder={`Nama Wali Kelas ${rb}`}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      />
                      <input
                        type="text"
                        value={entry.nip}
                        onChange={(e) => handleHomeroomChange(rb, 'nip', e.target.value)}
                        placeholder="NIP Wali Kelas (opsional)"
                        className="w-full px-2.5 py-1.5 text-[11px] font-mono-nums border border-slate-300 rounded bg-white"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showSignatureStamp}
              onChange={(e) => setShowSignatureStamp(e.target.checked)}
              className="rounded border-slate-300"
            />
            Tampilkan TTD & Stempel Kepala Sekolah
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showScore}
              onChange={(e) => setShowScore(e.target.checked)}
              className="rounded border-slate-300"
            />
            Tampilkan Nilai Rata-rata
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showCertNumber}
              onChange={(e) => setShowCertNumber(e.target.checked)}
              className="rounded border-slate-300"
            />
            Tampilkan Nomor Piagam
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-[#07225A]">
            <input
              type="checkbox"
              checked={fullBleedPrint}
              onChange={(e) => setFullBleedPrint(e.target.checked)}
              className="rounded border-slate-300"
            />
            Full Kertas A4 (Tanpa Margin Luar)
          </label>
        </div>

        {/* Add/Edit Certificate Modal Inline Form */}
        {isFormOpen && (
          <form
            onSubmit={handleSaveCertificateItem}
            className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wide text-blue-950">
                {editingId ? 'Edit Data Penerima Piagam' : 'Tambah Penerima Piagam Juara Kelas'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Kelas / Rombel
                </label>
                <select
                  value={formRombel}
                  onChange={(e) => {
                    const nextRombel = e.target.value;
                    const mappedHomeroom = findHomeroomForRombel(nextRombel);
                    setFormRombel(nextRombel);
                    setFormStudentId('');
                    setFormHomeroom(mappedHomeroom?.name ?? '');
                    setFormHomeroomNip(mappedHomeroom?.nip ?? '');
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {data.rombels.map((rb) => (
                    <option key={rb} value={rb}>
                      Kelas {rb}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Ambil Cepat dari Data Siswa
                </label>
                <select
                  value={formStudentId}
                  onChange={(e) => handleSelectStudentFromRombel(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">-- Pilih Siswa di Kelas {formRombel} --</option>
                  {studentsInFormRombel.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.nisn})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Nama Lengkap Siswa *
                </label>
                <input
                  type="text"
                  required
                  value={formStudentName}
                  onChange={(e) => setFormStudentName(e.target.value)}
                  placeholder="Contoh: Aisyah Zahra Ramadhani"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  NIS / NISN
                </label>
                <input
                  type="text"
                  value={formNisn}
                  onChange={(e) => setFormNisn(e.target.value)}
                  placeholder="009124002"
                  className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Peringkat / Predikat
                </label>
                <select
                  value={RANK_OPTIONS.includes(formRank) ? formRank : 'CUSTOM'}
                  onChange={(e) => {
                    if (e.target.value !== 'CUSTOM') setFormRank(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {RANK_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Teks Peringkat (Bisa Diedit)
                </label>
                <input
                  type="text"
                  value={formRank}
                  onChange={(e) => setFormRank(e.target.value)}
                  placeholder="Juara I"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Nilai Rata-rata (Opsional)
                </label>
                <input
                  type="text"
                  value={formAverage}
                  onChange={(e) => setFormAverage(e.target.value)}
                  placeholder="92.5"
                  className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Nomor Piagam
                </label>
                <input
                  type="text"
                  value={formCertNumber}
                  onChange={(e) => setFormCertNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Nama Wali Kelas (Opsional)
                </label>
                <input
                  type="text"
                  value={formHomeroom}
                  onChange={(e) => setFormHomeroom(e.target.value)}
                  placeholder="Kosongkan jika tanda tangan wali kelas diisi manual saat cetak"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  NIP Wali Kelas (Opsional)
                </label>
                <input
                  type="text"
                  value={formHomeroomNip}
                  onChange={(e) => setFormHomeroomNip(e.target.value)}
                  placeholder="19850719 201001 2 011"
                  className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
              >
                {editingId ? 'Simpan Perubahan' : 'Tambahkan ke Daftar Piagam'}
              </button>
            </div>
          </form>
        )}

        {/* Compact Recipient Table */}
        {certificates.length > 0 && (
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Daftar Penerima Piagam ({filteredCertificates.length} ditampilkan)
              </span>
              <button
                type="button"
                onClick={handleClearCertificates}
                className="text-[11px] font-medium text-rose-600 hover:text-rose-800"
              >
                Kosongkan Semua
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/70 text-slate-600 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Kelas</th>
                    <th className="py-2 px-3">Peringkat</th>
                    <th className="py-2 px-3">Nama Siswa</th>
                    <th className="py-2 px-3">NISN</th>
                    <th className="py-2 px-3">Rata-rata</th>
                    <th className="py-2 px-3">Wali Kelas</th>
                    <th className="py-2 px-3">No. Piagam</th>
                    <th className="py-2 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCertificates.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-semibold">{c.className}</td>
                      <td className="py-2 px-3 font-semibold text-blue-900">
                        {c.rankLabel}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900">
                        {c.studentName}
                      </td>
                      <td className="py-2 px-3 font-mono-nums text-slate-600">
                        {c.nisn}
                      </td>
                      <td className="py-2 px-3 font-mono-nums text-slate-700">
                        {c.averageScore || '-'}
                      </td>
                      <td className="py-2 px-3 text-slate-700">
                        {c.homeroomTeacher || homeroomMap[c.className]?.name || '-'}
                      </td>
                      <td className="py-2 px-3 font-mono-nums text-slate-600">
                        {c.certificateNumber}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditForm(c)}
                            className="p-1 text-slate-500 hover:text-blue-800 rounded"
                            title="Edit piagam"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCertificate(c.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            title="Hapus piagam"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Printable Certificates Preview */}
      <div className="overflow-x-auto pb-6 space-y-6 print:overflow-visible print:pb-0 print:space-y-0">
        {filteredCertificates.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            <p className="text-sm text-slate-600">
              Belum ada piagam juara kelas pada filter yang dipilih.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleAutoRankFromGrades}
                className="px-4 py-2 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> Hitung Juara I–III Otomatis
              </button>
              <button
                type="button"
                onClick={openNewForm}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Manual
              </button>
            </div>
          </div>
        ) : (
          filteredCertificates.map((cert, idx) =>
            renderCertificateCard(cert, idx, filteredCertificates.length)
          )
        )}
      </div>
    </div>
  );
};
