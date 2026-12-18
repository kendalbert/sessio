import type { ReactNode } from "react"

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <main className="flex min-h-svh w-full justify-center bg-sessio-bg px-4 pt-6 pb-10 text-sessio-ink">
      <div className="flex w-full max-w-sm flex-col">
        <div className="mt-6 flex min-h-28 flex-col items-center justify-center">
          <img
            src="/assets/images/connexion.svg"
            alt="Logo Sessio"
            className="h-24 w-auto object-contain"
          />
        </div>
        <h1 className="mt-6 text-left text-3xl font-bold tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-sessio-muted">{subtitle}</p>
        )}
        {children}
      </div>
    </main>
  )
}
