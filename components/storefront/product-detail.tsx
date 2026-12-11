'use client'

import Link from 'next/link'
import { formatPrice } from '@/lib/format'
import { primaryButtonClassName, secondaryButtonClassName } from '@/lib/ui-classes'
import { useCart, type StorefrontProduct } from './cart-provider'

export function ProductDetail({ product }: { product: StorefrontProduct }) {
  const { addProduct, lines, openCart } = useCart()
  const inCart = lines.find((line) => line.product.id === product.id)?.quantity ?? 0
  const isSoldOut = product.stock <= 0
  const reachedStockLimit = inCart >= product.stock

  const actionLabel = isSoldOut
    ? 'غير متاح حالياً'
    : reachedStockLimit
      ? 'وصلتي للحد المتاح'
      : 'أضيفي للسلة'

  return (
    <article className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pt-4 md:flex-row md:items-start md:gap-10 md:px-8">
      <Link
        href="/#products"
        className="inline-flex min-h-11 items-center font-semibold text-muted-foreground transition-colors hover:text-foreground md:hidden"
      >
        رجوع للمنتجات
      </Link>

      <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-muted md:w-1/2">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="size-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="grid size-full place-items-center text-7xl font-bold text-muted-foreground"
          >
            {product.name.charAt(0)}
          </div>
        )}
        {isSoldOut && (
          <span className="absolute start-4 top-4 rounded-full bg-background/90 px-3 py-1 text-sm font-semibold text-destructive">
            نفد المخزون
          </span>
        )}
      </div>

      <div className="flex flex-col gap-4 md:w-1/2 md:py-4">
        <p className="text-sm font-semibold text-primary">{product.category}</p>
        <h1 className="text-3xl leading-tight font-bold text-balance md:text-4xl">
          {product.name}
        </h1>
        <p className="text-2xl font-bold tabular-nums">{formatPrice(product.priceCents)}</p>
        <p className="leading-relaxed text-pretty text-muted-foreground">
          {product.description}
        </p>
        <p className="text-sm text-muted-foreground">
          {isSoldOut ? 'المنتج غير متاح حالياً' : `المتاح في المخزون: ${product.stock}`}
        </p>

        <div className="flex flex-col gap-3 pt-2">
          <button
            type="button"
            onClick={() => addProduct(product)}
            disabled={isSoldOut || reachedStockLimit}
            className={`${primaryButtonClassName} w-full`}
          >
            {actionLabel}
          </button>
          {inCart > 0 && (
            <button type="button" onClick={openCart} className={`${secondaryButtonClassName} w-full`}>
              عرض السلة ({inCart})
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
