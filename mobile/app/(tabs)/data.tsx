import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

// ─── Types ────────────────────────────────────────────────────────────────────

type CellFilter  = 'all' | '1' | '2' | '3' | '4';
type ParamKey    = 'ph' | 'temperature' | 'light' | 'dissolvedO2' | 'turbidity';
type ParamFilter = 'all' | ParamKey;
type DateRange   = '24h' | '7d' | '30d';

interface SensorReading {
  id:           string;
  isoTimestamp: string;
  timestamp:    string;   // "2026-05-11 08:00"
  cellId:       string;
  cellName:     string;
  ph:           number;
  temperature:  number;
  light:        number;
  dissolvedO2:  number;
  turbidity:    number;
}

interface HarvestRecord {
  id:           string;
  isoTimestamp: string;
  timestamp:    string;
  cellId:       string;
  cellName:     string;
  od680nm:      number | null;
  dryWeight:    number | null;
  notes:        string;
}

// ─── Label / unit maps ────────────────────────────────────────────────────────

const ALL_PARAMS: ParamKey[] = ['ph', 'temperature', 'light', 'dissolvedO2', 'turbidity'];

const PARAM_LABEL: Record<ParamKey, string> = {
  ph:          'pH',
  temperature: 'Temp (°C)',
  light:       'Light',
  dissolvedO2: 'DO (mg/L)',
  turbidity:   'Turb (NTU)',
};

const PARAM_UNIT: Record<ParamKey, string> = {
  ph:          'pH',
  temperature: '°C',
  light:       'µmol/m²/s',
  dissolvedO2: 'mg/L',
  turbidity:   'NTU',
};

// ─── Filter / display constants ───────────────────────────────────────────────

// Reference "now" for mock data. All timestamps are on or before this.
const DATE_CUTOFF: Record<DateRange, string> = {
  '24h': '2026-05-10T23:00:00Z',
  '7d':  '2026-05-04T23:00:00Z',
  '30d': '2026-04-11T23:00:00Z', // older than mock data — shows empty on this preset
};

const MAX_ROWS = 50; // cap rendered rows per filter — TODO: replace with paginated API

// Table column widths (px)
const COL_TS   = 112;
const COL_CELL =  52;
const COL_PAR  =  68;

// ─── Deterministic noise helper ───────────────────────────────────────────────

function det(i: number, seed: number): number {
  return (((i * 7 + i * i * 3 + seed * 13) % 19) - 9) / 9;
}

// ─── Generate 7-day mock readings (4 cells × 168 hours = 672 rows) ────────────
// TODO: replace with GET /api/readings?cells=...&from=...&to=...&interval=hourly

const CELL_CFG: Record<string, {
  ph: number; temp: number; lightPeak: number;
  doBase: number; turbBase: number; seed: number;
}> = {
  '1': { ph: 9.80, temp: 32.1, lightPeak: 310, doBase: 7.8, turbBase: 140, seed: 1  },
  '2': { ph: 9.60, temp: 31.8, lightPeak: 295, doBase: 7.5, turbBase: 135, seed: 11 },
  '3': { ph: 8.70, temp: 34.9, lightPeak: 280, doBase: 6.2, turbBase: 215, seed: 31 },
  '4': { ph: 10.8, temp: 33.2, lightPeak: 178, doBase: 5.5, turbBase: 270, seed: 41 },
};

