'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition, type FormEvent } from 'react'
import { promoteToAdminAction } from '@/app/actions/admins'
import {
  errorClassName,
  fieldClassName,
  labelClassName,
  primaryButtonClassName,
} from '@/lib/ui-classes'

type AdminUser = { id: string; name: string; email: string }

export function AdminAccessPanel({ admins }: { admins: AdminUser[] }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const email = String(new FormData(form).get('email') ?? '')
    setError(null)
    setSuccess(null)

    startTransition(async () => {
      const result = await promoteToAdminAction(email)
      if (!result.ok) {
        setError(result.error)
        return
      }
      form.reset()
      setSuccess('تمت إضافة المسؤول بنجاح')
      router.refresh()
    })
  }

  return (
    <section aria-labelledby="admins-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 id="admins-heading" className="text-xl font-bold">
          المسؤولين
        </h2>
        <p className="text-pretty text-muted-foreground">
          أي حساب يتسجل في المتجر بيبقى عميل. ضيفي المسؤول هنا بعد ما يعمل حساب بنفس البريد.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <label htmlFor="admin-email" className={labelClassName}>
          بريد المسؤول الجديد
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          inputMode="email"
          required
          dir="ltr"
          autoComplete="off"
          className={fieldClassName}
        />
        <button type="submit" disabled={isPending} className={primaryButtonClassName}>
          {isPending ? 'جاري الإضافة...' : 'إضافة مسؤول'}
        </button>
        {error && (
          <p role="alert" className={errorClassName}>
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="text-sm font-medium text-primary">
            {success}
          </p>
        )}
      </form>

      <ul className="flex flex-col gap-2">
        {admins.map((admin) => (
          <li
            key={admin.id}
            className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3"
          >
            <span className="font-bold">{admin.name}</span>
            <span dir="ltr" className="text-start text-sm text-muted-foreground">
              {admin.email}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
