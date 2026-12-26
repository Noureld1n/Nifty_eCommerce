import type { PageResponse, ProductVariant } from '../api/commerceTypes';
import type { UserRole } from '../api/types';

// Same rules as the backend, so mistakes are caught before sending.
export const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
export const PHONE_RE = /^\+?[0-9]{7,20}$/;
export const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;
export const PHONE_MESSAGE = 'Use 7–20 digits for the phone number, optionally starting with +.';
export const PASSWORD_MESSAGE =
  'Use 8–72 characters with at least one letter and one number.';

export function homeFor(role: UserRole): '/admin/analytics' | '/shop' {
  return role === 'ROLE_ADMIN' ? '/admin/analytics' : '/shop';
}

export function roleLabel(role: UserRole): string {
  return role === 'ROLE_ADMIN' ? 'Admin' : 'Customer';
}

export function formatMoney(value: number | string | null | undefined): string {
  const amount = Number(value ?? 0);
  if (!Number.isFinite(amount)) {
    return 'Price unavailable';
  }
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'EGP',
  })
    .format(amount)
    // Lets a long price wrap after the currency, never inside the number.
    .replace(/\u00a0/g, ' ');
}

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
}

export function formatDay(value: string | null | undefined): string {
  const date = new Date(value ?? '');
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString(undefined, { dateStyle: 'medium' });
}

/** Backend date to what the date fields show: "2026-11-15 10:30". */
export function dateTimeInput(value: string | null | undefined): string {
  return value ? value.slice(0, 16).replace('T', ' ') : '';
}

/** Reads "2026-11-15 10:30" (or with a T) for the backend; null when it is not a real date. */
export function parseDateTime(value: string): string | null {
  const match = value
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})[T ]+([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) {
    return null;
  }
  const [, year, month, day, hour, minute] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.getMonth() === Number(month) - 1 && date.getDate() === Number(day)
    ? `${year}-${month}-${day}T${hour}:${minute}:00`
    : null;
}

/** Backend enum to readable text: IN_TRANSIT becomes "In transit". */
export function prettyStatus(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const text = value.toLowerCase().replaceAll('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function orderTone(status: string): 'neutral' | 'success' | 'danger' {
  return status === 'CANCELLED'
    ? 'danger'
    : status === 'DELIVERED'
      ? 'success'
      : 'neutral';
}

export function variantLabel(variant: ProductVariant): string {
  const parts = [
    variant.size,
    variant.color,
    variant.material,
    variant.sizeLabel,
    variant.volumeMl ? `${variant.volumeMl} ml` : null,
    variant.formulation,
    variant.additionalDescription,
  ].filter(Boolean);
  // A size label such as "60 ml" often repeats the volume.
  return [...new Set(parts)].join(' · ') || 'Standard';
}

export function normalizePage<T>(
  response: PageResponse<T> | T[] | null | undefined,
) {
  if (Array.isArray(response)) {
    return {
      items: response,
      page: 0,
      totalPages: 1,
      total: response.length,
    };
  }

  const data = response as PageResponse<T> | null | undefined;
  return {
    items: data?.content ?? [],
    page: data?.page?.number ?? data?.number ?? 0,
    totalPages: data?.page?.totalPages ?? data?.totalPages ?? 1,
    total: data?.page?.totalElements ?? data?.totalElements ?? data?.content?.length ?? 0,
  };
}

export function addressText(address: {
  street: string;
  city: string;
  state: string | null;
  zipcode: string | null;
  countryCode: string;
}): string {
  return [
    address.street,
    address.city,
    address.state,
    address.zipcode,
    address.countryCode,
  ]
    .filter(Boolean)
    .join(', ');
}

export function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.';
}
