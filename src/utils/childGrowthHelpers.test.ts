import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_RELAWAN_NAME,
  STUNTING_SD_CHART_COLORS,
  buildMonthlyGrowthPoint,
  buildZeroBasedStuntingChartSeries,
  calculateBmi,
  formatIndonesianDisplayDate,
  formatManualSdValue,
  formatSdRangeLabel,
  mergeFosterFamiliesWithCms,
  mergeVillagesWithCms,
  summarizeChildGrowth,
} from './childGrowthHelpers.ts';
import type { EccdVillageMarker, HarmonyFosterFamily } from '../types.ts';

const SAMPLE_VILLAGE: EccdVillageMarker = {
  id: 'desa-sarimekar',
  name: 'Desa Sari Mekar',
  kecamatanId: 'buleleng',
  kecamatanName: 'Kecamatan Buleleng',
  lat: -8.135,
  lng: 115.095,
  population: 4820,
  posyanduCount: 6,
  stuntingPct: 6.7,
  statusProgram: 'Desa Binaan Utama',
  deskripsi: 'Desa percontohan ECCD',
  serviceData: {
    totalRecipients: 215,
    genderBreakdown: { lakiLaki: 95, perempuan: 120 },
    ageGroups: [{ label: 'Balita (0-5 th)', count: 72 }],
    serviceTypes: [{ serviceName: 'Gizi Balita', count: 80 }],
    lastUpdated: '20 Feb 2025',
  },
  agendaList: [
    {
      id: 'ag-seed-1',
      villageId: 'desa-sarimekar',
      kecamatanId: 'buleleng',
      title: 'Posyandu Balita',
      category: 'Posyandu & Gizi',
      date: '2025-02-12',
      displayDate: 'Rabu, 12 Februari 2025',
      time: '08.00 - 11.30 WITA',
      status: 'Terlaksana',
      location: 'Balai Banjar Sari Mekar',
      facilitator: ADMIN_RELAWAN_NAME,
      participants: 60,
      summary: 'Pemantauan rutin',
      galleryImages: [],
    },
  ],
};

test('calculateBmi computes accurate 2-decimal BMI for clinical stunting records', () => {
  assert.equal(calculateBmi(4.55, 67), 10.14);
  assert.equal(calculateBmi(9.45, 68), 20.44);
  assert.equal(calculateBmi(10.1, 69), 21.21);
  assert.equal(calculateBmi(9.5, 69), 19.95);
  assert.equal(calculateBmi(11.25, 75), 20);
  assert.equal(calculateBmi(10, 82), 14.87);
  assert.equal(calculateBmi(0, 70), 0);
});

test('buildZeroBasedStuntingChartSeries starts axis at 0 months while plotting manual SD only from available ages (9..15)', () => {
  const aprilToOctober = [
    buildMonthlyGrowthPoint(9, 67, 4.55, {
      monthLabel: 'April',
      sdBbu: -3.3,
      sdBbuLabel: 'di bawah -3 SD',
      sdPbu: -2.5,
      sdPbuLabel: '-3 s.d. -2 SD',
      sdImtu: -3.3,
      sdImtuLabel: 'di bawah -3 SD',
    }),
    buildMonthlyGrowthPoint(10, 68, 9.45, {
      monthLabel: 'Mei',
      sdBbu: 1.0,
      sdBbuLabel: '0 s.d. +2 SD',
      sdPbu: -2.5,
      sdPbuLabel: '-3 s.d. -2 SD',
      sdImtu: 2.5,
      sdImtuLabel: '+2 s.d. +3 SD',
    }),
    buildMonthlyGrowthPoint(15, 82, 10, {
      monthLabel: 'Oktober',
      sdBbu: -0.5,
      sdBbuLabel: 'sekitar -1 s.d. 0 SD',
      sdPbu: 1.0,
      sdPbuLabel: '0 s.d. +2 SD',
      sdImtu: -1.5,
      sdImtuLabel: '-2 s.d. -1 SD',
    }),
  ];

  const series = buildZeroBasedStuntingChartSeries(aprilToOctober);

  // Must start at month 0 and end at month 15 (16 points total: 0..15)
  assert.equal(series.length, 16);
  assert.equal(series[0].month, 0);
  assert.equal(series[0].axisLabel, '0 bln');
  assert.equal(series[0].hasData, false);
  assert.equal(series[0].sdBbu, null);
  assert.equal(series[0].sdPbu, null);
  assert.equal(series[0].sdImtu, null);

  // Months 0..8 have no fabricated data
  for (let m = 0; m <= 8; m++) {
    assert.equal(series[m].hasData, false);
    assert.equal(series[m].sdBbu, null);
    assert.equal(series[m].sdPbu, null);
    assert.equal(series[m].sdImtu, null);
  }

  // Month 9 (April) has exact recorded measurements & manual SDs
  assert.equal(series[9].hasData, true);
  assert.equal(series[9].fullLabel, 'April (9 bulan)');
  assert.equal(series[9].weightKg, 4.55);
  assert.equal(series[9].heightCm, 67);
  assert.equal(series[9].bmi, 10.14);
  assert.equal(series[9].sdBbu, -3.3);
  assert.equal(series[9].sdPbu, -2.5);
  assert.equal(series[9].sdImtu, -3.3);
  assert.equal(series[9].sdBbuLabel, 'di bawah -3 SD');

  // Gap months between 10 and 15 stay null (not fabricated)
  assert.equal(series[12].hasData, false);
  assert.equal(series[12].sdBbu, null);

  // Month 15 (Oktober)
  assert.equal(series[15].hasData, true);
  assert.equal(series[15].fullLabel, 'Oktober (15 bulan)');
  assert.equal(series[15].sdBbu, -0.5);
  assert.equal(series[15].sdPbu, 1.0);
  assert.equal(series[15].sdImtu, -1.5);
  assert.equal(series[15].sdBbuLabel, 'sekitar -1 s.d. 0 SD');
});

