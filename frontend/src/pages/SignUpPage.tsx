import { zodResolver } from "@hookform/resolvers/zod"
import { Link as RouterLink } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { AuthLayout } from "@/components/auth/AuthLayout"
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

const formSchema = z
  .object({
    email: z.email({ message: "Adresse e-mail invalide" }),
    full_name: z
      .string()
      .trim()
      .min(1, { message: "Le nom est requis" })
      .max(30, { message: "Le nom doit contenir au maximum 30 caractères" }),
    password: z
      .string()
      .min(1, { message: "Le mot de passe est requis" })
      .min(8, {
        message: "Le mot de passe doit contenir au moins 8 caractères",
      })
      .max(128, {
        message: "Le mot de passe doit contenir au maximum 128 caractères",
      }),
    confirm_password: z
      .string()
      .min(1, { message: "La confirmation est requise" }),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirm_password"],
  })

type FormData = z.infer<typeof formSchema>

export function SignUpPage() {
  const { signUpMutation } = useAuth()
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      email: "",
      full_name: "",
      password: "",
      confirm_password: "",
    },
  })

  const onSubmit = (data: FormData) => {
    if (signUpMutation.isPending) return
    const { confirm_password: _confirmPassword, ...submitData } = data
    signUpMutation.mutate(submitData)
  }

  return (
    <AuthLayout title="Créer un compte">
      <Form {...form}>
        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-6 flex flex-col gap-5"
        >
          <div className="grid gap-4">
            <FormField
              control={form.control}
              name="full_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold text-[#1e1b2e]">
                    Nom complet
                  </FormLabel>
                  <FormControl>
                    <Input
                      data-testid="full-name-input"
                      placeholder="Votre nom"
                      autoComplete="name"
                      maxLength={30}
                      type="text"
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
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold text-[#1e1b2e]">
                    Adresse e-mail
                  </FormLabel>
                  <FormControl>
                    <Input
                      data-testid="email-input"
                      placeholder="nom@exemple.fr"
                      autoComplete="email"
                      type="email"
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
                      placeholder="Au moins 8 caractères"
                      autoComplete="new-password"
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
              name="confirm_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold text-[#1e1b2e]">
                    Confirmer le mot de passe
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      data-testid="confirm-password-input"
                      placeholder="Ressaisissez votre mot de passe"
                      autoComplete="new-password"
                      className="h-11 rounded-xl border-slate-300 bg-white text-[#1e1b2e] placeholder:text-slate-400 dark:bg-white"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            <LoadingButton
              type="submit"
              className="h-11 w-full rounded-xl bg-[#e8622a] text-sm font-semibold text-white hover:bg-[#d55520]"
              loading={signUpMutation.isPending}
            >
              Créer un compte
            </LoadingButton>
          </div>

          <div className="text-center text-sm text-[#1e1b2e]">
            Vous avez déjà un compte ?{" "}
            <RouterLink
              to="/login"
              className="font-medium text-[#4840a8] underline underline-offset-4"
            >
              Se connecter
            </RouterLink>
          </div>
        </form>
      </Form>
    </AuthLayout>
  )
}
