import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  X,
  CheckCircle2,
  UserCheck,
  Pencil,
  Trash2,
  Baby,
  Activity,
  Info,
} from 'lucide-react';
import { HarmonyFosterFamily } from '../../types';
import {
  ADMIN_RELAWAN_NAME,
  STUNTING_SD_CHART_COLORS,
  ZeroBasedStuntingChartPoint,
  buildZeroBasedStuntingChartSeries,
  formatManualSdValue,
  formatSdRangeLabel,
  summarizeChildGrowth,
} from '../../utils/childGrowthHelpers';
import { useAppTheme } from '../../context/ThemeContext';

interface ChildGrowthCurveModalProps {
  family: HarmonyFosterFamily | null;
  onClose: () => void;
  isAdminMode?: boolean;
  onEdit?: (family: HarmonyFosterFamily) => void;
  onDelete?: (family: HarmonyFosterFamily) => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: ZeroBasedStuntingChartPoint }>;
  isDark: boolean;
}

const UnifiedSdTooltip: React.FC<CustomTooltipProps> = ({ active, payload, isDark }) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div
      className={`rounded-2xl border p-3 shadow-lg text-xs space-y-1.5 min-w-[215px] ${
        isDark
          ? 'bg-[#0f172a] border-slate-700 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <div className="font-bold border-b border-slate-200 dark:border-slate-700 pb-1">
        {pt.fullLabel}
      </div>
      {!pt.hasData ? (
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          Belum ada pencatatan pada usia {pt.month} bulan.
        </div>
      ) : (
        <div className="space-y-1 tabular-nums">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: STUNTING_SD_CHART_COLORS.bbu }}
              />
              BB/U
            </span>
            <span className="text-right font-semibold">
              {pt.weightKg !== null ? `${pt.weightKg} kg` : '-'} ·{' '}
              <span className="text-blue-700 dark:text-sky-300">
                {pt.sdBbu !== null ? formatManualSdValue(pt.sdBbu) : '-'}
              </span>
              {pt.sdBbuLabel ? (
                <span className="block text-[10px] font-normal text-slate-500 dark:text-slate-400">
                  ({pt.sdBbuLabel})
                </span>
              ) : null}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 font-semibold text-green-600 dark:text-green-400">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: STUNTING_SD_CHART_COLORS.pbu }}
              />
              PB/U
            </span>
            <span className="text-right font-semibold">
              {pt.heightCm !== null ? `${pt.heightCm} cm` : '-'} ·{' '}
              <span className="text-green-700 dark:text-green-300">
                {pt.sdPbu !== null ? formatManualSdValue(pt.sdPbu) : '-'}
              </span>
              {pt.sdPbuLabel ? (
                <span className="block text-[10px] font-normal text-slate-500 dark:text-slate-400">
                  ({pt.sdPbuLabel})
                </span>
              ) : null}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 font-semibold text-yellow-600 dark:text-yellow-400">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: STUNTING_SD_CHART_COLORS.imtu }}
              />
              IMT/U
            </span>
            <span className="text-right font-semibold">
              {pt.bmi !== null ? `${pt.bmi} kg/m²` : '-'} ·{' '}
              <span className="text-yellow-700 dark:text-yellow-300">
                {pt.sdImtu !== null ? formatManualSdValue(pt.sdImtu) : '-'}
              </span>
              {pt.sdImtuLabel ? (
                <span className="block text-[10px] font-normal text-slate-500 dark:text-slate-400">
                  ({pt.sdImtuLabel})
                </span>
              ) : null}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export const ChildGrowthCurveModal: React.FC<ChildGrowthCurveModalProps> = ({
  family,
  onClose,
  isAdminMode = false,
  onEdit,
  onDelete,
}) => {
  const { theme } = useAppTheme();
  const isDark = theme === 'dark';

  const points = family?.monthlyGrowth || [];
  const childSex = family?.childSex || 'L';

  const summary = useMemo(() => summarizeChildGrowth(points), [points]);
  const chartSeries = useMemo(() => buildZeroBasedStuntingChartSeries(points), [points]);
  const recordedPoints = useMemo(
    () => chartSeries.filter((pt) => pt.hasData),
    [chartSeries]
  );
  const hasAnyManualSd = useMemo(
    () =>
      recordedPoints.some(
        (pt) => pt.sdBbu !== null || pt.sdPbu !== null || pt.sdImtu !== null
      ),
    [recordedPoints]
  );

  if (!family) return null;

  const latestRecorded = recordedPoints[recordedPoints.length - 1] || null;
  const firstRecorded = recordedPoints[0] || null;
  const ageMonths = latestRecorded?.month ?? family.childAgeMonths ?? 0;
  const ageLabel =
    ageMonths === 12
      ? 'Usia 1 Tahun (12 Bulan)'
      : `Usia ${ageMonths} Bulan`;
  const sexLabel = childSex === 'P' ? 'Perempuan' : 'Laki-laki';
  const recorder = family.recordedBy || ADMIN_RELAWAN_NAME;

  const modalContent = (
    <div
      id="modal-child-growth-detail"
      role="dialog"
      aria-modal="true"
      aria-labelledby="child-growth-modal-title"
      className="fixed inset-0 z-[80] flex flex-col bg-white dark:bg-[#060c1c] text-slate-900 dark:text-slate-100 overflow-hidden"
    >
      {/* Top Sticky Header */}
      <header
        className="border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#070e22]/95 backdrop-blur-md shrink-0"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Baby size={18} />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-sky-400 truncate">
                {family.codeName} · {ageLabel} · {sexLabel}
              </div>
              <h2
                id="child-growth-modal-title"
                className="text-base sm:text-xl font-extrabold font-serif text-slate-900 dark:text-white truncate"
              >
                Grafik Standar Deviasi (SD) {family.guardianOrMotherName}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdminMode && onEdit && (
              <button
                id="btn-modal-edit-child"
                type="button"
                onClick={() => onEdit(family)}
                aria-label="Edit data anak"
                className="min-h-[38px] px-3 rounded-xl border border-blue-200 dark:border-sky-800 bg-blue-50 dark:bg-sky-950/50 text-blue-700 dark:text-sky-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Pencil size={14} />
                <span className="hidden sm:inline">Edit Data</span>
              </button>
            )}
            {isAdminMode && onDelete && (
              <button
                id="btn-modal-delete-child"
                type="button"
                onClick={() => onDelete(family)}
                aria-label="Hapus data anak"
                className="min-h-[38px] min-w-[38px] sm:px-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 size={14} />
                <span className="hidden sm:inline">Hapus</span>
              </button>
            )}
            <button
              id="btn-close-child-growth-modal"
              type="button"
              onClick={onClose}
              aria-label="Tutup grafik tumbuh kembang"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Body */}
      <div
        className="flex-1 overflow-y-auto"
        style={{ paddingBottom: 'calc(2rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
          {/* 3-Card Unified Color Summary Strip: BIRU (BB/U), HIJAU (PB/U), KUNING (IMT/U) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
            <div className="p-3.5 sm:p-4 rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/75 dark:bg-blue-950/25 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold text-blue-700 dark:text-blue-400">
                <span className="flex items-center gap-1.5 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: STUNTING_SD_CHART_COLORS.bbu }}
                  />
                  <span>BB/U (Biru)</span>
                </span>
                <span className="tabular-nums">
                  {latestRecorded?.sdBbu !== null && latestRecorded?.sdBbu !== undefined
                    ? formatManualSdValue(latestRecorded.sdBbu)
                    : '-'}
                </span>
              </div>
              <div className="text-lg sm:text-2xl font-extrabold font-serif tabular-nums text-slate-900 dark:text-white">
                {latestRecorded?.weightKg !== null && latestRecorded?.weightKg !== undefined
                  ? `${latestRecorded.weightKg} kg`
                  : '-'}
              </div>
              <div className="text-[11px] text-blue-800/85 dark:text-sky-300 truncate">
                {latestRecorded?.sdBbuLabel ||
                  (latestRecorded?.sdBbu !== null && latestRecorded?.sdBbu !== undefined
                    ? formatSdRangeLabel(latestRecorded.sdBbu)
                    : 'Belum ada input SD')}
              </div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-2xl border border-green-200 dark:border-green-900/60 bg-green-50/75 dark:bg-green-950/25 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold text-green-700 dark:text-green-400">
                <span className="flex items-center gap-1.5 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: STUNTING_SD_CHART_COLORS.pbu }}
                  />
                  <span>PB/U (Hijau)</span>
                </span>
                <span className="tabular-nums">
                  {latestRecorded?.sdPbu !== null && latestRecorded?.sdPbu !== undefined
                    ? formatManualSdValue(latestRecorded.sdPbu)
                    : '-'}
                </span>
              </div>
              <div className="text-lg sm:text-2xl font-extrabold font-serif tabular-nums text-slate-900 dark:text-white">
                {latestRecorded?.heightCm !== null && latestRecorded?.heightCm !== undefined
                  ? `${latestRecorded.heightCm} cm`
                  : '-'}
              </div>
              <div className="text-[11px] text-green-800/85 dark:text-green-300 truncate">
                {latestRecorded?.sdPbuLabel ||
                  (latestRecorded?.sdPbu !== null && latestRecorded?.sdPbu !== undefined
                    ? formatSdRangeLabel(latestRecorded.sdPbu)
                    : 'Belum ada input SD')}
              </div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-2xl border border-yellow-300 dark:border-yellow-900/60 bg-yellow-50/80 dark:bg-yellow-950/25 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold text-yellow-800 dark:text-yellow-300">
                <span className="flex items-center gap-1.5 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: STUNTING_SD_CHART_COLORS.imtu }}
                  />
                  <span>IMT/U (Kuning)</span>
                </span>
                <span className="tabular-nums">
                  {latestRecorded?.sdImtu !== null && latestRecorded?.sdImtu !== undefined
                    ? formatManualSdValue(latestRecorded.sdImtu)
                    : '-'}
                </span>
              </div>
              <div className="text-lg sm:text-2xl font-extrabold font-serif tabular-nums text-slate-900 dark:text-white">
                {latestRecorded?.bmi !== null && latestRecorded?.bmi !== undefined
                  ? `${latestRecorded.bmi}`
                  : '-'}{' '}
                <span className="text-[11px] font-sans font-semibold text-slate-500">kg/m²</span>
              </div>
              <div className="text-[11px] text-yellow-800/90 dark:text-yellow-300 truncate">
                {latestRecorded?.sdImtuLabel ||
                  (latestRecorded?.sdImtu !== null && latestRecorded?.sdImtu !== undefined
                    ? formatSdRangeLabel(latestRecorded.sdImtu)
                    : 'Belum ada input SD')}
              </div>
            </div>
          </div>

          {/* ================================================================= */}
          {/* SINGLE UNIFIED DIAGRAM: BIRU (BB/U) + HIJAU (PB/U) + KUNING (IMT/U) */}
          {/* X-AXIS STARTS FROM AGE 0 MONTHS; LINES PLOT ONLY AVAILABLE DATA    */}
          {/* ================================================================= */}
          <section
            id="unified-manual-sd-chart-section"
            className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c162e] space-y-4 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-sky-400">
                  Diagram Gabungan Standar Deviasi (SD) Manual · Sumbu Usia 0 – {ageMonths} Bulan
                </div>
                <h3 className="text-sm sm:text-lg font-bold font-serif text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
                  <Activity size={17} className="text-blue-600 dark:text-sky-400 shrink-0" />
                  <span>Kurva Gabungan BB/U, PB/U &amp; IMT/U</span>
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
                  {firstRecorded && latestRecorded ? (
                    <>
                      Sumbu usia ditampilkan mulai <strong>0 bulan</strong>, kurva digambar khusus
                      dari data tersedia: <strong>{firstRecorded.fullLabel}</strong> s.d.{' '}
                      <strong>{latestRecorded.fullLabel}</strong> ({recordedPoints.length} titik
                      ukur).
                    </>
                  ) : (
                    'Belum ada titik pengukuran bulanan yang tercatat.'
                  )}
                </p>
              </div>

              {/* Legend: BIRU, HIJAU, KUNING */}
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                  <span
                    className="w-3.5 h-1.5 rounded-full"
                    style={{ backgroundColor: STUNTING_SD_CHART_COLORS.bbu }}
                  />
                  BB/U (Biru)
                </span>
                <span className="flex items-center gap-1.5 text-green-700 dark:text-green-400">
                  <span
                    className="w-3.5 h-1.5 rounded-full"
                    style={{ backgroundColor: STUNTING_SD_CHART_COLORS.pbu }}
                  />
                  PB/U (Hijau)
                </span>
                <span className="flex items-center gap-1.5 text-yellow-700 dark:text-yellow-400">
                  <span
                    className="w-3.5 h-1.5 rounded-full"
                    style={{ backgroundColor: STUNTING_SD_CHART_COLORS.imtu }}
                  />
                  IMT/U (Kuning)
                </span>
              </div>
            </div>

            {chartSeries.length > 0 && hasAnyManualSd ? (
              <div className="h-[270px] sm:h-[350px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartSeries}
                    margin={{ top: 16, right: 20, left: -4, bottom: 10 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? 'rgba(148,163,184,0.16)' : '#e2e8f0'}
                    />
                    <XAxis
                      dataKey="axisLabel"
                      tick={{ fill: isDark ? '#cbd5e1' : '#475569', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={22}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      domain={[-4, 4]}
                      ticks={[-4, -3, -2, -1, 0, 1, 2, 3, 4]}
                      tick={{ fill: isDark ? '#cbd5e1' : '#475569', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v > 0 ? '+' : ''}${v} SD`}
                      width={56}
                    />
                    <Tooltip content={<UnifiedSdTooltip isDark={isDark} />} />

                    <ReferenceLine
                      y={3}
                      stroke="#dc2626"
                      strokeDasharray="4 4"
                      strokeOpacity={0.55}
                      label={{
                        value: '+3 SD',
                        position: 'insideTopRight',
                        fill: '#dc2626',
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    />
                    <ReferenceLine
                      y={2}
                      stroke="#d97706"
                      strokeDasharray="4 4"
                      strokeOpacity={0.65}
                      label={{
                        value: '+2 SD',
                        position: 'insideTopRight',
                        fill: '#d97706',
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    />
                    <ReferenceLine
                      y={0}
                      stroke="#16a34a"
                      strokeWidth={1.6}
                      strokeDasharray="4 4"
                      label={{
                        value: '0 SD (Median)',
                        position: 'insideTopRight',
                        fill: '#15803d',
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    />
                    <ReferenceLine
                      y={-2}
                      stroke="#d97706"
                      strokeWidth={1.6}
                      strokeDasharray="5 3"
                      label={{
                        value: '-2 SD',
                        position: 'insideTopRight',
                        fill: '#d97706',
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    />
                    <ReferenceLine
                      y={-3}
                      stroke="#dc2626"
                      strokeWidth={1.6}
                      strokeDasharray="5 3"
                      label={{
                        value: '-3 SD',
                        position: 'insideTopRight',
                        fill: '#dc2626',
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    />

                    {/* BIRU: BB/U */}
                    <Line
                      type="monotone"
                      dataKey="sdBbu"
                      name="BB/U (Biru)"
                      stroke={STUNTING_SD_CHART_COLORS.bbu}
                      strokeWidth={3}
                      connectNulls={false}
                      dot={{
                        r: 4,
                        fill: STUNTING_SD_CHART_COLORS.bbu,
                        strokeWidth: 2,
                        stroke: '#ffffff',
                      }}
                      activeDot={{ r: 6 }}
                    />
                    {/* HIJAU: PB/U */}
                    <Line
                      type="monotone"
                      dataKey="sdPbu"
                      name="PB/U (Hijau)"
                      stroke={STUNTING_SD_CHART_COLORS.pbu}
                      strokeWidth={3}
                      connectNulls={false}
                      dot={{
                        r: 4,
                        fill: STUNTING_SD_CHART_COLORS.pbu,
                        strokeWidth: 2,
                        stroke: '#ffffff',
                      }}
                      activeDot={{ r: 6 }}
                    />
                    {/* KUNING: IMT/U */}
                    <Line
                      type="monotone"
                      dataKey="sdImtu"
                      name="IMT/U (Kuning)"
                      stroke={STUNTING_SD_CHART_COLORS.imtu}
                      strokeWidth={3}
                      connectNulls={false}
                      dot={{
                        r: 4,
                        fill: STUNTING_SD_CHART_COLORS.imtu,
                        strokeWidth: 2,
                        stroke: '#ffffff',
                      }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : recordedPoints.length > 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 text-center space-y-1.5">
                <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                  Nilai Standar Deviasi (SD) Manual Belum Diinput
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
                  Data pengukuran fisik (BB, PB, IMT) sudah tercatat untuk {recordedPoints.length}{' '}
                  titik usia (lihat tabel rincian di bawah). Admin dapat mengisi nilai SD manual
                  untuk <strong>BB/U (Biru)</strong>, <strong>PB/U (Hijau)</strong>, dan{' '}
                  <strong>IMT/U (Kuning)</strong> agar kurva gabungan tampil di diagram ini.
                </p>
              </div>
            ) : (
              <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
                Belum ada titik data Standar Deviasi (SD) yang tercatat untuk anak ini.
              </div>
            )}

            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <Info size={15} className="text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Seluruh nilai Standar Deviasi (<strong>BB/U Biru</strong>,{' '}
                <strong>PB/U Hijau</strong>, dan <strong>IMT/U Kuning</strong>) diinput secara
                manual sesuai catatan Posyandu/Buku KIA pada usia pencatatan aktual. Sumbu usia tetap
                dimulai dari <strong>0 bulan</strong> tanpa menggambar kurva buatan pada usia sebelum
                pencatatan tersedia.
              </p>
            </div>
          </section>

          {/* Monthly Data Breakdown Table + Interventions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <section className="lg:col-span-2 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c162e] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold font-serif text-slate-900 dark:text-white">
                  Rincian Pencatatan Manual SD Per Usia
                </h3>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {recordedPoints.length} Titik Data
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-2 font-semibold">Bulan / Usia</th>
                      <th className="py-2 px-2 font-semibold text-blue-600 dark:text-blue-400">
                        BB/U (Biru)
                      </th>
                      <th className="py-2 px-2 font-semibold text-green-600 dark:text-green-400">
                        PB/U (Hijau)
                      </th>
                      <th className="py-2 pl-2 font-semibold text-yellow-700 dark:text-yellow-400">
                        IMT/U (Kuning)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 tabular-nums">
                    {recordedPoints.map((pt) => (
                      <tr key={pt.month} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                        <td className="py-2.5 pr-2 font-semibold text-slate-900 dark:text-white whitespace-nowrap align-top">
                          {pt.monthLabel ? `${pt.monthLabel} (${pt.month} bln)` : `${pt.month} bln`}
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap align-top">
                          <div className="font-bold text-blue-700 dark:text-blue-400">
                            {pt.weightKg !== null ? `${pt.weightKg} kg` : '-'}
                          </div>
                          <div className="text-[10px] text-slate-600 dark:text-slate-400">
                            {pt.sdBbu !== null ? formatManualSdValue(pt.sdBbu) : '-'}
                            {pt.sdBbuLabel ? ` · ${pt.sdBbuLabel}` : ''}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap align-top">
                          <div className="font-bold text-green-700 dark:text-green-400">
                            {pt.heightCm !== null ? `${pt.heightCm} cm` : '-'}
                          </div>
                          <div className="text-[10px] text-slate-600 dark:text-slate-400">
                            {pt.sdPbu !== null ? formatManualSdValue(pt.sdPbu) : '-'}
                            {pt.sdPbuLabel ? ` · ${pt.sdPbuLabel}` : ''}
                          </div>
                        </td>
                        <td className="py-2.5 pl-2 whitespace-nowrap align-top">
                          <div className="font-bold text-yellow-700 dark:text-yellow-400">
                            {pt.bmi !== null ? `${pt.bmi} kg/m²` : '-'}
                          </div>
                          <div className="text-[10px] text-slate-600 dark:text-slate-400">
                            {pt.sdImtu !== null ? formatManualSdValue(pt.sdImtu) : '-'}
                            {pt.sdImtuLabel ? ` · ${pt.sdImtuLabel}` : ''}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <aside className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c162e] space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold font-serif text-slate-900 dark:text-white">
                  Ringkasan Pendampingan
                </h3>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Awal:</span>{' '}
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {family.baselineMetric}
                    </span>
                  </div>
                  <div className="text-emerald-700 dark:text-emerald-300 font-semibold">
                    <span>Terkini:</span> {family.currentMetric}
                  </div>
                  {summary.first && summary.latest && (
                    <div className="pt-1 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                      Delta PB: {summary.heightGainCm >= 0 ? '+' : ''}
                      {summary.heightGainCm} cm · Delta BB: {summary.weightGainKg >= 0 ? '+' : ''}
                      {summary.weightGainKg} kg
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Intervensi Dilakukan
                </h4>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
                  {family.interventions.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2
                        size={14}
                        className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <UserCheck size={15} className="text-blue-600 dark:text-sky-400 shrink-0" />
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Pengisi &amp; Pencatat Data
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white">{recorder}</div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