function buildReadings(): SensorReading[] {
  const base = new Date('2026-05-05T00:00:00Z').getTime();
  const rows: SensorReading[] = [];

  for (const [cellId, cfg] of Object.entries(CELL_CFG)) {
    for (let h = 0; h < 7 * 24; h++) {
      const d   = new Date(base + h * 3_600_000);
      const hr  = d.getUTCHours();
      const iso = d.toISOString();

      // Sinusoidal diurnal light (zero at night)
      const dayFrac = hr >= 6 && hr <= 22
        ? Math.sin(((hr - 6) / 16) * Math.PI)
        : 0;

      rows.push({
        id:           `${cellId}-${h}`,
        isoTimestamp: iso,
        timestamp:    `${iso.slice(0, 10)} ${String(hr).padStart(2, '0')}:00`,
        cellId,
        cellName: `Cell ${cellId}`,
        ph:          +(cfg.ph        + Math.sin((h / 8)  * Math.PI) * 0.18 + det(h, cfg.seed)     * 0.10).toFixed(2),
        temperature: +(cfg.temp      + Math.sin((h / 12) * Math.PI) * 0.80 + det(h, cfg.seed + 1) * 0.40).toFixed(2),
        light:       +(cfg.lightPeak * dayFrac                              + det(h, cfg.seed + 2) * 5  ).toFixed(1),
        dissolvedO2: +(cfg.doBase    + Math.sin((h / 10) * Math.PI) * 0.30 + det(h, cfg.seed + 3) * 0.10).toFixed(2),
        turbidity:   +(cfg.turbBase  + (hr % 12) * 0.5                     + det(h, cfg.seed + 4) * 3  ).toFixed(1),
      });
    }
  }

  return rows.sort((a, b) => b.isoTimestamp.localeCompare(a.isoTimestamp)); // newest first
}

const ALL_READINGS: SensorReading[] = buildReadings();

// ─── Harvest / manual log records ─────────────────────────────────────────────
// TODO: replace with GET /api/manual-logs?cells=...&from=...&to=...

const HARVEST_RECORDS: HarvestRecord[] = [
  { id: 'h1',  isoTimestamp: '2026-05-11T10:30:00Z', timestamp: '2026-05-11 10:30', cellId: '1', cellName: 'Cell 1', od680nm: 0.82, dryWeight: 1.45, notes: '' },
  { id: 'h2',  isoTimestamp: '2026-05-11T10:45:00Z', timestamp: '2026-05-11 10:45', cellId: '2', cellName: 'Cell 2', od680nm: 0.79, dryWeight: 1.38, notes: '' },
  { id: 'h3',  isoTimestamp: '2026-05-11T11:00:00Z', timestamp: '2026-05-11 11:00', cellId: '3', cellName: 'Cell 3', od680nm: 0.61, dryWeight: 1.10, notes: 'Stress conditions noted' },
  { id: 'h4',  isoTimestamp: '2026-05-11T11:15:00Z', timestamp: '2026-05-11 11:15', cellId: '4', cellName: 'Cell 4', od680nm: 0.43, dryWeight: 0.85, notes: 'Possible contamination' },
  { id: 'h5',  isoTimestamp: '2026-05-09T10:00:00Z', timestamp: '2026-05-09 10:00', cellId: '1', cellName: 'Cell 1', od680nm: 0.71, dryWeight: 1.28, notes: '' },
  { id: 'h6',  isoTimestamp: '2026-05-09T10:15:00Z', timestamp: '2026-05-09 10:15', cellId: '2', cellName: 'Cell 2', od680nm: 0.68, dryWeight: 1.22, notes: '' },
  { id: 'h7',  isoTimestamp: '2026-05-09T10:30:00Z', timestamp: '2026-05-09 10:30', cellId: '3', cellName: 'Cell 3', od680nm: 0.55, dryWeight: 1.00, notes: '' },
  { id: 'h8',  isoTimestamp: '2026-05-09T10:45:00Z', timestamp: '2026-05-09 10:45', cellId: '4', cellName: 'Cell 4', od680nm: 0.38, dryWeight: 0.72, notes: '' },
  { id: 'h9',  isoTimestamp: '2026-05-07T10:00:00Z', timestamp: '2026-05-07 10:00', cellId: '1', cellName: 'Cell 1', od680nm: 0.58, dryWeight: 1.05, notes: '' },
  { id: 'h10', isoTimestamp: '2026-05-07T10:15:00Z', timestamp: '2026-05-07 10:15', cellId: '2', cellName: 'Cell 2', od680nm: 0.55, dryWeight: 0.99, notes: '' },
  { id: 'h11', isoTimestamp: '2026-05-07T10:30:00Z', timestamp: '2026-05-07 10:30', cellId: '3', cellName: 'Cell 3', od680nm: 0.44, dryWeight: 0.82, notes: '' },
  { id: 'h12', isoTimestamp: '2026-05-05T10:00:00Z', timestamp: '2026-05-05 10:00', cellId: '1', cellName: 'Cell 1', od680nm: 0.45, dryWeight: 0.81, notes: 'Initial baseline measurement' },
];

