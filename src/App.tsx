import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  Users,
  UserCheck,
  DoorOpen,
  CalendarClock,
  FileText,
  IdCard,
  CreditCard,
  CalendarDays,
  Grid2x2Check,
  ClipboardCheck,
  ClipboardList,
  UsersRound,
  FileSpreadsheet,
  FileCheck2,
  ArrowLeftRight,
  BookOpenCheck,
  Menu,
  X,
  Printer,
  GraduationCap,
  Save,
  Check,
  Award,
  BadgeCheck,
  LogOut,
  BookUser,
  BookOpen,
  Camera,
} from 'lucide-react';
import { ExamAppData, NavSection } from './types/exam';
import { createEmptyExamData, DEFAULT_EXAM_DATA, DEFAULT_ROMBELS } from './data/defaultData';
import { OverviewPage } from './components/OverviewPage';
import { SetupSchoolPage, type WorkspaceCollaborationProps } from './components/SetupSchoolPage';
import { TeachersPage } from './components/TeachersPage';
import { StudentsPage } from './components/StudentsPage';
import { SubjectTeachersPage } from './components/SubjectTeachersPage';
import { CommitteePage } from './components/CommitteePage';
import { SupervisorsPage } from './components/SupervisorsPage';
import { RoomsStudentsPage } from './components/RoomsStudentsPage';
import { SchedulePage } from './components/SchedulePage';
import { DocSKPanitia } from './components/docs/DocSKPanitia';
import { DocKartuPanitia } from './components/docs/DocKartuPanitia';
import { DocKartuPeserta } from './components/docs/DocKartuPeserta';
import { DocJadwalUjian } from './components/docs/DocJadwalUjian';
import { DocJadwalPengawas } from './components/docs/DocJadwalPengawas';
import { DocDaftarHadirPanitia } from './components/docs/DocDaftarHadirPanitia';
import { DocDaftarHadirPengawas } from './components/docs/DocDaftarHadirPengawas';
import { DocDaftarHadirPeserta } from './components/docs/DocDaftarHadirPeserta';
import { DocDaftarNilai } from './components/docs/DocDaftarNilai';
import { DocBeritaAcara } from './components/docs/DocBeritaAcara';
import { DocCoverLaporan } from './components/docs/DocCoverLaporan';
import { DocPiagamJuara } from './components/docs/DocPiagamJuara';
import { DocKartuPengawas } from './components/docs/DocKartuPengawas';
import { DocDokumentasi } from './components/docs/DocDokumentasi';
import { LandingLoginPage } from './components/LandingLoginPage';
import {
  auth,
  onAuthStateChanged,
  signOut,
  type User,
} from './firebase';
import {
  addWorkspaceMemberEmail,
  computeExamDataFingerprint,
  createEmptyExistingIdsMap,
  ensureWorkspaceJoinCode,
  ExistingIdsMap,
  joinWorkspaceByCode,
  leaveSharedWorkspace,
  regenerateWorkspaceJoinCode,
  removeWorkspaceMemberEmail,
  SharedWorkspaceSummary,
  subscribeToSharedWorkspaces,
  subscribeToWorkspaceMembers,
  subscribeToWorkspaceRealtime,
  syncExamDataToFirestore,
  syncLegacyMemberEmails,
  WorkspaceMeta,
} from './services/examSync';

const STORAGE_KEY = 'sipanitia_ujian_data_v1';
const PENDING_JOIN_CODE_KEY = 'sipanitia_pending_join_code';

function getWorkspacePrefKey(uid: string): string {
  return `sipanitia_active_workspace_${uid}`;
}

