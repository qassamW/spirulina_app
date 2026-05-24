import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

// ─── Types ────────────────────────────────────────────────────────────────────

type Role           = 'Researcher' | 'Supervisor';
type IntervalOption = '30s' | '60s' | '5m';
type ParamKey       = 'ph' | 'temperature' | 'light' | 'dissolvedO2' | 'turbidity';

interface ThresholdPair {
  min: string; // string so TextInput can bind directly
  max: string; // empty = no upper bound
}

type CellThresholds = Record<ParamKey, ThresholdPair>;
type AllThresholds  = Record<string, CellThresholds>; // keyed by cellId

// ─── Static mock data ─────────────────────────────────────────────────────────

// TODO: replace with GET /api/auth/me
const MOCK_USER = {
  name:  'Dr. A. Rahman',
  email: 'a.rahman@lab.uni.edu',
  role:  'Researcher' as Role,
};

// TODO: replace with GET /api/supervisor-link
const MOCK_SUPERVISOR_LINK    = 'https://spiro-monitor.app/view/sv-a3f8c291';
const MOCK_SUPERVISOR_EXPIRY  = '7 days';

// TODO: replace with GET /api/cells/:id/settings for each cell
const INITIAL_INTERVALS: Record<string, IntervalOption> = {
  '1': '30s',
  '2': '60s',
  '3': '30s',
  '4': '60s',
};

// TODO: replace with GET /api/thresholds (global) or GET /api/cells/:id/thresholds (per-cell)
const DEFAULT_THRESHOLDS: CellThresholds = {
  ph:          { min: '9.0',  max: '10.5' },
  temperature: { min: '30.0', max: '35.0' },
  light:       { min: '200',  max: '400'  },
  dissolvedO2: { min: '6.0',  max: ''     }, // no maximum defined
  turbidity:   { min: '50',   max: '250'  },
};

const INITIAL_THRESHOLDS: AllThresholds = {
  '1': { ...DEFAULT_THRESHOLDS },
  '2': { ...DEFAULT_THRESHOLDS },
  '3': { ...DEFAULT_THRESHOLDS },
  '4': { ...DEFAULT_THRESHOLDS },
};

// ─── Label / unit maps ────────────────────────────────────────────────────────

const PARAM_KEYS: ParamKey[] = ['ph', 'temperature', 'light', 'dissolvedO2', 'turbidity'];

const PARAM_LABEL: Record<ParamKey, string> = {
  ph:          'pH',
  temperature: 'Temperature',
  light:       'Light Intensity',
  dissolvedO2: 'Dissolved O₂',
  turbidity:   'Turbidity',
};

const PARAM_UNIT: Record<ParamKey, string> = {
  ph:          'pH',
  temperature: '°C',
  light:       'µmol/m²/s',
  dissolvedO2: 'mg/L',
  turbidity:   'NTU',
};

const INTERVAL_LABELS: Record<IntervalOption, string> = {
  '30s': '30 s',
  '60s': '60 s',
  '5m':  '5 min',
};

// ─── IntervalRow ──────────────────────────────────────────────────────────────

