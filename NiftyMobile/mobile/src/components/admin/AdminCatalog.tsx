import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { adminCatalogApi } from '../../api/adminCommerceApi';
import type {
  AdminCategory,
  AdminProduct,
  AdminVariant,
  CategoryPayload,
  ProductCreatePayload,
  ProductImagePayload,
  ProductPayload,
  ProductVariantPayload,
} from '../../api/adminTypes';
import { useApiResource } from '../../hooks/useApiResource';
import { useFeedback } from '../../hooks/useFeedback';
import {
  errorMessage,
  formatMoney,
  normalizePage,
  prettyStatus,
  variantLabel,
} from '../../lib/commerce';
import { Pagination } from '../Pagination';
import { ProductImage } from '../ProductImage';
import { SelectField } from '../SelectField';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionTitle,
  TextField,
  TextLink,
} from '../ui';
import { ScreenFrame } from '../ScreenFrame';
import { useAppTheme } from '../../ThemeProvider';

const PRODUCT_TYPES = ['CLOTHING', 'ACCESSORY', 'SKINCARE'] as const;
type ProductType = (typeof PRODUCT_TYPES)[number];

function isProductType(value: string): value is ProductType {
  return value === 'CLOTHING' || value === 'ACCESSORY' || value === 'SKINCARE';
}

// One job per screen: the lists, or the thing being edited.
type Panel = 'products' | 'categories' | 'product' | 'variants';

type CategoryForm = {
  name: string;
  parentCategoryId: string;
};

type ProductForm = {
  type: ProductType;
  categoryId: string;
  name: string;
  basePrice: string;
  description: string;
  details: string;
  clothingType: string;
  accessoryType: string;
  skincareType: string;
  material: string;
  skinType: string;
  size: string;
  color: string;
  volumeMl: string;
  sizeLabel: string;
  formulation: string;
  priceAdjustment: string;
  additionalDescription: string;
};

type VariantForm = {
  variantItemId: number | null;
  size: string;
  color: string;
  material: string;
  volumeMl: string;
  sizeLabel: string;
  formulation: string;
  priceAdjustment: string;
  additionalDescription: string;
  makeDefault: boolean;
};

type ImageForm = {
  imageUrl: string;
  altText: string;
  displayOrder: string;
  main: boolean;
};

const EMPTY_CATEGORY: CategoryForm = { name: '', parentCategoryId: '' };
const EMPTY_PRODUCT: ProductForm = {
  type: 'CLOTHING',
  categoryId: '',
  name: '',
  basePrice: '',
  description: '',
  details: '',
  clothingType: '',
  accessoryType: '',
  skincareType: '',
  material: '',
  skinType: '',
  size: '',
  color: '',
  volumeMl: '',
  sizeLabel: '',
  formulation: '',
  priceAdjustment: '0',
  additionalDescription: '',
};
const EMPTY_VARIANT: VariantForm = {
  variantItemId: null,
  size: '',
  color: '',
  material: '',
  volumeMl: '',
  sizeLabel: '',
  formulation: '',
  priceAdjustment: '0',
  additionalDescription: '',
  makeDefault: false,
};
const EMPTY_IMAGE: ImageForm = {
  imageUrl: '',
  altText: '',
  displayOrder: '0',
  main: false,
};

function variantPayload(
  form: VariantForm,
  makeDefault = form.makeDefault,
): ProductVariantPayload {
  return {
    size: form.size.trim() || null,
    color: form.color.trim() || null,
    material: form.material.trim() || null,
    volumeMl: form.volumeMl ? Number(form.volumeMl) : null,
    sizeLabel: form.sizeLabel.trim() || null,
    formulation: form.formulation.trim() || null,
    priceAdjustment: Number(form.priceAdjustment || 0),
    additionalDescription: form.additionalDescription.trim() || null,
    makeDefault,
  };
}

function productPayload(form: ProductForm): ProductPayload {
  return {
    type: form.type,
    categoryId: form.categoryId ? Number(form.categoryId) : null,
    name: form.name.trim(),
    basePrice: Number(form.basePrice),
    description: form.description.trim() || null,
    details: form.details.trim() || null,
    clothingType:
      form.type === 'CLOTHING' ? form.clothingType.trim() || null : null,
    accessoryType:
      form.type === 'ACCESSORY' ? form.accessoryType.trim() || null : null,
    skincareType:
      form.type === 'SKINCARE' ? form.skincareType.trim() || null : null,
    material: form.material.trim() || null,
    skinType: form.type === 'SKINCARE' ? form.skinType.trim() || null : null,
  };
}