test('STUNTING_SD_CHART_COLORS uses Biru (BB/U), Hijau (PB/U), Kuning (IMT/U)', () => {
  assert.equal(STUNTING_SD_CHART_COLORS.bbu, '#2563eb');
  assert.equal(STUNTING_SD_CHART_COLORS.pbu, '#16a34a');
  assert.equal(STUNTING_SD_CHART_COLORS.imtu, '#eab308');
  assert.equal(formatManualSdValue(1.0), '+1.0 SD');
  assert.equal(formatManualSdValue(-2.5), '-2.5 SD');
  assert.equal(formatSdRangeLabel(-3.2), 'di bawah -3 SD');
  assert.equal(formatSdRangeLabel(2.4), '+2 s.d. +3 SD');
});

test('summarizeChildGrowth computes longitudinal gains across arbitrary starting age', () => {
  const series = [
    buildMonthlyGrowthPoint(9, 67, 4.55, { monthLabel: 'April' }),
    buildMonthlyGrowthPoint(15, 82, 10, { monthLabel: 'Oktober' }),
  ];
  const summary = summarizeChildGrowth(series);
  assert.equal(summary.totalMonths, 2);
  assert.equal(summary.first?.month, 9);
  assert.equal(summary.latest?.month, 15);
  assert.equal(summary.heightGainCm, 15);
  assert.equal(summary.weightGainKg, 5.45);
  assert.equal(summary.bmiDelta, 4.73);
});

test('mergeVillagesWithCms and mergeFosterFamiliesWithCms work cleanly with empty base arrays (DB-only mode)', () => {
  const customAgenda = {
    id: 'ag-custom-1',
    villageId: 'desa-sarimekar',
    kecamatanId: 'buleleng',
    title: 'Posyandu Tambahan Relawan',
    category: 'Layanan Mobile ECCD' as const,
    date: '2025-05-01',
    displayDate: 'Kamis, 01 Mei 2025',
    time: '08.30 - 11.30 WITA',
    status: 'Terjadwal' as const,
    location: 'Balai Banjar',
    facilitator: ADMIN_RELAWAN_NAME,
    participants: 45,
    summary: 'Agenda baru ditambahkan via mode admin.',
    galleryImages: [],
  };

  const merged = mergeVillagesWithCms([SAMPLE_VILLAGE], [customAgenda], ['ag-seed-1']);
  assert.equal(merged[0].agendaList.some((a) => a.id === 'ag-custom-1'), true);
  assert.equal(merged[0].agendaList.some((a) => a.id === 'ag-seed-1'), false);

  const dbOnlyFamily: HarmonyFosterFamily = {
    id: 'fam-db-1',
    codeName: 'Anak Asuh 01',
    category: 'stunting',
    categoryLabel: 'Kasus Stunting',
    guardianOrMotherName: 'An. K.D.R',
    targetName: 'Usia 15 Bulan',
    banjar: 'Banjar Dinas Sari Mekar',
    baselineMetric: 'April (9 bln)',
    currentMetric: 'Oktober (15 bln)',
    progressPct: 85,
    statusLabel: 'Progres Baik',
    interventions: ['PMT Protein Hewani'],
    mentorName: ADMIN_RELAWAN_NAME,
    recordedBy: ADMIN_RELAWAN_NAME,
    childAgeMonths: 15,
  };
  const dbOnly = mergeFosterFamiliesWithCms([], [dbOnlyFamily, { ...dbOnlyFamily, id: 'fam-del', isDeleted: true }]);
  assert.equal(dbOnly.length, 1);
  assert.equal(dbOnly[0].id, 'fam-db-1');
});

test('formatIndonesianDisplayDate formats ISO dates safely', () => {
  const formatted = formatIndonesianDisplayDate('2025-05-18');
  assert.ok(formatted.includes('2025'));
});
