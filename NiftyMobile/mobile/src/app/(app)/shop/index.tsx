import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  SlideInLeft,
  SlideInRight,
} from 'react-native-reanimated';
import { useSession } from '../../../auth/useSession';
import type { Category, Product, Promotion, WishlistItem } from '../../../api/commerceTypes';
import { catalogApi } from '../../../api/catalogApi';
import { wishlistApi } from '../../../api/customerCommerceApi';
import { useScreenTitle } from '../../../components/AppShell';
import { Pagination } from '../../../components/Pagination';
import { ProductCard } from '../../../components/ProductCard';
import { SelectField } from '../../../components/SelectField';
import {
  Alert,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionTitle,
  TextField,
} from '../../../components/ui';
import { useApiResource } from '../../../hooks/useApiResource';
import { formatMoney, normalizePage } from '../../../lib/commerce';
import WheelPager, { type WheelPage } from '../../../components/wheel/WheelPager';
import { useAppTheme } from '../../../ThemeProvider';

const TYPES = [
  { value: '', label: 'All product types' },
  { value: 'CLOTHING', label: 'Clothing' },
  { value: 'ACCESSORY', label: 'Accessories' },
  { value: 'SKINCARE', label: 'Skincare' },
];

const EASE = Easing.out(Easing.cubic);
const ENTER_NEXT = SlideInRight.duration(320)
  .easing(EASE)
  .reduceMotion(ReduceMotion.System);
const ENTER_PREVIOUS = SlideInLeft.duration(320)
  .easing(EASE)
  .reduceMotion(ReduceMotion.System);

function orderedCategories(categories: Category[]) {
  const children = new Map<number | null, Category[]>();
  for (const category of categories) {
    const parentId = category.parentCategoryId ?? null;
    children.set(parentId, [...(children.get(parentId) ?? []), category]);
  }

  const ordered: (Category & { depth: number })[] = [];
  function visit(parentId: number | null, depth: number) {
    for (const category of children.get(parentId) ?? []) {
      ordered.push({ ...category, depth });
      visit(category.id, depth + 1);
    }
  }
  visit(null, 0);
  return ordered;
}

function featuredPages(promotions: Promotion[]): WheelPage[] {
  return promotions.slice(0, 3).map((promotion, index) => {
    const selectedProducts =
      Boolean(promotion.productIds?.length) ||
      Boolean(promotion.categoryIds?.length);
    const amount =
      promotion.discountType === 'PERCENTAGE'
        ? `${Number(promotion.discountValue)}%`
        : formatMoney(promotion.discountValue);

    return {
      id: String(promotion.id),
      discountLabel: `${amount} off`,
      title: promotion.name,
      description:
        promotion.description ||
        (selectedProducts
          ? 'On selected products.'
          : 'On everything in the store.'),
      scope: selectedProducts ? 'Selected products' : 'Whole store',
      tone: index % 2 === 0 ? 'leaf' : 'sky',
    };
  });
}

