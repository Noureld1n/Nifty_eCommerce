import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { adminCatalogApi, adminPromotionApi } from '../../api/adminCommerceApi';
import type { AdminPromotion, PromotionPayload } from '../../api/adminTypes';
import { useApiResource } from '../../hooks/useApiResource';
import { useFeedback } from '../../hooks/useFeedback';
import {
  dateTimeInput,
  errorMessage,
  formatDate,
  formatMoney,
  normalizePage,
  parseDateTime,
} from '../../lib/commerce';
import { Pagination } from '../Pagination';
import { SelectField } from '../SelectField';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionTitle,
  TextField,
} from '../ui';
import { ScreenFrame } from '../ScreenFrame';
import { useAppTheme } from '../../ThemeProvider';

type PromotionForm = {
  name: string;
  description: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: string;
  startDate: string;
  endDate: string;
  categoryIds: string;
  productIds: string;
};

const EMPTY: PromotionForm = {
  name: '',
  description: '',
  discountType: 'PERCENTAGE',
  discountValue: '',
  startDate: '',
  endDate: '',
  categoryIds: '',
  productIds: '',
};

function parseIds(value: string) {
  const entries = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (entries.some((item) => !/^\d+$/.test(item) || Number(item) < 1)) {
    throw new Error('Target IDs must be positive numbers separated by commas.');
  }
  return [...new Set(entries.map(Number))];
}

function promotionTargets(
  promotion: AdminPromotion,
  categories: { id: number; name: string }[],
) {
  const categoryNames = (promotion.categoryIds ?? []).map(
    (id) => categories.find((category) => category.id === id)?.name ?? `#${id}`,
  );
  const products = (promotion.productIds ?? []).map((id) => `#${id}`);
  const targets = [
    categoryNames.length ? `Categories: ${categoryNames.join(', ')}` : '',
    products.length ? `Products: ${products.join(', ')}` : '',
  ].filter(Boolean);
  return targets.join('. ') || 'Applies to the whole store';
}

