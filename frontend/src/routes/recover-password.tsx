import { createFileRoute, redirect } from "@tanstack/react-router"

import { isLoggedIn } from "@/lib/auth"
import { RecoverPasswordPage } from "@/pages/RecoverPasswordPage"

export const Route = createFileRoute("/recover-password")({
  component: RecoverPasswordPage,
  beforeLoad: () => {
    if (isLoggedIn()) {
      throw redirect({ to: "/app", replace: true })
    }
  },
  head: () => ({
    meta: [{ title: "Mot de passe oublié - Sessio" }],
  }),
})
