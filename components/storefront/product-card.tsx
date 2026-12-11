'use client'

import Link from 'next/link'
import { formatPrice } from '@/lib/format'
import { primaryButtonClassName } from '@/lib/ui-classes'
import { useCart, type StorefrontProduct } from './cart-provider'

export function ProductCard({ product }: { product: StorefrontProduct }) {
  const { addProduct, lines } = useCart()
  const inCart = lines.find((line) => line.product.id === product.id)?.quantity ?? 0
  const isSoldOut = product.stock <= 0
  const reachedStockLimit = inCart >= product.stock
  const detailHref = `/products/${product.id}`

  const buttonLabel = isSoldOut
    ? 'غير متاح حالياً'
    : reachedStockLimit
      ? 'وصلتي للحد المتاح'
      : inCart > 0
        ? `في السلة (${inCart})`
        : 'أضيفي للسلة'

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-foreground/5">
      <Link
        href={detailHref}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block aspect-[4/4.5] overflow-hidden bg-muted"
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <span className="grid size-full place-items-center text-5xl font-bold text-muted-foreground">
            {product.name.charAt(0)}
          </span>
        )}
        {isSoldOut && (
          <span className="absolute start-2 top-2 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-destructive">
            نفد المخزون
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <p className="text-xs font-semibold text-primary">{product.category}</p>
        <h3 className="line-clamp-2 text-base leading-snug font-bold text-pretty">
          <Link href={detailHref} className="transition-colors hover:text-primary">
            {product.name}
          </Link>
        </h3>
        <p className="mt-auto text-lg font-bold tabular-nums">
          {formatPrice(product.priceCents)}
        </p>
        <button
          type="button"
          onClick={() => addProduct(product)}
          disabled={isSoldOut || reachedStockLimit}
          className={`${primaryButtonClassName} w-full text-sm`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  )
}
