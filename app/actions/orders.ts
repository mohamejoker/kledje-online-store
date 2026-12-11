'use server'

import { randomBytes } from 'node:crypto'
import { and, count, eq, gte, inArray, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import type { ActionResult } from '@/lib/action-result'
import { db } from '@/lib/db'
import { orderItems, orders, products } from '@/lib/db/schema'
import { requireAdmin } from '@/lib/session'
import {
  MAX_UNITS_PER_ORDER,
  MAX_UNITS_PER_PRODUCT,
  canTransitionOrderStatus,
  orderInputSchema,
  orderStatusSchema,
} from '@/lib/validation'

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; totalCents: number }
  | { ok: false; error: string }

class OrderError extends Error {}

const PHONE_ORDER_WINDOW_MS = 10 * 60 * 1000
const MAX_ORDERS_PER_PHONE_WINDOW = 5

function createOrderNumber() {
  return `KLD-${randomBytes(4).toString('hex').toUpperCase()}`
}

function aggregateQuantities(items: { productId: number; quantity: number }[]) {
  const quantities = new Map<number, number>()
  for (const item of items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity)
  }
  return quantities
}

// Prices are always read from the database; client-sent prices are ignored.
export async function placeOrderAction(input: unknown): Promise<PlaceOrderResult> {
  const parsed = orderInputSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'راجعي بيانات الطلب والكميات' }
  }

  const quantities = aggregateQuantities(parsed.data.items)
  const quantityValues = [...quantities.values()]
  const totalUnits = quantityValues.reduce((sum, quantity) => sum + quantity, 0)
  if (
    totalUnits > MAX_UNITS_PER_ORDER ||
    quantityValues.some((quantity) => quantity > MAX_UNITS_PER_PRODUCT)
  ) {
    return { ok: false, error: 'الكمية أكبر من المسموح بها في الطلب الواحد' }
  }

  const productIds = [...quantities.keys()]
  const { customerName, customerPhone, customerAddress, notes } = parsed.data

  try {
    const placed = await db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${customerPhone}, 90210))`,
      )

      const [{ recentOrders }] = await tx
        .select({ recentOrders: count() })
        .from(orders)
        .where(
          and(
            eq(orders.customerPhone, customerPhone),
            gte(orders.createdAt, new Date(Date.now() - PHONE_ORDER_WINDOW_MS)),
          ),
        )
      if (recentOrders >= MAX_ORDERS_PER_PHONE_WINDOW) {
        throw new OrderError('تم إرسال طلبات كثيرة من هذا الرقم، حاولي بعد قليل')
      }

      const activeProducts = await tx
        .select()
        .from(products)
        .where(and(inArray(products.id, productIds), eq(products.isActive, true)))

      if (activeProducts.length !== productIds.length) {
        throw new OrderError('بعض المنتجات لم تعد متاحة، راجعي السلة وحاولي مرة أخرى')
      }

      const totalCents = activeProducts.reduce(
        (sum, product) => sum + product.priceCents * (quantities.get(product.id) ?? 0),
        0,
      )
      const orderNumber = createOrderNumber()
      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber,
          customerName,
          customerPhone,
          customerAddress,
          notes,
          paymentMethod: 'cash_on_delivery',
          totalCents,
        })
        .returning({ id: orders.id })

      for (const product of activeProducts) {
        const quantity = quantities.get(product.id) ?? 0
        const reserved = await tx
          .update(products)
          .set({
            stock: sql`${products.stock} - ${quantity}`,
            updatedAt: new Date(),
          })
          .where(and(eq(products.id, product.id), gte(products.stock, quantity)))
          .returning({ id: products.id })

        if (reserved.length === 0) {
          throw new OrderError(`الكمية المطلوبة من ${product.name} غير متاحة`)
        }
      }

      await tx.insert(orderItems).values(
        activeProducts.map((product) => ({
          orderId: order.id,
          productId: product.id,
          productName: product.name,
          unitPriceCents: product.priceCents,
          quantity: quantities.get(product.id) ?? 0,
        })),
      )

      return { orderNumber, totalCents }
    })

    revalidatePath('/')
    revalidatePath('/admin')
    return { ok: true, ...placed }
  } catch (error) {
    if (error instanceof OrderError) return { ok: false, error: error.message }
    console.error('[orders] place order failed', error)
    return { ok: false, error: 'تعذر إرسال الطلب، حاولي مرة أخرى' }
  }
}

export async function updateOrderStatusAction(
  orderId: number,
  status: unknown,
): Promise<ActionResult> {
  await requireAdmin()
  const parsedStatus = orderStatusSchema.safeParse(status)
  if (!parsedStatus.success || !Number.isInteger(orderId) || orderId <= 0) {
    return { ok: false, error: 'بيانات الطلب غير صحيحة' }
  }

  const nextStatus = parsedStatus.data

  try {
    await db.transaction(async (tx) => {
      const [current] = await tx
        .select({ status: orders.status })
        .from(orders)
        .where(eq(orders.id, orderId))
        .for('update')

      if (!current) throw new OrderError('الطلب غير موجود')
      if (current.status === nextStatus) return
      if (!canTransitionOrderStatus(current.status, nextStatus)) {
        throw new OrderError('لا يمكن نقل الطلب إلى هذه الحالة')
      }

      if (nextStatus === 'cancelled') {
        const items = await tx
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, orderId))

        for (const item of items) {
          await tx
            .update(products)
            .set({
              stock: sql`${products.stock} + ${item.quantity}`,
              updatedAt: new Date(),
            })
            .where(eq(products.id, item.productId))
        }
      }

      await tx
        .update(orders)
        .set({ status: nextStatus, updatedAt: new Date() })
        .where(eq(orders.id, orderId))
    })
  } catch (error) {
    if (error instanceof OrderError) return { ok: false, error: error.message }
    console.error('[orders] status update failed', error)
    return { ok: false, error: 'تعذر تحديث حالة الطلب' }
  }

  revalidatePath('/admin')
  revalidatePath('/')
  return { ok: true }
}