function getWorkspaceCacheKey(workspaceId: string): string {
  return `${STORAGE_KEY}_${workspaceId}`;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'setup' | 'master' | 'docs';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Beranda & Ringkasan', icon: LayoutDashboard, group: 'setup' },
  { id: 'setup', label: 'Sekolah & Jenis Ujian', icon: Building2, group: 'setup' },

  { id: 'teachers', label: 'Data Guru (Pokok)', icon: BookUser, group: 'master' },
  { id: 'students', label: 'Data Siswa', icon: GraduationCap, group: 'master' },
  { id: 'subject-teachers', label: 'Guru Mata Pelajaran', icon: BookOpen, group: 'master' },
  { id: 'committee', label: 'Data Panitia', icon: Users, group: 'master' },
  { id: 'supervisors', label: 'Data Pengawas', icon: UserCheck, group: 'master' },
  { id: 'rooms-students', label: 'Rombel, Ruang & Peserta', icon: DoorOpen, group: 'master' },
  { id: 'schedules', label: 'Jadwal Pelajaran', icon: CalendarClock, group: 'master' },

  { id: 'doc-sk', label: '1. SK Panitia', icon: FileText, group: 'docs' },
  { id: 'doc-kartu-panitia', label: '2. Kartu Panitia', icon: IdCard, group: 'docs' },
  { id: 'doc-kartu-peserta', label: '3. Kartu Peserta', icon: CreditCard, group: 'docs' },
  { id: 'doc-kartu-pengawas', label: '4. Kartu Pengawas', icon: BadgeCheck, group: 'docs' },
  { id: 'doc-jadwal-ujian', label: '5. Jadwal Ujian', icon: CalendarDays, group: 'docs' },
  { id: 'doc-jadwal-pengawas', label: '6. Jadwal Pengawas', icon: Grid2x2Check, group: 'docs' },
  { id: 'doc-hadir-panitia', label: '7. Hadir Panitia', icon: ClipboardCheck, group: 'docs' },
  { id: 'doc-hadir-pengawas', label: '8. Hadir Pengawas', icon: ClipboardList, group: 'docs' },
  { id: 'doc-hadir-peserta', label: '9. Hadir Peserta', icon: UsersRound, group: 'docs' },
  { id: 'doc-daftar-nilai', label: '10. Daftar Nilai Siswa', icon: FileSpreadsheet, group: 'docs' },
  { id: 'doc-ba-pelaksanaan', label: '11. BA Pelaksanaan Ujian', icon: FileCheck2, group: 'docs' },
  { id: 'doc-ba-pengawas-panitia', label: '12. BA LJK → Panitia', icon: ArrowLeftRight, group: 'docs' },
  { id: 'doc-ba-panitia-guru', label: '13. BA LJK → Guru Mapel', icon: ArrowLeftRight, group: 'docs' },
  { id: 'doc-cover-laporan', label: '14. Cover Laporan', icon: BookOpenCheck, group: 'docs' },
  { id: 'doc-piagam-juara', label: '15. Piagam Juara Kelas', icon: Award, group: 'docs' },
  { id: 'doc-dokumentasi', label: '16. Dokumentasi Kegiatan', icon: Camera, group: 'docs' },
];

function loadDataFromStorageKey(storageKey: string): ExamAppData {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_EXAM_DATA;
    const parsed = JSON.parse(raw) as Partial<ExamAppData>;
    if (!parsed.school || !parsed.exam) return DEFAULT_EXAM_DATA;
    return {
      ...DEFAULT_EXAM_DATA,
      ...parsed,
      school: {
        ...DEFAULT_EXAM_DATA.school,
        ...parsed.school,
      },
      teachers: Array.isArray(parsed.teachers)
        ? parsed.teachers
        : DEFAULT_EXAM_DATA.teachers,
      subjectTeachers: Array.isArray(parsed.subjectTeachers)
        ? parsed.subjectTeachers
        : DEFAULT_EXAM_DATA.subjectTeachers,
      rombels:
        Array.isArray(parsed.rombels) && parsed.rombels.length > 0
          ? parsed.rombels
          : DEFAULT_ROMBELS,
      subjects: Array.isArray(parsed.subjects)
        ? parsed.subjects
        : DEFAULT_EXAM_DATA.subjects,
      documentations: Array.isArray(parsed.documentations)
        ? parsed.documentations
        : DEFAULT_EXAM_DATA.documentations,
    };
  } catch {
    return DEFAULT_EXAM_DATA;
  }
}

