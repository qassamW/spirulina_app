import React, { useState } from 'react';
import {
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
import { useRouter } from 'expo-router';

// ─── Types ────────────────────────────────────────────────────────────────────

type Severity = 'Warning' | 'Critical';

interface AlertBase {
  id: string;
  cellId: string;
  cellName: string;
  paramLabel: string;
  currentValue: number;
  unit: string;
  thresholdDesc: string; // e.g. "max 10.5 pH" or "min 9.0 pH"
  severity: Severity;
  message: string;
  triggeredAt: string;
}

interface ActiveAlert extends AlertBase {}

interface ResolvedAlert extends AlertBase {
  resolvedAt: string;
  resolvedBy: string;
  note: string;
}

// ─── Static mock data ─────────────────────────────────────────────────────────
// TODO: replace with API call to GET /api/alerts?resolved=false

const INITIAL_ACTIVE: ActiveAlert[] = [
  {
    id: 'a1',
    cellId: '3',
    cellName: 'Cell 3',
    paramLabel: 'pH',
    currentValue: 8.70,
    unit: 'pH',
    thresholdDesc: 'min 9.0 pH',
    severity: 'Critical',
    message: 'pH dropped below minimum threshold. Acid-base balance disrupted — check CO₂ supply and buffer levels.',
    triggeredAt: '12 min ago',
  },
  {
    id: 'a2',
    cellId: '4',
    cellName: 'Cell 4',
    paramLabel: 'pH',
    currentValue: 10.8,
    unit: 'pH',
    thresholdDesc: 'max 10.5 pH',
    severity: 'Critical',
    message: 'pH exceeded maximum threshold. Possible contamination or bicarbonate imbalance.',
    triggeredAt: '2h ago',
  },
];

// TODO: replace with API call to GET /api/alerts?resolved=true

const INITIAL_RESOLVED: ResolvedAlert[] = [
  {
    id: 'r1',
    cellId: '2',
    cellName: 'Cell 2',
    paramLabel: 'Temperature',
    currentValue: 35.2,
    unit: '°C',
    thresholdDesc: 'max 35.0°C',
    severity: 'Warning',
    message: 'Temperature slightly above optimal range.',
    triggeredAt: '5h ago',
    resolvedAt: '3h ago',
    resolvedBy: 'Dr. A. Rahman',
    note: 'Adjusted cooling flow rate. Temperature stabilised within 20 min.',
  },
  {
    id: 'r2',
    cellId: '1',
    cellName: 'Cell 1',
    paramLabel: 'Turbidity',
    currentValue: 262,
    unit: 'NTU',
    thresholdDesc: 'max 250 NTU',
    severity: 'Warning',
    message: 'Turbidity spike detected. Possible clumping or sensor fouling.',
    triggeredAt: 'Yesterday 14:30',
    resolvedAt: 'Yesterday 16:45',
    resolvedBy: 'Dr. M. Chen',
    note: 'Cleaned sensor probe and recalibrated. Readings returned to normal range.',
  },
  {
    id: 'r3',
    cellId: '3',
    cellName: 'Cell 3',
    paramLabel: 'Light Intensity',
    currentValue: 185,
    unit: 'µmol/m²/s',
    thresholdDesc: 'min 200 µmol/m²/s',
    severity: 'Warning',
    message: 'Light intensity below optimal range. Culture growth may be sub-optimal.',
    triggeredAt: '2 days ago',
    resolvedAt: '2 days ago 18:00',
    resolvedBy: 'Dr. A. Rahman',
    note: 'Replaced faulty LED panel. Light levels fully restored.',
  },
];

// ─── Colour helpers ───────────────────────────────────────────────────────────

const SEVERITY_COLOR: Record<Severity, string> = {
  Warning:  '#F59E0B',
  Critical: '#EF4444',
};

const SEVERITY_BG: Record<Severity, string> = {
  Warning:  '#F59E0B18',
  Critical: '#EF444418',
};

// ─── TabBar ───────────────────────────────────────────────────────────────────

function TabBar({
  active,
  onSelect,
  activeCount,
}: {
  active: 'active' | 'resolved';
  onSelect: (t: 'active' | 'resolved') => void;
  activeCount: number;
}) {
  return (
    <View style={styles.tabBar}>
      {(['active', 'resolved'] as const).map((tab) => {
        const isActive = active === tab;
        return (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, isActive && styles.tabSelected]}
            onPress={() => onSelect(tab)}
            activeOpacity={0.7}
          >
            <View style={styles.tabInner}>
              <Text style={[styles.tabText, isActive && styles.tabTextSelected]}>
                {tab === 'active' ? 'Active' : 'Resolved'}
              </Text>
              {tab === 'active' && activeCount > 0 && (
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>{activeCount}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── SeverityBadge ────────────────────────────────────────────────────────────

function SeverityBadge({ severity }: { severity: Severity }) {
  const color = SEVERITY_COLOR[severity];
  const bg    = SEVERITY_BG[severity];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <View style={[styles.badgeDot, { backgroundColor: color }]} />
      <Text style={[styles.badgeText, { color }]}>{severity}</Text>
    </View>
  );
}

// ─── AlertCard (active) ───────────────────────────────────────────────────────

function AlertCard({
  alert,
  isResolving,
  resolveNote,
  onNoteChange,
  onStartResolve,
  onCancelResolve,
  onConfirmResolve,
  onGoToCell,
}: {
  alert: ActiveAlert;
  isResolving: boolean;
  resolveNote: string;
  onNoteChange: (t: string) => void;
  onStartResolve: () => void;
  onCancelResolve: () => void;
  onConfirmResolve: () => void;
  onGoToCell: () => void;
}) {
  const accent = SEVERITY_COLOR[alert.severity];

  return (
    // TODO: replace static data with live alert from GET /api/alerts/:id
    <View style={[styles.alertCard, { borderLeftColor: accent }]}>
      {/* Row 1: severity + time */}
      <View style={styles.alertHeader}>
        <SeverityBadge severity={alert.severity} />
        <Text style={styles.alertTime}>{alert.triggeredAt}</Text>
      </View>

      {/* Row 2: cell + parameter */}
      <Text style={styles.alertCell}>{alert.cellName}</Text>
      <Text style={styles.alertParam}>{alert.paramLabel}</Text>

      {/* Row 3: current value vs threshold */}
      <View style={[styles.valueBox, { backgroundColor: SEVERITY_BG[alert.severity] }]}>
        <View style={styles.valueItem}>
          <Text style={styles.valueCaption}>Current</Text>
          <Text style={[styles.valueFigure, { color: accent }]}>
            {alert.currentValue} {alert.unit}
          </Text>
        </View>
        <View style={styles.valueSep} />
        <View style={styles.valueItem}>
          <Text style={styles.valueCaption}>Threshold</Text>
          <Text style={styles.valueThreshold}>{alert.thresholdDesc}</Text>
        </View>
      </View>

      {/* Row 4: message */}
      <Text style={styles.alertMessage}>{alert.message}</Text>

      {/* Row 5: actions or resolve form */}
      {isResolving ? (
        <View style={styles.resolveForm}>
          <TextInput
            style={styles.resolveInput}
            value={resolveNote}
            onChangeText={onNoteChange}
            placeholder="Add a resolution note… (optional)"
            placeholderTextColor={C.muted}
            multiline
            numberOfLines={2}
            textAlignVertical="top"
          />
          <View style={styles.resolveActions}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onCancelResolve}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={onConfirmResolve}
              activeOpacity={0.8}
            >
              <Text style={styles.confirmBtnText}>Confirm Resolution</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.goToBtn}
            onPress={onGoToCell}
            activeOpacity={0.8}
          >
            <Text style={styles.goToBtnText}>Go to {alert.cellName}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.resolveBtn}
            onPress={onStartResolve}
            activeOpacity={0.8}
          >
            <Text style={styles.resolveBtnText}>Resolve</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// ─── ResolvedAlertCard ────────────────────────────────────────────────────────

function ResolvedAlertCard({ alert }: { alert: ResolvedAlert }) {
  return (
    // TODO: replace static data with GET /api/alerts?resolved=true
    <View style={styles.resolvedCard}>
      {/* Row 1: severity + time triggered */}
      <View style={styles.alertHeader}>
        <View style={styles.resolvedBadge}>
          <Text style={styles.resolvedBadgeText}>✓  {alert.severity}</Text>
        </View>
        <Text style={styles.alertTime}>{alert.triggeredAt}</Text>
      </View>

      {/* Row 2: cell + parameter */}
      <Text style={styles.resolvedCell}>{alert.cellName}</Text>
      <Text style={styles.alertParam}>{alert.paramLabel}</Text>

      {/* Row 3: compact value summary */}
      <View style={styles.resolvedValueRow}>
        <Text style={styles.resolvedValueText}>
          {alert.currentValue} {alert.unit}
          {'  ·  '}
          {alert.thresholdDesc}
        </Text>
      </View>

      {/* Row 4: resolution metadata */}
      <View style={styles.resolutionBox}>
        <Text style={styles.resolutionMeta}>
          Resolved by{' '}
          <Text style={styles.resolutionName}>{alert.resolvedBy}</Text>
          {'  ·  '}{alert.resolvedAt}
        </Text>
        {alert.note ? (
          <Text style={styles.resolutionNote}>"{alert.note}"</Text>
        ) : null}
      </View>
    </View>
  );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Text style={styles.emptyIconText}>✓</Text>
      </View>
      <Text style={styles.emptyTitle}>No active alerts</Text>
      <Text style={styles.emptySub}>
        All cells are operating within normal parameters.
      </Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function AlertsScreen() {
  const router = useRouter();

  const [tab, setTab]           = useState<'active' | 'resolved'>('active');
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolveNote, setResolveNote] = useState('');

  // TODO: replace with GET /api/alerts?resolved=false (poll or websocket)
  const [activeAlerts, setActiveAlerts] = useState<ActiveAlert[]>(INITIAL_ACTIVE);
  // TODO: replace with GET /api/alerts?resolved=true
  const [resolvedAlerts, setResolvedAlerts] = useState<ResolvedAlert[]>(INITIAL_RESOLVED);

  const handleConfirm = (id: string) => {
    const target = activeAlerts.find((a) => a.id === id);
    if (!target) return;

    // TODO: PATCH /api/alerts/:id/resolve  { note, resolvedBy: currentUser.name }
    // TODO: replace 'Current User' with value from auth context
    const resolved: ResolvedAlert = {
      ...target,
      resolvedAt: 'just now',
      resolvedBy: 'Current User',
      note: resolveNote.trim(),
    };

    setActiveAlerts((prev) => prev.filter((a) => a.id !== id));
    setResolvedAlerts((prev) => [resolved, ...prev]);
    setResolvingId(null);
    setResolveNote('');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor="#0F1724" />

      {/* Page header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Alerts</Text>
        <Text style={styles.headerSub}>SPIRULINA BIOREACTOR MONITOR</Text>
      </View>

      {/* Active / Resolved tab switcher */}
      <TabBar
        active={tab}
        onSelect={(t) => { setTab(t); setResolvingId(null); }}
        activeCount={activeAlerts.length}
      />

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
          {tab === 'active' ? (
            activeAlerts.length === 0 ? (
              <EmptyState />
            ) : (
              activeAlerts.map((alert) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  isResolving={resolvingId === alert.id}
                  resolveNote={resolveNote}
                  onNoteChange={setResolveNote}
                  onStartResolve={() => {
                    setResolvingId(alert.id);
                    setResolveNote('');
                  }}
                  onCancelResolve={() => setResolvingId(null)}
                  onConfirmResolve={() => handleConfirm(alert.id)}
                  onGoToCell={() => {
                    // TODO: pass cellId as param once Cells screen supports deep linking
                    // router.push({ pathname: '/(tabs)/cells', params: { cellId: alert.cellId } });
                    router.push('/(tabs)/cells');
                  }}
                />
              ))
            )
          ) : (
            resolvedAlerts.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>No resolved alerts</Text>
              </View>
            ) : (
              resolvedAlerts.map((alert) => (
                <ResolvedAlertCard key={alert.id} alert={alert} />
              ))
            )
          )}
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
  safe:          { flex: 1, backgroundColor: C.bg },
  scroll:        { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },

  // ── Header ──
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  headerTitle: { fontSize: 30, fontWeight: '700', color: C.text, letterSpacing: -0.5 },
  headerSub:   { fontSize: 11, fontWeight: '600', color: C.muted, letterSpacing: 1.5, marginTop: 3 },

  // ── Tab bar ──
  tabBar: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabSelected: { borderBottomColor: C.teal },
  tabInner:    { flexDirection: 'row', alignItems: 'center', gap: 7 },
  tabText:     { fontSize: 13, fontWeight: '600', color: C.muted },
  tabTextSelected: { color: C.teal },
  countBadge: {
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  countBadgeText: { fontSize: 10, fontWeight: '700', color: '#fff' },

  // ── Alert card ──
  alertCard: {
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    borderLeftWidth: 3,
    padding: 16,
    marginBottom: 14,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  alertTime:  { fontSize: 11, color: C.muted, fontWeight: '500' },
  alertCell:  { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 2 },
  alertParam: { fontSize: 12, color: C.muted, fontWeight: '600', letterSpacing: 0.3, marginBottom: 12 },

  // ── Value box ──
  valueBox: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  valueItem:      { flex: 1, alignItems: 'center' },
  valueCaption:   { fontSize: 9, fontWeight: '700', color: C.muted, letterSpacing: 0.8, marginBottom: 5 },
  valueFigure:    { fontSize: 16, fontWeight: '700' },
  valueThreshold: { fontSize: 14, fontWeight: '600', color: C.dim },
  valueSep:       { width: 1, backgroundColor: C.border, marginHorizontal: 8 },

  alertMessage: { fontSize: 13, color: C.dim, lineHeight: 19, marginBottom: 14 },

  // ── Card actions ──
  cardActions: { flexDirection: 'row', gap: 10 },
  goToBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.teal,
    alignItems: 'center',
  },
  goToBtnText:  { fontSize: 13, fontWeight: '700', color: C.teal },
  resolveBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: C.teal,
    alignItems: 'center',
  },
  resolveBtnText: { fontSize: 13, fontWeight: '700', color: '#0A1220' },

  // ── Inline resolve form ──
  resolveForm: { gap: 10 },
  resolveInput: {
    backgroundColor: '#0A1220',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: C.text,
    minHeight: 60,
  },
  resolveActions:  { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  cancelBtnText:  { fontSize: 13, fontWeight: '600', color: C.muted },
  confirmBtn: {
    flex: 2,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: C.teal,
    alignItems: 'center',
  },
  confirmBtnText: { fontSize: 13, fontWeight: '700', color: '#0A1220' },

  // ── Severity badge ──
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 5,
  },
  badgeDot:  { width: 5, height: 5, borderRadius: 3 },
  badgeText: { fontSize: 11, fontWeight: '700' },

  // ── Resolved card ──
  resolvedCard: {
    backgroundColor: '#111C29',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#182438',
    padding: 16,
    marginBottom: 14,
    opacity: 0.85,
  },
  resolvedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: '#1E2D3D',
  },
  resolvedBadgeText: { fontSize: 11, fontWeight: '700', color: C.muted },
  resolvedCell:      { fontSize: 16, fontWeight: '700', color: C.muted, marginBottom: 2 },
  resolvedValueRow:  { marginBottom: 12 },
  resolvedValueText: { fontSize: 12, color: '#3A4D5E', fontWeight: '500' },
  resolutionBox: {
    backgroundColor: '#0A1220',
    borderRadius: 8,
    padding: 12,
    gap: 5,
  },
  resolutionMeta: { fontSize: 11, color: C.muted, fontWeight: '500' },
  resolutionName: { fontWeight: '700', color: C.dim },
  resolutionNote: { fontSize: 12, color: '#3D5166', fontStyle: 'italic', lineHeight: 17 },

  // ── Empty state ──
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#00D4AA18',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyIconText: { fontSize: 28, color: C.teal },
  emptyTitle:    { fontSize: 18, fontWeight: '700', color: C.dim, marginBottom: 10 },
  emptySub:      { fontSize: 13, color: C.muted, textAlign: 'center', lineHeight: 20 },
});