function IntervalRow({
  cellName, value, onChange,
}: {
  cellName: string;
  value: IntervalOption;
  onChange: (v: IntervalOption) => void;
}) {
  return (
    <View style={styles.intervalRow}>
      <Text style={styles.intervalCellName}>{cellName}</Text>
      <View style={styles.intervalOptions}>
        {(['30s', '60s', '5m'] as IntervalOption[]).map((opt) => {
          const active = value === opt;
          return (
            <TouchableOpacity
              key={opt}
              style={[styles.intervalBtn, active && styles.intervalBtnActive]}
              onPress={() => onChange(opt)}
              activeOpacity={0.7}
            >
              <Text style={[styles.intervalBtnText, active && styles.intervalBtnTextActive]}>
                {INTERVAL_LABELS[opt]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── ThresholdRow ─────────────────────────────────────────────────────────────

function ThresholdRow({
  param, value, onChange,
}: {
  param: ParamKey;
  value: ThresholdPair;
  onChange: (pair: ThresholdPair) => void;
}) {
  return (
    <View style={styles.thresholdRow}>
      {/* Label */}
      <View style={styles.thresholdLabelCol}>
        <Text style={styles.thresholdParam}>{PARAM_LABEL[param]}</Text>
        <Text style={styles.thresholdUnit}>{PARAM_UNIT[param]}</Text>
      </View>

      {/* Min / Max inputs */}
      <View style={styles.thresholdInputs}>
        <View style={styles.thresholdField}>
          <Text style={styles.thresholdFieldLabel}>Min</Text>
          <TextInput
            style={styles.thresholdInput}
            value={value.min}
            onChangeText={(t) => onChange({ ...value, min: t })}
            keyboardType="decimal-pad"
            placeholder="—"
            placeholderTextColor={C.muted}
            returnKeyType="next"
          />
        </View>
        <View style={styles.thresholdField}>
          <Text style={styles.thresholdFieldLabel}>Max</Text>
          <TextInput
            style={styles.thresholdInput}
            value={value.max}
            onChangeText={(t) => onChange({ ...value, max: t })}
            keyboardType="decimal-pad"
            placeholder="none"
            placeholderTextColor={C.muted}
            returnKeyType="done"
          />
        </View>
      </View>
    </View>
  );
}

// ─── AccountCard ──────────────────────────────────────────────────────────────

function AccountCard({
  user,
  onLogout,
}: {
  user: typeof MOCK_USER;
  onLogout: () => void;
}) {
  const roleColor = user.role === 'Researcher' ? C.teal : '#F59E0B';
  const roleBg    = user.role === 'Researcher' ? C.teal + '18' : '#F59E0B18';

  return (
    <View style={styles.card}>
      <View style={styles.accountRow}>
        {/* Avatar */}
        <View style={[styles.avatar, { backgroundColor: roleColor + '22' }]}>
          <Text style={[styles.avatarText, { color: roleColor }]}>
            {user.name.charAt(0)}
          </Text>
        </View>

        {/* Name + email */}
        <View style={styles.accountInfo}>
          <Text style={styles.accountName}>{user.name}</Text>
          <Text style={styles.accountEmail}>{user.email}</Text>
        </View>

        {/* Role badge */}
        <View style={[styles.roleBadge, { backgroundColor: roleBg }]}>
          <Text style={[styles.roleBadgeText, { color: roleColor }]}>{user.role}</Text>
        </View>
      </View>

      <View style={styles.cardDivider} />

      {/* Logout */}
      {/* TODO: DELETE /api/auth/session to invalidate JWT on the server */}
      {/* TODO: clear token from SecureStore / AsyncStorage after server confirms */}
      {/* TODO: router.replace('/login') to redirect to the login screen */}
      <TouchableOpacity style={styles.logoutBtn} onPress={onLogout} activeOpacity={0.8}>
        <Text style={styles.logoutBtnText}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── SupervisorLinkCard ───────────────────────────────────────────────────────

function SupervisorLinkCard() {
  const handleShare = async () => {
    // TODO: use expo-clipboard: await Clipboard.setStringAsync(MOCK_SUPERVISOR_LINK)
    //       for a direct "copy to clipboard" action without the share sheet
    try {
      await Share.share({
        message: MOCK_SUPERVISOR_LINK,
        title:   'Spirulina Monitor — Supervisor Link',
      });
    } catch {
      // user cancelled share sheet
    }
  };

  const handleRegenerate = () => {
    Alert.alert(
      'Regenerate link?',
      'The current link will be invalidated immediately.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Regenerate',
          style: 'destructive',
          onPress: () => {
            // TODO: POST /api/supervisor-link/regenerate → returns { url, expiresAt }
            Alert.alert('Link regenerated', 'A new supervisor link has been created.');
          },
        },
      ],
    );
  };

  return (
    // TODO: fetch link + expiry from GET /api/supervisor-link
    // TODO: gate this section — only show to users with role === 'Researcher'
    <View style={styles.card}>
      <Text style={styles.linkDesc}>
        Share this read-only link with supervisors. They can view the live dashboard without editing settings or thresholds.
      </Text>

      <View style={styles.linkBox}>
        <Text style={styles.linkText} numberOfLines={1} ellipsizeMode="middle">
          {MOCK_SUPERVISOR_LINK}
        </Text>
      </View>

      <Text style={styles.linkExpiry}>Expires in {MOCK_SUPERVISOR_EXPIRY}</Text>

      <View style={styles.linkActions}>
        <TouchableOpacity style={styles.copyBtn} onPress={handleShare} activeOpacity={0.8}>
          <Text style={styles.copyBtnText}>Copy / Share</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.regenBtn} onPress={handleRegenerate} activeOpacity={0.8}>
          <Text style={styles.regenBtnText}>Regenerate</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  // TODO: replace with GET /api/cells/:id/settings for each cell
  const [intervals, setIntervals] = useState<Record<string, IntervalOption>>(INITIAL_INTERVALS);

  // TODO: replace with GET /api/thresholds or GET /api/cells/:id/thresholds
  const [thresholds, setThresholds] = useState<AllThresholds>(
    // Deep-copy so edits to one cell don't bleed into others
    JSON.parse(JSON.stringify(INITIAL_THRESHOLDS)) as AllThresholds,
  );

  const [selectedCell, setSelectedCell] = useState('1');
  const [isDirty,      setIsDirty]      = useState(false);

  const handleIntervalChange = (cellId: string, value: IntervalOption) => {
    // TODO: PATCH /api/cells/:id/settings { samplingIntervalSeconds: <30|60|300> }
    setIntervals((prev) => ({ ...prev, [cellId]: value }));
  };

  const handleThresholdChange = (param: ParamKey, pair: ThresholdPair) => {
    setThresholds((prev) => ({
      ...prev,
      [selectedCell]: { ...prev[selectedCell], [param]: pair },
    }));
    setIsDirty(true);
  };

  const handleSaveThresholds = () => {
    // TODO: validate that min < max and values are positive numbers
    // TODO: PUT /api/thresholds { cellId: selectedCell, values: thresholds[selectedCell] }
    setIsDirty(false);
    Alert.alert('Saved', `Thresholds for Cell ${selectedCell} updated.`);
  };

  const handleLogout = () => {
    // TODO: DELETE /api/auth/session → then clear token store → router.replace('/login')
    Alert.alert('Log out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: () => Alert.alert('Logged out', 'Session ended.'),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor="#0F1724" />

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
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Settings</Text>
            <Text style={styles.headerSub}>SPIRULINA BIOREACTOR MONITOR</Text>
          </View>

          {/* ── Section 1: Account ── */}
          <Text style={styles.sectionLabel}>Account</Text>
          <AccountCard user={MOCK_USER} onLogout={handleLogout} />

          {/* ── Section 2: Sampling intervals ── */}
          <Text style={styles.sectionLabel}>Sensor Sampling Interval</Text>
          <View style={styles.card}>
            {(['1', '2', '3', '4'] as const).map((id, idx) => (
              <React.Fragment key={id}>
                {/* TODO: PATCH /api/cells/:id/settings on change */}
                <IntervalRow
                  cellName={`Cell ${id}`}
                  value={intervals[id]}
                  onChange={(v) => handleIntervalChange(id, v)}
                />
                {idx < 3 && <View style={styles.rowDivider} />}
              </React.Fragment>
            ))}
          </View>

          {/* ── Section 3: Alert thresholds ── */}
          <Text style={styles.sectionLabel}>Alert Thresholds</Text>

          {/* Cell picker for threshold editing */}
          <View style={styles.cellSelector}>
            {(['1', '2', '3', '4'] as const).map((id) => (
              <TouchableOpacity
                key={id}
                style={[styles.cellTab, selectedCell === id && styles.cellTabActive]}
                onPress={() => { setSelectedCell(id); setIsDirty(false); }}
                activeOpacity={0.7}
              >
                <Text style={[styles.cellTabText, selectedCell === id && styles.cellTabTextActive]}>
                  Cell {id}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.card}>
            {/* Column header row */}
            <View style={styles.thresholdHeaderRow}>
              <Text style={[styles.thresholdHeaderText, { flex: 1 }]}>Parameter</Text>
              <Text style={[styles.thresholdHeaderText, { width: 80, textAlign: 'center' }]}>Min</Text>
              <Text style={[styles.thresholdHeaderText, { width: 80, textAlign: 'center' }]}>Max</Text>
            </View>

            {/* TODO: PUT /api/thresholds on save */}
            {PARAM_KEYS.map((param, idx) => (
              <React.Fragment key={param}>
                <ThresholdRow
                  param={param}
                  value={thresholds[selectedCell][param]}
                  onChange={(pair) => handleThresholdChange(param, pair)}
                />
                {idx < PARAM_KEYS.length - 1 && <View style={styles.rowDivider} />}
              </React.Fragment>
            ))}

            {/* Save button appears only after a change */}
            {isDirty && (
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveThresholds}
                activeOpacity={0.8}
              >
                <Text style={styles.saveBtnText}>Save — Cell {selectedCell}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* ── Section 4: Supervisor access ── */}
          <Text style={styles.sectionLabel}>Supervisor Access</Text>
          <SupervisorLinkCard />

          {/* App version footer */}
          <Text style={styles.versionText}>Spirulina Monitor · v1.0.0-dev</Text>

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
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 48 },

  // ── Header ──
  header:      { marginBottom: 28, paddingTop: 8 },
  headerTitle: { fontSize: 30, fontWeight: '700', color: C.text, letterSpacing: -0.5 },
  headerSub:   { fontSize: 11, fontWeight: '600', color: C.muted, letterSpacing: 1.5, marginTop: 3 },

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
    marginBottom: 24,
  },
  cardDivider: { height: 1, backgroundColor: C.border, marginVertical: 14 },
  rowDivider:  { height: 1, backgroundColor: C.border, marginVertical: 2 },

  // ── Sampling interval ──
  intervalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  intervalCellName: { fontSize: 14, fontWeight: '700', color: C.text, flex: 1 },
  intervalOptions:  { flexDirection: 'row', gap: 6 },
  intervalBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: C.border,
  },
  intervalBtnActive:     { backgroundColor: C.teal + '22', borderColor: C.teal },
  intervalBtnText:       { fontSize: 12, fontWeight: '600', color: C.muted },
  intervalBtnTextActive: { color: C.teal },

  // ── Cell tab selector ──
  cellSelector: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 10,
    overflow: 'hidden',
  },
  cellTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  cellTabActive:     { borderBottomColor: C.teal },
  cellTabText:       { fontSize: 13, fontWeight: '600', color: C.muted },
  cellTabTextActive: { color: C.teal },

  // ── Threshold table ──
  thresholdHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    marginBottom: 4,
  },
  thresholdHeaderText: {
    fontSize: 9,
    fontWeight: '700',
    color: C.muted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  thresholdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  thresholdLabelCol: { flex: 1 },
  thresholdParam:    { fontSize: 13, fontWeight: '600', color: C.text },
  thresholdUnit:     { fontSize: 10, color: C.muted, fontWeight: '500', marginTop: 1 },
  thresholdInputs:   { flexDirection: 'row', gap: 8 },
  thresholdField:    { width: 80, alignItems: 'center' },
  thresholdFieldLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: C.muted,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  thresholdInput: {
    width: 72,
    backgroundColor: '#0A1220',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 8,
    paddingVertical: 7,
    fontSize: 13,
    color: C.text,
    textAlign: 'center',
  },

  // ── Save button ──
  saveBtn: {
    marginTop: 16,
    backgroundColor: C.teal,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 14, fontWeight: '700', color: '#0A1220' },

  // ── Account card ──
  accountRow:   { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText:   { fontSize: 18, fontWeight: '700' },
  accountInfo:  { flex: 1 },
  accountName:  { fontSize: 15, fontWeight: '700', color: C.text },
  accountEmail: { fontSize: 12, color: C.muted, marginTop: 2 },
  roleBadge:    { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  roleBadgeText: { fontSize: 11, fontWeight: '700' },
  logoutBtn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EF4444',
    paddingVertical: 11,
    alignItems: 'center',
  },
  logoutBtnText: { fontSize: 14, fontWeight: '700', color: '#EF4444' },

  // ── Supervisor link card ──
  linkDesc: {
    fontSize: 13,
    color: C.dim,
    lineHeight: 19,
    marginBottom: 14,
  },
  linkBox: {
    backgroundColor: '#0A1220',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  linkText:   { fontSize: 12, color: C.teal, fontWeight: '500' },
  linkExpiry: { fontSize: 11, color: C.muted, marginBottom: 14 },
  linkActions: { flexDirection: 'row', gap: 10 },
  copyBtn: {
    flex: 2,
    backgroundColor: C.teal,
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
  },
  copyBtnText: { fontSize: 13, fontWeight: '700', color: '#0A1220' },
  regenBtn: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 11,
    alignItems: 'center',
  },
  regenBtnText: { fontSize: 13, fontWeight: '600', color: C.muted },

  // ── Footer ──
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: '#2A3A4A',
    marginTop: 8,
  },
});