function loadInitialData(): ExamAppData {
  return loadDataFromStorageKey(STORAGE_KEY);
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [sharedWorkspaces, setSharedWorkspaces] = useState<SharedWorkspaceSummary[]>([]);
  const [workspaceMeta, setWorkspaceMeta] = useState<WorkspaceMeta | null>(null);
  const [liveMemberEmails, setLiveMemberEmails] = useState<string[]>([]);
  const [membersLoaded, setMembersLoaded] = useState(false);
  const [pendingInvitePrompt, setPendingInvitePrompt] = useState<SharedWorkspaceSummary | null>(null);
  const [data, setData] = useState<ExamAppData>(loadInitialData);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<Error | null>(null);

  const dataRef = useRef<ExamAppData>(data);
  dataRef.current = data;

  const activeWorkspaceIdRef = useRef<string | null>(activeWorkspaceId);
  activeWorkspaceIdRef.current = activeWorkspaceId;

  const cloudReadyRef = useRef(false);
  const localDirtyRef = useRef(false);
  const localMutationSeqRef = useRef(0);
  const syncInFlightRef = useRef(false);
  const pendingFlushRef = useRef(false);
  const prevSyncedDataRef = useRef<ExamAppData | null>(null);
  const existingIdsRef = useRef<ExistingIdsMap>(createEmptyExistingIdsMap());
  const lastCloudFingerprintRef = useRef<string>('');
  const ensuredJoinCodeForRef = useRef<string | null>(null);
  const migratedLegacyForRef = useRef<string | null>(null);
  const joinProcessingRef = useRef(false);

  if (syncError) {
    throw syncError;
  }

  // Wrapper for all user-triggered state updates so local mutations sync cleanly without echo loops
  const updateExamData = useCallback((updater: React.SetStateAction<ExamAppData>) => {
    localDirtyRef.current = true;
    localMutationSeqRef.current += 1;
    setData(updater);
  }, []);

  // Capture invite link code (?gabung=SMP-... or ?join=SMP-...) before OAuth redirect/popup
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      const rawCode = url.searchParams.get('gabung') ?? url.searchParams.get('join');
      if (rawCode) {
        const cleanCode = rawCode.trim().toUpperCase();
        if (/^[A-Z0-9_-]{8,32}$/.test(cleanCode)) {
          sessionStorage.setItem(PENDING_JOIN_CODE_KEY, cleanCode);
        }
        url.searchParams.delete('gabung');
        url.searchParams.delete('join');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // Ignore URL/sessionStorage errors
    }
  }, []);

  // Observe Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      const hasPasswordProvider =
        user?.providerData.some((p) => p.providerId === 'password') ?? false;
      if (user && (user.emailVerified || hasPasswordProvider)) {
        setFirebaseUser(user);
        setIsAuthenticated(true);
      } else {
        if (user) {
          void signOut(auth);
        }
        setFirebaseUser(null);
        setIsAuthenticated(false);
      }
    });
    return () => unsub();
  }, []);

  const resetSyncStateForWorkspace = useCallback(
    (targetWorkspaceId: string, ownerUid?: string) => {
      cloudReadyRef.current = false;
      localDirtyRef.current = false;
      pendingFlushRef.current = false;
      syncInFlightRef.current = false;
      prevSyncedDataRef.current = null;
      existingIdsRef.current = createEmptyExistingIdsMap();
      lastCloudFingerprintRef.current = '';
      setWorkspaceMeta(null);
      const wsKey = getWorkspaceCacheKey(targetWorkspaceId);
      const hasWsCache = Boolean(localStorage.getItem(wsKey));
      const cached = hasWsCache
        ? loadDataFromStorageKey(wsKey)
        : ownerUid && targetWorkspaceId === ownerUid
        ? loadDataFromStorageKey(STORAGE_KEY)
        : DEFAULT_EXAM_DATA;
      setData(cached);
    },
    []
  );

  const switchWorkspace = useCallback(
    (targetWorkspaceId: string) => {
      if (!firebaseUser) return;
      try {
        localStorage.setItem(getWorkspacePrefKey(firebaseUser.uid), targetWorkspaceId);
      } catch {
        // Ignore storage quota errors
      }
      setPendingInvitePrompt(null);
      resetSyncStateForWorkspace(targetWorkspaceId, firebaseUser.uid);
      setActiveWorkspaceId(targetWorkspaceId);
    },
    [firebaseUser, resetSyncStateForWorkspace]
  );

  // Discover shared workspaces and resolve activeWorkspaceId on sign-in
  useEffect(() => {
    if (!firebaseUser) {
      setActiveWorkspaceId(null);
      setSharedWorkspaces([]);
      setWorkspaceMeta(null);
      setPendingInvitePrompt(null);
      return;
    }

    const uid = firebaseUser.uid;
    const verifiedEmail =
      firebaseUser.email && firebaseUser.emailVerified
        ? firebaseUser.email.trim().toLowerCase()
        : '';

    if (!verifiedEmail) {
      setSharedWorkspaces([]);
      setActiveWorkspaceId(uid);
      return;
    }

    const unsub = subscribeToSharedWorkspaces(
      verifiedEmail,
      uid,
      (list) => {
        setSharedWorkspaces(list);
        const currentActive = activeWorkspaceIdRef.current;
        let savedPref: string | null = null;
        try {
          savedPref = localStorage.getItem(getWorkspacePrefKey(uid));
        } catch {
          savedPref = null;
        }

        if (!currentActive) {
          let initialTarget = uid;
          if (savedPref === uid) {
            initialTarget = uid;
          } else if (savedPref && list.some((w) => w.workspaceId === savedPref)) {
            initialTarget = savedPref;
          } else if (list.length > 0) {
            initialTarget = list[0].workspaceId;
          }
          resetSyncStateForWorkspace(initialTarget, uid);
          setActiveWorkspaceId(initialTarget);
          return;
        }

        if (currentActive !== uid && !list.some((w) => w.workspaceId === currentActive)) {
          try {
            localStorage.removeItem(getWorkspacePrefKey(uid));
          } catch {
            // Ignore
          }
          resetSyncStateForWorkspace(uid, uid);
          setActiveWorkspaceId(uid);
          setSavedNotice('Akses ruang kerja bersama berakhir; beralih ke ruang kerja pribadi.');
          window.setTimeout(() => setSavedNotice(null), 4000);
          return;
        }

        if (currentActive === uid && list.length > 0 && savedPref !== uid) {
          const invite = list[0];
          if (!localDirtyRef.current) {
            resetSyncStateForWorkspace(invite.workspaceId, uid);
            setActiveWorkspaceId(invite.workspaceId);
            setSavedNotice(`Terhubung ke Ruang Kerja Bersama: ${invite.schoolName}`);
            window.setTimeout(() => setSavedNotice(null), 4000);
          } else {
            setPendingInvitePrompt(invite);
          }
        }
      },
      () => {
        if (!activeWorkspaceIdRef.current) {
          setActiveWorkspaceId(uid);
        }
      }
    );

    return () => unsub();
  }, [firebaseUser, resetSyncStateForWorkspace]);

  // Auto-join shared workspace if user opened an invite link (?gabung=CODE)
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.email || !firebaseUser.emailVerified) return;
    if (joinProcessingRef.current) return;

    let pendingCode: string | null = null;
    try {
      pendingCode = sessionStorage.getItem(PENDING_JOIN_CODE_KEY);
      if (pendingCode) {
        sessionStorage.removeItem(PENDING_JOIN_CODE_KEY);
      }
    } catch {
      pendingCode = null;
    }

    if (!pendingCode) return;

    joinProcessingRef.current = true;
    const userEmail = firebaseUser.email;
    const userUid = firebaseUser.uid;
    void joinWorkspaceByCode(pendingCode, userEmail, userUid)
      .then((summary) => {
        if (summary.workspaceId === userUid) {
          setSavedNotice('Anda adalah pemilik ruang kerja dari kode undangan tersebut.');
          window.setTimeout(() => setSavedNotice(null), 4000);
          return;
        }
        setSharedWorkspaces((prev) =>
          prev.some((w) => w.workspaceId === summary.workspaceId) ? prev : [summary, ...prev]
        );
        switchWorkspace(summary.workspaceId);
        setSavedNotice(`Berhasil terhubung ke Ruang Kerja: ${summary.schoolName}`);
        window.setTimeout(() => setSavedNotice(null), 4500);
      })
      .catch((err) => {
        setSavedNotice(
          err instanceof Error ? err.message : 'Kode undangan tidak ditemukan atau tidak valid.'
        );
        window.setTimeout(() => setSavedNotice(null), 4500);
      })
      .finally(() => {
        joinProcessingRef.current = false;
      });
  }, [firebaseUser, switchWorkspace]);

  // Live subscription to members subcollection when viewing own workspace
  useEffect(() => {
    if (!firebaseUser || !activeWorkspaceId || activeWorkspaceId !== firebaseUser.uid) {
      setLiveMemberEmails([]);
      setMembersLoaded(false);
      return;
    }

    const unsub = subscribeToWorkspaceMembers(activeWorkspaceId, (emails) => {
      setLiveMemberEmails(emails);
      setMembersLoaded(true);
    });
    return () => {
      setLiveMemberEmails([]);
      setMembersLoaded(false);
      unsub();
    };
  }, [firebaseUser, activeWorkspaceId]);

  // Ensure shareable joinCode exists and migrate legacy memberEmails once per workspace session
  useEffect(() => {
    if (
      !firebaseUser ||
      !activeWorkspaceId ||
      activeWorkspaceId !== firebaseUser.uid ||
      !workspaceMeta ||
      workspaceMeta.workspaceId !== activeWorkspaceId
    ) {
      return;
    }

    const ownerEmail = firebaseUser.email ?? workspaceMeta.ownerEmail;
    const schoolName = dataRef.current.school.schoolName;

    if (ensuredJoinCodeForRef.current !== activeWorkspaceId) {
      ensuredJoinCodeForRef.current = activeWorkspaceId;
      void ensureWorkspaceJoinCode(
        activeWorkspaceId,
        workspaceMeta.joinCode,
        ownerEmail,
        schoolName
      )
        .then((code) => {
          setWorkspaceMeta((prev) =>
            prev && prev.workspaceId === activeWorkspaceId ? { ...prev, joinCode: code } : prev
          );
        })
        .catch(() => {
          ensuredJoinCodeForRef.current = null;
        });
    }

    if (
      workspaceMeta.memberEmails.length > 0 &&
      migratedLegacyForRef.current !== activeWorkspaceId
    ) {
      migratedLegacyForRef.current = activeWorkspaceId;
      void syncLegacyMemberEmails(
        activeWorkspaceId,
        workspaceMeta.memberEmails,
        firebaseUser.uid,
        ownerEmail,
        schoolName
      );
    }
  }, [firebaseUser, activeWorkspaceId, workspaceMeta]);

  // Subscribe to Cloud Firestore real-time updates for the active workspace (own or shared)
  useEffect(() => {
    if (!firebaseUser || !activeWorkspaceId) {
      cloudReadyRef.current = false;
      prevSyncedDataRef.current = null;
      existingIdsRef.current = createEmptyExistingIdsMap();
      lastCloudFingerprintRef.current = '';
      return;
    }

    const targetWorkspaceId = activeWorkspaceId;
    const isOwner = targetWorkspaceId === firebaseUser.uid;
    cloudReadyRef.current = false;

    const unsub = subscribeToWorkspaceRealtime(targetWorkspaceId, {
      allowSeed: isOwner,
      ownerEmail: firebaseUser.email ?? '',
      getSeedData: () => dataRef.current,
      onRemoteData: ({ data: remoteData, existingIds, fingerprint, meta }) => {
        existingIdsRef.current = existingIds;
        cloudReadyRef.current = true;
        setWorkspaceMeta(meta);

        const currentLocalFingerprint = computeExamDataFingerprint(
          targetWorkspaceId,
          dataRef.current
        );
        if (
          fingerprint === currentLocalFingerprint ||
          fingerprint === lastCloudFingerprintRef.current
        ) {
          prevSyncedDataRef.current = remoteData;
          lastCloudFingerprintRef.current = fingerprint;
          return;
        }

        // If user made a local edit before cloudReady became true, flush it now instead of dropping or clobbering it
        if (localDirtyRef.current) {
          window.setTimeout(() => {
            if (cloudReadyRef.current && localDirtyRef.current) {
              void flushSyncToCloudRef.current(dataRef.current);
            }
          }, 50);
          return;
        }

        prevSyncedDataRef.current = remoteData;
        lastCloudFingerprintRef.current = fingerprint;
        setData(remoteData);
      },
      onSyncState: () => {
        // Sync state handled silently without cluttering UI
      },
      onError: (err) => {
        if (!isOwner) {
          try {
            localStorage.removeItem(getWorkspacePrefKey(firebaseUser.uid));
          } catch {
            // Ignore
          }
          resetSyncStateForWorkspace(firebaseUser.uid, firebaseUser.uid);
          setActiveWorkspaceId(firebaseUser.uid);
          setSavedNotice('Akses ruang kerja bersama tidak tersedia; beralih ke ruang kerja pribadi.');
          window.setTimeout(() => setSavedNotice(null), 4000);
          return;
        }
        setSyncError(err);
      },
    });

    return () => {
      cloudReadyRef.current = false;
      unsub();
    };
  }, [firebaseUser, activeWorkspaceId, resetSyncStateForWorkspace]);

  // Persist to localStorage on every data change
  useEffect(() => {
    try {
      const serialized = JSON.stringify(data);
      if (activeWorkspaceId) {
        localStorage.setItem(getWorkspaceCacheKey(activeWorkspaceId), serialized);
      }
      if (!activeWorkspaceId || activeWorkspaceId === firebaseUser?.uid) {
        localStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch {
      // Ignore quota errors
    }
  }, [data, activeWorkspaceId, firebaseUser]);

  const flushSyncToCloud = useCallback(
    async (targetData: ExamAppData): Promise<boolean> => {
      if (!firebaseUser || !activeWorkspaceId || !cloudReadyRef.current) return false;
      if (syncInFlightRef.current) {
        pendingFlushRef.current = true;
        return false;
      }

      const mutationSeqAtStart = localMutationSeqRef.current;
      syncInFlightRef.current = true;
      pendingFlushRef.current = false;
      let succeeded = false;
      try {
        const result = await syncExamDataToFirestore(
          activeWorkspaceId,
          targetData,
          prevSyncedDataRef.current,
          existingIdsRef.current
        );
        existingIdsRef.current = result.nextIds;
        prevSyncedDataRef.current = result.normalizedData;
        lastCloudFingerprintRef.current = result.fingerprint;

        if (localMutationSeqRef.current === mutationSeqAtStart) {
          localDirtyRef.current = false;
        }
        succeeded = true;
        return true;
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
        return false;
      } finally {
        syncInFlightRef.current = false;
        if (
          succeeded &&
          (localDirtyRef.current || pendingFlushRef.current) &&
          cloudReadyRef.current
        ) {
          pendingFlushRef.current = false;
          window.setTimeout(() => {
            void flushSyncToCloud(dataRef.current);
          }, 150);
        }
      }
    },
    [firebaseUser, activeWorkspaceId]
  );

  const flushSyncToCloudRef = useRef(flushSyncToCloud);
  flushSyncToCloudRef.current = flushSyncToCloud;

  // Debounced auto-sync to Cloud Firestore when local changes occur
  useEffect(() => {
    if (!firebaseUser || !activeWorkspaceId || !localDirtyRef.current || !cloudReadyRef.current)
      return;
    const timer = window.setTimeout(() => {
      void flushSyncToCloud(dataRef.current);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [data, firebaseUser, activeWorkspaceId, flushSyncToCloud]);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    if (firebaseUser) {
      try {
        await signOut(auth);
      } catch {
        // Ignore signOut errors on teardown
      }
      setFirebaseUser(null);
    }
    setIsAuthenticated(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const effectiveMemberEmails = membersLoaded
    ? liveMemberEmails
    : workspaceMeta?.memberEmails ?? [];

  const handleAddMemberEmail = async (email: string) => {
    if (!firebaseUser || !activeWorkspaceId) return;
    const updated = await addWorkspaceMemberEmail(
      activeWorkspaceId,
      email,
      effectiveMemberEmails,
      firebaseUser.uid,
      firebaseUser.email ?? '',
      dataRef.current.school.schoolName
    );
    setLiveMemberEmails(updated);
    setMembersLoaded(true);
    setWorkspaceMeta((prev) =>
      prev
        ? { ...prev, memberEmails: updated }
        : {
            workspaceId: activeWorkspaceId,
            ownerId: firebaseUser.uid,
            ownerEmail: firebaseUser.email ?? '',
            joinCode: '',
            memberEmails: updated,
          }
    );
  };

  const handleRemoveMemberEmail = async (email: string) => {
    if (!firebaseUser || !activeWorkspaceId) return;
    const updated = await removeWorkspaceMemberEmail(
      activeWorkspaceId,
      email,
      effectiveMemberEmails
    );
    setLiveMemberEmails(updated);
    setMembersLoaded(true);
    setWorkspaceMeta((prev) => (prev ? { ...prev, memberEmails: updated } : prev));
  };

  const handleJoinByCode = async (code: string) => {
    if (!firebaseUser || !firebaseUser.email || !firebaseUser.emailVerified) {
      throw new Error('Gunakan akun Google terverifikasi untuk bergabung ke sekolah lain.');
    }
    const summary = await joinWorkspaceByCode(code, firebaseUser.email, firebaseUser.uid);
    if (summary.workspaceId === firebaseUser.uid) {
      setSavedNotice('Kode tersebut adalah milik ruang kerja Anda sendiri.');
      window.setTimeout(() => setSavedNotice(null), 3500);
      return;
    }
    setSharedWorkspaces((prev) =>
      prev.some((w) => w.workspaceId === summary.workspaceId) ? prev : [summary, ...prev]
    );
    switchWorkspace(summary.workspaceId);
    setSavedNotice(`Terhubung ke Ruang Kerja: ${summary.schoolName}`);
    window.setTimeout(() => setSavedNotice(null), 4000);
  };

  const handleRegenerateJoinCode = async () => {
    if (!firebaseUser || !activeWorkspaceId || activeWorkspaceId !== firebaseUser.uid) return;
    const nextCode = await regenerateWorkspaceJoinCode(
      activeWorkspaceId,
      workspaceMeta?.joinCode ?? '',
      firebaseUser.email ?? '',
      dataRef.current.school.schoolName
    );
    setWorkspaceMeta((prev) => (prev ? { ...prev, joinCode: nextCode } : prev));
    setSavedNotice(`Kode undangan baru dibuat: ${nextCode}`);
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleLeaveSharedWorkspace = async () => {
    if (!firebaseUser || !activeWorkspaceId || activeWorkspaceId === firebaseUser.uid) return;
    if (!firebaseUser.email) return;
    const leftId = activeWorkspaceId;
    await leaveSharedWorkspace(leftId, firebaseUser.email);
    setSharedWorkspaces((prev) => prev.filter((w) => w.workspaceId !== leftId));
    try {
      localStorage.removeItem(getWorkspacePrefKey(firebaseUser.uid));
    } catch {
      // Ignore
    }
    switchWorkspace(firebaseUser.uid);
    setSavedNotice('Berhasil keluar dari ruang kerja bersama.');
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleManualSave = async () => {
    try {
      const serialized = JSON.stringify(data);
      if (activeWorkspaceId) {
        localStorage.setItem(getWorkspaceCacheKey(activeWorkspaceId), serialized);
      }
      if (!activeWorkspaceId || activeWorkspaceId === firebaseUser?.uid) {
        localStorage.setItem(STORAGE_KEY, serialized);
      }
      const now = new Date();
      const timeStr = now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      if (firebaseUser && activeWorkspaceId && cloudReadyRef.current) {
        const synced = await flushSyncToCloud(data);
        setSavedNotice(synced ? `Tersimpan ke Cloud (${timeStr})` : `Tersimpan (${timeStr})`);
      } else {
        setSavedNotice(`Tersimpan (${timeStr})`);
      }
      setTimeout(() => setSavedNotice(null), 3000);
    } catch {
      setSavedNotice('Gagal menyimpan (penyimpanan penuh)');
      setTimeout(() => setSavedNotice(null), 3500);
    }
  };

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeItem = NAV_ITEMS.find((i) => i.id === activeSection) ?? NAV_ITEMS[0];
  const isDocPage = activeSection.startsWith('doc-');

  const renderGroup = (groupKey: 'setup' | 'master' | 'docs', title: string) => (
    <div className="space-y-1">
      <p className="px-3 text-[11px] font-semibold text-sky-200/75 tracking-wide mb-1.5">
        {title}
      </p>
      {NAV_ITEMS.filter((item) => item.group === groupKey).map((item) => {
        const Icon = item.icon;
        const active = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavigate(item.id)}
            className={`w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium rounded-lg transition-all text-left whitespace-nowrap cursor-pointer ${
              active
                ? 'bg-gradient-to-r from-[#F5B731] to-[#E5A01D] text-[#061E52] font-semibold shadow-sm'
                : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#061E52]' : 'text-sky-300/85'}`} />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );

  const isSharedMemberView =
    Boolean(firebaseUser && activeWorkspaceId && activeWorkspaceId !== firebaseUser.uid);
  const memberCount = effectiveMemberEmails.length;

  const workspaceCollabProps: WorkspaceCollaborationProps | undefined =
    firebaseUser && activeWorkspaceId
      ? {
          currentUserEmail: firebaseUser.email ?? '',
          currentUserUid: firebaseUser.uid,
          activeWorkspaceId,
          ownerId: workspaceMeta?.ownerId ?? activeWorkspaceId,
          ownerEmail: workspaceMeta?.ownerEmail ?? '',
          joinCode: workspaceMeta?.joinCode ?? '',
          memberEmails: effectiveMemberEmails,
          sharedWorkspaces,
          onAddMemberEmail: handleAddMemberEmail,
          onRemoveMemberEmail: handleRemoveMemberEmail,
          onJoinByCode: handleJoinByCode,
          onRegenerateJoinCode: handleRegenerateJoinCode,
          onLeaveSharedWorkspace: handleLeaveSharedWorkspace,
          onSelectWorkspace: switchWorkspace,
        }
      : undefined;

  const renderSidebarFooter = () => (
    <div className="p-4 bg-[#05173E]/85 border-t border-white/15 text-xs text-sky-200/85 space-y-2.5">
      <div>
        <p className="font-semibold text-white truncate">{data.school.schoolName}</p>
        <p className="truncate mt-0.5 text-sky-200/80">
          {data.exam.shortTitle} · TA {data.exam.academicYear}
        </p>
        {firebaseUser?.email && (
          <p className="truncate mt-1 text-[11px] text-amber-200/90" title={firebaseUser.email}>
            {firebaseUser.email}
          </p>
        )}
        {firebaseUser && (
          <button
            type="button"
            onClick={() => handleNavigate('setup')}
            className="mt-1.5 text-[11px] font-medium text-sky-200 hover:text-white underline underline-offset-2 text-left cursor-pointer"
          >
            {isSharedMemberView
              ? 'Ruang Kerja Bersama · Kelola'
              : memberCount > 0
              ? `Sinkron Tim (${memberCount} email) · Kelola`
              : 'Hubungkan Perangkat / Tim →'}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={handleLogout}
        className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-white/10 hover:bg-rose-500/25 border border-white/15 hover:border-rose-300/40 rounded-lg transition-colors cursor-pointer"
      >
        <LogOut className="w-3.5 h-3.5 text-amber-300" />
        <span>Keluar</span>
      </button>
    </div>
  );

  if (!isAuthenticated) {
    return <LandingLoginPage data={data} onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-[#EEF5FF] via-[#F6FAFF] to-[#E4EEFF] text-slate-900 print:block print:min-h-0 print:bg-white">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-gradient-to-b from-[#061E52] via-[#0A2F76] to-[#07225A] text-white border-r border-[#12429C] z-30 shadow-lg">
        <div className="relative h-16 px-5 flex items-center gap-2.5 border-b border-white/10 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#FCD34D] via-[#F5B731] to-[#D97706] text-[#061E52] flex items-center justify-center shrink-0 shadow-sm">
            <GraduationCap className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap">
            SiPanitia Ujian
          </span>
          <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#F5B731] via-[#FDE68A] to-transparent" />
        </div>

        <nav className="flex-1 overflow-y-auto theme-sidebar-scroll px-3 py-5 space-y-6">
          {renderGroup('setup', 'Pengaturan Awal')}
          {renderGroup('master', 'Master Data Terpadu')}
          {renderGroup('docs', 'Dokumen Siap Cetak')}
        </nav>

        {renderSidebarFooter()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#041438]/55 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-gradient-to-b from-[#061E52] via-[#0A2F76] to-[#07225A] text-white h-full flex flex-col border-r border-[#12429C] z-10 shadow-xl">
            <div className="relative h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#FCD34D] via-[#F5B731] to-[#D97706] text-[#061E52] flex items-center justify-center shadow-sm">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <span className="font-display font-bold text-base text-white">
                  SiPanitia Ujian
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-sky-200 hover:text-white rounded-lg"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#F5B731] via-[#FDE68A] to-transparent" />
            </div>
            <nav className="flex-1 overflow-y-auto theme-sidebar-scroll px-3 py-4 space-y-6">
              {renderGroup('setup', 'Pengaturan Awal')}
              {renderGroup('master', 'Master Data Terpadu')}
              {renderGroup('docs', 'Dokumen Siap Cetak')}
            </nav>
            {renderSidebarFooter()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 print:block print:pl-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-blue-200/80 shadow-[0_1px_3px_rgba(7,34,90,0.05)]">
          <div className="h-[3px] w-full bg-gradient-to-r from-[#07225A] via-[#1552BF] to-[#F5B731]" />
          <div className="h-[61px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 text-[#0A2E73] hover:bg-blue-50 rounded-lg"
                aria-label="Buka menu navigasi"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-[#0C3B8E]/75 font-medium hidden sm:inline whitespace-nowrap">
                  {data.exam.shortTitle}
                </span>
                <span className="text-amber-500 hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="font-semibold text-[#07225A] truncate">{activeItem.label}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {firebaseUser && (
                <button
                  type="button"
                  onClick={() => handleNavigate('setup')}
                  className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    isSharedMemberView
                      ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                      : 'bg-blue-50/70 text-[#0A2E73] border-blue-200 hover:bg-blue-100/70'
                  }`}
                  title="Kelola kode undangan, email tim panitia, dan sinkronisasi multi-perangkat"
                >
                  <UsersRound className="w-3.5 h-3.5 text-[#0C3B8E]" />
                  <span>
                    {isSharedMemberView
                      ? 'Ruang Bersama'
                      : memberCount > 0
                      ? `Sinkron (${memberCount})`
                      : 'Hubungkan Perangkat'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleManualSave()}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  savedNotice
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-white text-[#0A2E73] border-blue-200 hover:bg-blue-50'
                }`}
                title="Simpan seluruh perubahan data"
              >
                {savedNotice ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{savedNotice}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5 text-[#0C3B8E]" />
                    <span>Simpan</span>
                  </>
                )}
              </button>

              {isDocPage ? (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-300" /> Cetak Dokumen
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNavigate('doc-sk')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm transition-all whitespace-nowrap cursor-pointer"
                >
                  Lihat Dokumen Cetak
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleLogout()}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-blue-200 rounded-lg hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                title="Keluar ke halaman login"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>
        </header>

        {/* Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto print-only-container">
          {pendingInvitePrompt && (
            <div className="no-print mb-5 p-4 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="text-xs text-amber-950 space-y-0.5">
                <p className="font-semibold">
                  Undangan Ruang Kerja Bersama: {pendingInvitePrompt.schoolName}
                </p>
                <p>
                  Email Anda baru saja ditambahkan sebagai panitia. Klik untuk beralih ke data sekolah bersama tersebut.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPendingInvitePrompt(null)}
                  className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-white border border-amber-300 rounded-lg hover:bg-amber-100/60 cursor-pointer"
                >
                  Nanti Saja
                </button>
                <button
                  type="button"
                  onClick={() => switchWorkspace(pendingInvitePrompt.workspaceId)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#07225A] hover:bg-[#0C3B8E] rounded-lg cursor-pointer"
                >
                  Beralih Sekarang
                </button>
              </div>
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewPage
              data={data}
              onNavigate={handleNavigate}
              workspaceCollab={workspaceCollabProps}
            />
          )}
          {activeSection === 'setup' && (
            <SetupSchoolPage
              data={data}
              onUpdate={updateExamData}
              onSave={() => void handleManualSave()}
              onResetSample={() => updateExamData(DEFAULT_EXAM_DATA)}
              onClearAll={() => updateExamData(createEmptyExamData())}
              onImportJson={(imported) => updateExamData(imported)}
              workspaceCollab={workspaceCollabProps}
            />
          )}
          {activeSection === 'teachers' && (
            <TeachersPage
              data={data}
              onUpdate={updateExamData}
              onNavigate={handleNavigate}
            />
          )}
          {activeSection === 'students' && (
            <StudentsPage
              data={data}
              onUpdate={updateExamData}
              onNavigate={handleNavigate}
            />
          )}
          {activeSection === 'subject-teachers' && (
            <SubjectTeachersPage
              data={data}
              onUpdate={updateExamData}
              onNavigate={handleNavigate}
            />
          )}
          {activeSection === 'committee' && (
            <CommitteePage
              data={data}
              onUpdate={updateExamData}
              onNavigate={handleNavigate}
            />
          )}
          {activeSection === 'supervisors' && (
            <SupervisorsPage
              data={data}
              onUpdate={updateExamData}
              onNavigate={handleNavigate}
            />
          )}
          {activeSection === 'rooms-students' && (
            <RoomsStudentsPage data={data} onUpdate={updateExamData} />
          )}
          {activeSection === 'schedules' && (
            <SchedulePage data={data} onUpdate={updateExamData} />
          )}

          {activeSection === 'doc-sk' && <DocSKPanitia data={data} onUpdate={updateExamData} />}
          {activeSection === 'doc-kartu-panitia' && <DocKartuPanitia data={data} />}
          {activeSection === 'doc-kartu-peserta' && <DocKartuPeserta data={data} />}
          {activeSection === 'doc-jadwal-ujian' && <DocJadwalUjian data={data} />}
          {activeSection === 'doc-jadwal-pengawas' && (
            <DocJadwalPengawas data={data} onUpdate={updateExamData} />
          )}
          {activeSection === 'doc-hadir-panitia' && <DocDaftarHadirPanitia data={data} />}
          {activeSection === 'doc-hadir-pengawas' && <DocDaftarHadirPengawas data={data} />}
          {activeSection === 'doc-hadir-peserta' && <DocDaftarHadirPeserta data={data} />}
          {activeSection === 'doc-daftar-nilai' && (
            <DocDaftarNilai
              data={data}
              onUpdate={updateExamData}
              onSave={() => void handleManualSave()}
              onNavigate={handleNavigate}
            />
          )}
          {activeSection === 'doc-ba-pelaksanaan' && (
            <DocBeritaAcara
              data={data}
              activeTab="pelaksanaan"
              onSwitchTab={handleNavigate}
            />
          )}
          {activeSection === 'doc-ba-pengawas-panitia' && (
            <DocBeritaAcara
              data={data}
              activeTab="pengawas-panitia"
              onSwitchTab={handleNavigate}
            />
          )}
          {activeSection === 'doc-ba-panitia-guru' && (
            <DocBeritaAcara
              data={data}
              activeTab="panitia-guru"
              onSwitchTab={handleNavigate}
            />
          )}
          {activeSection === 'doc-cover-laporan' && <DocCoverLaporan data={data} />}
          {activeSection === 'doc-piagam-juara' && (
            <DocPiagamJuara
              data={data}
              onUpdate={updateExamData}
              onSave={() => void handleManualSave()}
            />
          )}
          {activeSection === 'doc-kartu-pengawas' && <DocKartuPengawas data={data} />}
          {activeSection === 'doc-dokumentasi' && (
            <DocDokumentasi data={data} onUpdate={updateExamData} />
          )}
        </main>
      </div>
    </div>
  );
}
