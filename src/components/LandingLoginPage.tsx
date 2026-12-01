import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  User,
} from 'lucide-react';
import { ExamAppData } from '../types/exam';
import { SchoolEmblemSVG } from './KopSurat';
import {
  auth,
  googleProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from '../firebase';

interface LandingLoginPageProps {
  data: ExamAppData;
  onLoginSuccess: () => void;
}

const LOGIN_BG_IMAGE = '/assets/aistudio/Latar_Abstrak_Biru_Emas_untuk_Login__1__40637a1e.png';
const PRIMARY_ADMIN_EMAIL = 'imamarifin55@admin.smp.belajar.id';

function resolveLoginEmail(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  const lower = trimmed.toLowerCase();
  if (lower === 'administrator' || lower === 'admin' || lower === 'imamarifin55') {
    return PRIMARY_ADMIN_EMAIL;
  }
  return `${lower}@admin.smp.belajar.id`;
}

export const LandingLoginPage: React.FC<LandingLoginPageProps> = ({
  data,
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bgFailed, setBgFailed] = useState(false);

  const [showOpenNewTabTip, setShowOpenNewTabTip] = useState(false);
  const [consoleSetupUrl, setConsoleSetupUrl] = useState<{ label: string; url: string } | null>(
    null
  );

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setShowOpenNewTabTip(false);
    setConsoleSetupUrl(null);
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        setErrorMsg('Akun Google belum memiliki email terverifikasi.');
        return;
      }
      onLoginSuccess();
    } catch (err) {
      console.error('Google sign-in error:', err);
      const code = (err as { code?: string })?.code ?? '';
      const rawMsg = (err as { message?: string })?.message ?? '';
      const currentHost =
        typeof window !== 'undefined' ? window.location.hostname : '';

      if (code === 'auth/unauthorized-domain') {
        setConsoleSetupUrl({
          label: 'Buka Pengaturan Authorized Domains di Firebase Console →',
          url: 'https://console.firebase.google.com/project/gen-lang-client-0264495138/authentication/settings',
        });
        setErrorMsg(
          `Domain "${currentHost}" belum terdaftar di Authorized Domains Firebase Console (Authentication → Settings → Authorized domains). Tambahkan domain tersebut atau buka dari URL resmi proyek.`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'Provider Google Sign-In belum aktif di Firebase Console (Authentication → Sign-in method → Google).'
        );
      } else if (code === 'auth/popup-blocked') {
        setShowOpenNewTabTip(true);
        setErrorMsg(
          'Pop-up login Google diblokir oleh browser atau frame pratinjau. Izinkan pop-up atau buka aplikasi di tab baru.'
        );
      } else if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setShowOpenNewTabTip(true);
        setErrorMsg(
          'Jendela login Google tertutup sebelum selesai. Jika memakai akun sekolah (.belajar.id) dan diblokir kebijakan admin, silakan coba pilih akun @gmail.com biasa atau buka di tab baru.'
        );
      } else if (code === 'auth/network-request-failed') {
        setErrorMsg(
          'Gagal terhubung ke server autentikasi Google. Periksa koneksi internet Anda.'
        );
      } else {
        setShowOpenNewTabTip(true);
        setErrorMsg(
          `Gagal masuk dengan Google (${code || 'error'}${rawMsg ? `: ${rawMsg}` : ''}). Jika menggunakan akun .belajar.id, coba pilih akun @gmail.com biasa atau buka aplikasi di tab baru.`
        );
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMsg('Silakan lengkapi username/email dan kata sandi terlebih dahulu.');
      return;
    }

    setErrorMsg(null);
    setShowOpenNewTabTip(false);
    setConsoleSetupUrl(null);
    setLoading(true);
    try {
      const resolvedEmail = resolveLoginEmail(username);
      await signInWithEmailAndPassword(auth, resolvedEmail, password);
      onLoginSuccess();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setConsoleSetupUrl({
          label: 'Aktifkan Email/Password di Firebase Console →',
          url: 'https://console.firebase.google.com/project/gen-lang-client-0264495138/authentication/providers',
        });
        setErrorMsg(
          'Login Email/Password belum diaktifkan di Firebase Console. Aktifkan di Authentication → Sign-in method → Email/Password, lalu tambahkan akun di tab Users.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setConsoleSetupUrl({
          label: 'Kelola Pengguna di Firebase Console →',
          url: 'https://console.firebase.google.com/project/gen-lang-client-0264495138/authentication/users',
        });
        setErrorMsg(
          'Username/email atau kata sandi salah, atau akun belum ditambahkan di Firebase Console (Authentication → Users).'
        );
      } else if (code === 'auth/invalid-email') {
        setErrorMsg('Format username atau email tidak valid.');
      } else if (code === 'auth/too-many-requests') {
        setErrorMsg('Terlalu banyak percobaan masuk. Silakan tunggu beberapa saat lalu coba lagi.');
      } else if (code === 'auth/network-request-failed') {
        setErrorMsg('Gagal terhubung ke server Firebase. Periksa koneksi internet Anda.');
      } else {
        setErrorMsg(`Gagal masuk ke portal panitia (${code || 'error'}).`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center px-4 py-8 overflow-hidden bg-gradient-to-br from-sky-100 via-white to-blue-100 text-slate-900">
      {/* Full-Viewport Background Image */}
      {!bgFailed && (
        <img
          src={LOGIN_BG_IMAGE}
          alt="Latar belakang halaman login SiPanitia Ujian"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />
      )}

      {/* Centered Login Card */}
      <main className="relative z-10 w-full max-w-[430px]">
        <div className="bg-white/95 backdrop-blur-md border border-blue-200/90 rounded-2xl shadow-xl overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#07225A] via-[#1552BF] to-[#F5B731]" />
          <div className="p-6 sm:p-8 space-y-5">
            {/* School Identity Header */}
            <div className="flex flex-col items-center text-center space-y-3 pb-4 border-b border-blue-100">
              <div className="w-16 h-16 rounded-xl border border-amber-300/80 bg-gradient-to-b from-amber-50/40 to-white flex items-center justify-center p-1.5 shadow-sm">
                {data.school.logoDataUrl ? (
                  <img
                    src={data.school.logoDataUrl}
                    alt={`Logo ${data.school.schoolName}`}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 object-contain"
                  />
                ) : (
                  <SchoolEmblemSVG className="w-12 h-12" />
                )}
              </div>
              <div className="space-y-1 min-w-0 w-full">
                <h1 className="font-display text-xl font-bold tracking-tight text-[#07225A]">
                  SiPanitia Ujian
                </h1>
                <p className="text-xs font-semibold text-[#0C3B8E] truncate">
                  {data.school.schoolName}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {data.exam.shortTitle} · Tahun Pelajaran {data.exam.academicYear}
                </p>
              </div>
            </div>

            {/* Login Title */}
            <div className="text-center space-y-1">
              <h2 className="font-display text-lg font-bold text-[#07225A]">
                Masuk Portal Panitia
              </h2>
              <p className="text-xs text-slate-600">
                Masuk dengan akun Google untuk langsung mengaktifkan database realtime.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p>{errorMsg}</p>
                  {showOpenNewTabTip && typeof window !== 'undefined' && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block font-semibold text-[#0C3B8E] underline hover:text-[#07225A]"
                    >
                      Buka aplikasi di tab baru →
                    </a>
                  )}
                  {consoleSetupUrl && (
                    <a
                      href={consoleSetupUrl.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block font-semibold text-[#0C3B8E] underline hover:text-[#07225A]"
                    >
                      {consoleSetupUrl.label}
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Google Sign-In for Instant Cloud Firestore Realtime */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading || loading}
              className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#07225A] bg-white hover:bg-blue-50/80 border border-blue-200 rounded-lg shadow-xs transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>
                {googleLoading
                  ? 'Menghubungkan ke Google...'
                  : 'Masuk dengan Google (Database Realtime)'}
              </span>
            </button>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-blue-100" />
              <span className="shrink-0 mx-3 text-[11px] font-medium text-slate-400">
                atau masuk dengan username / email
              </span>
              <div className="flex-grow border-t border-blue-100" />
            </div>

            {/* Firebase Email/Password Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs font-semibold text-[#0A2E73] mb-1.5"
                >
                  Username atau Email
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-blue-500/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="administrator atau imamarifin55@admin.smp.belajar.id"
                    className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm border border-blue-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0C3B8E]/20 focus:border-[#0C3B8E]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#0A2E73] mb-1.5"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-blue-500/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Masukkan kata sandi"
                    className="w-full pl-10 pr-11 py-2.5 min-h-[44px] text-sm border border-blue-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0C3B8E]/20 focus:border-[#0C3B8E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-[#0C3B8E] rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0C3B8E] cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="w-full min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg shadow-sm transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <span>{loading ? 'Menghubungkan ke Firebase...' : 'Masuk'}</span>
                <ArrowRight className="w-4 h-4 text-amber-300" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
