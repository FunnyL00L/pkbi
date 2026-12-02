import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Trash2, Save, Loader2, ShieldCheck } from 'lucide-react';
import {
  ChildSex,
  HarmonyFosterFamily,
  StuntingChildMonthlyPoint,
} from '../../types';
import {
  ADMIN_RELAWAN_NAME,
  STUNTING_SD_CHART_COLORS,
  STUNTING_SD_PRESET_RANGES,
  buildMonthlyGrowthPoint,
  calculateBmi,
  formatGrowthAgeLabel,
  formatManualSdValue,
  formatSdRangeLabel,
} from '../../utils/childGrowthHelpers';

interface AdminFosterFamilyModalProps {
  isOpen: boolean;
  editingFamily: HarmonyFosterFamily | null;
  defaultCategory?: 'stunting' | 'ibu-hamil-kek';
  onClose: () => void;
  onSave: (family: HarmonyFosterFamily) => Promise<void>;
}

interface EditableGrowthRow {
  month: number;
  monthLabel: string;
  weightKg: string;
  heightCm: string;
  bmi: string;
  sdBbu: string;
  sdBbuLabel: string;
  sdPbu: string;
  sdPbuLabel: string;
  sdImtu: string;
  sdImtuLabel: string;
}

const toEditableRow = (pt: StuntingChildMonthlyPoint): EditableGrowthRow => {
  const sdBbuNum = typeof pt.sdBbu === 'number' && Number.isFinite(pt.sdBbu) ? pt.sdBbu : undefined;
  const sdPbuNum =
    typeof pt.sdPbu === 'number' && Number.isFinite(pt.sdPbu)
      ? pt.sdPbu
      : typeof pt.zScore === 'number' && Number.isFinite(pt.zScore)
        ? pt.zScore
        : undefined;
  const sdImtuNum =
    typeof pt.sdImtu === 'number' && Number.isFinite(pt.sdImtu) ? pt.sdImtu : undefined;

  return {
    month: pt.month,
    monthLabel: pt.monthLabel || '',
    weightKg: String(pt.weightKg ?? ''),
    heightCm: String(pt.heightCm ?? ''),
    bmi: String(pt.bmi ?? ''),
    sdBbu: sdBbuNum !== undefined ? String(sdBbuNum) : '',
    sdBbuLabel: pt.sdBbuLabel || (sdBbuNum !== undefined ? formatSdRangeLabel(sdBbuNum) : ''),
    sdPbu: sdPbuNum !== undefined ? String(sdPbuNum) : '',
    sdPbuLabel: pt.sdPbuLabel || (sdPbuNum !== undefined ? formatSdRangeLabel(sdPbuNum) : ''),
    sdImtu: sdImtuNum !== undefined ? String(sdImtuNum) : '',
    sdImtuLabel: pt.sdImtuLabel || (sdImtuNum !== undefined ? formatSdRangeLabel(sdImtuNum) : ''),
  };
};

const createEmptyManualRow = (month: number, monthLabel = ''): EditableGrowthRow => ({
  month,
  monthLabel,
  weightKg: '',
  heightCm: '',
  bmi: '',
  sdBbu: '',
  sdBbuLabel: '',
  sdPbu: '',
  sdPbuLabel: '',
  sdImtu: '',
  sdImtuLabel: '',
});

const parseOptionalNum = (val: string): number | undefined => {
  const cleaned = val.trim().replace(',', '.');
  if (!cleaned) return undefined;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : undefined;
};

