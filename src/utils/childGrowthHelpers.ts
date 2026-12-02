import {
  EccdVillageAgendaItem,
  EccdVillageMarker,
  HarmonyFosterFamily,
  StuntingChildMonthlyPoint,
} from '../types';

export const ADMIN_RELAWAN_NAME = 'Admin Relawan PKBI Buleleng';

export interface ManualSdRangePreset {
  label: string;
  sdValue: number;
}

export const STUNTING_SD_PRESET_RANGES: ManualSdRangePreset[] = [
  { label: 'di bawah -3 SD', sdValue: -3.3 },
  { label: '-3 s.d. -2 SD', sdValue: -2.5 },
  { label: '-2 s.d. -1 SD', sdValue: -1.5 },
  { label: '-2 s.d. 0 SD', sdValue: -1.0 },
  { label: '-1 s.d. 0 SD', sdValue: -0.5 },
  { label: '0 s.d. +1 SD', sdValue: 0.5 },
  { label: '0 s.d. +2 SD', sdValue: 1.0 },
  { label: '+2 s.d. +3 SD', sdValue: 2.5 },
  { label: 'di atas +3 SD', sdValue: 3.3 },
];

/**
 * Palette konstanta resmi grafik gabungan Stunting Manual SD:
 * - BIRU: BB/U (Berat Badan menurut Umur)
 * - HIJAU: PB/U (Panjang/Tinggi Badan menurut Umur)
 * - KUNING: IMT/U (Indeks Massa Tubuh menurut Umur)
 */
export const STUNTING_SD_CHART_COLORS = {
  bbu: '#2563eb', // Biru
  pbu: '#16a34a', // Hijau
  imtu: '#eab308', // Kuning
} as const;

export interface ManualMonthlyGrowthOptions {
  monthLabel?: string;
  bmi?: number;
  sdBbu?: number;
  sdPbu?: number;
  sdImtu?: number;
  sdBbuLabel?: string;
  sdPbuLabel?: string;
  sdImtuLabel?: string;
}

export interface ZeroBasedStuntingChartPoint {
  month: number;
  axisLabel: string;
  fullLabel: string;
  monthLabel?: string;
  hasData: boolean;
  weightKg: number | null;
  heightCm: number | null;
  bmi: number | null;
  sdBbu: number | null;
  sdPbu: number | null;
  sdImtu: number | null;
  sdBbuLabel?: string;
  sdPbuLabel?: string;
  sdImtuLabel?: string;
}

/**
 * Calculates Body Mass Index (IMT = weightKg / (heightMeters^2)) rounded to 2 decimal places.
 */
export function calculateBmi(weightKg: number, heightCm: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || heightCm <= 0 || weightKg <= 0) {
    return 0;
  }
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 100) / 100;
}

/**
 * Clamps and rounds a manual Standard Deviation (SD) numeric value safely within [-5, +5].
 */
export function clampManualSd(val: number | undefined | null): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  const clamped = Math.max(-5, Math.min(5, val));
  return Math.round(clamped * 100) / 100;
}

/**
 * Formats a numeric SD value cleanly (e.g. "+1.0 SD", "-2.5 SD", "0.0 SD").
 */
export function formatManualSdValue(sd: number | null | undefined): string {
  if (typeof sd !== 'number' || !Number.isFinite(sd)) return '-';
  const sign = sd > 0 ? '+' : '';
  return `${sign}${sd.toFixed(1)} SD`;
}

/**
 * Generates an Indonesian WHO SD range label when no custom label string is supplied.
 */
export function formatSdRangeLabel(sd: number | null | undefined): string {
  if (typeof sd !== 'number' || !Number.isFinite(sd)) return '-';
  if (sd < -3) return 'di bawah -3 SD';
  if (sd < -2) return '-3 s.d. -2 SD';
  if (sd < -1) return '-2 s.d. -1 SD';
  if (sd < 0) return '-1 s.d. 0 SD';
  if (sd <= 2) return '0 s.d. +2 SD';
  if (sd <= 3) return '+2 s.d. +3 SD';
  return 'di atas +3 SD';
}

/**
 * Formats the display label for a recorded age point (e.g. "April (9 bln)" or "9 bln").
 */
export function formatGrowthAgeLabel(month: number, monthLabel?: string): string {
  const cleanLabel = (monthLabel || '').trim();
  return cleanLabel ? `${cleanLabel} (${month} bln)` : `Bln ${month}`;
}

/**
 * Builds a single monthly growth measurement point supporting manual SD for BB/U, PB/U, and IMT/U.
 * Preserves exact recorded age (0..72 months) and 2-decimal precision for weight & BMI.
 */
