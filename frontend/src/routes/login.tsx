import { zodResolver } from "@hookform/resolvers/zod"
import {
  createFileRoute,
  Link as RouterLink,
  redirect,
} from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type { Body_login_login_access_token as AccessToken } from "@/client"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { LoadingButton } from "@/components/ui/loading-button"
import { PasswordInput } from "@/components/ui/password-input"
import useAuth, { isLoggedIn } from "@/hooks/useAuth"

const formSchema = z.object({
  username: z.email({ message: "Adresse e-mail invalide" }),
  password: z.string().min(1, { message: "Le mot de passe est requis" }),
}) satisfies z.ZodType<AccessToken>

type FormData = z.infer<typeof formSchema>

export const Route = createFileRoute("/login")({
  component: Login,
  beforeLoad: async () => {
    if (isLoggedIn()) {
      throw redirect({
        to: "/app",
      })
    }
  },
  head: () => ({
    meta: [
      {
        title: "Connexion - Sessio",
      },
    ],
  }),
})

function Login() {
  const { loginMutation } = useAuth()

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      username: "",
      password: "",
    },
  })

  const onSubmit = (data: FormData) => {
    if (loginMutation.isPending) return
    loginMutation.mutate(data)
  }

  return (
    <div className="flex min-h-svh w-full justify-center bg-[#f4f4f5] px-4 pt-6 pb-10">
      <div className="flex w-full max-w-sm flex-col">
        <div className="mt-6 flex min-h-28 flex-col items-center justify-center">
          <img
            src="/assets/images/connexion.svg"
            alt="Logo Sessio"
            className="h-24 w-auto object-contain"
          />
        </div>

        <h1 className="mt-6 text-left text-3xl font-bold tracking-tight text-[#1e1b2e]">
          Bienvenue
        </h1>

        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
            className="mt-5 flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold text-[#1e1b2e]">
                    Adresse e-mail
                  </FormLabel>
                  <FormControl>
                    <Input
                      data-testid="email-input"
                      placeholder="nom@exemple.fr"
                      type="email"
                      autoComplete="username"
                      className="h-11 rounded-xl border-slate-300 bg-white text-[#1e1b2e] placeholder:text-slate-400 dark:bg-white"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold text-[#1e1b2e]">
                    Mot de passe
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      data-testid="password-input"
                      autoComplete="current-password"
                      placeholder="Saisissez votre mot de passe"
                      className="h-11 rounded-xl border-slate-300 bg-white text-[#1e1b2e] placeholder:text-slate-400 dark:bg-white"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            <div className="-mt-1 flex justify-end">
              <RouterLink
                to="/recover-password"
                className="text-xs font-medium text-[#5a4fcf] underline underline-offset-2 hover:opacity-80"
              >
                Mot de passe oublié ?
              </RouterLink>
            </div>

            <div className="mt-2 flex flex-col gap-3">
              <LoadingButton
                type="submit"
                loading={loginMutation.isPending}
                className="h-11 w-full rounded-xl bg-[#e8622a] text-sm font-semibold text-white hover:bg-[#d55520]"
              >
                <span>Se connecter</span>
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </LoadingButton>

              <Button
                asChild
                type="button"
                variant="outline"
                className="h-11 w-full rounded-xl border-[#8c84d8] bg-[#f5f4fc] dark:bg-[#f5f4fc] dark:hover:bg-[#eceaf8] text-sm font-semibold text-[#4840a8] hover:bg-[#eceaf8]"
              >
                <RouterLink to="/signup">Créer un compte</RouterLink>
              </Button>

              <Button
                type="button"
                disabled
                className="h-11 w-full rounded-xl bg-[#f7b5d6] text-sm font-semibold text-[#1e1b2e] hover:bg-[#f29ec8]"
              >
                Continuer hors ligne (à venir)
              </Button>
            </div>
            <RouterLink
              to="/welcome"
              className="text-center text-sm text-[#4840a8] underline"
            >
              Retour à la bienvenue
            </RouterLink>
          </form>
        </Form>
      </div>
    </div>
  )
}
