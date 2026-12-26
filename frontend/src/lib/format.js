export function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

/** Backend enum to readable text: IN_TRANSIT becomes "In transit". */
export function enumLabel(value) {
  if (!value) return '—'
  const text = value.toLowerCase().replaceAll('_', ' ')
  return text[0].toUpperCase() + text.slice(1)
}

/** Badge colour for an order status: red when cancelled, green when done, neutral while in progress. */
export const orderBadge = (status) => (status === 'CANCELLED' ? 'badge badge--off' : status === 'DELIVERED' ? 'badge badge--ok' : 'badge')

export const roleLabel = (role) => (role === 'ROLE_ADMIN' ? 'Admin' : 'Customer')

/** Accepts Spring's PagedModel ({ content, page: {...} }) or a classic Page. */
export function normalizePage(data) {
  const meta = data?.page ?? data ?? {}
  return {
    items: data?.content ?? [],
    page: meta.number ?? 0,
    totalPages: meta.totalPages ?? 1,
    total: meta.totalElements ?? (data?.content?.length ?? 0),
  }
}