// ─── CSV builder ──────────────────────────────────────────────────────────────

function buildCSV(readings: SensorReading[], params: ParamKey[]): string {
  const headerCols = [
    'Timestamp', 'Cell',
    ...params.map((p) => `${PARAM_LABEL[p]} (${PARAM_UNIT[p]})`),
  ];
  const rows = readings.map((r) => {
    const vals = params.map((p) => (r[p] as number).toFixed(2));
    return [r.isoTimestamp, r.cellName, ...vals].join(',');
  });
  return [headerCols.join(','), ...rows].join('\n');
}

// ─── Chip ─────────────────────────────────────────────────────────────────────

function Chip({
  label, active, onPress,
}: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─── DataTable ────────────────────────────────────────────────────────────────

function DataTable({
  rows, total, params,
}: { rows: SensorReading[]; total: number; params: ParamKey[] }) {
  if (rows.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>No readings match the current filters.</Text>
      </View>
    );
  }

  const tableW = COL_TS + COL_CELL + params.length * COL_PAR;

  return (
    <View style={styles.tableCard}>
      {/* Row count info */}
      {/* TODO: replace fixed slice with paginated GET /api/readings */}
      <Text style={styles.tableCount}>
        {'Showing '}
        <Text style={{ color: C.teal }}>{rows.length}</Text>
        {` of ${total} readings`}
        {rows.length < total ? `  ·  first ${MAX_ROWS} displayed` : ''}
      </Text>

      {/* Horizontal column scroll */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ width: tableW }}>

          {/* Header */}
          <View style={[styles.tableRow, styles.tableHead]}>
            <Text style={[styles.th, { width: COL_TS }]}>Timestamp</Text>
            <Text style={[styles.th, { width: COL_CELL }]}>Cell</Text>
            {params.map((p) => (
              <Text key={p} style={[styles.th, { width: COL_PAR }]}>
                {PARAM_LABEL[p]}
              </Text>
            ))}
          </View>

          {/* Rows */}
          {rows.map((r, idx) => (
            <View
              key={r.id}
              style={[styles.tableRow, idx % 2 !== 0 && styles.tableRowAlt]}
            >
              <Text style={[styles.td, { width: COL_TS }]} numberOfLines={1}>
                {r.timestamp}
              </Text>
              <Text style={[styles.td, styles.tdBold, { width: COL_CELL }]} numberOfLines={1}>
                {r.cellName}
              </Text>
              {params.map((p) => (
                <Text key={p} style={[styles.td, { width: COL_PAR }]} numberOfLines={1}>
                  {(r[p] as number).toFixed(
                    p === 'light' || p === 'turbidity' ? 1 : 2
                  )}
                </Text>
              ))}
            </View>
          ))}

        </View>
      </ScrollView>
    </View>
  );
}

// ─── HarvestCard ─────────────────────────────────────────────────────────────

