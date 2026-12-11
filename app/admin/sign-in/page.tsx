import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { getCurrentUser } from '@/lib/session'

export const dynamic = 'force-dynamic'

export default async function AdminSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>
}) {
  const currentUser = await getCurrentUser()
  if (currentUser?.role === 'admin') redirect('/admin')

  const { mode } = await searchParams
  const isSignUp = mode === 'sign-up'
  const isBootstrap = Boolean(currentUser)

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-5 py-10">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="grid size-16 place-items-center rounded-2xl bg-logo-surface p-2">
          <Image
            src="/images/kledje-logo.jpeg"
            alt="كليدج"
            width={64}
            height={64}
            className="size-full object-contain"
          />
        </span>
        <h1 className="text-2xl font-bold">
          {isBootstrap
            ? 'تهيئة حساب المسؤول'
            : isSignUp
              ? 'إنشاء حساب'
              : 'دخول لوحة التحكم'}
        </h1>
      </div>

      <AuthForm
        mode={isBootstrap ? 'bootstrap' : isSignUp ? 'sign-up' : 'sign-in'}
      />

      {!currentUser && (
        <p className="text-center text-sm text-muted-foreground">
          {isSignUp ? 'عندك حساب؟ ' : 'مش عندك حساب؟ '}
          <Link
            href={isSignUp ? '/admin/sign-in' : '/admin/sign-in?mode=sign-up'}
            className="inline-flex min-h-11 items-center font-bold text-primary underline-offset-4 hover:underline"
          >
            {isSignUp ? 'سجلي دخولك' : 'أنشئي حساباً'}
          </Link>
        </p>
      )}
    </main>
  )
}
