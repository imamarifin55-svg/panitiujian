import React from 'react';
import { SchoolConfig } from '../types/exam';

interface KopSuratProps {
  school: SchoolConfig;
  compact?: boolean;
}

export const SchoolEmblemSVG: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Lambang Sekolah">
    <path
      d="M40 6L68 16V38C68 55.5 55.8 68.5 40 74C24.2 68.5 12 55.5 12 38V16L40 6Z"
      fill="#F8FAFC"
      stroke="#0F172A"
      strokeWidth="2.5"
    />
    <path
      d="M40 12L62 20V37.5C62 51.8 52.2 62.5 40 67.5C27.8 62.5 18 51.8 18 37.5V20L40 12Z"
      fill="#FFFFFF"
      stroke="#1E3A8A"
      strokeWidth="1.5"
    />
    <path d="M25 32C30 30 35 30.5 40 33C45 30.5 50 30 55 32V49C50 47 45 47.5 40 50C35 47.5 30 47 25 49V32Z" fill="#EFF6FF" stroke="#1E3A8A" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M40 33V50" stroke="#1E3A8A" strokeWidth="1.8" />
    <path d="M40 18L42.2 23.2H47.8L43.3 26.4L45 31.6L40 28.4L35 31.6L36.7 26.4L32.2 23.2H37.8L40 18Z" fill="#1E3A8A" />
  </svg>
);

export const PemkabEmblemSVG: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Lambang Pemkab">
    <path
      d="M18 14H62V40C62 56 48 67 40 72C32 67 18 56 18 40V14Z"
      fill="#F8FAFC"
      stroke="#0F172A"
      strokeWidth="2.5"
    />
    <circle cx="40" cy="36" r="13" fill="#EFF6FF" stroke="#1E3A8A" strokeWidth="1.8" />
    <path d="M40 26L42.6 32.5H49.5L44 36.6L46 43L40 39.2L34 43L36 36.6L30.5 32.5H37.4L40 26Z" fill="#1E3A8A" />
    <path d="M26 54C32 58 48 58 54 54" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const KopSurat: React.FC<KopSuratProps> = ({ school, compact = false }) => {
  const imgSize = compact ? 'w-12 h-12' : 'w-16 h-16';
  const hasPemkab = Boolean(school.pemkabLogoDataUrl);
  const hasSchool = Boolean(school.logoDataUrl);

  return (
    <div className={`kop-border font-doc text-black ${compact ? 'pb-2 mb-3' : 'pb-3 mb-4'}`}>
      <div className="flex items-center gap-4">
        {/* Left Logo: Pemkab Logo (if uploaded) OR School Logo (if only school logo uploaded) OR Default SVG */}
        <div className="shrink-0 flex items-center justify-center">
          {hasPemkab ? (
            <img
              src={school.pemkabLogoDataUrl}
              alt="Logo Pemerintah Daerah"
              referrerPolicy="no-referrer"
              className={`${imgSize} object-contain mix-blend-multiply`}
            />
          ) : hasSchool ? (
            <img
              src={school.logoDataUrl}
              alt={`Logo ${school.schoolName}`}
              referrerPolicy="no-referrer"
              className={`${imgSize} object-contain mix-blend-multiply`}
            />
          ) : (
            <SchoolEmblemSVG className={imgSize} />
          )}
        </div>

        <div className="flex-1 text-center leading-tight">
          {school.institutionHeader && (
            <p className={`${compact ? 'text-[10px]' : 'text-xs'} font-semibold tracking-wide uppercase`}>
              {school.institutionHeader}
            </p>
          )}
          {school.departmentHeader && (
            <p className={`${compact ? 'text-[11px]' : 'text-sm'} font-bold tracking-wide uppercase`}>
              {school.departmentHeader}
            </p>
          )}
          <h2 className={`${compact ? 'text-sm' : 'text-lg'} font-bold tracking-wide uppercase mt-0.5`}>
            {school.schoolName || 'NAMA SEKOLAH'}
          </h2>
          {(school.nss || school.nis || school.npsn || school.accreditation) && (
            <p className={`${compact ? 'text-[9px]' : 'text-[10px]'} font-medium mt-0.5`}>
              {[
                [
                  school.nss ? `NSS: ${school.nss}` : '',
                  school.nis ? `NIS: ${school.nis}` : '',
                  school.npsn ? `NPSN: ${school.npsn}` : '',
                ]
                  .filter(Boolean)
                  .join(' / '),
                school.accreditation,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          {school.address && (
            <p className={`${compact ? 'text-[9px]' : 'text-[11px]'} mt-0.5`}>{school.address}</p>
          )}
        </div>

        {/* Right Logo: School Logo when Pemkab logo is on the left, else balanced spacer */}
        <div className={`${compact ? 'w-12' : 'w-16'} shrink-0 flex items-center justify-center`}>
          {hasPemkab && hasSchool ? (
            <img
              src={school.logoDataUrl}
              alt={`Logo ${school.schoolName}`}
              referrerPolicy="no-referrer"
              className={`${imgSize} object-contain mix-blend-multiply`}
            />
          ) : hasPemkab ? (
            <SchoolEmblemSVG className={imgSize} />
          ) : null}
        </div>
      </div>
    </div>
  );
};

interface PrincipalSignatureStampProps {
  school: SchoolConfig;
  showDigital?: boolean;
  heightClass?: string;
}

export const PrincipalSignatureStamp: React.FC<PrincipalSignatureStampProps> = ({
  school,
  showDigital = true,
  heightClass = 'h-7',
}) => {
  const hasSig = showDigital && Boolean(school.principalSignatureDataUrl);
  const hasStamp = showDigital && Boolean(school.schoolStampDataUrl);

  if (!hasSig && !hasStamp) {
    return <div className={heightClass} />;
  }

  return (
    <div className={`relative inline-flex items-center justify-end ${heightClass} my-0.5`}>
      {hasStamp && (
        <img
          src={school.schoolStampDataUrl}
          alt="Stempel Sekolah"
          referrerPolicy="no-referrer"
          className="h-10 w-10 object-contain absolute -left-5 top-1/2 -translate-y-1/2 opacity-85 pointer-events-none mix-blend-multiply z-20"
        />
      )}
      {hasSig ? (
        <img
          src={school.principalSignatureDataUrl}
          alt="Tanda Tangan Kepala Sekolah"
          referrerPolicy="no-referrer"
          className="h-full max-w-[110px] object-contain relative z-10 mix-blend-multiply"
        />
      ) : (
        <div className="w-16 h-full" />
      )}
    </div>
  );
};

interface CardLogoWatermarkProps {
  school: SchoolConfig;
  show?: boolean;
  sizeClass?: string;
}

export const CardLogoWatermark: React.FC<CardLogoWatermarkProps> = ({
  school,
  show = true,
  sizeClass = 'w-44 h-44',
}) => {
  if (!show) return null;

  return (
    <div
      className="pointer-events-none select-none absolute inset-x-0 top-8 bottom-0 flex items-center justify-center opacity-[0.10] z-0 overflow-hidden"
      aria-hidden="true"
    >
      {school.logoDataUrl ? (
        <img
          src={school.logoDataUrl}
          alt=""
          referrerPolicy="no-referrer"
          className={`${sizeClass} object-contain mix-blend-multiply`}
        />
      ) : (
        <SchoolEmblemSVG className={sizeClass} />
      )}
    </div>
  );
};
