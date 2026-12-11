'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition, type ChangeEvent } from 'react'
import { updateOrderStatusAction } from '@/app/actions/orders'
import type { Order, OrderItem } from '@/lib/db/schema'
import { formatDateTime, formatPrice } from '@/lib/format'
import {
  ORDER_STATUS_TRANSITIONS,
  type OrderStatus,
} from '@/lib/validation'
import { errorClassName, labelClassName } from '@/lib/ui-classes'

export type OrderWithItems = Order & { items: OrderItem[] }

const STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'جديد',
  confirmed: 'مؤكد',
  shipped: 'تم الشحن',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
}

function OrderCard({ order }: { order: OrderWithItems }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const currentStatus = order.status as OrderStatus
  const availableStatuses = [
    currentStatus,
    ...(ORDER_STATUS_TRANSITIONS[currentStatus] ?? []),
  ]
  const isTerminal = (ORDER_STATUS_TRANSITIONS[currentStatus] ?? []).length === 0

  function handleStatusChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextStatus = event.target.value as OrderStatus
    setError(null)
    startTransition(async () => {
      const result = await updateOrderStatusAction(order.id, nextStatus)
      if (!result.ok) {
        setError(result.error)
        return
      }
      router.refresh()
    })
  }

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p dir="ltr" className="text-start font-mono text-sm text-muted-foreground">
            {order.orderNumber}
          </p>
          <h3 className="text-lg font-bold">{order.customerName}</h3>
          <p className="text-sm text-muted-foreground">{formatDateTime(order.createdAt)}</p>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={`order-status-${order.id}`} className={labelClassName}>
            الحالة
          </label>
          <select
            id={`order-status-${order.id}`}
            value={order.status}
            onChange={handleStatusChange}
            disabled={isPending || isTerminal}
            className="min-h-11 rounded-xl border border-input bg-input px-3 text-base text-foreground disabled:opacity-60"
          >
            {availableStatuses.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>
      </header>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <dt className="text-muted-foreground">الموبايل</dt>
          <dd>
            <a href={`tel:${order.customerPhone}`} dir="ltr" className="font-semibold underline-offset-4 hover:underline">
              {order.customerPhone}
            </a>
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-muted-foreground">العنوان</dt>
          <dd className="text-pretty">{order.customerAddress}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-muted-foreground">طريقة الدفع</dt>
          <dd className="font-semibold">الدفع عند الاستلام</dd>
        </div>
        {order.notes && (
          <div className="flex flex-col gap-1 sm:col-span-2">
            <dt className="text-muted-foreground">ملاحظات</dt>
            <dd className="text-pretty">{order.notes}</dd>
          </div>
        )}
      </dl>

      <ul className="flex flex-col gap-2 border-t border-border pt-3 text-sm">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-3">
            <span>
              {item.productName} × {item.quantity}
            </span>
            <span className="tabular-nums">
              {formatPrice(item.unitPriceCents * item.quantity)}
            </span>
          </li>
        ))}
        <li className="flex justify-between gap-3 font-bold">
          <span>الإجمالي</span>
          <span className="tabular-nums">{formatPrice(order.totalCents)}</span>
        </li>
      </ul>

      {error && (
        <p role="alert" className={errorClassName}>
          {error}
        </p>
      )}
    </article>
  )
}

export function OrderManager({ orders }: { orders: OrderWithItems[] }) {
  if (orders.length === 0) {
    return <p className="text-muted-foreground">لسه مفيش طلبات.</p>
  }

  return (
    <section aria-labelledby="orders-heading" className="flex flex-col gap-4">
      <h2 id="orders-heading" className="text-xl font-bold">
        الطلبات
      </h2>
      <ul className="flex flex-col gap-4">
        {orders.map((order) => (
          <li key={order.id}>
            <OrderCard order={order} />
          </li>
        ))}
      </ul>
    </section>
  )
}
