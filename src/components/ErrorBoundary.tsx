import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  detail?: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'Terjadi kesalahan saat memproses data aplikasi.';
    let detail: string | undefined;
    try {
      const parsed = JSON.parse(message) as {
        error?: string;
        operationType?: string;
        path?: string | null;
        authInfo?: { email?: string | null };
      };
      if (parsed && parsed.error) {
        message = parsed.error.includes('Missing or insufficient permissions')
          ? 'Akses database ditolak oleh aturan keamanan Firestore. Pastikan Anda masuk dengan akun yang valid dan aplikasi menggunakan versi terbaru.'
          : parsed.error;
        const parts = [parsed.operationType, parsed.path].filter(Boolean);
        if (parts.length > 0) {
          detail = `${parts.join(' · ')}${parsed.authInfo?.email ? ` (${parsed.authInfo.email})` : ''}`;
        }
      }
    } catch {
      // Keep plain message
    }
    return { hasError: true, message, detail };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#EEF5FF] px-4 py-8 text-slate-900">
          <div className="max-w-md w-full bg-white border border-blue-200 rounded-2xl shadow-lg overflow-hidden">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#07225A] via-[#1552BF] to-[#F5B731]" />
            <div className="p-6 sm:p-7 space-y-4 text-center">
              <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h1 className="font-display text-lg font-bold text-[#07225A]">
                  Terjadi Gangguan Sinkronisasi Data
                </h1>
                <p className="text-xs text-slate-600 leading-relaxed">{this.state.message}</p>
                {this.state.detail && (
                  <p className="text-[11px] text-slate-400 break-all">{this.state.detail}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#07225A] to-[#1346AD] hover:from-[#051842] hover:to-[#0C3B8E] rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-amber-300" />
                <span>Muat Ulang Aplikasi</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
