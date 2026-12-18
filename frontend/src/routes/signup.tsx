import { createFileRoute, redirect } from "@tanstack/react-router"

import { isLoggedIn } from "@/lib/auth"
import { SignUpPage } from "@/pages/SignUpPage"

export const Route = createFileRoute("/signup")({
  component: SignUpPage,
  beforeLoad: () => {
    if (isLoggedIn()) {
      throw redirect({ to: "/app", replace: true })
    }
  },
  head: () => ({
    meta: [{ title: "Inscription - Sessio" }],
  }),
})