function firstVariantPayload(form: ProductForm): ProductVariantPayload {
  return {
    size: form.type === 'CLOTHING' ? form.size.trim() || null : null,
    color: form.type !== 'SKINCARE' ? form.color.trim() || null : null,
    material: form.type === 'ACCESSORY' ? form.material.trim() || null : null,
    volumeMl:
      form.type === 'SKINCARE' && form.volumeMl ? Number(form.volumeMl) : null,
    sizeLabel: form.type === 'SKINCARE' ? form.sizeLabel.trim() || null : null,
    formulation:
      form.type === 'SKINCARE' ? form.formulation.trim() || null : null,
    priceAdjustment: Number(form.priceAdjustment || 0),
    additionalDescription: form.additionalDescription.trim() || null,
    makeDefault: true,
  };
}

function productFormFrom(product: AdminProduct): ProductForm {
  const details = product.typeDetails ?? {};
  const variant =
    product.variants?.find((item) => item.defaultVariant) ??
    product.variants?.[0];
  return {
    ...EMPTY_PRODUCT,
    type: isProductType(product.type) ? product.type : 'CLOTHING',
    categoryId: product.categoryId == null ? '' : String(product.categoryId),
    name: product.name,
    basePrice: String(product.basePrice ?? ''),
    description: product.description ?? '',
    details: product.details ?? '',
    clothingType: String(details.clothingType ?? ''),
    accessoryType: String(details.accessoryType ?? ''),
    skincareType: String(details.skincareType ?? ''),
    material: String(details.material ?? variant?.material ?? ''),
    skinType: String(details.skinType ?? ''),
    size: variant?.size ?? '',
    color: variant?.color ?? '',
    volumeMl: variant?.volumeMl == null ? '' : String(variant.volumeMl),
    sizeLabel: variant?.sizeLabel ?? '',
    formulation: variant?.formulation ?? '',
    priceAdjustment: String(variant?.priceAdjustment ?? 0),
    additionalDescription: variant?.additionalDescription ?? '',
  };
}

function variantFormFrom(variant: AdminVariant): VariantForm {
  return {
    variantItemId: variant.variantItemId,
    size: variant.size ?? '',
    color: variant.color ?? '',
    material: variant.material ?? '',
    volumeMl: variant.volumeMl == null ? '' : String(variant.volumeMl),
    sizeLabel: variant.sizeLabel ?? '',
    formulation: variant.formulation ?? '',
    priceAdjustment: String(variant.priceAdjustment ?? 0),
    additionalDescription: variant.additionalDescription ?? '',
    makeDefault: variant.defaultVariant,
  };
}

const PANEL_TEXT: Record<Panel, { title: string; subtitle: string }> = {
  products: {
    title: 'Products',
    subtitle: 'Edit products, their variants and their photos.',
  },
  categories: {
    title: 'Categories',
    subtitle: 'Inactive categories are hidden from the shop.',
  },
  product: { title: 'Product', subtitle: 'Prices are in EGP.' },
  variants: { title: 'Variants & images', subtitle: 'Loading product' },
};

