import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { adminApi } from '../../api/authApi';
import type { AuditLog } from '../../api/adminTypes';
import { useSession } from '../../auth/useSession';
import { useApiResource } from '../../hooks/useApiResource';
import { useFeedback } from '../../hooks/useFeedback';
import {
  errorMessage,
  formatDate,
  formatDay,
  normalizePage,
  prettyStatus,
  roleLabel,
} from '../../lib/commerce';
import { Pagination } from '../Pagination';
import { SelectField } from '../SelectField';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  TextField,
} from '../ui';
import { ScreenFrame } from '../ScreenFrame';
import { AuditValue } from './AdminCommon';
import { useAppTheme } from '../../ThemeProvider';

export function AdminUsers() {
  const { theme } = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { user: currentUser } = useSession();
  const [page, setPage] = useState(0);
  const loadUsers = useCallback(() => adminApi.listUsers(page, 20), [page]);
  const state = useApiResource(loadUsers);
  const usersPage = normalizePage(state.data);
  const [filter, setFilter] = useState('');
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const { error, setError } = useFeedback();

  const users = useMemo(() => {
    const query = filter.trim().toLowerCase();
    return query
      ? usersPage.items.filter((item) =>
          `${item.firstName} ${item.lastName} ${item.email}`
            .toLowerCase()
            .includes(query),
        )
      : usersPage.items;
  }, [usersPage.items, filter]);

  async function toggleUser(id: number, active: boolean) {
    setError('');
    if (active && confirmId !== id) {
      setConfirmId(id);
      return;
    }
    setConfirmId(null);
    setBusyId(id);
    try {
      await adminApi.setUserActive(id, !active);
      state.reload();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ScreenFrame
      title="Users"
      subtitle={`${usersPage.total} accounts. Status changes are written to the audit log.`}
      error={error}
    >
      <TextField
        label="Filter this page"
        placeholder="Name or email"
        value={filter}
        onChangeText={setFilter}
      />
      {state.error ? (
        <ErrorState message={state.error} onRetry={state.reload} />
      ) : null}
      {state.loading && !state.data ? (
        <LoadingState label="Loading users" />
      ) : null}
      {!state.loading && !state.error && users.length === 0 ? (
        <EmptyState
          title="No matching users"
          description="Try another search or move to another page."
        />
      ) : null}
      {users.map((item) => {
        const self = item.id === currentUser?.id;
        return (
          <Card key={item.id}>
            <View style={styles.row}>
              <Text style={styles.cardTitle}>
                {item.firstName} {item.lastName}
                {self ? ' (you)' : ''}
              </Text>
              <Badge
                label={item.active ? 'Active' : 'Deactivated'}
                tone={item.active ? 'success' : 'danger'}
              />
            </View>
            <Text style={styles.muted}>{item.email}</Text>
            <Text style={styles.muted}>{item.phone || 'No phone number'}</Text>
            <Text style={styles.muted}>
              {roleLabel(item.role)}, joined {formatDay(item.registerDate)}
            </Text>
            {!self ? (
              <View style={styles.actions}>
                <Button
                  title={
                    item.active && confirmId === item.id
                      ? 'Confirm deactivate'
                      : item.active
                        ? 'Deactivate'
                        : 'Activate'
                  }
                  variant={
                    !item.active
                      ? 'primary'
                      : confirmId === item.id
                        ? 'danger'
                        : 'secondary'
                  }
                  busy={busyId === item.id}
                  onPress={() => void toggleUser(item.id, item.active)}
                />
                {confirmId === item.id ? (
                  <Button
                    title="Cancel"
                    variant="ghost"
                    onPress={() => setConfirmId(null)}
                  />
                ) : null}
              </View>
            ) : null}
          </Card>
        );
      })}
      <Pagination
        scrollsToTop
        page={usersPage.page}
        totalPages={usersPage.totalPages}
        onChange={setPage}
      />
    </ScreenFrame>
  );
}

export function AdminFeedback() {
  const { theme } = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [page, setPage] = useState(0);
  const [satisfied, setSatisfied] = useState('');
  const loadFeedback = useCallback(
    () => adminApi.listFeedback(satisfied, page, 20),
    [satisfied, page],
  );
  const state = useApiResource(loadFeedback);
  const feedback = normalizePage(state.data);

  return (
    <ScreenFrame
      title="Customer feedback"
      subtitle={`${feedback.total} messages, newest first.`}
    >
      <SelectField
        label="Show"
        value={satisfied}
        onChange={(value) => {
          setSatisfied(value);
          setPage(0);
        }}
        options={[
          { value: '', label: 'All feedback' },
          { value: 'true', label: 'Satisfied' },
          { value: 'false', label: 'Not satisfied' },
        ]}
      />
      {state.error ? (
        <ErrorState message={state.error} onRetry={state.reload} />
      ) : null}
      {state.loading && !state.data ? (
        <LoadingState label="Loading feedback" />
      ) : null}
      {!state.loading && !state.error && !feedback.items.length ? (
        <EmptyState
          title="No feedback yet"
          description="Customer messages will appear here."
        />
      ) : null}
      {feedback.items.map((item) => (
        <Card key={item.id}>
          <Text style={styles.cardTitle}>{item.customerName}</Text>
          <Text style={styles.muted}>{item.customerEmail}</Text>
          <Text style={styles.muted}>{formatDate(item.createdAt)}</Text>
          {item.satisfied !== null ? (
            <Badge
              label={item.satisfied ? 'Satisfied' : 'Not satisfied'}
              tone={item.satisfied ? 'success' : 'danger'}
            />
          ) : null}
          <Text style={styles.body}>{item.text}</Text>
        </Card>
      ))}
      <Pagination
        scrollsToTop
        page={feedback.page}
        totalPages={feedback.totalPages}
        onChange={setPage}
      />
    </ScreenFrame>
  );
}

const AUDIT_ACTIONS = ['USER_ACTIVATED', 'USER_DEACTIVATED'];

export function AdminAuditLog() {
  const { theme } = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [page, setPage] = useState(0);
  const [action, setAction] = useState('');
  const [entityId, setEntityId] = useState('');
  const [adminId, setAdminId] = useState('');
  const loadLogs = useCallback(
    () =>
      adminApi.listAuditLogs(page, 20, {
        action,
        entityType: entityId ? 'USER' : '',
        entityId,
        adminId,
      }),
    [page, action, entityId, adminId],
  );
  const state = useApiResource(loadLogs);
  const logs = normalizePage(state.data);

  return (
    <ScreenFrame
      title="Audit log"
      subtitle="Permanent record of admin actions. Entries cannot be edited or deleted."
    >
      <SelectField
        label="Action"
        value={action}
        onChange={(value) => {
          setAction(value);
          setPage(0);
        }}
        options={[
          { value: '', label: 'All actions' },
          ...AUDIT_ACTIONS.map((value) => ({
            value,
            label: prettyStatus(value),
          })),
        ]}
      />
      <TextField
        label="User ID"
        value={entityId}
        onChangeText={(value) => {
          setEntityId(value.replace(/\D/g, ''));
          setPage(0);
        }}
        keyboardType="number-pad"
        placeholder="Optional"
      />
      <TextField
        label="Admin ID"
        value={adminId}
        onChangeText={(value) => {
          setAdminId(value.replace(/\D/g, ''));
          setPage(0);
        }}
        keyboardType="number-pad"
        placeholder="Optional"
      />
      {state.error ? (
        <ErrorState message={state.error} onRetry={state.reload} />
      ) : null}
      {state.loading && !state.data ? (
        <LoadingState label="Loading the audit log" />
      ) : null}
      {!state.loading && !state.error && !logs.items.length ? (
        <EmptyState
          title="No actions recorded"
          description="Matching audit entries will appear here."
        />
      ) : null}
      {logs.items.map((item: AuditLog) => (
        <Card key={item.id}>
          <Text style={styles.cardTitle}>{prettyStatus(item.action)}</Text>
          <Text style={styles.muted}>{formatDate(item.createdAt)}</Text>
          <Text style={styles.muted}>
            {item.adminName ?? 'System'}
            {item.adminEmail ? ` · ${item.adminEmail}` : ''}
          </Text>
          <Text style={styles.muted}>
            {prettyStatus(item.entityType)} #{item.entityId}
          </Text>
          <AuditValue oldValues={item.oldValues} newValues={item.newValues} />
          <Text style={styles.muted}>IP: {item.ipAddress ?? '—'}</Text>
        </Card>
      ))}
      <Pagination
        scrollsToTop
        page={logs.page}
        totalPages={logs.totalPages}
        onChange={setPage}
      />
    </ScreenFrame>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>['theme']) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    cardTitle: {
      color: theme.colors.ink,
      fontSize: 15,
      fontWeight: '700',
    },
    muted: {
      color: theme.colors.muted,
      fontSize: 13,
      lineHeight: 19,
    },
    body: {
      color: theme.colors.text,
      fontSize: 15,
      lineHeight: 22,
    },
  });
}
