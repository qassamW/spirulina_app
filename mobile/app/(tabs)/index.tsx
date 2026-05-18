import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

// ─── Types ────────────────────────────────────────────────────────────────────

type HealthStatus = 'Healthy' | 'Stressed' | 'Contaminated';

interface Cell {
  id: string;
  name: string;
  status: HealthStatus;
  ph: number;
  temp: number;
}

interface StatItem {
  label: string;
  value: string;
}

interface FeedItem {
  id: string;
  time: string;
  message: string;
  dotColor: string;
}

// ─── Static data ──────────────────────────────────────────────────────────────

const CELLS: Cell[] = [
  { id: '1', name: 'Cell 1', status: 'Healthy',      ph: 9.8,  temp: 32.1 },
  { id: '2', name: 'Cell 2', status: 'Healthy',      ph: 9.6,  temp: 31.8 },
  { id: '3', name: 'Cell 3', status: 'Stressed',     ph: 8.7,  temp: 34.9 },
  { id: '4', name: 'Cell 4', status: 'Contaminated', ph: 10.8, temp: 33.2 },
];

const SUMMARY_STATS: StatItem[] = [
  { label: 'Active Cells',    value: '4'        },
  { label: 'Active Alerts',   value: '2'        },
  { label: 'Next OD Reading', value: 'in 3h'    },
  { label: 'Next Dry Weight', value: 'tomorrow' },
];

const ACTIVITY: FeedItem[] = [
  { id: '1', time: '12 min ago', dotColor: '#EF4444', message: 'Alert triggered — Cell 3 pH below threshold' },
  { id: '2', time: '41 min ago', dotColor: '#00D4AA', message: 'OD reading logged — Cell 1 (0.82)'           },
  { id: '3', time: '1h ago',     dotColor: '#6366F1', message: 'Image updated — Cell 2'                      },
  { id: '4', time: '2h ago',     dotColor: '#8B5CF6', message: 'ML prediction refreshed — all cells'         },
  { id: '5', time: '3h ago',     dotColor: '#00D4AA', message: 'Harvest logged — Cell 4 (2.1 L)'             },
  { id: '6', time: '5h ago',     dotColor: '#F59E0B', message: 'Alert resolved — Cell 2 temperature warning' },
];

// ─── Color maps ───────────────────────────────────────────────────────────────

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

// const STATUS_BG: Record<HealthStatus, string> = {
//   Healthy:      '#D1FAE5', // soft green
//   Stressed:     '#FEF3C7', // soft amber
//   Contaminated: '#FEE2E2', // soft red
// };

// ─── CellCard ─────────────────────────────────────────────────────────────────

function CellCard({ cell }: { cell: Cell }) {
  const accent = STATUS_COLOR[cell.status];
  const badgeBg = STATUS_BG[cell.status];

  return (
    <View style={styles.cellCard}>
      <View style={styles.cellCardHeader}>
        <Text style={styles.cellName}>{cell.name}</Text>
        {/* Fake microscope thumbnail */}
        <View style={[styles.thumbnail, { borderColor: accent + '60' }]}>
          <View style={[styles.thumbnailCore, { backgroundColor: accent }]} />
        </View>
      </View>

      <View style={[styles.badge, { backgroundColor: badgeBg }]}>
        <View style={[styles.badgeDot, { backgroundColor: accent }]} />
        <Text style={[styles.badgeText, { color: accent }]}>{cell.status}</Text>
      </View>

      <View style={styles.metrics}>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>pH</Text>
          <Text style={styles.metricValue}>{cell.ph.toFixed(1)}</Text>
        </View>
        <View style={[styles.metricRow, { marginTop: 5 }]}>
          <Text style={styles.metricLabel}>Temp</Text>
          <Text style={styles.metricValue}>{cell.temp.toFixed(1)} °C</Text>
        </View>
      </View>
    </View>
  );
}

// ─── StatTile ─────────────────────────────────────────────────────────────────