export const AdminFosterFamilyModal: React.FC<AdminFosterFamilyModalProps> = ({
  isOpen,
  editingFamily,
  defaultCategory = 'stunting',
  onClose,
  onSave,
}) => {
  const [category, setCategory] = useState<'stunting' | 'ibu-hamil-kek'>(defaultCategory);
  const [childSex, setChildSex] = useState<ChildSex>('L');
  const [codeName, setCodeName] = useState('');
  const [initials, setInitials] = useState('');
  const [banjar, setBanjar] = useState('Banjar Dinas Sari Mekar');
  const [statusLabel, setStatusLabel] =
    useState<HarmonyFosterFamily['statusLabel']>('Progres Baik');
  const [progressPct, setProgressPct] = useState(75);
  const [baselineMetric, setBaselineMetric] = useState('');
  const [currentMetric, setCurrentMetric] = useState('');
  const [interventionsText, setInterventionsText] = useState('');
  const [monthlyRows, setMonthlyRows] = useState<EditableGrowthRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (editingFamily) {
      setCategory(editingFamily.category);
      setChildSex(editingFamily.childSex || 'L');
      setCodeName(editingFamily.codeName);
      setInitials(editingFamily.guardianOrMotherName);
      setBanjar(editingFamily.banjar);
      setStatusLabel(editingFamily.statusLabel);
      setProgressPct(editingFamily.progressPct);
      setBaselineMetric(editingFamily.baselineMetric);
      setCurrentMetric(editingFamily.currentMetric);
      setInterventionsText(editingFamily.interventions.join('\n'));
      setMonthlyRows(
        editingFamily.monthlyGrowth && editingFamily.monthlyGrowth.length > 0
          ? editingFamily.monthlyGrowth.map(toEditableRow)
          : [createEmptyManualRow(9, 'April')]
      );
    } else {
      const nextCat = defaultCategory;
      setCategory(nextCat);
      setChildSex('L');
      setCodeName(nextCat === 'stunting' ? 'Anak Asuh 01' : 'Ibu KEK 01');
      setInitials(nextCat === 'stunting' ? 'An. ...' : 'Ibu ...');
      setBanjar('Banjar Dinas Sari Mekar');
      setStatusLabel(nextCat === 'stunting' ? 'Progres Baik' : 'Pemulihan Intensif');
      setProgressPct(70);
      setBaselineMetric(
        nextCat === 'stunting' ? '' : 'LILA awal ... cm · Hb ... g/dL'
      );
      setCurrentMetric(
        nextCat === 'stunting' ? '' : 'LILA kini ... cm · Hb ... g/dL'
      );
      setInterventionsText(
        nextCat === 'stunting'
          ? 'PMT Protein Hewani harian\nPemantauan BB/U, PB/U & IMT/U manual di Posyandu'
          : 'PMT Ibu Hamil KEK terpantau\nSuplementasi TTD & asam folat rutin'
      );
      setMonthlyRows([createEmptyManualRow(9, 'April')]);
    }
  }, [isOpen, editingFamily, defaultCategory]);

  if (!isOpen) return null;

  const updateRowField = (
    idx: number,
    field: keyof EditableGrowthRow,
    value: string
  ) => {
    setMonthlyRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next: EditableGrowthRow = { ...row, [field]: value };

        if (field === 'month') {
          const parsed = Math.max(0, Math.min(72, Math.round(Number(value) || 0)));
          next.month = parsed;
        }

        // Auto-recompute BMI (2 decimals) whenever weight or height changes
        if (field === 'weightKg' || field === 'heightCm') {
          const w = parseOptionalNum(next.weightKg);
          const h = parseOptionalNum(next.heightCm);
          if (w !== undefined && h !== undefined && w > 0 && h > 0) {
            next.bmi = String(calculateBmi(w, h));
          }
        }

        if (field === 'sdBbu') {
          const num = parseOptionalNum(value);
          if (num !== undefined && !next.sdBbuLabel.trim()) {
            next.sdBbuLabel = formatSdRangeLabel(num);
          }
        }
        if (field === 'sdPbu') {
          const num = parseOptionalNum(value);
          if (num !== undefined && !next.sdPbuLabel.trim()) {
            next.sdPbuLabel = formatSdRangeLabel(num);
          }
        }
        if (field === 'sdImtu') {
          const num = parseOptionalNum(value);
          if (num !== undefined && !next.sdImtuLabel.trim()) {
            next.sdImtuLabel = formatSdRangeLabel(num);
          }
        }

        return next;
      })
    );
  };

  const applySdPreset = (
    idx: number,
    metric: 'bbu' | 'pbu' | 'imtu',
    presetLabel: string
  ) => {
    const preset = STUNTING_SD_PRESET_RANGES.find((p) => p.label === presetLabel);
    if (!preset) return;
    setMonthlyRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (metric === 'bbu') {
          return { ...row, sdBbu: String(preset.sdValue), sdBbuLabel: preset.label };
        }
        if (metric === 'pbu') {
          return { ...row, sdPbu: String(preset.sdValue), sdPbuLabel: preset.label };
        }
        return { ...row, sdImtu: String(preset.sdValue), sdImtuLabel: preset.label };
      })
    );
  };

  const handleAddMonthRow = () => {
    setMonthlyRows((prev) => {
      const last = prev[prev.length - 1];
      const nextMonth = last ? Math.min(72, last.month + 1) : 9;
      return [...prev, createEmptyManualRow(nextMonth, '')];
    });
  };

  const handleRemoveMonthRow = (idx: number) => {
    setMonthlyRows((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanInitials = initials.trim();
    const cleanCode = codeName.trim();
    if (!cleanInitials || !cleanCode) {
      setErrorMsg('Inisial dan label kode keluarga asuh wajib diisi.');
      return;
    }

    const interventions = interventionsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const isStunting = category === 'stunting';
    let sortedPoints: StuntingChildMonthlyPoint[] | undefined;

    if (isStunting) {
      const builtMap = new Map<number, StuntingChildMonthlyPoint>();
      for (const row of monthlyRows) {
        const w = parseOptionalNum(row.weightKg);
        const h = parseOptionalNum(row.heightCm);
        if (w === undefined || h === undefined || w <= 0 || h <= 0) {
          setErrorMsg(
            `Usia ${row.month} bulan: Berat Badan (kg) dan Panjang/Tinggi Badan (cm) wajib diisi angka valid.`
          );
          return;
        }
        const pt = buildMonthlyGrowthPoint(row.month, h, w, {
          monthLabel: row.monthLabel.trim() || undefined,
          bmi: parseOptionalNum(row.bmi),
          sdBbu: parseOptionalNum(row.sdBbu),
          sdPbu: parseOptionalNum(row.sdPbu),
          sdImtu: parseOptionalNum(row.sdImtu),
          sdBbuLabel: row.sdBbuLabel.trim() || undefined,
          sdPbuLabel: row.sdPbuLabel.trim() || undefined,
          sdImtuLabel: row.sdImtuLabel.trim() || undefined,
        });
        builtMap.set(pt.month, pt);
      }

      sortedPoints = Array.from(builtMap.values()).sort((a, b) => a.month - b.month);
      if (sortedPoints.length === 0) {
        setErrorMsg('Tambahkan minimal 1 titik pengukuran usia anak.');
        return;
      }
    }

    const firstPt = sortedPoints?.[0];
    const latestPt = sortedPoints?.[sortedPoints.length - 1];

    const formatPtSummary = (pt: StuntingChildMonthlyPoint) => {
      const prefix = formatGrowthAgeLabel(pt.month, pt.monthLabel);
      const bbuSd = pt.sdBbu !== undefined ? ` (${formatManualSdValue(pt.sdBbu)})` : '';
      const pbuSd = pt.sdPbu !== undefined ? ` (${formatManualSdValue(pt.sdPbu)})` : '';
      const imtuSd = pt.sdImtu !== undefined ? ` (${formatManualSdValue(pt.sdImtu)})` : '';
      return `${prefix}: BB ${pt.weightKg} kg${bbuSd} · PB ${pt.heightCm} cm${pbuSd} · IMT ${pt.bmi}${imtuSd}`;
    };

    const computedBaseline =
      isStunting && firstPt
        ? formatPtSummary(firstPt)
        : baselineMetric.trim() || 'Baseline terdata';

    const computedCurrent =
      isStunting && latestPt
        ? formatPtSummary(latestPt)
        : currentMetric.trim() || 'Kondisi terkini terpantau';

    const ageMonths =
      isStunting && latestPt ? Math.max(1, Math.min(72, latestPt.month || 1)) : undefined;

    const payload: HarmonyFosterFamily = {
      id: editingFamily?.id || `fam-${category}-${Date.now()}`,
      codeName: cleanCode,
      category,
      categoryLabel: isStunting ? 'Kasus Stunting' : 'Ibu Hamil KEK',
      guardianOrMotherName: cleanInitials,
      targetName: isStunting
        ? `Usia ${ageMonths} Bulan${ageMonths === 12 ? ' (1 Tahun)' : ''}`
        : editingFamily?.targetName || 'Ibu Hamil KEK · Pendampingan Aktif',
      banjar: banjar.trim() || 'Banjar Dinas Sari Mekar',
      baselineMetric: computedBaseline,
      currentMetric: computedCurrent,
      progressPct: Math.max(0, Math.min(100, Math.round(progressPct))),
      statusLabel,
      interventions:
        interventions.length > 0 ? interventions : ['Pendampingan rutin PKBI Buleleng'],
      mentorName: ADMIN_RELAWAN_NAME,
      recordedBy: ADMIN_RELAWAN_NAME,
      childAgeMonths: ageMonths,
      childSex: isStunting ? childSex : undefined,
      monthlyGrowth: sortedPoints,
    };

    try {
      setSaving(true);
      setErrorMsg(null);
      await onSave(payload);
      onClose();
    } catch {
      setErrorMsg('Gagal menyimpan ke database. Pastikan Anda login dengan akun Admin terdaftar.');
    } finally {
      setSaving(false);
    }
  };

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-family-modal-title"
      className="fixed inset-0 z-[85] bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0c162e] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
              <ShieldCheck size={13} />
              <span>Mode Admin · {ADMIN_RELAWAN_NAME}</span>
            </div>
            <h2 id="admin-family-modal-title" className="text-base sm:text-lg font-bold font-serif">
              {editingFamily ? 'Edit Data Keluarga Asuh' : 'Tambah Data Keluarga Asuh'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs sm:text-sm">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Kategori Program
              </span>
              <select
                value={category}
                disabled={Boolean(editingFamily)}
                onChange={(e) => setCategory(e.target.value as 'stunting' | 'ibu-hamil-kek')}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="stunting">Kasus Stunting (Anak · Manual SD)</option>
                <option value="ibu-hamil-kek">Ibu Hamil KEK</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Label Kode (mis. Anak Asuh 01)
              </span>
              <input
                type="text"
                value={codeName}
                onChange={(e) => setCodeName(e.target.value)}
                required
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {category === 'stunting'
                  ? 'Inisial Nama Anak (mis. An. K.D.R)'
                  : 'Inisial Ibu Hamil (mis. Ibu D.Md.R)'}
              </span>
              <input
                type="text"
                value={initials}
                onChange={(e) => setInitials(e.target.value)}
                required
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Banjar / Wilayah
              </span>
              <input
                type="text"
                value={banjar}
                onChange={(e) => setBanjar(e.target.value)}
                required
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Status Pendampingan
              </span>
              <select
                value={statusLabel}
                onChange={(e) =>
                  setStatusLabel(e.target.value as HarmonyFosterFamily['statusLabel'])
                }
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="Progres Baik">Progres Baik</option>
                <option value="Pemulihan Intensif">Pemulihan Intensif</option>
                <option value="Target Tercapai">Target Tercapai</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Progres Pendampingan (%)
              </span>
              <input
                type="number"
                min={0}
                max={100}
                value={progressPct}
                onChange={(e) => setProgressPct(Number(e.target.value))}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </label>
          </div>

          {category === 'ibu-hamil-kek' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Kondisi Awal (LILA / Hb)
                </span>
                <input
                  type="text"
                  value={baselineMetric}
                  onChange={(e) => setBaselineMetric(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Kondisi Terkini (LILA / Hb)
                </span>
                <input
                  type="text"
                  value={currentMetric}
                  onChange={(e) => setCurrentMetric(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-3 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Input Manual Standar Deviasi (SD) Per Usia
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Grafik otomatis mulai dari sumbu usia 0 bln · Warna garis:{' '}
                    <span className="font-bold text-blue-600 dark:text-blue-400">BB/U Biru</span>,{' '}
                    <span className="font-bold text-green-600 dark:text-green-400">PB/U Hijau</span>,{' '}
                    <span className="font-bold text-yellow-700 dark:text-yellow-400">IMT/U Kuning</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Jenis Kelamin Anak"
                    value={childSex}
                    onChange={(e) => setChildSex(e.target.value as ChildSex)}
                    className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddMonthRow}
                    className="min-h-[34px] px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Tambah Usia</span>
                  </button>
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                {monthlyRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-white dark:bg-[#0c162e] border border-slate-200 dark:border-slate-800 space-y-2.5"
                  >
                    {/* Row Header: Age in months + Calendar Month Name + Remove */}
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold">
                        <span className="text-slate-500">Usia (bln):</span>
                        <input
                          type="number"
                          min={0}
                          max={72}
                          value={row.month}
                          onChange={(e) => updateRowField(idx, 'month', e.target.value)}
                          className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold tabular-nums"
                        />
                      </label>
                      <input
                        type="text"
                        value={row.monthLabel}
                        onChange={(e) => updateRowField(idx, 'monthLabel', e.target.value)}
                        placeholder="Bulan (mis. April)"
                        className="flex-1 min-w-0 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveMonthRow(idx)}
                        disabled={monthlyRows.length <= 1}
                        aria-label={`Hapus pencatatan usia ${row.month} bulan`}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 cursor-pointer shrink-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    {/* 3 Indices Grid: BIRU (BB/U), HIJAU (PB/U), KUNING (IMT/U) */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                      {/* BIRU: BB/U */}
                      <div className="p-2 rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 space-y-1.5">
                        <div className="font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: STUNTING_SD_CHART_COLORS.bbu }}
                          />
                          <span>BB/U (Biru)</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="number"
                            step="0.01"
                            value={row.weightKg}
                            onChange={(e) => updateRowField(idx, 'weightKg', e.target.value)}
                            placeholder="kg (4.55)"
                            aria-label={`Berat kg usia ${row.month}`}
                            className="w-full px-2 py-1 rounded-md border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 tabular-nums"
                          />
                          <input
                            type="number"
                            step="0.1"
                            min={-5}
                            max={5}
                            value={row.sdBbu}
                            onChange={(e) => updateRowField(idx, 'sdBbu', e.target.value)}
                            placeholder="SD (-3.3)"
                            aria-label={`SD BB/U usia ${row.month}`}
                            className="w-full px-2 py-1 rounded-md border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 tabular-nums"
                          />
                        </div>
                        <select
                          value=""
                          onChange={(e) => applySdPreset(idx, 'bbu', e.target.value)}
                          aria-label={`Pilih rentang SD BB/U usia ${row.month}`}
                          className="w-full px-1.5 py-1 rounded-md border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 text-[10px]"
                        >
                          <option value="">
                            {row.sdBbuLabel ? `Rentang: ${row.sdBbuLabel}` : 'Preset rentang SD...'}
                          </option>
                          {STUNTING_SD_PRESET_RANGES.map((p) => (
                            <option key={p.label} value={p.label}>
                              {p.label} ({p.sdValue > 0 ? '+' : ''}
                              {p.sdValue})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* HIJAU: PB/U */}
                      <div className="p-2 rounded-lg border border-green-200 dark:border-green-900/60 bg-green-50/50 dark:bg-green-950/20 space-y-1.5">
                        <div className="font-bold text-green-700 dark:text-green-400 flex items-center gap-1">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: STUNTING_SD_CHART_COLORS.pbu }}
                          />
                          <span>PB/U (Hijau)</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="number"
                            step="0.1"
                            value={row.heightCm}
                            onChange={(e) => updateRowField(idx, 'heightCm', e.target.value)}
                            placeholder="cm (67)"
                            aria-label={`Panjang cm usia ${row.month}`}
                            className="w-full px-2 py-1 rounded-md border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 tabular-nums"
                          />
                          <input
                            type="number"
                            step="0.1"
                            min={-5}
                            max={5}
                            value={row.sdPbu}
                            onChange={(e) => updateRowField(idx, 'sdPbu', e.target.value)}
                            placeholder="SD (-2.5)"
                            aria-label={`SD PB/U usia ${row.month}`}
                            className="w-full px-2 py-1 rounded-md border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 tabular-nums"
                          />
                        </div>
                        <select
                          value=""
                          onChange={(e) => applySdPreset(idx, 'pbu', e.target.value)}
                          aria-label={`Pilih rentang SD PB/U usia ${row.month}`}
                          className="w-full px-1.5 py-1 rounded-md border border-green-200 dark:border-green-800 bg-white dark:bg-slate-900 text-[10px]"
                        >
                          <option value="">
                            {row.sdPbuLabel ? `Rentang: ${row.sdPbuLabel}` : 'Preset rentang SD...'}
                          </option>
                          {STUNTING_SD_PRESET_RANGES.map((p) => (
                            <option key={p.label} value={p.label}>
                              {p.label} ({p.sdValue > 0 ? '+' : ''}
                              {p.sdValue})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* KUNING: IMT/U */}
                      <div className="p-2 rounded-lg border border-yellow-300 dark:border-yellow-900/60 bg-yellow-50/60 dark:bg-yellow-950/20 space-y-1.5">
                        <div className="font-bold text-yellow-800 dark:text-yellow-300 flex items-center gap-1">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: STUNTING_SD_CHART_COLORS.imtu }}
                          />
                          <span>IMT/U (Kuning)</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="number"
                            step="0.01"
                            value={row.bmi}
                            onChange={(e) => updateRowField(idx, 'bmi', e.target.value)}
                            placeholder="IMT (10.14)"
                            aria-label={`IMT usia ${row.month}`}
                            className="w-full px-2 py-1 rounded-md border border-yellow-300 dark:border-yellow-800 bg-white dark:bg-slate-900 tabular-nums"
                          />
                          <input
                            type="number"
                            step="0.1"
                            min={-5}
                            max={5}
                            value={row.sdImtu}
                            onChange={(e) => updateRowField(idx, 'sdImtu', e.target.value)}
                            placeholder="SD (-3.3)"
                            aria-label={`SD IMT/U usia ${row.month}`}
                            className="w-full px-2 py-1 rounded-md border border-yellow-300 dark:border-yellow-800 bg-white dark:bg-slate-900 tabular-nums"
                          />
                        </div>
                        <select
                          value=""
                          onChange={(e) => applySdPreset(idx, 'imtu', e.target.value)}
                          aria-label={`Pilih rentang SD IMT/U usia ${row.month}`}
                          className="w-full px-1.5 py-1 rounded-md border border-yellow-300 dark:border-yellow-800 bg-white dark:bg-slate-900 text-[10px]"
                        >
                          <option value="">
                            {row.sdImtuLabel ? `Rentang: ${row.sdImtuLabel}` : 'Preset rentang SD...'}
                          </option>
                          {STUNTING_SD_PRESET_RANGES.map((p) => (
                            <option key={p.label} value={p.label}>
                              {p.label} ({p.sdValue > 0 ? '+' : ''}
                              {p.sdValue})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Daftar Intervensi (pisahkan tiap baris)
            </span>
            <textarea
              rows={3}
              value={interventionsText}
              onChange={(e) => setInterventionsText(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
            />
          </label>

          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Pengisi Data Otomatis:{' '}
            <strong className="text-slate-800 dark:text-slate-200">{ADMIN_RELAWAN_NAME}</strong>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              id="btn-save-admin-family"
              type="submit"
              disabled={saving}
              className="min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              <span>Simpan ke Database</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
