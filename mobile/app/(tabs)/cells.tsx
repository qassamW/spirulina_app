import React, { useState } from 'react';
import {
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Svg, { Line as SvgLine, Polyline } from 'react-native-svg';

// ─── Types ────────────────────────────────────────────────────────────────────

type HealthStatus = 'Healthy' | 'Stressed' | 'Contaminated';

interface SensorData {
  label: string;
  unit: string;
  current: number;
  series: number[];
  optMin: number | null;
  optMax: number | null;
}

interface Sensors {
  ph: SensorData;
  temperature: SensorData;
  light: SensorData;
  dissolvedO2: SensorData;
  turbidity: SensorData;
}

interface CellMockData {
  id: string;
  name: string;
  status: HealthStatus;
  confidence: number;
  sensors: Sensors;
  prediction: { h24: number; h48: number };
  images: { id: string; timestamp: string; bg: string }[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Deterministic sinusoidal time-series — avoids Math.random() for stable mock data
function mkSeries(base: number, amp: number, noise: number, offset = 0): number[] {
  return Array.from({ length: 48 }, (_, i) => {
    const wave = Math.sin(((i + offset) / 8) * Math.PI) * amp;
    const det = (((i * 7 + i * i * 3 + offset * 13) % 19) - 9) / 9 * noise;
    return parseFloat((base + wave + det).toFixed(2));
  });
}

function isOutOfRange(v: number, min: number | null, max: number | null): boolean {
  return (min !== null && v < min) || (max !== null && v > max);
}

const STATUS_COLOR: Record<HealthStatus, string> = {
  Healthy:      '#00D4AA',
  Stressed:     '#F59E0B',
  Contaminated: '#EF4444',
};

const STATUS_BG: Record<HealthStatus, string> = {
  Healthy:      '#00D4AA18',
  Stressed:     '#F59E0B18',
  Contaminated: '#EF444418',
};

const HEALTH_DESC: Record<HealthStatus, string> = {
  Healthy:      'All parameters within optimal ranges. Culture is growing normally.',
  Stressed:     'One or more parameters outside optimal range. Monitor closely and investigate.',
  Contaminated: 'Abnormal readings detected across multiple parameters. Contamination suspected.',
};

const SENSOR_KEYS: (keyof Sensors)[] = [
  'ph', 'temperature', 'light', 'dissolvedO2', 'turbidity',
];

// ─── Static mock data ─────────────────────────────────────────────────────────
// TODO: replace with API call to GET /api/cells and GET /api/cells/:id/readings/latest

const MOCK_CELLS: Record<string, CellMockData> = {
  '1': {
    id: '1', name: 'Cell 1', status: 'Healthy', confidence: 94,
    sensors: {
      ph:          { label: 'pH',           unit: 'pH',          current: 9.80, optMin: 9.0,  optMax: 10.5, series: mkSeries(9.80, 0.18, 0.06, 0)  },
      temperature: { label: 'Temperature',  unit: '°C',          current: 32.1, optMin: 30.0, optMax: 35.0, series: mkSeries(32.1, 0.80, 0.30, 2)  },
      light:       { label: 'Light',        unit: 'µmol/m²/s',  current: 312,  optMin: 200,  optMax: 400,  series: mkSeries(310,  90,   10,   4)  },
      dissolvedO2: { label: 'Dissolved O₂', unit: 'mg/L',       current: 7.80, optMin: 6.0,  optMax: null, series: mkSeries(7.80, 0.40, 0.12, 1)  },
      turbidity:   { label: 'Turbidity',    unit: 'NTU',        current: 145,  optMin: 50,   optMax: 250,  series: mkSeries(145,  18,   5,    3)  },
    },
    prediction: { h24: 0.91, h48: 1.05 },
    images: [
      { id: '1a', timestamp: 'Today 14:20',      bg: '#0E2218' },
      { id: '1b', timestamp: 'Today 08:15',      bg: '#0E1B22' },
      { id: '1c', timestamp: 'Yesterday 20:10',  bg: '#0E1E20' },
      { id: '1d', timestamp: 'Yesterday 14:05',  bg: '#0F2018' },
    ],
  },
  '2': {
    id: '2', name: 'Cell 2', status: 'Healthy', confidence: 91,
    sensors: {
      ph:          { label: 'pH',           unit: 'pH',          current: 9.60, optMin: 9.0,  optMax: 10.5, series: mkSeries(9.60, 0.15, 0.05, 6)  },
      temperature: { label: 'Temperature',  unit: '°C',          current: 31.8, optMin: 30.0, optMax: 35.0, series: mkSeries(31.8, 0.70, 0.25, 8)  },
      light:       { label: 'Light',        unit: 'µmol/m²/s',  current: 298,  optMin: 200,  optMax: 400,  series: mkSeries(295,  85,   12,   10) },
      dissolvedO2: { label: 'Dissolved O₂', unit: 'mg/L',       current: 7.50, optMin: 6.0,  optMax: null, series: mkSeries(7.50, 0.35, 0.10, 7)  },
      turbidity:   { label: 'Turbidity',    unit: 'NTU',        current: 138,  optMin: 50,   optMax: 250,  series: mkSeries(138,  16,   4,    9)  },
    },
    prediction: { h24: 0.87, h48: 0.99 },
    images: [
      { id: '2a', timestamp: 'Today 13:40',      bg: '#0E2218' },
      { id: '2b', timestamp: 'Today 07:55',      bg: '#0E1B22' },
      { id: '2c', timestamp: 'Yesterday 19:30',  bg: '#0F2018' },
    ],
  },
  '3': {
    id: '3', name: 'Cell 3', status: 'Stressed', confidence: 78,
    sensors: {
      ph:          { label: 'pH',           unit: 'pH',          current: 8.70, optMin: 9.0,  optMax: 10.5, series: mkSeries(8.70, 0.20, 0.08, 2)  },
      temperature: { label: 'Temperature',  unit: '°C',          current: 34.9, optMin: 30.0, optMax: 35.0, series: mkSeries(34.9, 0.40, 0.15, 5)  },
      light:       { label: 'Light',        unit: 'µmol/m²/s',  current: 281,  optMin: 200,  optMax: 400,  series: mkSeries(280,  70,   8,    1)  },
      dissolvedO2: { label: 'Dissolved O₂', unit: 'mg/L',       current: 6.20, optMin: 6.0,  optMax: null, series: mkSeries(6.20, 0.30, 0.10, 4)  },
      turbidity:   { label: 'Turbidity',    unit: 'NTU',        current: 218,  optMin: 50,   optMax: 250,  series: mkSeries(218,  20,   6,    6)  },
    },
    prediction: { h24: 0.64, h48: 0.71 },
    images: [
      { id: '3a', timestamp: 'Today 12:50',      bg: '#221308' },
      { id: '3b', timestamp: 'Today 06:45',      bg: '#1E120A' },
      { id: '3c', timestamp: 'Yesterday 20:00',  bg: '#1E1308' },
    ],
  },
  '4': {
    id: '4', name: 'Cell 4', status: 'Contaminated', confidence: 87,
    sensors: {
      ph:          { label: 'pH',           unit: 'pH',          current: 10.8, optMin: 9.0,  optMax: 10.5, series: mkSeries(10.8, 0.25, 0.08, 3)  },
      temperature: { label: 'Temperature',  unit: '°C',          current: 33.2, optMin: 30.0, optMax: 35.0, series: mkSeries(33.2, 0.60, 0.20, 7)  },
      light:       { label: 'Light',        unit: 'µmol/m²/s',  current: 178,  optMin: 200,  optMax: 400,  series: mkSeries(178,  60,   10,   2)  },
      dissolvedO2: { label: 'Dissolved O₂', unit: 'mg/L',       current: 5.50, optMin: 6.0,  optMax: null, series: mkSeries(5.50, 0.40, 0.12, 5)  },
      turbidity:   { label: 'Turbidity',    unit: 'NTU',        current: 278,  optMin: 50,   optMax: 250,  series: mkSeries(278,  25,   8,    8)  },
    },
    prediction: { h24: 0.45, h48: 0.38 },
    images: [
      { id: '4a', timestamp: 'Today 11:30',  bg: '#220808' },
      { id: '4b', timestamp: 'Today 05:20',  bg: '#1E0A0A' },
    ],
  },
};

const CELL_IDS = ['1', '2', '3', '4'] as const;

// ─── Chart constants ──────────────────────────────────────────────────────────

const SCREEN_W = Dimensions.get('window').width;
const CHART_W  = SCREEN_W - 64; // 16px scroll padding × 2 + 16px card padding × 2
const CHART_H  = 76;

// ─── LineChart ────────────────────────────────────────────────────────────────

function LineChart({ data, color }: { data: number[]; color: string }) {
  const min   = Math.min(...data);
  const max   = Math.max(...data);
  const range = max - min || 1;
  const pad   = 4;

  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * CHART_W;
      const y = pad + ((max - v) / range) * (CHART_H - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <View>
      <Svg width={CHART_W} height={CHART_H}>
        {/* Horizontal mid-grid */}
        <SvgLine
          x1={0} y1={CHART_H / 2} x2={CHART_W} y2={CHART_H / 2}
          stroke={C.border} strokeWidth={1}
        />
        {/* 24h marker */}
        <SvgLine
          x1={CHART_W / 2} y1={0} x2={CHART_W / 2} y2={CHART_H}
          stroke={C.border} strokeWidth={1} strokeDasharray={[3, 3]}
        />
        <Polyline
          points={pts}
          fill="none"
          stroke={color}
          strokeWidth={1.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </Svg>
      {/* X-axis labels */}
      <View style={styles.chartXAxis}>
        <Text style={styles.chartAxisLabel}>48h ago</Text>
        <Text style={styles.chartAxisLabel}>24h ago</Text>
        <Text style={styles.chartAxisLabel}>now</Text>
      </View>
    </View>
  );
}

// ─── CellSelector ─────────────────────────────────────────────────────────────

function CellSelector({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <View style={styles.cellSelector}>
      {CELL_IDS.map((id) => {
        const active = selectedId === id;
        const statusColor = STATUS_COLOR[MOCK_CELLS[id].status];
        return (
          <TouchableOpacity
            key={id}
            style={[styles.cellTab, active && { borderBottomColor: statusColor, borderBottomWidth: 2 }]}
            onPress={() => onSelect(id)}
            activeOpacity={0.7}
          >
            <Text style={[styles.cellTabText, active && { color: statusColor }]}>
              Cell {id}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── SensorCard ───────────────────────────────────────────────────────────────

function SensorCard({ sensor }: { sensor: SensorData }) {
  const outOfRange = isOutOfRange(sensor.current, sensor.optMin, sensor.optMax);
  const valueColor = outOfRange ? '#F59E0B' : C.teal;

  return (
    <View style={styles.sensorCard}>
      <Text style={styles.sensorLabel}>{sensor.label}</Text>
      <Text style={[styles.sensorValue, { color: valueColor }]}>
        {sensor.current}
      </Text>
      <Text style={styles.sensorUnit}>{sensor.unit}</Text>
      {outOfRange && (
        <View style={styles.sensorWarnBadge}>
          <Text style={styles.sensorWarnText}>OUT OF RANGE</Text>
        </View>
      )}
    </View>
  );
}

// ─── SensorTrendCard ──────────────────────────────────────────────────────────

function SensorTrendCard({
  sensor,
  color,
}: {
  sensor: SensorData;
  color: string;
}) {
  const min = Math.min(...sensor.series);
  const max = Math.max(...sensor.series);

  return (
    // TODO: replace chart data with GET /api/cells/:id/readings?hours=48&parameter=<sensor>
    <View style={[styles.card, { marginBottom: 10 }]}>
      <View style={styles.trendHeader}>
        <Text style={styles.trendLabel}>{sensor.label}</Text>
        <Text style={styles.trendRange}>
          {min.toFixed(1)} – {max.toFixed(1)} {sensor.unit}
        </Text>
      </View>
      <LineChart data={sensor.series} color={color} />
    </View>
  );
}

// ─── HealthCard ───────────────────────────────────────────────────────────────

function HealthCard({ cell }: { cell: CellMockData }) {
  const color = STATUS_COLOR[cell.status];
  const bg    = STATUS_BG[cell.status];

  return (
    // TODO: replace with GET /api/cells/:id/health (ML inference result)
    <View style={styles.card}>
      <View style={styles.healthRow}>
        <View style={[styles.badge, { backgroundColor: bg }]}>
          <View style={[styles.badgeDot, { backgroundColor: color }]} />
          <Text style={[styles.badgeText, { color }]}>{cell.status}</Text>
        </View>
        <View style={styles.confidenceBox}>
          <Text style={styles.confidenceLabel}>Model confidence</Text>
          <Text style={[styles.confidenceValue, { color }]}>{cell.confidence}%</Text>
        </View>
      </View>
      <Text style={styles.healthDesc}>{HEALTH_DESC[cell.status]}</Text>
    </View>
  );
}

// ─── PredictionCard ───────────────────────────────────────────────────────────

function PredictionCard({ prediction }: { prediction: { h24: number; h48: number } }) {
  return (
    // TODO: replace with GET /api/cells/:id/predictions (ML biomass forecast)
    <View style={[styles.card, styles.predRow]}>
      <View style={styles.predItem}>
        <Text style={styles.predTimeLabel}>24 h forecast</Text>
        <Text style={styles.predValue}>OD {prediction.h24.toFixed(2)}</Text>
        <Text style={styles.predUnit}>680 nm</Text>
      </View>
      <View style={styles.predDivider} />
      <View style={styles.predItem}>
        <Text style={styles.predTimeLabel}>48 h forecast</Text>
        <Text style={styles.predValue}>OD {prediction.h48.toFixed(2)}</Text>
        <Text style={styles.predUnit}>680 nm</Text>
      </View>
    </View>
  );
}

// ─── ManualEntryForm ──────────────────────────────────────────────────────────

function ManualEntryForm({ cellId }: { cellId: string }) {
  const [od, setOd]               = useState('');
  const [dryWeight, setDryWeight] = useState('');
  // Timestamp defaults to now; a DateTimePicker would replace this
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

  const handleSubmit = () => {
    if (!od && !dryWeight) {
      Alert.alert('Missing data', 'Enter at least one measurement value.');
      return;
    }
    // TODO: POST /api/cells/:id/manual-logs  { od680nm, dryWeight, timestamp }
    console.log('[ManualLog]', { cellId, od, dryWeight, timestamp });
    Alert.alert('Saved', 'Manual log entry recorded.');
    setOd('');
    setDryWeight('');
  };

  return (
    <View style={styles.card}>
      <View style={styles.formRow}>
        <View style={styles.formField}>
          <Text style={styles.formLabel}>OD 680nm</Text>
          <TextInput
            style={styles.formInput}
            value={od}
            onChangeText={setOd}
            placeholder="e.g. 0.82"
            placeholderTextColor={C.muted}
            keyboardType="decimal-pad"
            returnKeyType="next"
          />
        </View>
        <View style={styles.formField}>
          <Text style={styles.formLabel}>Dry weight (g/L)</Text>
          <TextInput
            style={styles.formInput}
            value={dryWeight}
            onChangeText={setDryWeight}
            placeholder="e.g. 1.40"
            placeholderTextColor={C.muted}
            keyboardType="decimal-pad"
            returnKeyType="done"
          />
        </View>
      </View>

      {/* TODO: replace with DateTimePicker — currently defaults to now */}
      <View style={styles.timestampRow}>
        <Text style={styles.timestampIcon}>⏱</Text>
        <Text style={styles.timestampText}>{timestamp}</Text>
      </View>

      <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} activeOpacity={0.8}>
        <Text style={styles.submitBtnText}>Save Entry</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── ImageViewer ──────────────────────────────────────────────────────────────

function ImageViewer({ images }: { images: CellMockData['images'] }) {
  return (
    // TODO: replace placeholder tiles with <Image source={{ uri: img.url }} />
    // TODO: fetch image list from GET /api/cells/:id/images
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.imageScroll}
    >
      {images.map((img) => (
        <View key={img.id} style={[styles.imageCard, { backgroundColor: img.bg }]}>
          <Text style={styles.imageIcon}>🔬</Text>
          <Text style={styles.imageTimestamp}>{img.timestamp}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function CellsScreen() {
  // TODO: replace initial cell list with GET /api/cells
  const [selectedId, setSelectedId] = useState<string>('1');
  const cell = MOCK_CELLS[selectedId];
  const accentColor = STATUS_COLOR[cell.status];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor="#0F1724" />

      {/* Cell selector — sits above the scroll, always visible */}
      <CellSelector selectedId={selectedId} onSelect={setSelectedId} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Page header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{cell.name}</Text>
            <View style={[styles.statusPill, { backgroundColor: STATUS_BG[cell.status] }]}>
              <Text style={[styles.statusPillText, { color: accentColor }]}>
                {cell.status}
              </Text>
            </View>
          </View>

          {/* ── Section A: Live sensor readings ── */}
          <Text style={styles.sectionLabel}>Live Sensor Readings</Text>
          {/* TODO: poll GET /api/cells/:id/readings/latest every 30s */}
          <View style={styles.sensorGrid}>
            {SENSOR_KEYS.map((key) => (
              <SensorCard key={key} sensor={cell.sensors[key]} />
            ))}
          </View>

          {/* ── Section B: 48-hour trends ── */}
          <Text style={styles.sectionLabel}>48-Hour Trends</Text>
          {SENSOR_KEYS.map((key) => (
            <SensorTrendCard
              key={key}
              sensor={cell.sensors[key]}
              color={accentColor}
            />
          ))}

          {/* ── Section C: Health classification ── */}
          <Text style={styles.sectionLabel}>Health Classification</Text>
          <HealthCard cell={cell} />

          {/* ── Section D: Biomass prediction ── */}
          <Text style={styles.sectionLabel}>Biomass Prediction</Text>
          <PredictionCard prediction={cell.prediction} />

          {/* ── Section E: Manual log entry ── */}
          <Text style={styles.sectionLabel}>Log Manual Measurement</Text>
          <ManualEntryForm cellId={selectedId} />

          {/* ── Section F: Microscope images ── */}
          <Text style={styles.sectionLabel}>Microscope Images</Text>
          <ImageViewer images={cell.images} />
        </ScrollView>
      </KeyboardAvoidingView>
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
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40 },

  // ── Cell selector ──
  cellSelector: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  cellTab: {
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  cellTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.muted,
  },

  // ── Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  headerTitle: { fontSize: 26, fontWeight: '700', color: C.text },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusPillText: { fontSize: 12, fontWeight: '700' },

  // ── Section label ──
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: C.muted,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 10,
  },

  // ── Shared card ──
  card: {
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    marginBottom: 20,
  },

  // ── Sensor grid ──
  sensorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  sensorCard: {
    width: '47.5%',
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
  },
  sensorLabel: { fontSize: 10, fontWeight: '700', color: C.muted, letterSpacing: 0.8, marginBottom: 8 },
  sensorValue: { fontSize: 22, fontWeight: '700', marginBottom: 2 },
  sensorUnit:  { fontSize: 11, color: C.muted, fontWeight: '500' },
  sensorWarnBadge: {
    marginTop: 8,
    backgroundColor: '#F59E0B18',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  sensorWarnText: { fontSize: 8, fontWeight: '700', color: '#F59E0B', letterSpacing: 0.5 },

  // ── Trend card ──
  trendHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  trendLabel: { fontSize: 13, fontWeight: '700', color: C.text },
  trendRange: { fontSize: 10, color: C.muted, fontWeight: '500' },

  // ── Chart x-axis ──
  chartXAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  chartAxisLabel: { fontSize: 9, color: C.muted, fontWeight: '500' },

  // ── Health card ──
  healthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
  },
  badgeDot:  { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 13, fontWeight: '700' },
  confidenceBox: { alignItems: 'flex-end' },
  confidenceLabel: { fontSize: 9, color: C.muted, fontWeight: '600', letterSpacing: 0.5, marginBottom: 2 },
  confidenceValue: { fontSize: 20, fontWeight: '700' },
  healthDesc: { fontSize: 13, color: C.dim, lineHeight: 19 },

  // ── Prediction card ──
  predRow: { flexDirection: 'row', alignItems: 'center' },
  predItem: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  predTimeLabel: { fontSize: 10, fontWeight: '600', color: C.muted, letterSpacing: 0.5, marginBottom: 6 },
  predValue: { fontSize: 22, fontWeight: '700', color: C.teal, marginBottom: 2 },
  predUnit:  { fontSize: 10, color: C.muted },
  predDivider: { width: 1, height: 48, backgroundColor: C.border },

  // ── Manual entry form ──
  formRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  formField: { flex: 1 },
  formLabel: { fontSize: 10, fontWeight: '700', color: C.muted, letterSpacing: 0.8, marginBottom: 6 },
  formInput: {
    backgroundColor: '#0A1220',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: C.text,
  },
  timestampRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  timestampIcon: { fontSize: 12 },
  timestampText: { fontSize: 12, color: C.muted, fontWeight: '500' },
  submitBtn: {
    backgroundColor: C.teal,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitBtnText: { fontSize: 14, fontWeight: '700', color: '#0A1220' },

  // ── Image viewer ──
  imageScroll: { gap: 12, paddingBottom: 4 },
  imageCard: {
    width: 140,
    height: 140,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  imageIcon:      { fontSize: 36, marginBottom: 10 },
  imageTimestamp: { fontSize: 10, color: C.dim, textAlign: 'center', fontWeight: '500' },
});