export function AdminCatalog() {
  const { theme } = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const loadCategories = useCallback(() => adminCatalogApi.categories(), []);
  const [panel, setPanel] = useState<Panel>('products');
  const [page, setPage] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const loadProducts = useCallback(
    () =>
      adminCatalogApi.products({
        categoryId: categoryFilter,
        type: typeFilter,
        active: activeFilter,
        page,
        size: 12,
      }),
    [categoryFilter, typeFilter, activeFilter, page],
  );
  const categoriesState = useApiResource(loadCategories);
  const productsState = useApiResource(loadProducts);
  const categories = useMemo(
    () => categoriesState.data ?? [],
    [categoriesState.data],
  );
  const products = normalizePage(productsState.data);

  const [categoryForm, setCategoryForm] =
    useState<CategoryForm>(EMPTY_CATEGORY);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(
    null,
  );
  const [productForm, setProductForm] = useState<ProductForm>(EMPTY_PRODUCT);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    null,
  );
  const [variantForm, setVariantForm] = useState<VariantForm | null>(null);
  const [imageVariantId, setImageVariantId] = useState<number | null>(null);
  const [imageForm, setImageForm] = useState<ImageForm>(EMPTY_IMAGE);
  const [editingImageId, setEditingImageId] = useState<number | null>(null);
  const [confirmImageId, setConfirmImageId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { error, notice, setError, setNotice, scrollToTop } = useFeedback();

  const loadSelectedProduct = useCallback(
    () =>
      selectedProductId === null
        ? Promise.resolve(null)
        : adminCatalogApi.product(selectedProductId),
    [selectedProductId],
  );
  const selectedProductState = useApiResource(loadSelectedProduct);
  const selectedProduct = selectedProductState.data;
  const loadImages = useCallback(
    () =>
      selectedProductId === null || imageVariantId === null
        ? Promise.resolve([])
        : adminCatalogApi.images(selectedProductId, imageVariantId),
    [selectedProductId, imageVariantId],
  );
  const imagesState = useApiResource(loadImages);

  const parentOptions = useMemo(
    () => [
      { value: '', label: 'No parent' },
      ...categories
        .filter((category) => category.id !== editingCategoryId)
        .map((category) => ({
          value: String(category.id),
          label: category.name,
        })),
    ],
    [categories, editingCategoryId],
  );
  const categoryOptions = useMemo(
    () => [
      { value: '', label: 'Uncategorized' },
      ...categories
        .filter((category) => category.active)
        .map((category) => ({
          value: String(category.id),
          label: category.name,
        })),
    ],
    [categories],
  );

  function changeProduct(key: keyof ProductForm, value: string) {
    setProductForm((previous) => ({ ...previous, [key]: value }));
  }

  function changeImage(
    key: 'imageUrl' | 'altText' | 'displayOrder',
    value: string,
  ) {
    setImageForm((previous) => ({ ...previous, [key]: value }));
  }

  function changeCategory(key: keyof CategoryForm, value: string) {
    setCategoryForm((previous) => ({ ...previous, [key]: value }));
  }

  function openPanel(next: Panel) {
    setPanel(next);
    setError('');
    setNotice('');
    scrollToTop();
  }

  function reportError(requestError: unknown) {
    setNotice('');
    setError(errorMessage(requestError));
  }

  function reportSuccess(message: string) {
    setError('');
    setNotice(message);
  }

  async function saveCategory() {
    setError('');
    setNotice('');
    if (!categoryForm.name.trim()) {
      setError('Category name is required.');
      return;
    }
    if (
      categoryForm.parentCategoryId &&
      Number(categoryForm.parentCategoryId) === editingCategoryId
    ) {
      setError('A category cannot be its own parent.');
      return;
    }
    setBusy(true);
    try {
      const payload: CategoryPayload = {
        name: categoryForm.name.trim(),
        parentCategoryId: categoryForm.parentCategoryId
          ? Number(categoryForm.parentCategoryId)
          : null,
      };
      if (editingCategoryId !== null) {
        await adminCatalogApi.updateCategory(editingCategoryId, payload);
      } else {
        await adminCatalogApi.createCategory(payload);
      }
      setCategoryForm(EMPTY_CATEGORY);
      setEditingCategoryId(null);
      categoriesState.reload();
      reportSuccess(
        editingCategoryId !== null ? 'Category updated.' : 'Category created.',
      );
    } catch (requestError) {
      reportError(requestError);
    } finally {
      setBusy(false);
    }
  }

  async function toggleCategory(category: AdminCategory) {
    setBusyId(`category-${category.id}`);
    setError('');
    try {
      await adminCatalogApi.setCategoryActive(category.id, !category.active);
      categoriesState.reload();
      reportSuccess(
        `Category ${category.active ? 'deactivated' : 'activated'}.`,
      );
    } catch (requestError) {
      reportError(requestError);
    } finally {
      setBusyId(null);
    }
  }

  function editCategory(category: AdminCategory) {
    setEditingCategoryId(category.id);
    setCategoryForm({
      name: category.name,
      parentCategoryId:
        category.parentCategoryId == null
          ? ''
          : String(category.parentCategoryId),
    });
    setError('');
    setNotice('');
  }

  function editProduct(product: AdminProduct) {
    setEditingProductId(product.id);
    setProductForm(productFormFrom(product));
    openPanel('product');
  }

  function resetProduct() {
    setEditingProductId(null);
    setProductForm(EMPTY_PRODUCT);
  }

  async function saveProduct() {
    setError('');
    setNotice('');
    const basePrice = Number(productForm.basePrice);
    if (!productForm.name.trim()) {
      setError('Product name is required.');
      return;
    }
    if (!Number.isFinite(basePrice) || basePrice < 0) {
      setError('Enter a valid non-negative base price.');
      return;
    }
    if (
      !productForm.priceAdjustment ||
      !Number.isFinite(Number(productForm.priceAdjustment))
    ) {
      setError('Enter a valid first-variant price adjustment.');
      return;
    }
    if (
      (productForm.type === 'CLOTHING' && !productForm.size.trim()) ||
      (productForm.type === 'CLOTHING' && !productForm.color.trim()) ||
      (productForm.type === 'CLOTHING' && !productForm.clothingType.trim())
    ) {
      setError('Clothing requires a type, size, and color.');
      return;
    }
    if (productForm.type === 'ACCESSORY' && !productForm.accessoryType.trim()) {
      setError('Accessory type is required.');
      return;
    }
    if (productForm.type === 'SKINCARE' && !productForm.skincareType.trim()) {
      setError('Skincare type is required.');
      return;
    }
    setBusy(true);
    try {
      const payload = productPayload(productForm);
      if (editingProductId !== null) {
        await adminCatalogApi.updateProduct(editingProductId, payload);
        reportSuccess('Product updated.');
      } else {
        const createPayload: ProductCreatePayload = {
          ...payload,
          variants: [firstVariantPayload(productForm)],
        };
        await adminCatalogApi.createProduct(createPayload);
        reportSuccess('Product created with its first variant.');
      }
      resetProduct();
      setPanel('products');
      scrollToTop();
      productsState.reload();
    } catch (requestError) {
      reportError(requestError);
    } finally {
      setBusy(false);
    }
  }

  async function toggleProduct(product: AdminProduct) {
    setBusyId(`product-${product.id}`);
    setError('');
    try {
      await adminCatalogApi.setProductActive(product.id, !product.active);
      productsState.reload();
      reportSuccess(`Product ${product.active ? 'deactivated' : 'activated'}.`);
    } catch (requestError) {
      reportError(requestError);
    } finally {
      setBusyId(null);
    }
  }

  async function saveVariant() {
    if (!selectedProduct || !variantForm) return;
    const adjustment = Number(variantForm.priceAdjustment || 0);
    const volume = Number(variantForm.volumeMl);
    if (!Number.isFinite(adjustment)) {
      setError('Enter a valid price adjustment.');
      return;
    }
    if (variantForm.volumeMl && (!Number.isFinite(volume) || volume <= 0)) {
      setError('Volume must be greater than zero.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const payload = variantPayload(variantForm);
      if (variantForm.variantItemId !== null) {
        await adminCatalogApi.updateVariant(
          selectedProduct.id,
          variantForm.variantItemId,
          payload,
        );
        reportSuccess('Variant updated.');
      } else {
        await adminCatalogApi.addVariant(selectedProduct.id, payload);
        reportSuccess('Variant added.');
      }
      setVariantForm(null);
      selectedProductState.reload();
      productsState.reload();
    } catch (requestError) {
      reportError(requestError);
    } finally {
      setBusy(false);
    }
  }

  async function toggleVariant(variant: AdminVariant) {
    if (!selectedProduct) return;
    setBusyId(`variant-${variant.variantItemId}`);
    setError('');
    try {
      await adminCatalogApi.setVariantActive(
        selectedProduct.id,
        variant.variantItemId,
        !variant.active,
      );
      selectedProductState.reload();
      productsState.reload();
      reportSuccess(`Variant ${variant.active ? 'deactivated' : 'activated'}.`);
    } catch (requestError) {
      reportError(requestError);
    } finally {
      setBusyId(null);
    }
  }

  async function setDefaultVariant(variant: AdminVariant) {
    if (!selectedProduct) return;
    setBusyId(`variant-${variant.variantItemId}`);
    setError('');
    try {
      await adminCatalogApi.setDefaultVariant(
        selectedProduct.id,
        variant.variantItemId,
      );
      selectedProductState.reload();
      productsState.reload();
      reportSuccess('Default variant updated.');
    } catch (requestError) {
      reportError(requestError);
    } finally {
      setBusyId(null);
    }
  }

  function editVariant(variant: AdminVariant) {
    setVariantForm(variantFormFrom(variant));
    setImageVariantId(null);
  }

  async function saveImage() {
    if (selectedProductId === null || imageVariantId === null) return;
    setError('');
    setNotice('');
    let url: URL;
    try {
      url = new URL(imageForm.imageUrl.trim());
    } catch {
      setError('Enter a valid image URL.');
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      setError('Image URLs must use HTTP or HTTPS.');
      return;
    }
    const order = Number(imageForm.displayOrder);
    if (!Number.isInteger(order) || order < 0) {
      setError('Display order must be a non-negative whole number.');
      return;
    }
    setBusy(true);
    try {
      const payload: ProductImagePayload = {
        imageUrl: url.toString(),
        altText: imageForm.altText.trim() || null,
        displayOrder: order,
        main: imageForm.main,
      };
      if (editingImageId !== null) {
        await adminCatalogApi.updateImage(
          selectedProductId,
          imageVariantId,
          editingImageId,
          payload,
        );
        reportSuccess('Image updated.');
      } else {
        await adminCatalogApi.addImage(
          selectedProductId,
          imageVariantId,
          payload,
        );
        reportSuccess('Image added.');
      }
      setImageForm(EMPTY_IMAGE);
      setEditingImageId(null);
      imagesState.reload();
      selectedProductState.reload();
    } catch (requestError) {
      reportError(requestError);
    } finally {
      setBusy(false);
    }
  }

  async function removeImage(imageId: number) {
    if (selectedProductId === null || imageVariantId === null) return;
    setBusyId(`image-${imageId}`);
    setError('');
    try {
      await adminCatalogApi.removeImage(
        selectedProductId,
        imageVariantId,
        imageId,
      );
      setConfirmImageId(null);
      imagesState.reload();
      selectedProductState.reload();
      reportSuccess('Image removed.');
    } catch (requestError) {
      reportError(requestError);
    } finally {
      setBusyId(null);
    }
  }

  function editImage(image: NonNullable<typeof imagesState.data>[number]) {
    setEditingImageId(image.id);
    setImageForm({
      imageUrl: image.imageUrl,
      altText: image.altText ?? '',
      displayOrder: String(image.displayOrder),
      main: image.main,
    });
  }

  // Editing a category happens in place of its row; otherwise this adds a new one.
  const categoryFields = (
    <>
      <SectionTitle
        title={editingCategoryId === null ? 'Add a category' : 'Edit category'}
      />
      <TextField
        label="Category name"
        value={categoryForm.name}
        onChangeText={(value) => changeCategory('name', value)}
        maxLength={100}
      />
      <SelectField
        label="Parent category"
        value={categoryForm.parentCategoryId}
        onChange={(value) => changeCategory('parentCategoryId', value)}
        options={parentOptions}
      />
      <View style={styles.actionRow}>
        <Button
          title={editingCategoryId !== null ? 'Save category' : 'Add category'}
          busy={busy}
          onPress={() => void saveCategory()}
        />
        {editingCategoryId !== null ? (
          <Button
            title="Cancel"
            variant="ghost"
            onPress={() => {
              setEditingCategoryId(null);
              setCategoryForm(EMPTY_CATEGORY);
            }}
          />
        ) : null}
      </View>
    </>
  );

  const variantEditor = variantForm ? (
    <View style={styles.formBlock}>
      <SectionTitle
        title={
          variantForm.variantItemId === null ? 'Add variant' : 'Edit variant'
        }
      />
      <VariantFields form={variantForm} setForm={setVariantForm} />
      <Button
        title="Save variant"
        busy={busy}
        onPress={() => void saveVariant()}
      />
      <Button
        title="Cancel"
        variant="ghost"
        onPress={() => setVariantForm(null)}
      />
    </View>
  ) : null;

  const imageEditor = (
    <View style={styles.formBlock}>
      <SectionTitle title="Images" />
      {imagesState.error ? (
        <ErrorState message={imagesState.error} onRetry={imagesState.reload} />
      ) : null}
      {(imagesState.data ?? []).map((image) => (
        <View key={image.id} style={styles.listItem}>
          <ProductImage
            uri={image.imageUrl}
            label={image.altText || 'Product image'}
            style={styles.thumbnail}
          />
          <Text style={styles.itemTitle}>
            {image.main ? 'Main image' : `Image order ${image.displayOrder}`}
          </Text>
          <Text style={styles.muted} numberOfLines={2}>
            {image.imageUrl}
          </Text>
          {image.altText ? (
            <Text style={styles.muted}>{image.altText}</Text>
          ) : null}
          <View style={styles.actionRow}>
            <Button
              title="Edit image"
              variant="secondary"
              onPress={() => editImage(image)}
            />
            {confirmImageId === image.id ? (
              <Button
                title="Confirm remove"
                variant="danger"
                busy={busyId === `image-${image.id}`}
                onPress={() => void removeImage(image.id)}
              />
            ) : (
              <Button
                title="Remove"
                variant="ghost"
                onPress={() => setConfirmImageId(image.id)}
              />
            )}
          </View>
        </View>
      ))}
      <TextField
        label="Image URL"
        value={imageForm.imageUrl}
        onChangeText={(value) => changeImage('imageUrl', value)}
        keyboardType="url"
        autoCapitalize="none"
        maxLength={2048}
      />
      <TextField
        label="Alt text"
        value={imageForm.altText}
        onChangeText={(value) => changeImage('altText', value)}
        maxLength={255}
      />
      <TextField
        label="Display order"
        value={imageForm.displayOrder}
        onChangeText={(value) => changeImage('displayOrder', value)}
        keyboardType="number-pad"
      />
      <Checkbox
        label="Use as the main image"
        checked={imageForm.main}
        onChange={(main) => setImageForm((previous) => ({ ...previous, main }))}
      />
      <Button
        title={editingImageId !== null ? 'Save image' : 'Add image'}
        busy={busy}
        onPress={() => void saveImage()}
      />
      {editingImageId !== null ? (
        <Button
          title="Cancel image edit"
          variant="ghost"
          onPress={() => {
            setEditingImageId(null);
            setImageForm(EMPTY_IMAGE);
          }}
        />
      ) : null}
    </View>
  );

  return (
    <ScreenFrame
      title={PANEL_TEXT[panel].title}
      subtitle={
        panel === 'variants' && selectedProduct
          ? selectedProduct.name
          : PANEL_TEXT[panel].subtitle
      }
      error={error}
      notice={notice}
    >
      {panel !== 'products' ? (
        <TextLink
          label="Back to products"
          onPress={() => {
            resetProduct();
            openPanel('products');
          }}
        />
      ) : null}
      {categoriesState.error ? (
        <ErrorState
          message={`Categories: ${categoriesState.error}`}
          onRetry={categoriesState.reload}
        />
      ) : null}
      {productsState.error ? (
        <ErrorState
          message={`Products: ${productsState.error}`}
          onRetry={productsState.reload}
        />
      ) : null}
      {panel === 'products' ? (
        <Card>
          <View style={styles.actionRow}>
            <Button
              title="New product"
              onPress={() => {
                resetProduct();
                openPanel('product');
              }}
            />
            <Button
              title="Categories"
              variant="secondary"
              onPress={() => openPanel('categories')}
            />
          </View>
          <SelectField
            label="Category"
            value={categoryFilter}
            onChange={(value) => {
              setPage(0);
              setCategoryFilter(value);
            }}
            options={[
              { value: '', label: 'All categories' },
              ...categories.map((category) => ({
                value: String(category.id),
                label: category.name,
              })),
            ]}
          />
          <SelectField
            label="Product type"
            value={typeFilter}
            onChange={(value) => {
              setPage(0);
              setTypeFilter(value);
            }}
            options={[
              { value: '', label: 'All types' },
              ...PRODUCT_TYPES.map((value) => ({
                value,
                label: prettyStatus(value),
              })),
            ]}
          />
          <SelectField
            label="Status"
            value={activeFilter}
            onChange={(value) => {
              setPage(0);
              setActiveFilter(value);
            }}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Inactive' },
            ]}
          />
          <Text style={styles.muted}>
            {products.total} {products.total === 1 ? 'product' : 'products'}
          </Text>
          {productsState.loading && !productsState.data ? (
            <LoadingState label="Loading products" />
          ) : null}
          {!productsState.loading &&
          !productsState.error &&
          products.items.length === 0 ? (
            <EmptyState
              title="No products found"
              description="Create a product or change the filters."
            />
          ) : null}
          {products.items.map((product) => (
            <View key={product.id} style={styles.listItem}>
              <View style={styles.itemHeading}>
                <Text style={styles.itemTitle}>{product.name}</Text>
                <Badge
                  label={product.active ? 'Active' : 'Inactive'}
                  tone={product.active ? 'success' : 'neutral'}
                />
              </View>
              <Text style={styles.muted}>
                {prettyStatus(product.type)} ·{' '}
                {product.categoryName || 'Uncategorized'} ·{' '}
                {formatMoney(product.basePrice)} ·{' '}
                {product.variants?.length ?? 0}{' '}
                {product.variants?.length === 1 ? 'variant' : 'variants'}
              </Text>
              <View style={styles.actionRow}>
                <Button
                  title="Edit"
                  variant="secondary"
                  onPress={() => editProduct(product)}
                />
                <Button
                  title="Variants & images"
                  variant="secondary"
                  onPress={() => {
                    setSelectedProductId(product.id);
                    setVariantForm(null);
                    setImageVariantId(null);
                    openPanel('variants');
                  }}
                />
                <Button
                  title={product.active ? 'Deactivate' : 'Activate'}
                  variant="ghost"
                  busy={busyId === `product-${product.id}`}
                  onPress={() => void toggleProduct(product)}
                />
              </View>
            </View>
          ))}
          <Pagination
            page={products.page}
            totalPages={products.totalPages}
            onChange={setPage}
            scrollsToTop
          />
        </Card>
      ) : null}
      {panel === 'categories' ? (
        <Card>
          {editingCategoryId === null ? categoryFields : null}
          {categories.map((category) =>
            category.id === editingCategoryId ? (
              <View key={category.id} style={styles.formBlock}>
                {categoryFields}
              </View>
            ) : (
              <View key={category.id} style={styles.listItem}>
                <View style={styles.itemHeading}>
                  <Text style={styles.itemTitle}>{category.name}</Text>
                  <Badge
                    label={category.active ? 'Active' : 'Inactive'}
                    tone={category.active ? 'success' : 'neutral'}
                  />
                </View>
                <Text style={styles.muted}>
                  {category.parentCategoryId
                    ? `In ${categories.find((parent) => parent.id === category.parentCategoryId)?.name ?? `#${category.parentCategoryId}`}`
                    : 'Top level'}
                </Text>
                <View style={styles.actionRow}>
                  <Button
                    title="Edit"
                    variant="secondary"
                    onPress={() => editCategory(category)}
                  />
                  <Button
                    title={category.active ? 'Deactivate' : 'Activate'}
                    variant="ghost"
                    busy={busyId === `category-${category.id}`}
                    onPress={() => void toggleCategory(category)}
                  />
                </View>
              </View>
            ),
          )}
        </Card>
      ) : null}
      {panel === 'product' ? (
        <Card>
          <SectionTitle
            title={
              editingProductId !== null ? 'Edit product' : 'Create product'
            }
            subtitle={
              editingProductId !== null
                ? undefined
                : 'The product type cannot be changed later.'
            }
          />
          <SelectField
            label="Product type"
            value={productForm.type}
            disabled={editingProductId !== null}
            onChange={(value) =>
              setProductForm({
                ...EMPTY_PRODUCT,
                type: isProductType(value) ? value : 'CLOTHING',
              })
            }
            options={PRODUCT_TYPES.map((value) => ({
              value,
              label: prettyStatus(value),
            }))}
          />
          <SelectField
            label="Category"
            value={productForm.categoryId}
            onChange={(value) => changeProduct('categoryId', value)}
            options={categoryOptions}
          />
          <TextField
            label="Product name"
            value={productForm.name}
            onChangeText={(value) => changeProduct('name', value)}
            maxLength={200}
          />
          <TextField
            label="Base price (EGP)"
            value={productForm.basePrice}
            onChangeText={(value) => changeProduct('basePrice', value)}
            keyboardType="decimal-pad"
          />
          {editingProductId === null ? (
            <TextField
              label="First variant price adjustment"
              value={productForm.priceAdjustment}
              onChangeText={(value) => changeProduct('priceAdjustment', value)}
              keyboardType="decimal-pad"
            />
          ) : null}
          {productForm.type === 'CLOTHING' ? (
            <>
              <TextField
                label="Clothing type"
                value={productForm.clothingType}
                onChangeText={(value) => changeProduct('clothingType', value)}
                maxLength={80}
              />
              <TextField
                label="Material"
                value={productForm.material}
                onChangeText={(value) => changeProduct('material', value)}
                maxLength={120}
              />
              {editingProductId === null ? (
                <>
                  <TextField
                    label="First variant size"
                    value={productForm.size}
                    onChangeText={(value) => changeProduct('size', value)}
                    maxLength={30}
                  />
                  <TextField
                    label="First variant color"
                    value={productForm.color}
                    onChangeText={(value) => changeProduct('color', value)}
                    maxLength={60}
                  />
                </>
              ) : null}
            </>
          ) : null}
          {productForm.type === 'ACCESSORY' ? (
            <>
              <TextField
                label="Accessory type"
                value={productForm.accessoryType}
                onChangeText={(value) => changeProduct('accessoryType', value)}
                maxLength={80}
              />
              <TextField
                label="Material"
                value={productForm.material}
                onChangeText={(value) => changeProduct('material', value)}
                maxLength={120}
              />
              {editingProductId === null ? (
                <TextField
                  label="First variant color (optional)"
                  value={productForm.color}
                  onChangeText={(value) => changeProduct('color', value)}
                  maxLength={60}
                />
              ) : null}
            </>
          ) : null}
          {productForm.type === 'SKINCARE' ? (
            <>
              <TextField
                label="Skincare type"
                value={productForm.skincareType}
                onChangeText={(value) => changeProduct('skincareType', value)}
                maxLength={80}
              />
              <TextField
                label="Skin type"
                value={productForm.skinType}
                onChangeText={(value) => changeProduct('skinType', value)}
                maxLength={100}
              />
              {editingProductId === null ? (
                <>
                  <TextField
                    label="First variant volume (ml)"
                    value={productForm.volumeMl}
                    onChangeText={(value) => changeProduct('volumeMl', value)}
                    keyboardType="decimal-pad"
                  />
                  <TextField
                    label="First variant size label"
                    value={productForm.sizeLabel}
                    onChangeText={(value) => changeProduct('sizeLabel', value)}
                    maxLength={40}
                  />
                  <TextField
                    label="First variant formulation"
                    value={productForm.formulation}
                    onChangeText={(value) =>
                      changeProduct('formulation', value)
                    }
                    maxLength={120}
                  />
                </>
              ) : null}
            </>
          ) : null}
          {editingProductId === null ? (
            <TextField
              label="First variant description"
              value={productForm.additionalDescription}
              onChangeText={(value) =>
                changeProduct('additionalDescription', value)
              }
              maxLength={1000}
            />
          ) : null}
          <TextField
            label="Short description"
            value={productForm.description}
            onChangeText={(value) => changeProduct('description', value)}
            maxLength={1000}
            multiline
          />
          <TextField
            label="Details"
            value={productForm.details}
            onChangeText={(value) => changeProduct('details', value)}
            multiline
          />
          <View style={styles.actionRow}>
            <Button
              title={
                editingProductId !== null ? 'Save product' : 'Create product'
              }
              busy={busy}
              onPress={() => void saveProduct()}
            />
            {editingProductId !== null ? (
              <Button
                title="Cancel"
                variant="ghost"
                onPress={() => {
                  resetProduct();
                  openPanel('products');
                }}
              />
            ) : null}
          </View>
        </Card>
      ) : null}
      {panel === 'variants' ? (
        <>
          {selectedProduct?.id === selectedProductId && selectedProduct ? (
            <Card>
              {selectedProduct.variants?.map((variant) => (
                <View key={variant.variantItemId} style={styles.listItem}>
                  <View style={styles.itemHeading}>
                    <Text style={styles.itemTitle}>
                      {variantLabel(variant)}
                    </Text>
                    <Badge
                      label={
                        !variant.active
                          ? 'Inactive'
                          : variant.defaultVariant
                            ? 'Default'
                            : 'Active'
                      }
                      tone={variant.active ? 'success' : 'neutral'}
                    />
                  </View>
                  <Text style={styles.muted}>
                    {formatMoney(variant.regularPrice)}, {variant.stockQuantity}{' '}
                    in stock, ID {variant.variantItemId}
                  </Text>
                  <View style={styles.actionRow}>
                    <Button
                      title="Edit"
                      variant="secondary"
                      onPress={() => editVariant(variant)}
                    />
                    {!variant.defaultVariant ? (
                      <Button
                        title="Make default"
                        variant="secondary"
                        busy={busyId === `variant-${variant.variantItemId}`}
                        onPress={() => void setDefaultVariant(variant)}
                      />
                    ) : null}
                    <Button
                      title={variant.active ? 'Deactivate' : 'Activate'}
                      variant="ghost"
                      busy={busyId === `variant-${variant.variantItemId}`}
                      onPress={() => void toggleVariant(variant)}
                    />
                    <Button
                      title={
                        imageVariantId === variant.variantItemId
                          ? 'Close images'
                          : 'Images'
                      }
                      variant="secondary"
                      onPress={() => {
                        setImageVariantId(
                          imageVariantId === variant.variantItemId
                            ? null
                            : variant.variantItemId,
                        );
                        setVariantForm(null);
                        setConfirmImageId(null);
                        setEditingImageId(null);
                        setImageForm(EMPTY_IMAGE);
                      }}
                    />
                  </View>
                  {variantForm?.variantItemId === variant.variantItemId
                    ? variantEditor
                    : null}
                  {imageVariantId === variant.variantItemId
                    ? imageEditor
                    : null}
                </View>
              ))}
              {selectedProduct.variants?.length === 0 ? (
                <Text style={styles.muted}>No variants have been added.</Text>
              ) : null}
              {variantForm?.variantItemId === null ? (
                variantEditor
              ) : (
                <Button
                  title="Add variant"
                  variant="secondary"
                  onPress={() => setVariantForm(EMPTY_VARIANT)}
                />
              )}
            </Card>
          ) : selectedProductState.error ? (
            <ErrorState
              message={selectedProductState.error}
              onRetry={selectedProductState.reload}
            />
          ) : (
            <LoadingState label="Loading product" />
          )}
        </>
      ) : null}
    </ScreenFrame>
  );
}

