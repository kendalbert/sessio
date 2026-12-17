import { createFileRoute, Link } from "@tanstack/react-router"
import { Button } from "@/components/ui/button"

export const Route = createFileRoute("/welcome")({
  component: WelcomePage,
})

function WelcomePage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-8 bg-white p-6 text-center text-slate-900">
      <img
        src="/assets/images/logo_début.svg"
        alt="Logo Sessio"
        className="h-24 w-auto"
      />

      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Bienvenue</h1>
        <p className="text-slate-600">
          Prêt à commencer votre session ?
        </p>
      </div>

      <Button
        asChild
        size="lg"
        className="w-full max-w-xs bg-blue-600 text-white hover:bg-blue-700"
      >
        <Link to="/login">Continuer</Link>
      </Button>
    </div>
  )
}