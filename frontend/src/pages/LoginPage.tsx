import { zodResolver } from "@hookform/resolvers/zod"
import { Link as RouterLink } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type { Body_login_login_access_token as AccessToken } from "@/client"
import { AuthLayout } from "@/components/auth/AuthLayout"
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
import useAuth from "@/hooks/useAuth"

const formSchema = z.object({
  username: z.email({ message: "Adresse e-mail invalide" }),
  password: z.string().min(1, { message: "Le mot de passe est requis" }),
}) satisfies z.ZodType<AccessToken>

type FormData = z.infer<typeof formSchema>

export function LoginPage() {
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
    <AuthLayout title="Bienvenue">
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
                <FormLabel className="text-xs font-semibold text-sessio-ink">
                  Adresse e-mail
                </FormLabel>
                <FormControl>
                  <Input
                    data-testid="email-input"
                    placeholder="nom@exemple.fr"
                    type="email"
                    autoComplete="username"
                    className="h-11 rounded-xl border-slate-300 bg-white text-sessio-ink placeholder:text-slate-400 dark:bg-white"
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
                <FormLabel className="text-xs font-semibold text-sessio-ink">
                  Mot de passe
                </FormLabel>
                <FormControl>
                  <PasswordInput
                    data-testid="password-input"
                    autoComplete="current-password"
                    placeholder="Saisissez votre mot de passe"
                    className="h-11 rounded-xl border-slate-300 bg-white text-sessio-ink placeholder:text-slate-400 dark:bg-white"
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
              className="text-xs font-medium text-sessio-secondary underline underline-offset-2 hover:opacity-80"
            >
              Mot de passe oublié ?
            </RouterLink>
          </div>

          <div className="mt-2 flex flex-col gap-3">
            <LoadingButton
              type="submit"
              loading={loginMutation.isPending}
              className="w-full"
            >
              <span>Se connecter</span>
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </LoadingButton>

            <Button asChild type="button" variant="outline" className="w-full">
              <RouterLink to="/signup">Créer un compte</RouterLink>
            </Button>
          </div>
          <RouterLink
            to="/welcome"
            className="text-center text-sm text-sessio-secondary-strong underline"
          >
            Retour à la bienvenue
          </RouterLink>
        </form>
      </Form>
    </AuthLayout>
  )
}
