import { expect, type Page, test } from "@playwright/test"
import { firstSuperuser, firstSuperuserPassword } from "./config.ts"
import { randomPassword } from "./utils/random.ts"

test.use({ storageState: { cookies: [], origins: [] } })

const fillForm = async (page: Page, email: string, password: string) => {
  await page.getByTestId("email-input").fill(email)
  await page.getByTestId("password-input").fill(password)
}

const verifyInput = async (page: Page, testId: string) => {
  const input = page.getByTestId(testId)
  await expect(input).toBeVisible()
  await expect(input).toHaveText("")
  await expect(input).toBeEditable()
}

test("Inputs are visible, empty and editable", async ({ page }) => {
  await page.goto("/login")

  await verifyInput(page, "email-input")
  await verifyInput(page, "password-input")
})

test("Log In button is visible", async ({ page }) => {
  await page.goto("/login")

  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible()
})

test("Forgot Password link is visible", async ({ page }) => {
  await page.goto("/login")

  await expect(
    page.getByRole("link", { name: "Mot de passe oublié ?" }),
  ).toBeVisible()
})

test("Create account button keeps its text color on hover", async ({
  page,
}) => {
  await page.goto("/login")
  const link = page.getByRole("link", { name: "Créer un compte" })
  await expect(link).toHaveCSS("color", "rgb(72, 64, 168)")
  await link.hover()
  await expect(link).toHaveCSS("color", "rgb(72, 64, 168)")
})

test("Log in with valid email and password ", async ({ page }) => {
  await page.goto("/login")

  await fillForm(page, firstSuperuser, firstSuperuserPassword)
  await page.getByRole("button", { name: "Se connecter" }).click()

  await page.waitForURL("/app")

  await expect(page.getByRole("heading", { name: /^Bonjour .+/ })).toBeVisible()
})

test("Log in with invalid email", async ({ page }) => {
  await page.goto("/login")

  await fillForm(page, "invalidemail", firstSuperuserPassword)
  await page.getByRole("button", { name: "Se connecter" }).click()

  await expect(page.getByText("Adresse e-mail invalide")).toBeVisible()
})

test("Log in with invalid password", async ({ page }) => {
  const password = randomPassword()

  await page.goto("/login")
  await fillForm(page, firstSuperuser, password)
  await page.getByRole("button", { name: "Se connecter" }).click()

  await expect(
    page.getByText("Adresse e-mail ou mot de passe incorrect"),
  ).toBeVisible()
})

test("Successful log out", async ({ page }) => {
  await page.goto("/login")

  await fillForm(page, firstSuperuser, firstSuperuserPassword)
  await page.getByRole("button", { name: "Se connecter" }).click()

  await page.waitForURL("/app")

  await expect(page.getByRole("heading", { name: /^Bonjour .+/ })).toBeVisible()

  await page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("button", { name: "Paramètres", exact: true })
    .click()
  await page.getByRole("button", { name: "Se déconnecter" }).click()
  await page.waitForURL("/login")
  expect(
    await page.evaluate(() => localStorage.getItem("access_token")),
  ).toBeNull()
  await page.goto("/app")
  await expect(page).toHaveURL(/\/login$/)
})

test("Logged-out user cannot access protected routes", async ({ page }) => {
  await page.goto("/login")

  await fillForm(page, firstSuperuser, firstSuperuserPassword)
  await page.getByRole("button", { name: "Se connecter" }).click()

  await page.waitForURL("/app")

  await expect(page.getByRole("heading", { name: /^Bonjour .+/ })).toBeVisible()

  await page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("button", { name: "Paramètres", exact: true })
    .click()
  await page.getByRole("button", { name: "Se déconnecter" }).click()
  await page.waitForURL("/login")

  await page.goto("/app")
  await page.waitForURL("/login")
})

test("Redirects to /login when token is wrong", async ({ page }) => {
  await page.goto("/login")
  await page.evaluate(() => {
    localStorage.setItem("access_token", "invalid_token")
  })
  await page.goto("/app")
  await page.waitForURL("/login")
  await expect(page).toHaveURL("/login")
})

test("Authenticated user is redirected from root to /app", async ({ page }) => {
  await page.goto("/login")
  await fillForm(page, firstSuperuser, firstSuperuserPassword)
  await page.getByRole("button", { name: "Se connecter" }).click()
  await page.waitForURL("/app")
  await page.goto("/")
  await page.waitForURL("/app")
  await expect(page).toHaveURL(/\/app$/)
})

test("Welcome is the anonymous entry point", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveURL(/\/welcome$/)
  await page.getByRole("link", { name: "Continuer", exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
})

test("Session survives a reload", async ({ page }) => {
  await page.goto("/login")
  await fillForm(page, firstSuperuser, firstSuperuserPassword)
  await page.getByRole("button", { name: "Se connecter" }).click()
  await page.waitForURL("/app")
  await page.reload()
  await expect(page.getByRole("heading", { name: /^Bonjour .+/ })).toBeVisible()
  await expect(page).toHaveURL(/\/app$/)
})
