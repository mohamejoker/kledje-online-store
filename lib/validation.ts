import { z } from 'zod'

export const ORDER_STATUSES = [
  'new',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_STATUS_TRANSITIONS = {
  new: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
} as const satisfies Record<OrderStatus, readonly OrderStatus[]>

export function canTransitionOrderStatus(current: unknown, next: unknown) {
  if (
    !ORDER_STATUSES.some((status) => status === current) ||
    !ORDER_STATUSES.some((status) => status === next)
  ) {
    return false
  }

  return (ORDER_STATUS_TRANSITIONS[current as OrderStatus] as readonly OrderStatus[]).includes(
    next as OrderStatus,
  )
}

export const MAX_UNITS_PER_PRODUCT = 20
export const MAX_UNITS_PER_ORDER = 60

const EGYPTIAN_MOBILE = /^(?:\+20|0020|0)?1[0125]\d{8}$/

const productImageUrl = z
  .string()
  .max(2048)
  .refine(
    (value) =>
      value.startsWith('https://') ||
      (value.startsWith('/') && !value.startsWith('//')),
    'Image must be an https URL or a site path',
  )

export const productInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000),
  category: z.string().trim().min(1).max(60),
  price: z.number().positive().max(1_000_000),
  stock: z.number().int().min(0).max(100_000),
  imageUrl: productImageUrl,
  isActive: z.boolean(),
})

export const orderInputSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  customerPhone: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, ''))
    .pipe(z.string().regex(EGYPTIAN_MOBILE)),
  customerAddress: z.string().trim().min(5).max(300),
  notes: z.string().trim().max(500),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(MAX_UNITS_PER_PRODUCT),
      }),
    )
    .min(1)
    .max(30),
})

export const orderStatusSchema = z.enum(ORDER_STATUSES)

export const adminEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254))