export function AdminPromotions() {
  const { theme } = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [page, setPage] = useState(0);
  const loadPromotions = useCallback(
    () => adminPromotionApi.list(page, 12),
    [page],
  );
  const loadCategories = useCallback(() => adminCatalogApi.categories(), []);
  const state = useApiResource(loadPromotions);
  const categoriesState = useApiResource(loadCategories);
  const promotions = normalizePage(state.data);
  const [form, setForm] = useState<PromotionForm>(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const { error, notice, setError, setNotice, scrollToTop } = useFeedback();

  function updateForm<K extends keyof PromotionForm>(
    key: K,
    value: PromotionForm[K],
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function edit(promotion: AdminPromotion) {
    setEditingId(promotion.id);
    setForm({
      name: promotion.name,
      description: promotion.description ?? '',
      discountType:
        promotion.discountType === 'PERCENTAGE' ? 'PERCENTAGE' : 'FIXED_AMOUNT',
      discountValue: String(promotion.discountValue),
      startDate: dateTimeInput(promotion.startDate),
      endDate: dateTimeInput(promotion.endDate),
      categoryIds: (promotion.categoryIds ?? []).join(', '),
      productIds: (promotion.productIds ?? []).join(', '),
    });
    setError('');
    setNotice('');
    scrollToTop();
  }

  function reset() {
    setEditingId(null);
    setForm(EMPTY);
  }

  async function save() {
    setError('');
    setNotice('');
    const discountValue = Number(form.discountValue);
    const startDate = parseDateTime(form.startDate);
    const endDate = parseDateTime(form.endDate);
    if (!form.name.trim()) {
      setError('Promotion name is required.');
      return;
    }
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      setError('Enter a discount greater than zero.');
      return;
    }
    if (form.discountType === 'PERCENTAGE' && discountValue > 100) {
      setError('Percentage discounts cannot exceed 100%.');
      return;
    }
    if (!startDate || !endDate) {
      setError('Enter both dates like 2026-11-15 10:30.');
      return;
    }
    if (endDate <= startDate) {
      setError('The end must be after the start.');
      return;
    }
    setBusy(true);
    try {
      const payload: PromotionPayload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        discountType: form.discountType,
        discountValue,
        startDate,
        endDate,
        categoryIds: parseIds(form.categoryIds),
        productIds: parseIds(form.productIds),
      };
      if (editingId !== null) {
        await adminPromotionApi.update(editingId, payload);
      } else {
        await adminPromotionApi.create(payload);
      }
      const message =
        editingId !== null ? 'Promotion updated.' : 'Promotion created.';
      reset();
      state.reload();
      setNotice(message);
      scrollToTop();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function toggle(promotion: AdminPromotion) {
    setBusyId(promotion.id);
    setError('');
    setNotice('');
    try {
      await adminPromotionApi.setActive(promotion.id, !promotion.active);
      state.reload();
      setNotice(`Promotion ${promotion.active ? 'deactivated' : 'activated'}.`);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ScreenFrame
      title="Promotions"
      subtitle="Create and manage discounts for products and categories."
      error={error}
      notice={notice}
    >
      {categoriesState.error ? (
        <Alert tone="error">
          Categories could not be loaded: {categoriesState.error}
        </Alert>
      ) : null}
      <Card>
        <SectionTitle
          title={editingId !== null ? 'Edit promotion' : 'Create promotion'}
          subtitle="No targets means a store-wide discount. Enter category and product IDs separated by commas."
        />
        <TextField
          label="Promotion name"
          value={form.name}
          onChangeText={(value) => updateForm('name', value)}
          maxLength={150}
        />
        <TextField
          label="Description"
          value={form.description}
          onChangeText={(value) => updateForm('description', value)}
          multiline
        />
        <SelectField
          label="Discount type"
          value={form.discountType}
          onChange={(value) =>
            updateForm(
              'discountType',
              value === 'PERCENTAGE' ? 'PERCENTAGE' : 'FIXED_AMOUNT',
            )
          }
          options={[
            { value: 'PERCENTAGE', label: 'Percentage' },
            { value: 'FIXED_AMOUNT', label: 'Fixed amount (EGP)' },
          ]}
        />
        <TextField
          label={
            form.discountType === 'PERCENTAGE'
              ? 'Percent off'
              : 'Amount off (EGP)'
          }
          value={form.discountValue}
          onChangeText={(value) => updateForm('discountValue', value)}
          keyboardType="decimal-pad"
        />
        <TextField
          label="Starts (local time)"
          value={form.startDate}
          onChangeText={(value) => updateForm('startDate', value)}
          placeholder="YYYY-MM-DD HH:mm"
          hint="Example: 2026-11-15 10:30"
          autoCapitalize="none"
        />
        <TextField
          label="Ends (local time)"
          value={form.endDate}
          onChangeText={(value) => updateForm('endDate', value)}
          placeholder="YYYY-MM-DD HH:mm"
          hint="Example: 2026-11-20 23:59"
          autoCapitalize="none"
        />
        <TextField
          label="Category IDs"
          value={form.categoryIds}
          onChangeText={(value) => updateForm('categoryIds', value)}
          hint={
            categoriesState.data?.length
              ? categoriesState.data
                  .map((category) => `${category.name} (${category.id})`)
                  .join(', ')
              : 'Comma-separated IDs; optional.'
          }
          keyboardType="numbers-and-punctuation"
        />
        <TextField
          label="Product IDs"
          value={form.productIds}
          onChangeText={(value) => updateForm('productIds', value)}
          hint="Comma-separated IDs; optional."
          keyboardType="numbers-and-punctuation"
        />
        <Button
          title={editingId !== null ? 'Save promotion' : 'Create promotion'}
          busy={busy}
          onPress={() => void save()}
        />
        {editingId !== null ? (
          <Button title="Cancel edit" variant="ghost" onPress={reset} />
        ) : null}
      </Card>
      {state.error ? (
        <ErrorState message={state.error} onRetry={state.reload} />
      ) : null}
      <SectionTitle title={`All promotions (${promotions.total})`} />
      {state.loading && !state.data ? (
        <LoadingState label="Loading promotions" />
      ) : null}
      {!state.loading && !state.error && !promotions.items.length ? (
        <EmptyState
          title="No promotions"
          description="Create a promotion above to make an offer available."
        />
      ) : null}
      {promotions.items.map((promotion) => (
        <Card key={promotion.id}>
          <View style={styles.row}>
            <Text style={styles.name}>{promotion.name}</Text>
            <Badge
              label={
                promotion.currentlyEffective
                  ? 'Running now'
                  : promotion.active
                    ? 'Scheduled or ended'
                    : 'Inactive'
              }
              tone={promotion.currentlyEffective ? 'success' : 'neutral'}
            />
          </View>
          <Text style={styles.detail}>
            {promotion.discountType === 'PERCENTAGE'
              ? `${promotion.discountValue}% off`
              : `${formatMoney(promotion.discountValue)} off`}
          </Text>
          <Text style={styles.detail}>
            {formatDate(promotion.startDate)} – {formatDate(promotion.endDate)}
          </Text>
          <Text style={styles.detail}>
            {promotionTargets(promotion, categoriesState.data ?? [])}
          </Text>
          {promotion.description ? (
            <Text style={styles.detail}>{promotion.description}</Text>
          ) : null}
          <View style={styles.actions}>
            <Button
              title="Edit"
              variant="secondary"
              onPress={() => edit(promotion)}
            />
            <Button
              title={promotion.active ? 'Deactivate' : 'Activate'}
              variant={promotion.active ? 'ghost' : 'secondary'}
              busy={busyId === promotion.id}
              onPress={() => void toggle(promotion)}
            />
          </View>
        </Card>
      ))}
      <Pagination
        page={promotions.page}
        totalPages={promotions.totalPages}
        onChange={setPage}
      />
    </ScreenFrame>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>['theme']) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 10,
    },
    name: {
      flex: 1,
      color: theme.colors.ink,
      fontSize: 16,
      fontWeight: '700',
    },
    detail: {
      color: theme.colors.muted,
      fontSize: 13,
      lineHeight: 19,
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
  });
}
