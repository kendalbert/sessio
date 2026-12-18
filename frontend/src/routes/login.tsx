import { createFileRoute, redirect } from "@tanstack/react-router"

import { isLoggedIn } from "@/lib/auth"
import { LoginPage } from "@/pages/LoginPage"

export const Route = createFileRoute("/login")({
  component: LoginPage,
  beforeLoad: () => {
    if (isLoggedIn()) {
      throw redirect({ to: "/app", replace: true })
    }
  },
  head: () => ({
    meta: [{ title: "Connexion - Sessio" }],
  }),
})
