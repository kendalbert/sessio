import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import {
  type Body_login_login_access_token as AccessToken,
  LoginService,
  type SessioUserPublic,
  type UserRegister,
  UsersService,
} from "@/client"
import { clearAccessToken, isLoggedIn, setAccessToken } from "@/lib/auth"
import { handleError } from "@/utils"
import useCustomToast from "./useCustomToast"

const useAuth = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { showErrorToast } = useCustomToast()

  const { data: user } = useQuery<SessioUserPublic | null, Error>({
    queryKey: ["currentUser"],
    queryFn: async () => (await UsersService.readUserMe()).data,
    enabled: isLoggedIn(),
  })

  const showAuthError = (message: string) => {
    const translations: Record<string, string> = {
      "Incorrect email or password": "Adresse e-mail ou mot de passe incorrect",
      "Inactive user": "Ce compte est désactivé",
      "The user with this email already exists in the system":
        "Un compte existe déjà avec cette adresse e-mail",
    }
    showErrorToast(translations[message] ?? message)
  }

  const login = async (data: AccessToken) => {
    const response = await LoginService.loginAccessToken({
      body: data,
    })
    // Never reuse another account's cached profile or session data.
    await queryClient.cancelQueries()
    queryClient.removeQueries()
    setAccessToken(response.data.access_token)
  }

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: () => {
      navigate({ to: "/app", replace: true })
    },
    onError: handleError.bind(showAuthError),
  })

  const signUpMutation = useMutation({
    mutationFn: async (data: UserRegister) => {
      await UsersService.registerUser({ body: data })
      await login({ username: data.email, password: data.password })
    },
    onSuccess: () => {
      navigate({ to: "/app", replace: true })
    },
    onError: handleError.bind(showAuthError),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] })
    },
  })

  const logout = () => {
    clearAccessToken()
    void queryClient.cancelQueries()
    queryClient.clear()
    navigate({ to: "/login", replace: true })
  }

  return {
    signUpMutation,
    loginMutation,
    logout,
    user,
  }
}

export default useAuth