export function buildMonthlyGrowthPoint(
  month: number,
  heightCm: number,
  weightKg: number,
  options?: ManualMonthlyGrowthOptions
): StuntingChildMonthlyPoint {
  const safeMonth = Math.max(0, Math.min(72, Math.round(Number(month) || 0)));
  const safeHeight = Math.round((Number(heightCm) || 0) * 100) / 100;
  const safeWeight = Math.round((Number(weightKg) || 0) * 100) / 100;
  const safeBmi =
    typeof options?.bmi === 'number' && Number.isFinite(options.bmi) && options.bmi > 0
      ? Math.round(options.bmi * 100) / 100
      : calculateBmi(safeWeight, safeHeight);

  const cleanMonthLabel = (options?.monthLabel || '').trim().slice(0, 40) || undefined;
  const sdBbu = clampManualSd(options?.sdBbu);
  const sdPbu = clampManualSd(options?.sdPbu);
  const sdImtu = clampManualSd(options?.sdImtu);

  const sdBbuLabel =
    (options?.sdBbuLabel || '').trim().slice(0, 60) ||
    (sdBbu !== undefined ? formatSdRangeLabel(sdBbu) : undefined);
  const sdPbuLabel =
    (options?.sdPbuLabel || '').trim().slice(0, 60) ||
    (sdPbu !== undefined ? formatSdRangeLabel(sdPbu) : undefined);
  const sdImtuLabel =
    (options?.sdImtuLabel || '').trim().slice(0, 60) ||
    (sdImtu !== undefined ? formatSdRangeLabel(sdImtu) : undefined);

  const point: StuntingChildMonthlyPoint = {
    month: safeMonth,
    label: formatGrowthAgeLabel(safeMonth, cleanMonthLabel),
    heightCm: safeHeight,
    weightKg: safeWeight,
    bmi: safeBmi,
  };

  if (cleanMonthLabel) point.monthLabel = cleanMonthLabel;
  if (sdBbu !== undefined) point.sdBbu = sdBbu;
  if (sdPbu !== undefined) {
    point.sdPbu = sdPbu;
    point.zScore = sdPbu;
  }
  if (sdImtu !== undefined) point.sdImtu = sdImtu;
  if (sdBbuLabel) point.sdBbuLabel = sdBbuLabel;
  if (sdPbuLabel) point.sdPbuLabel = sdPbuLabel;
  if (sdImtuLabel) point.sdImtuLabel = sdImtuLabel;

  return point;
}

/**
 * Builds a unified age-based chart dataset that ALWAYS starts from age 0 months (0 bln)
 * on the X-axis, while ONLY plotting BB/U (Biru), PB/U (Hijau), and IMT/U (Kuning) SD values
 * at ages where actual recorded measurements exist (months without data stay null).
 */
export function buildZeroBasedStuntingChartSeries(
  points: StuntingChildMonthlyPoint[] | undefined
): ZeroBasedStuntingChartPoint[] {
  const validPoints = (points || [])
    .filter((pt) => Number.isFinite(pt.month) && pt.month >= 0 && pt.month <= 72)
    .sort((a, b) => a.month - b.month);

  if (validPoints.length === 0) {
    return [];
  }

  const byMonth = new Map<number, StuntingChildMonthlyPoint>();
  for (const pt of validPoints) {
    byMonth.set(Math.round(pt.month), pt);
  }

  const maxMonth = Math.max(...Array.from(byMonth.keys()));
  const series: ZeroBasedStuntingChartPoint[] = [];

  for (let m = 0; m <= maxMonth; m++) {
    const rec = byMonth.get(m);
    if (!rec) {
      series.push({
        month: m,
        axisLabel: `${m} bln`,
        fullLabel: `Usia ${m} bulan (belum ada pencatatan)`,
        hasData: false,
        weightKg: null,
        heightCm: null,
        bmi: null,
        sdBbu: null,
        sdPbu: null,
        sdImtu: null,
      });
    } else {
      const sdBbu = clampManualSd(rec.sdBbu) ?? null;
      const sdPbu = clampManualSd(rec.sdPbu ?? rec.zScore) ?? null;
      const sdImtu = clampManualSd(rec.sdImtu) ?? null;
      series.push({
        month: m,
        axisLabel: `${m} bln`,
        fullLabel: rec.monthLabel ? `${rec.monthLabel} (${m} bulan)` : `Usia ${m} bulan`,
        monthLabel: rec.monthLabel,
        hasData: true,
        weightKg: rec.weightKg,
        heightCm: rec.heightCm,
        bmi: rec.bmi,
        sdBbu,
        sdPbu,
        sdImtu,
        sdBbuLabel: rec.sdBbuLabel || (sdBbu !== null ? formatSdRangeLabel(sdBbu) : undefined),
        sdPbuLabel: rec.sdPbuLabel || (sdPbu !== null ? formatSdRangeLabel(sdPbu) : undefined),
        sdImtuLabel: rec.sdImtuLabel || (sdImtu !== null ? formatSdRangeLabel(sdImtu) : undefined),
      });
    }
  }

  return series;
}