function VariantFields({
  form,
  setForm,
}: {
  form: VariantForm;
  setForm: (
    value:
      | VariantForm
      | null
      | ((previous: VariantForm | null) => VariantForm | null),
  ) => void;
}) {
  function change<K extends keyof VariantForm>(key: K, value: VariantForm[K]) {
    setForm((previous) => (previous ? { ...previous, [key]: value } : null));
  }

  return (
    <>
      <TextField
        label="Size"
        value={form.size}
        onChangeText={(value) => change('size', value)}
      />
      <TextField
        label="Color"
        value={form.color}
        onChangeText={(value) => change('color', value)}
      />
      <TextField
        label="Material"
        value={form.material}
        onChangeText={(value) => change('material', value)}
      />
      <TextField
        label="Volume (ml)"
        value={form.volumeMl}
        onChangeText={(value) => change('volumeMl', value)}
        keyboardType="decimal-pad"
      />
      <TextField
        label="Size label"
        value={form.sizeLabel}
        onChangeText={(value) => change('sizeLabel', value)}
      />
      <TextField
        label="Formulation"
        value={form.formulation}
        onChangeText={(value) => change('formulation', value)}
      />
      <TextField
        label="Price adjustment"
        value={form.priceAdjustment}
        onChangeText={(value) => change('priceAdjustment', value)}
        keyboardType="decimal-pad"
      />
      <TextField
        label="Additional description"
        value={form.additionalDescription}
        onChangeText={(value) => change('additionalDescription', value)}
      />
      <Checkbox
        label="Make this the default variant"
        checked={form.makeDefault}
        onChange={(value) => change('makeDefault', value)}
      />
    </>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>['theme']) {
  return StyleSheet.create({
    listItem: {
      paddingVertical: 11,
      gap: 7,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.line,
    },
    itemHeading: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 10,
    },
    thumbnail: {
      width: 84,
      height: 84,
    },
    itemTitle: {
      flexShrink: 1,
      color: theme.colors.ink,
      fontSize: 15,
      fontWeight: '700',
    },
    muted: {
      color: theme.colors.muted,
      fontSize: 13,
      lineHeight: 19,
    },
    actionRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    formBlock: {
      paddingTop: 16,
      gap: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.line,
    },
  });
}
