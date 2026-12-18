import { createFileRoute, redirect } from "@tanstack/react-router"
import { z } from "zod"

import { isLoggedIn } from "@/lib/auth"
import { ResetPasswordPage } from "@/pages/ResetPasswordPage"

const searchSchema = z.object({
  token: z.string().catch(""),
})

export const Route = createFileRoute("/reset-password")({
  validateSearch: searchSchema,
  beforeLoad: ({ search }) => {
    if (isLoggedIn()) {
      throw redirect({ to: "/app", replace: true })
    }
    if (!search.token) {
      throw redirect({ to: "/login" })
    }
  },
  component: ResetPasswordRoute,
  head: () => ({
    meta: [{ title: "Réinitialiser le mot de passe - Sessio" }],
  }),
})

function ResetPasswordRoute() {
  const { token } = Route.useSearch()
  return <ResetPasswordPage token={token} />
}