export interface ChildGrowthSummary {
  totalMonths: number;
  first: StuntingChildMonthlyPoint | null;
  latest: StuntingChildMonthlyPoint | null;
  heightGainCm: number;
  weightGainKg: number;
  bmiDelta: number;
}

/**
 * Computes longitudinal deltas from the first recorded month to the latest recorded month.
 */
export function summarizeChildGrowth(
  points: StuntingChildMonthlyPoint[] | undefined
): ChildGrowthSummary {
  if (!points || points.length === 0) {
    return {
      totalMonths: 0,
      first: null,
      latest: null,
      heightGainCm: 0,
      weightGainKg: 0,
      bmiDelta: 0,
    };
  }
  const sorted = [...points].sort((a, b) => a.month - b.month);
  const first = sorted[0];
  const latest = sorted[sorted.length - 1];
  return {
    totalMonths: sorted.length,
    first,
    latest,
    heightGainCm: Math.round((latest.heightCm - first.heightCm) * 100) / 100,
    weightGainKg: Math.round((latest.weightKg - first.weightKg) * 100) / 100,
    bmiDelta: Math.round((latest.bmi - first.bmi) * 100) / 100,
  };
}

/**
 * Formats an ISO date (YYYY-MM-DD) into a readable Indonesian display date.
 */
export function formatIndonesianDisplayDate(isoDate: string): string {
  if (!isoDate) return 'Tanggal menyusul';
  const parsed = new Date(`${isoDate}T09:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Pure merge helper combining base villages with Firestore admin-managed agendas and tombstones.
 */
export function mergeVillagesWithCms(
  seedVillages: EccdVillageMarker[],
  cmsAgendas: EccdVillageAgendaItem[],
  deletedSeedAgendaIds: string[]
): EccdVillageMarker[] {
  const deletedSet = new Set(deletedSeedAgendaIds);
  const cmsById = new Map<string, EccdVillageAgendaItem>();
  const cmsByVillage = new Map<string, EccdVillageAgendaItem[]>();

  for (const ag of cmsAgendas) {
    cmsById.set(ag.id, ag);
    const list = cmsByVillage.get(ag.villageId) || [];
    list.push(ag);
    cmsByVillage.set(ag.villageId, list);
  }

  return seedVillages.map((village) => {
    const survivingSeeds = village.agendaList
      .filter((seedAg) => !deletedSet.has(seedAg.id))
      .map((seedAg) => cmsById.get(seedAg.id) || seedAg);

    const seedIdSet = new Set(village.agendaList.map((a) => a.id));
    const addedCustom = (cmsByVillage.get(village.id) || []).filter(
      (ag) => !seedIdSet.has(ag.id) && !deletedSet.has(ag.id)
    );

    const combined = [...addedCustom, ...survivingSeeds].sort((a, b) =>
      b.date.localeCompare(a.date)
    );

    return {
      ...village,
      agendaList: combined,
    };
  });
}

/**
 * Pure merge helper combining base families with Firestore records, excluding soft-deleted entries.
 */
export function mergeFosterFamiliesWithCms(
  seedFamilies: HarmonyFosterFamily[],
  cmsFamilies: HarmonyFosterFamily[]
): HarmonyFosterFamily[] {
  const cmsMap = new Map<string, HarmonyFosterFamily>();
  for (const fam of cmsFamilies) {
    cmsMap.set(fam.id, fam);
  }

  const mergedSeeds: HarmonyFosterFamily[] = [];
  const seenSeedIds = new Set<string>();

  for (const seed of seedFamilies) {
    seenSeedIds.add(seed.id);
    const override = cmsMap.get(seed.id);
    if (override) {
      if (!override.isDeleted) {
        mergedSeeds.push({
          ...override,
          recordedBy: override.recordedBy || ADMIN_RELAWAN_NAME,
        });
      }
    } else {
      mergedSeeds.push(seed);
    }
  }

  const extraCustom = cmsFamilies
    .filter((fam) => !seenSeedIds.has(fam.id) && !fam.isDeleted)
    .map((fam) => ({
      ...fam,
      recordedBy: fam.recordedBy || ADMIN_RELAWAN_NAME,
    }));

  return [...mergedSeeds, ...extraCustom];
}