function HarvestCard({ record }: { record: HarvestRecord }) {
  return (
    // TODO: each card fetched from GET /api/manual-logs/:id
    <View style={styles.harvestCard}>
      <View style={styles.harvestHeader}>
        <Text style={styles.harvestCell}>{record.cellName}</Text>
        <Text style={styles.harvestTs}>{record.timestamp}</Text>
      </View>

      <View style={styles.harvestMetrics}>
        <View style={styles.harvestMetric}>
          <Text style={styles.harvestLabel}>OD 680nm</Text>
          <Text style={styles.harvestValue}>
            {record.od680nm !== null ? record.od680nm.toFixed(2) : '—'}
          </Text>
        </View>
        <View style={styles.harvestDivider} />
        <View style={styles.harvestMetric}>
          <Text style={styles.harvestLabel}>Dry Weight</Text>
          <Text style={styles.harvestValue}>
            {record.dryWeight !== null ? `${record.dryWeight.toFixed(2)} g/L` : '—'}
          </Text>
        </View>
      </View>

      {record.notes ? (
        <Text style={styles.harvestNote}>"{record.notes}"</Text>
      ) : null}
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function DataScreen() {
  const [cellFilter,  setCellFilter]  = useState<CellFilter>('all');
  const [paramFilter, setParamFilter] = useState<ParamFilter>('all');
  const [dateRange,   setDateRange]   = useState<DateRange>('7d');

  const visibleParams: ParamKey[] =
    paramFilter === 'all' ? ALL_PARAMS : [paramFilter];

  // TODO: replace with GET /api/readings?cells=...&params=...&from=...&to=...&page=...
  const filteredReadings = useMemo<SensorReading[]>(() => {
    let data = ALL_READINGS;
    if (cellFilter !== 'all') data = data.filter((r) => r.cellId === cellFilter);
    data = data.filter((r) => r.isoTimestamp >= DATE_CUTOFF[dateRange]);
    return data;
  }, [cellFilter, dateRange]);

  // TODO: replace with GET /api/manual-logs?cells=...&from=...&to=...
  const filteredHarvest = useMemo<HarvestRecord[]>(() => {
    let data = HARVEST_RECORDS;
    if (cellFilter !== 'all') data = data.filter((r) => r.cellId === cellFilter);
    data = data.filter((r) => r.isoTimestamp >= DATE_CUTOFF[dateRange]);
    return data;
  }, [cellFilter, dateRange]);

  const displayedReadings = filteredReadings.slice(0, MAX_ROWS);

  const handleExport = async () => {
    // TODO: replace with POST /api/export { cells, params, from, to }
    //       which returns a pre-signed S3 URL or streams a CSV file.
    //       For file-based sharing install expo-file-system + expo-sharing.
    const csv = buildCSV(filteredReadings, visibleParams);
    try {
      await Share.share({ message: csv, title: 'Spirulina_Export.csv' });
    } catch {
      Alert.alert('Export failed', 'Could not open share sheet.');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor="#0F1724" />

      {/* ── Fixed filter bar — always visible above scroll ── */}
      <View style={styles.filterBar}>

        {/* Row 1: Cell selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {(['all', '1', '2', '3', '4'] as CellFilter[]).map((id) => (
            <Chip
              key={id}
              label={id === 'all' ? 'All Cells' : `Cell ${id}`}
              active={cellFilter === id}
              onPress={() => setCellFilter(id)}
            />
          ))}
        </ScrollView>

        {/* Row 2: Parameter selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          <Chip
            label="All Params"
            active={paramFilter === 'all'}
            onPress={() => setParamFilter('all')}
          />
          {ALL_PARAMS.map((p) => (
            <Chip
              key={p}
              label={PARAM_LABEL[p]}
              active={paramFilter === p}
              onPress={() => setParamFilter(p)}
            />
          ))}
        </ScrollView>

        {/* Row 3: Date range presets */}
        <View style={styles.dateRow}>
          {(['24h', '7d', '30d'] as DateRange[]).map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.dateBtn, dateRange === r && styles.dateBtnActive]}
              onPress={() => setDateRange(r)}
              activeOpacity={0.7}
            >
              <Text style={[styles.dateBtnText, dateRange === r && styles.dateBtnTextActive]}>
                {r}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── Scrollable data content ── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        {/* Section A: Sensor readings table */}
        <Text style={styles.sectionLabel}>Sensor Readings</Text>
        <DataTable
          rows={displayedReadings}
          total={filteredReadings.length}
          params={visibleParams}
        />

        {/* Section B: Manual harvest logs */}
        <Text style={styles.sectionLabel}>Harvest Records</Text>
        {/* TODO: replace with GET /api/manual-logs (paginated) */}
        {filteredHarvest.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No harvest records for this period.</Text>
          </View>
        ) : (
          filteredHarvest.map((rec) => <HarvestCard key={rec.id} record={rec} />)
        )}

        {/* Export CTA */}
        {/* TODO: wire to POST /api/export for server-side CSV/XLSX generation */}
        <TouchableOpacity
          style={styles.exportBtn}
          onPress={handleExport}
          activeOpacity={0.8}
        >
          <Text style={styles.exportIcon}>⬇</Text>
          <View>
            <Text style={styles.exportLabel}>Export as CSV</Text>
            <Text style={styles.exportMeta}>
              {filteredReadings.length} readings · {filteredHarvest.length} harvest records
            </Text>
          </View>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Design tokens ────────────────────────────────────────────────────────────

const C = {
  bg:     '#0F1724',
  card:   '#152030',
  border: '#1E2D3D',
  text:   '#E2EAF0',
  muted:  '#4A5D6E',
  dim:    '#8EA3B3',
  teal:   '#00D4AA',
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: C.bg },
  scroll:        { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },

  // ── Filter bar ──
  filterBar: {
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingBottom: 10,
  },
  chipRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingTop: 10,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  chipActive: {
    backgroundColor: C.teal + '22',
    borderColor: C.teal,
  },
  chipText:       { fontSize: 12, fontWeight: '600', color: C.muted },
  chipTextActive: { color: C.teal },

  dateRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingTop: 10,
    gap: 8,
  },
  dateBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  dateBtnActive:     { backgroundColor: C.teal + '22', borderColor: C.teal },
  dateBtnText:       { fontSize: 12, fontWeight: '600', color: C.muted },
  dateBtnTextActive: { color: C.teal },

  // ── Section label ──
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: C.muted,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 10,
  },

  // ── Data table ──
  tableCard: {
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    marginBottom: 24,
  },
  tableCount: {
    fontSize: 11,
    color: C.muted,
    fontWeight: '500',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  tableHead:   { backgroundColor: '#0A1520' },
  tableRow:    { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.border },
  tableRowAlt: { backgroundColor: '#0F1B28' },
  th: {
    fontSize: 9,
    fontWeight: '700',
    color: C.muted,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  td: {
    fontSize: 12,
    color: C.dim,
    paddingHorizontal: 8,
    paddingVertical: 9,
  },
  tdBold: { fontWeight: '700', color: C.text },

  // ── Empty state ──
  emptyBox: {
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyText: { fontSize: 13, color: C.muted },

  // ── Harvest cards ──
  harvestCard: {
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    marginBottom: 10,
  },
  harvestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  harvestCell:    { fontSize: 14, fontWeight: '700', color: C.text },
  harvestTs:      { fontSize: 11, color: C.muted, fontWeight: '500' },
  harvestMetrics: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  harvestMetric:  { flex: 1, alignItems: 'center' },
  harvestLabel:   { fontSize: 9, fontWeight: '700', color: C.muted, letterSpacing: 0.5, marginBottom: 5 },
  harvestValue:   { fontSize: 20, fontWeight: '700', color: C.teal },
  harvestDivider: { width: 1, height: 36, backgroundColor: C.border },
  harvestNote:    { fontSize: 12, color: '#3D5166', fontStyle: 'italic' },

  // ── Export button ──
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#12243A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.teal,
    padding: 16,
    marginTop: 8,
  },
  exportIcon:  { fontSize: 22, color: C.teal },
  exportLabel: { fontSize: 15, fontWeight: '700', color: C.teal, marginBottom: 3 },
  exportMeta:  { fontSize: 11, color: C.muted },
});
