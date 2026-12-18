import { createFileRoute, redirect } from "@tanstack/react-router"

import { isLoggedIn } from "@/lib/auth"
import { WelcomePage } from "@/pages/WelcomePage"

export const Route = createFileRoute("/welcome")({
  component: WelcomePage,
  beforeLoad: () => {
    if (isLoggedIn()) {
      throw redirect({ to: "/app", replace: true })
    }
  },
  head: () => ({ meta: [{ title: "Bienvenue - Sessio" }] }),
})
