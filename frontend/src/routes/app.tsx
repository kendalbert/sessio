import { createFileRoute, redirect } from "@tanstack/react-router"
import { isLoggedIn } from "@/lib/auth"
import { AppPage } from "@/pages/AppPage"

export const Route = createFileRoute("/app")({
  beforeLoad: () => {
    if (!isLoggedIn()) {
      throw redirect({ to: "/login" })
    }
  },
  component: AppPage,
  head: () => ({ meta: [{ title: "Sessio" }] }),
})
