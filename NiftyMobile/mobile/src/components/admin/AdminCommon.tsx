import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../ThemeProvider';

export function AdminMetric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
      {note ? <Text style={styles.metricNote}>{note}</Text> : null}
    </View>
  );
}

export function AuditValue({
  oldValues,
  newValues,
}: {
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
}) {
  const styles = useStyles();
  const keys = new Set([
    ...Object.keys(oldValues ?? {}),
    ...Object.keys(newValues ?? {}),
  ]);
  if (!keys.size) {
    return <Text style={styles.muted}>No field changes recorded.</Text>;
  }
  return (
    <View style={styles.auditValues}>
      {[...keys].map((key) => (
        <Text key={key} style={styles.muted}>
          {key}: {String(oldValues?.[key] ?? '—')} →{' '}
          {String(newValues?.[key] ?? '—')}
        </Text>
      ))}
    </View>
  );
}

function useStyles() {
  const { theme } = useAppTheme();
  return useMemo(() => createStyles(theme), [theme]);
}

function createStyles(theme: ReturnType<typeof useAppTheme>['theme']) {
  return StyleSheet.create({
    metric: {
      flex: 1,
      padding: 16,
      gap: 5,
      borderWidth: 1,
      borderColor: theme.colors.line,
      borderRadius: theme.radius.card,
      backgroundColor: theme.colors.surface,
    },
    metricLabel: {
      color: theme.colors.muted,
      fontSize: 13,
      fontWeight: '600',
    },
    metricValue: {
      color: theme.colors.ink,
      fontSize: 20,
      fontWeight: '800',
    },
    metricNote: {
      color: theme.colors.muted,
      fontSize: 12,
      lineHeight: 18,
    },
    muted: {
      color: theme.colors.muted,
      fontSize: 13,
      lineHeight: 19,
    },
    auditValues: {
      gap: 4,
    },
  });
}