export default function ShopScreen() {
  const { theme } = useAppTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { user } = useSession();
  const isCustomer = user?.role === 'ROLE_CUSTOMER';
  const [categoryId, setCategoryId] = useState('');
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  // Undefined until Next or Previous is pressed, so filters don't slide.
  const [entering, setEntering] = useState<typeof ENTER_NEXT | typeof ENTER_PREVIOUS>();
  const [wishlistBusyId, setWishlistBusyId] = useState<number | null>(null);
  const [wishlistError, setWishlistError] = useState('');
  const [wishlistOverrides, setWishlistOverrides] = useState<
    Record<string, boolean>
  >({});

  const loadProducts = useCallback(
    () => catalogApi.products({ categoryId, type, page, size: 12 }),
    [categoryId, type, page],
  );
  const loadCategories = useCallback(() => catalogApi.categories(), []);
  const loadPromotions = useCallback(() => catalogApi.promotions(), []);
  const loadWishlist = useCallback(
    () =>
      isCustomer
        ? wishlistApi.list()
        : Promise.resolve([] as WishlistItem[]),
    [isCustomer],
  );

  const productsState = useApiResource(loadProducts);
  const categoriesState = useApiResource(loadCategories);
  const promotionsState = useApiResource(loadPromotions);
  const wishlistState = useApiResource(loadWishlist);

  const productPage = normalizePage(productsState.data);
  const categories = useMemo(
    () => categoriesState.data ?? [],
    [categoriesState.data],
  );
  const categoryList = useMemo(() => orderedCategories(categories), [categories]);
  const promotionList = normalizePage(promotionsState.data).items;
  const offers = useMemo(() => featuredPages(promotionList), [promotionList]);
  const wishlistedIds = useMemo(
    () =>
      new Set(
        (wishlistState.data ?? []).map((item) => String(item.productId)),
      ),
    [wishlistState.data],
  );

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? productPage.items.filter((product) =>
          `${product.name} ${product.description ?? ''} ${product.categoryName ?? ''}`
            .toLowerCase()
            .includes(query),
        )
      : productPage.items;
  }, [productPage.items, search]);

  useScreenTitle('Everyday clothes, accessories and skincare');

  async function toggleWishlist(product: Product) {
    const key = String(product.id);
    const saved = wishlistOverrides[key] ?? wishlistedIds.has(key);
    setWishlistBusyId(product.id);
    setWishlistError('');
    try {
      if (saved) {
        await wishlistApi.remove(product.id);
      } else {
        await wishlistApi.add(product.id);
      }
      setWishlistOverrides((previous) => ({ ...previous, [key]: !saved }));
    } catch (error) {
      setWishlistError(
        error instanceof Error ? error.message : 'Unable to update your wishlist.',
      );
    } finally {
      setWishlistBusyId(null);
    }
  }

  function updateCategory(value: string) {
    setCategoryId(value);
    setPage(0);
    setEntering(undefined);
  }

  function updateType(value: string) {
    setType(value);
    setPage(0);
    setEntering(undefined);
  }

  function changePage(nextPage: number) {
    setEntering(nextPage > productPage.page ? ENTER_NEXT : ENTER_PREVIOUS);
    setPage(nextPage);
  }

  return (
    <>
      {promotionsState.error ? (
        <ErrorState
          message={`Offers could not be loaded: ${promotionsState.error}`}
          onRetry={promotionsState.reload}
        />
      ) : offers.length > 0 ? (
        <View style={styles.section}>
          <SectionTitle title="Current offers" />
          <View style={styles.pager}>
            <WheelPager
              key={offers.map((offer) => offer.id).join('|')}
              pages={offers}
              accessibilityLabel="Current offers"
            />
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionTitle
          title="All products"
          subtitle={
            productsState.data
              ? `${productPage.total} ${productPage.total === 1 ? 'product' : 'products'}`
              : undefined
          }
        />

        <SelectField
          label="Category"
          value={categoryId}
          onChange={updateCategory}
          options={[
            { label: 'All categories', value: '' },
            ...categoryList.map((category) => ({
              label: `${'— '.repeat(category.depth)}${category.name}`,
              value: String(category.id),
            })),
          ]}
        />
        <SelectField
          label="Product type"
          value={type}
          onChange={updateType}
          options={TYPES}
        />
        <TextField
          label="Search this page"
          placeholder="Product or category"
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />

        {categoriesState.error ? (
          <Alert tone="error">
            Categories could not be loaded: {categoriesState.error}
          </Alert>
        ) : null}
        {wishlistState.error && isCustomer ? (
          <ErrorState
            message={`Wishlist status could not be loaded: ${wishlistState.error}`}
            onRetry={wishlistState.reload}
          />
        ) : null}
        {wishlistError ? <Alert tone="error">{wishlistError}</Alert> : null}
        {productsState.error ? (
          <ErrorState
            message={productsState.error}
            onRetry={productsState.reload}
          />
        ) : null}
        {productsState.loading && !productsState.data ? (
          <LoadingState label="Loading products" />
        ) : null}
        {!productsState.loading &&
        !productsState.error &&
        visibleProducts.length === 0 ? (
          <EmptyState
            title={search ? 'No matching products' : 'No products here'}
            description={
              search
                ? 'Try another search.'
                : 'Try a different category or product type.'
            }
          />
        ) : null}

        <Animated.View
          // A new key per loaded page, so the incoming products slide in.
          key={productPage.page}
          entering={entering}
          accessibilityState={{ busy: productsState.loading }}
          style={[styles.productGrid, productsState.loading && styles.refreshing]}
        >
          {visibleProducts.map((product) => {
            const key = String(product.id);
            return (
              <View key={product.id} style={styles.productCell}>
                <ProductCard
                  product={product}
                  isCustomer={Boolean(isCustomer)}
                  wishlisted={
                    wishlistOverrides[key] ?? wishlistedIds.has(key)
                  }
                  wishlistBusy={
                    wishlistBusyId === product.id ||
                    (wishlistState.loading && !wishlistState.data) ||
                    Boolean(wishlistState.error)
                  }
                  onToggleWishlist={(item) => void toggleWishlist(item)}
                />
              </View>
            );
          })}
        </Animated.View>
        <Pagination
          page={productPage.page}
          totalPages={productPage.totalPages}
          onChange={changePage}
        />
      </View>
    </>
  );
}

function makeStyles(theme: ReturnType<typeof useAppTheme>['theme']) {
  return StyleSheet.create({
  section: {
    gap: 14,
  },
  pager: {
    height: 245,
    overflow: 'hidden',
    borderRadius: theme.radius.card,
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  refreshing: {
    opacity: 0.5,
  },
  productCell: {
    flexBasis: '48%',
    flexGrow: 1,
    minWidth: 145,
  },
  });
}