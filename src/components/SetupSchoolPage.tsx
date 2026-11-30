import React, { useRef, useState } from 'react';
import { Upload, Trash2, Download, RotateCcw, Plus, X, Check, Save } from 'lucide-react';
import { ExamAppData, ExamTypePreset } from '../types/exam';
import { EXAM_TYPE_LABELS } from '../data/defaultData';
import { PemkabEmblemSVG, SchoolEmblemSVG, PrincipalSignatureStamp } from './KopSurat';

interface SetupSchoolPageProps {
  data: ExamAppData;
  onUpdate: (updater: (prev: ExamAppData) => ExamAppData) => void;
  onSave: () => void;
  onResetSample: () => void;
  onClearAll: () => void;
  onImportJson: (imported: ExamAppData) => void;
}

export const SetupSchoolPage: React.FC<SetupSchoolPageProps> = ({
  data,
  onUpdate,
  onSave,
  onResetSample,
  onClearAll,
  onImportJson,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const pemkabLogoInputRef = useRef<HTMLInputElement>(null);
  const sigInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [newRule, setNewRule] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState<'sample' | 'empty' | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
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
                <div className="w-12 h-12 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                  {data.school.pemkabLogoDataUrl ? (
                    <img
                      src={data.school.pemkabLogoDataUrl}
                      alt="Logo Pemkab"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 object-contain"
                    />
                  ) : (
                    <PemkabEmblemSVG className="w-10 h-10" />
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
                <div className="w-12 h-12 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                  {data.school.logoDataUrl ? (
                    <img
                      src={data.school.logoDataUrl}
                      alt="Logo Sekolah"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 object-contain"
                    />
                  ) : (
                    <SchoolEmblemSVG className="w-10 h-10" />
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
            <label className="block text-xs font-medium text-slate-700 mb-1">Prefiks Nomor Peserta</label>
            <input
              type="text"
              value={data.exam.participantNumberPrefix}
              onChange={(e) => handleExamField('participantNumberPrefix', e.target.value)}
              placeholder="26-01"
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