function StatTile({ stat }: { stat: StatItem }) {
  return (
    <View style={styles.statTile}>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {stat.value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={2}>
        {stat.label}
      </Text>
    </View>
  );
}

// ─── ActivityRow ──────────────────────────────────────────────────────────────

function ActivityRow({ item, isLast }: { item: FeedItem; isLast: boolean }) {
  return (
    <View style={[styles.activityRow, isLast && styles.activityRowLast]}>
      {/* Dot + connecting line */}
      <View style={styles.dotCol}>
        <View style={[styles.activityDot, { backgroundColor: item.dotColor }]} />
        {!isLast && <View style={styles.connector} />}
      </View>

      <View style={styles.activityBody}>
        <Text style={styles.activityTime}>{item.time}</Text>
        <Text style={styles.activityMessage}>{item.message}</Text>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function OverviewScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor="#0F1724" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Overview</Text>
          <Text style={styles.headerSub}>SPIRULINA BIOREACTOR MONITOR</Text>
        </View>

        {/* Section A — Cell grid */}
        <Text style={styles.sectionLabel}>Bioreactor Cells</Text>
        <View style={styles.cellGrid}>
          <View style={styles.cellRow}>
            <CellCard cell={CELLS[0]} />
            <CellCard cell={CELLS[1]} />
          </View>
          <View style={styles.cellRow}>
            <CellCard cell={CELLS[2]} />
            <CellCard cell={CELLS[3]} />
          </View>
        </View>

        {/* Section B — Summary strip */}
        <Text style={styles.sectionLabel}>System Status</Text>
        <View style={styles.summaryStrip}>
          {SUMMARY_STATS.map((s) => (
            <StatTile key={s.label} stat={s} />
          ))}
        </View>

        {/* Section C — Activity feed */}
        <Text style={styles.sectionLabel}>Recent Activity</Text>
        <View style={styles.activityCard}>
          {ACTIVITY.map((item, index) => (
            <ActivityRow
              key={item.id}
              item={item}
              isLast={index === ACTIVITY.length - 1}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const C = {
  bg:     '#0F1724',
  card:   '#152030',
  border: '#1E2D3D',
  text:   '#E2EAF0',
  muted:  '#4A5D6E',
  dim:    '#8EA3B3',
  teal:   '#00D4AA',
};

// const C = {
//   bg:     '#F8FAFC', // light background
//   card:   '#FFFFFF', // white cards
//   border: '#D9E2EC', // soft border
//   text:   '#0F1724', // dark text
//   muted:  '#64748B', // muted gray-blue
//   dim:    '#94A3B8', // lighter secondary text
//   teal:   '#00B894', // accent teal
// };

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },

  // ── Header ──
  header: {
    marginBottom: 28,
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: '700',
    color: C.text,
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '600',
    color: C.muted,
    letterSpacing: 1.5,
    marginTop: 4,
  },

  // ── Section label ──
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: C.muted,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 10,
  },

  // ── Cell grid ──
  cellGrid: {
    gap: 10,
    marginBottom: 28,
  },
  cellRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cellCard: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
  },
  cellCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cellName: {
    fontSize: 14,
    fontWeight: '700',
    color: C.text,
  },
  thumbnail: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    backgroundColor: '#0A1220',
    // backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnailCore: {
    width: 10,
    height: 10,
    borderRadius: 5,
    opacity: 0.9,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 20,
    marginBottom: 11,
    gap: 4,
  },
  badgeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  metrics: {
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 10,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    color: C.muted,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 13,
    color: C.dim,
    fontWeight: '600',
  },

  // ── Summary strip ──
  summaryStrip: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 28,
  },
  statTile: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: C.teal,
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: C.muted,
    textAlign: 'center',
    lineHeight: 13,
    letterSpacing: 0.1,
  },

  // ── Activity feed ──
  activityCard: {
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 4,
  },
  activityRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    gap: 14,
  },
  activityRowLast: {
    borderBottomWidth: 0,
  },
  dotCol: {
    alignItems: 'center',
    width: 10,
    paddingTop: 3,
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  connector: {
    flex: 1,
    width: 1,
    backgroundColor: C.border,
    marginTop: 5,
    marginBottom: -12,
  },
  activityBody: {
    flex: 1,
  },
  activityTime: {
    fontSize: 10,
    fontWeight: '600',
    color: C.muted,
    letterSpacing: 0.3,
    marginBottom: 3,
  },
  activityMessage: {
    fontSize: 13,
    color: C.dim,
    lineHeight: 18,
  },
});
