import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { ExamAppData, NavSection } from '../../types/exam';
import { KopSurat } from '../KopSurat';
import { formatDateIndo, getAssignmentKey, getDayNameIndo, sortSchedules } from '../../utils/formatters';

export type BeritaAcaraTab = 'pelaksanaan' | 'pengawas-panitia' | 'panitia-guru';

interface DocBeritaAcaraProps {
  data: ExamAppData;
  activeTab: BeritaAcaraTab;
  onSwitchTab: (section: NavSection) => void;
}

export const DocBeritaAcara: React.FC<DocBeritaAcaraProps> = ({
  data,
  activeTab,
  onSwitchTab,
}) => {
  const sortedSchedules = useMemo(() => sortSchedules(data.schedules), [data.schedules]);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>(
    sortedSchedules[0]?.id ?? ''
  );
  const [selectedRoomId, setSelectedRoomId] = useState<string>(data.rooms[0]?.id ?? 'ALL');

  // Shared editable fields for Pelaksanaan Ujian
  const [hadirCounts, setHadirCounts] = useState<Record<string, string>>({});
  const [tidakHadirNums, setTidakHadirNums] = useState<Record<string, string>>({});
  const [catatanKejadian, setCatatanKejadian] = useState<string>(
    'Pelaksanaan ujian berjalan dengan tertib, aman, dan lancar tanpa kendala berarti.'
  );

  // Fields for Pengawas -> Panitia
  const defaultReceiver =
    data.committee.find(
      (c) =>
        c.role.toLowerCase().includes('naskah') ||
        c.role.toLowerCase().includes('sekretaris') ||
        c.role.toLowerCase().includes('ketua')
    ) ?? data.committee[0];
  const [receiverCommitteeId, setReceiverCommitteeId] = useState<string>(
    defaultReceiver?.id ?? ''
  );
  const [ljkTerisiMap, setLjkTerisiMap] = useState<Record<string, string>>({});
  const [ljkKosongMap, setLjkKosongMap] = useState<Record<string, string>>({});

  // Fields for Panitia -> Guru Mapel
  const subjects = useMemo(() => {
    const set = new Set<string>();
    sortedSchedules.forEach((s) => {
      if (s.subject) set.add(s.subject);
    });
    return Array.from(set);
  }, [sortedSchedules]);
  const [selectedSubject, setSelectedSubject] = useState<string>(subjects[0] ?? 'Matematika');
  const [guruMapelName, setGuruMapelName] = useState<string>('');
  const [guruMapelNip, setGuruMapelNip] = useState<string>('');
  const [handoverDate, setHandoverDate] = useState<string>(data.exam.endDate || data.exam.startDate);
  const [groupMode, setGroupMode] = useState<'rombel' | 'room'>('rombel');
  const [catatanGuru, setCatatanGuru] = useState<string>(
    'Hasil koreksi dan daftar nilai dimohon dapat diserahkan kembali kepada Panitia Ujian paling lambat 3 (tiga) hari setelah berkas diterima.'
  );

  const activeSchedule =
    sortedSchedules.find((s) => s.id === selectedScheduleId) ?? sortedSchedules[0];

  const supervisorLookup = useMemo(() => {
    const map: Record<string, (typeof data.supervisors)[number]> = {};
    data.supervisors.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [data.supervisors]);

  const chairPerson =
    data.committee.find((c) => c.role.toLowerCase().includes('ketua')) ?? data.committee[1];
  const receiverPerson =
    data.committee.find((c) => c.id === receiverCommitteeId) ?? defaultReceiver;

  const paperClass = data.exam.paperSize === 'F4' ? 'paper-sheet paper-sheet-f4' : 'paper-sheet';

  const roomsToRender =
    selectedRoomId === 'ALL'
      ? data.rooms
      : data.rooms.filter((r) => r.id === selectedRoomId);

  const tabMeta: Record<BeritaAcaraTab, { title: string; subtitle: string }> = {
    pelaksanaan: {
      title: '11. Berita Acara Pelaksanaan Ujian',
      subtitle: 'Dibuat per ruang dan sesi mata pelajaran, ditandatangani Pengawas Ruang & Ketua Panitia.',
    },
    'pengawas-panitia': {
      title: '12. Berita Acara Penyerahan LJK (Pengawas → Panitia)',
      subtitle: 'Serah terima berkas LJK & naskah soal dari Pengawas Ruang kepada Panitia Ujian per sesi.',
    },
    'panitia-guru': {
      title: '13. Berita Acara Penyerahan LJK (Panitia → Guru Mapel)',
      subtitle: 'Serah terima berkas LJK hasil ujian dari Panitia kepada Guru Mata Pelajaran untuk dikoreksi.',
    },
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-slate-900">{tabMeta[activeTab].title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{tabMeta[activeTab].subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5 whitespace-nowrap self-start lg:self-center"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak / PDF
          </button>
        </div>

        {/* 3 Berita Acara Switcher */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => onSwitchTab('doc-ba-pelaksanaan')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'pelaksanaan'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1. Pelaksanaan Ujian
          </button>
          <button
            type="button"
            onClick={() => onSwitchTab('doc-ba-pengawas-panitia')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'pengawas-panitia'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2. Penyerahan LJK: Pengawas → Panitia
          </button>
          <button
            type="button"
            onClick={() => onSwitchTab('doc-ba-panitia-guru')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'panitia-guru'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            3. Penyerahan LJK: Panitia → Guru Mapel
          </button>
        </div>

        {/* Contextual Controls */}
        {activeTab === 'pelaksanaan' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Sesi / Mata Pelajaran
              </label>
              <select
                value={activeSchedule?.id ?? ''}
                onChange={(e) => setSelectedScheduleId(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {sortedSchedules.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDateIndo(s.date)} (Jam {s.session}) · {s.subject}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Ruang Ujian
              </label>
              <select
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">Semua Ruang ({data.rooms.length} Halaman)</option>
                {data.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Catatan Kejadian Ujian
              </label>
              <input
                type="text"
                value={catatanKejadian}
                onChange={(e) => setCatatanKejadian(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        )}

        {activeTab === 'pengawas-panitia' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Sesi / Mata Pelajaran yang Diserahkan
              </label>
              <select
                value={activeSchedule?.id ?? ''}
                onChange={(e) => setSelectedScheduleId(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {sortedSchedules.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDateIndo(s.date)} (Jam {s.session}) · {s.subject}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Panitia Penerima LJK (Pihak Kedua)
              </label>
              <select
                value={receiverCommitteeId}
                onChange={(e) => setReceiverCommitteeId(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {data.committee.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.role})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {activeTab === 'panitia-guru' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Mata Pelajaran
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Rincian Berkas Berdasarkan
              </label>
              <select
                value={groupMode}
                onChange={(e) => setGroupMode(e.target.value as 'rombel' | 'room')}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="rombel">Per Rombel (7.1–9.4)</option>
                <option value="room">Per Ruang Ujian</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Guru Mapel Penerima (Pihak II)
              </label>
              <input
                type="text"
                value={guruMapelName}
                onChange={(e) => setGuruMapelName(e.target.value)}
                placeholder="Nama Guru Mapel (opsional)"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                NIP Guru Mapel
              </label>
              <input
                type="text"
                value={guruMapelNip}
                onChange={(e) => setGuruMapelNip(e.target.value)}
                placeholder="NIP (opsional)"
                className="w-full px-2.5 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Tanggal Serah Terima
              </label>
              <input
                type="date"
                value={handoverDate}
                onChange={(e) => setHandoverDate(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-5">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Keterangan / Batas Pengumpulan Nilai
              </label>
              <input
                type="text"
                value={catatanGuru}
                onChange={(e) => setCatatanGuru(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        )}
      </div>

      {/* Printable Preview */}
      <div className="overflow-x-auto pb-4 space-y-6">
        {/* 1. BERITA ACARA PELAKSANAAN UJIAN */}
        {activeTab === 'pelaksanaan' &&
          (roomsToRender.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
              Belum ada ruang ujian yang terdaftar.
            </div>
          ) : (
            roomsToRender.map((room, rIdx) => {
              const roomStudents = data.students.filter((s) => s.roomId === room.id);
              const supId = activeSchedule
                ? data.supervisorAssignments[getAssignmentKey(activeSchedule.id, room.id)]
                : '';
              const supervisor = supId ? supervisorLookup[supId] : undefined;
              const cellKey = `${activeSchedule?.id ?? 'none'}__${room.id}`;
              const hadirVal = hadirCounts[cellKey] ?? '';
              const numHadir =
                hadirVal !== '' && !isNaN(Number(hadirVal)) ? Number(hadirVal) : null;
              const tidakHadirVal =
                numHadir !== null ? Math.max(0, roomStudents.length - numHadir) : null;
              const dateStr = activeSchedule?.date || data.exam.startDate;

              return (
                <div
                  key={room.id}
                  className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-12 text-[11.5px] leading-relaxed ${
                    rIdx < roomsToRender.length - 1 ? 'print-page-break' : ''
                  }`}
                >
                  <KopSurat school={data.school} />

                  <div className="text-center mt-4 mb-5">
                    <h2 className="font-bold uppercase text-[13.5px]">
                      BERITA ACARA PELAKSANAAN {data.exam.examTitle}
                    </h2>
                    <p className="font-bold uppercase text-[12px]">
                      {data.school.schoolName} TAHUN PELAJARAN {data.exam.academicYear}
                    </p>
                  </div>

                  <p className="text-justify mb-4">
                    Pada hari ini <strong>{getDayNameIndo(dateStr)}</strong> tanggal{' '}
                    <strong>{formatDateIndo(dateStr)}</strong>, telah diselenggarakan{' '}
                    <strong>{data.exam.examTitle}</strong> Tahun Pelajaran{' '}
                    <strong>{data.exam.academicYear}</strong> bertempat di{' '}
                    <strong>{data.school.schoolName}</strong> dengan rincian pelaksanaan sebagai
                    berikut:
                  </p>

                  <table className="w-full border-collapse border border-black text-[11px] mb-5">
                    <tbody>
                      <tr>
                        <td className="border border-black py-1.5 px-3 w-52 bg-slate-50 font-semibold">
                          Ruang Ujian
                        </td>
                        <td className="border border-black py-1.5 px-3">
                          <strong>{room.name}</strong> ({room.location})
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-black py-1.5 px-3 bg-slate-50 font-semibold">
                          Mata Pelajaran
                        </td>
                        <td className="border border-black py-1.5 px-3 font-bold">
                          {activeSchedule?.subject || '-'}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-black py-1.5 px-3 bg-slate-50 font-semibold">
                          Jam Ke- / Waktu Ujian
                        </td>
                        <td className="border border-black py-1.5 px-3">
                          {activeSchedule
                            ? `Jam ke-${activeSchedule.session} (Pukul ${activeSchedule.startTime} – ${activeSchedule.endTime} WIB)`
                            : '-'}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-black py-1.5 px-3 bg-slate-50 font-semibold">
                          Jumlah Peserta Seharusnya
                        </td>
                        <td className="border border-black py-1.5 px-3 font-mono-nums font-semibold">
                          {roomStudents.length} orang
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-black py-1.5 px-3 bg-slate-50 font-semibold">
                          Jumlah Peserta Hadir
                        </td>
                        <td className="border border-black py-1.5 px-3">
                          <input
                            type="number"
                            min={0}
                            max={roomStudents.length}
                            value={hadirVal}
                            onChange={(e) =>
                              setHadirCounts((prev) => ({ ...prev, [cellKey]: e.target.value }))
                            }
                            placeholder="Ketik angka atau kosongkan"
                            className="no-print w-44 px-2 py-0.5 text-xs border border-slate-300 rounded mr-2"
                          />
                          <span className="hidden print:inline font-mono-nums font-semibold">
                            {numHadir !== null ? `${numHadir} orang` : '................ orang'}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-black py-1.5 px-3 bg-slate-50 font-semibold">
                          Jumlah Peserta Tidak Hadir
                        </td>
                        <td className="border border-black py-1.5 px-3 font-mono-nums">
                          {tidakHadirVal !== null
                            ? `${tidakHadirVal} orang`
                            : '................ orang'}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-black py-1.5 px-3 bg-slate-50 font-semibold">
                          Nomor Peserta Tidak Hadir
                        </td>
                        <td className="border border-black py-1.5 px-3">
                          <input
                            type="text"
                            value={tidakHadirNums[cellKey] ?? ''}
                            onChange={(e) =>
                              setTidakHadirNums((prev) => ({
                                ...prev,
                                [cellKey]: e.target.value,
                              }))
                            }
                            placeholder="Isi nomor peserta jika ada yang absen"
                            className="no-print w-full px-2 py-0.5 text-xs border border-slate-300 rounded"
                          />
                          <span className="hidden print:inline">
                            {tidakHadirNums[cellKey] ||
                              '................................................................'}
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="mb-6">
                    <p className="font-semibold mb-1.5">
                      Catatan / Kejadian Khusus Selama Ujian Berlangsung:
                    </p>
                    <div className="border border-black p-3 min-h-[72px] text-[11px]">
                      {catatanKejadian || ''}
                    </div>
                  </div>

                  <p className="text-justify mb-8">
                    Demikian Berita Acara Pelaksanaan Ujian ini dibuat dengan sesungguhnya untuk
                    dipergunakan sebagaimana mestinya.
                  </p>

                  <div className="grid grid-cols-2 gap-8 text-[11px] print-avoid-break">
                    <div>
                      <p>Mengetahui,</p>
                      <p className="font-semibold">Ketua Panitia Ujian,</p>
                      <div className="h-16" />
                      <p className="font-bold underline">
                        {chairPerson?.name || '........................................'}
                      </p>
                      <p>NIP. {chairPerson?.nip || '..................................'}</p>
                    </div>
                    <div className="pl-8 sm:pl-16">
                      <p>
                        {data.school.city}, {formatDateIndo(dateStr)}
                      </p>
                      <p className="font-semibold">Pengawas Ruang,</p>
                      <div className="h-16" />
                      <p className="font-bold underline">
                        {supervisor?.name || '........................................'}
                      </p>
                      <p>NIP. {supervisor?.nip || '..................................'}</p>
                    </div>
                  </div>
                </div>
              );
            })
          ))}

        {/* 2. BERITA ACARA PENYERAHAN LJK: PENGAWAS -> PANITIA */}
        {activeTab === 'pengawas-panitia' && (
          <div className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-12 text-[11.5px] leading-relaxed`}>
            <KopSurat school={data.school} />

            <div className="text-center mt-4 mb-5">
              <h2 className="font-bold uppercase text-[13px]">
                BERITA ACARA SERAH TERIMA LEMBAR JAWABAN (LJK)
              </h2>
              <p className="font-bold uppercase text-[12px]">
                DARI PENGAWAS RUANG KEPADA PANITIA {data.exam.shortTitle}
              </p>
              <p className="text-[11px] mt-0.5">
                {data.school.schoolName} · Tahun Pelajaran {data.exam.academicYear}
              </p>
            </div>

            <p className="text-justify mb-3">
              Pada hari ini{' '}
              <strong>{getDayNameIndo(activeSchedule?.date || data.exam.startDate)}</strong>{' '}
              tanggal <strong>{formatDateIndo(activeSchedule?.date || data.exam.startDate)}</strong>,
              bertempat di Sekretariat Panitia {data.exam.examTitle} {data.school.schoolName}, telah
              dilakukan serah terima berkas Lembar Jawaban (LJK) dan naskah soal untuk mata
              pelajaran <strong>{activeSchedule?.subject || '-'}</strong>{' '}
              {activeSchedule
                ? `(Jam ke-${activeSchedule.session}, pukul ${activeSchedule.startTime}–${activeSchedule.endTime} WIB)`
                : ''}{' '}
              antara:
            </p>

            <div className="ml-4 mb-4 space-y-1 text-[11px]">
              <p>
                <strong>1. Pihak Pertama</strong> : Pengawas Ruang Ujian (daftar nama tercantum
                pada tabel di bawah ini)
              </p>
              <p>
                <strong>2. Pihak Kedua</strong> :{' '}
                <strong>{receiverPerson?.name || 'Panitia Ujian'}</strong> (
                {receiverPerson?.role || 'Panitia Ujian'} · NIP. {receiverPerson?.nip || '-'})
              </p>
            </div>

            <table className="w-full border-collapse border border-black text-[10.5px] mb-5">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black py-1.5 px-1.5 w-8 text-center">No</th>
                  <th className="border border-black py-1.5 px-2 w-24 text-center">Ruang</th>
                  <th className="border border-black py-1.5 px-2 text-left">
                    Nama Pengawas (Pihak I)
                  </th>
                  <th className="border border-black py-1.5 px-2 w-16 text-center">Terdaftar</th>
                  <th className="border border-black py-1.5 px-2 w-18 text-center">LJK Terisi</th>
                  <th className="border border-black py-1.5 px-2 w-18 text-center">LJK Kosong</th>
                  <th className="border border-black py-1.5 px-2 w-24 text-center">
                    Paraf Pengawas
                  </th>
                  <th className="border border-black py-1.5 px-2 w-24 text-center">
                    Paraf Panitia
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.rooms.map((room, idx) => {
                  const count = data.students.filter((s) => s.roomId === room.id).length;
                  const supId = activeSchedule
                    ? data.supervisorAssignments[getAssignmentKey(activeSchedule.id, room.id)]
                    : '';
                  const sup = supId ? supervisorLookup[supId] : undefined;
                  const rowKey = `${activeSchedule?.id ?? 'none'}__${room.id}`;

                  return (
                    <tr key={room.id}>
                      <td className="border border-black py-2 px-1.5 text-center">{idx + 1}</td>
                      <td className="border border-black py-2 px-2 text-center font-semibold">
                        {room.name}
                      </td>
                      <td className="border border-black py-2 px-2">
                        {sup ? sup.name : '........................................'}
                      </td>
                      <td className="border border-black py-2 px-2 text-center font-mono-nums">
                        {count}
                      </td>
                      <td className="border border-black py-1 px-1.5 text-center font-mono-nums">
                        <input
                          type="number"
                          min={0}
                          value={ljkTerisiMap[rowKey] ?? ''}
                          onChange={(e) =>
                            setLjkTerisiMap((prev) => ({ ...prev, [rowKey]: e.target.value }))
                          }
                          className="no-print w-full text-center text-[11px] bg-transparent focus:outline-none focus:bg-blue-50 rounded"
                        />
                        <span className="hidden print:inline">{ljkTerisiMap[rowKey] || ''}</span>
                      </td>
                      <td className="border border-black py-1 px-1.5 text-center font-mono-nums">
                        <input
                          type="number"
                          min={0}
                          value={ljkKosongMap[rowKey] ?? ''}
                          onChange={(e) =>
                            setLjkKosongMap((prev) => ({ ...prev, [rowKey]: e.target.value }))
                          }
                          className="no-print w-full text-center text-[11px] bg-transparent focus:outline-none focus:bg-blue-50 rounded"
                        />
                        <span className="hidden print:inline">{ljkKosongMap[rowKey] || ''}</span>
                      </td>
                      <td className="border border-black py-2 px-2 text-[9px] text-slate-400 align-top">
                        {idx + 1}.
                      </td>
                      <td className="border border-black py-2 px-2 text-[9px] text-slate-400 align-top" />
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <p className="text-justify mb-8">
              Demikian Berita Acara Serah Terima LJK ini dibuat untuk menjadi bukti sah penerimaan
              berkas hasil ujian oleh Panitia Penyelenggara.
            </p>

            <div className="grid grid-cols-2 gap-8 text-[11px] print-avoid-break">
              <div>
                <p>Mengetahui,</p>
                <p className="font-semibold">Ketua Panitia Ujian,</p>
                <div className="h-16" />
                <p className="font-bold underline">
                  {chairPerson?.name || '........................................'}
                </p>
                <p>NIP. {chairPerson?.nip || '..................................'}</p>
              </div>
              <div className="pl-8 sm:pl-16">
                <p>
                  {data.school.city},{' '}
                  {formatDateIndo(activeSchedule?.date || data.exam.startDate)}
                </p>
                <p className="font-semibold">Pihak Kedua (Panitia Penerima),</p>
                <div className="h-16" />
                <p className="font-bold underline">
                  {receiverPerson?.name || '........................................'}
                </p>
                <p>NIP. {receiverPerson?.nip || '..................................'}</p>
              </div>
            </div>
          </div>
        )}

        {/* 3. BERITA ACARA PENYERAHAN LJK: PANITIA -> GURU MAPEL */}
        {activeTab === 'panitia-guru' && (
          <div className={`${paperClass} font-doc border border-slate-200 shadow-sm p-8 sm:p-12 text-[11.5px] leading-relaxed`}>
            <KopSurat school={data.school} />

            <div className="text-center mt-4 mb-5">
              <h2 className="font-bold uppercase text-[13px]">
                BERITA ACARA SERAH TERIMA LEMBAR JAWABAN (LJK)
              </h2>
              <p className="font-bold uppercase text-[12px]">
                DARI PANITIA UJIAN KEPADA GURU MATA PELAJARAN
              </p>
              <p className="text-[11px] mt-0.5">
                {data.exam.examTitle} · {data.school.schoolName} Tahun Pelajaran{' '}
                {data.exam.academicYear}
              </p>
            </div>

            <p className="text-justify mb-3">
              Pada hari ini <strong>{getDayNameIndo(handoverDate)}</strong> tanggal{' '}
              <strong>{formatDateIndo(handoverDate)}</strong>, bertempat di{' '}
              <strong>{data.school.schoolName}</strong>, telah dilaksanakan serah terima berkas
              Lembar Jawaban (LJK) hasil pelaksanaan {data.exam.examTitle} Mata Pelajaran{' '}
              <strong>{selectedSubject}</strong> oleh:
            </p>

            <table className="w-full text-[11px] mb-4">
              <tbody>
                <tr>
                  <td className="w-40 py-0.5 font-semibold">Pihak Pertama (Penyerah)</td>
                  <td className="w-4 py-0.5">:</td>
                  <td className="py-0.5">
                    <strong>{chairPerson?.name || 'Ketua Panitia Ujian'}</strong> (
                    {chairPerson?.role || 'Ketua Panitia'} · NIP. {chairPerson?.nip || '-'})
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5 font-semibold">Pihak Kedua (Penerima)</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">
                    <strong>{guruMapelName || '................................................'}</strong>{' '}
                    (Guru Mata Pelajaran {selectedSubject}
                    {guruMapelNip ? ` · NIP. ${guruMapelNip}` : ''})
                  </td>
                </tr>
              </tbody>
            </table>

            <p className="mb-2">
              Rincian berkas LJK yang diserahkan untuk diperiksa dan dinilai adalah sebagai berikut:
            </p>

            <table className="w-full border-collapse border border-black text-[10.5px] mb-4">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black py-1.5 px-2 w-10 text-center">No</th>
                  <th className="border border-black py-1.5 px-3 text-left">
                    {groupMode === 'rombel' ? 'Rombel / Kelas' : 'Ruang Ujian'}
                  </th>
                  <th className="border border-black py-1.5 px-3 text-center w-32">
                    Jumlah Peserta
                  </th>
                  <th className="border border-black py-1.5 px-3 text-center w-36">
                    Jumlah LJK Diserahkan
                  </th>
                  <th className="border border-black py-1.5 px-3 text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {groupMode === 'rombel'
                  ? data.rombels.map((rb, idx) => {
                      const count = data.students.filter((s) => s.className === rb).length;
                      return (
                        <tr key={rb}>
                          <td className="border border-black py-1.5 px-2 text-center">{idx + 1}</td>
                          <td className="border border-black py-1.5 px-3 font-semibold">
                            Kelas {rb}
                          </td>
                          <td className="border border-black py-1.5 px-3 text-center font-mono-nums">
                            {count} siswa
                          </td>
                          <td className="border border-black py-1.5 px-3 text-center font-mono-nums">
                            {count} lembar
                          </td>
                          <td className="border border-black py-1.5 px-3">Lengkap / Baik</td>
                        </tr>
                      );
                    })
                  : data.rooms.map((room, idx) => {
                      const count = data.students.filter((s) => s.roomId === room.id).length;
                      return (
                        <tr key={room.id}>
                          <td className="border border-black py-1.5 px-2 text-center">{idx + 1}</td>
                          <td className="border border-black py-1.5 px-3 font-semibold">
                            {room.name} ({room.location})
                          </td>
                          <td className="border border-black py-1.5 px-3 text-center font-mono-nums">
                            {count} siswa
                          </td>
                          <td className="border border-black py-1.5 px-3 text-center font-mono-nums">
                            {count} lembar
                          </td>
                          <td className="border border-black py-1.5 px-3">Lengkap / Baik</td>
                        </tr>
                      );
                    })}
                <tr className="bg-slate-100 font-bold">
                  <td colSpan={2} className="border border-black py-1.5 px-3 text-right">
                    Total Keseluruhan
                  </td>
                  <td className="border border-black py-1.5 px-3 text-center font-mono-nums">
                    {data.students.length} siswa
                  </td>
                  <td className="border border-black py-1.5 px-3 text-center font-mono-nums">
                    {data.students.length} lembar
                  </td>
                  <td className="border border-black py-1.5 px-3" />
                </tr>
              </tbody>
            </table>

            {catatanGuru && <p className="text-justify mb-4 italic text-[11px]">{catatanGuru}</p>}

            <p className="text-justify mb-8">
              Demikian Berita Acara Serah Terima LJK ini dibuat rangkap 2 (dua) untuk dipergunakan
              sebagaimana mestinya.
            </p>

            <div className="grid grid-cols-2 gap-8 text-[11px] print-avoid-break">
              <div>
                <p>Pihak Kedua (Yang Menerima),</p>
                <p className="font-semibold">Guru Mata Pelajaran,</p>
                <div className="h-14" />
                <p className="font-bold underline">
                  {guruMapelName || '........................................'}
                </p>
                <p>NIP. {guruMapelNip || '..................................'}</p>
              </div>
              <div className="pl-8 sm:pl-16">
                <p>
                  {data.school.city}, {formatDateIndo(handoverDate)}
                </p>
                <p>Pihak Pertama (Yang Menyerahkan),</p>
                <p className="font-semibold">Ketua Panitia Ujian,</p>
                <div className="h-14" />
                <p className="font-bold underline">
                  {chairPerson?.name || '........................................'}
                </p>
                <p>NIP. {chairPerson?.nip || '..................................'}</p>
              </div>
            </div>

            <div className="mt-6 flex justify-center text-center text-[11px] print-avoid-break">
              <div>
                <p>Mengetahui,</p>
                <p className="font-semibold">Kepala {data.school.schoolName},</p>
                <div className="h-14" />
                <p className="font-bold underline">{data.school.principalName}</p>
                <p>NIP. {data.school.principalNip}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
