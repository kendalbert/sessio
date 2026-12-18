import { expect, type Page } from "@playwright/test"

export async function signUpNewUser(
  page: Page,
  name: string,
  email: string,
  password: string,
) {
  await page.goto("/signup")

  await page.getByTestId("full-name-input").fill(name)
  await page.getByTestId("email-input").fill(email)
  await page.getByTestId("password-input").fill(password)
  await page.getByTestId("confirm-password-input").fill(password)
  await page.getByRole("button", { name: "Créer un compte" }).click()
  await page.waitForURL("/app")
  await expect(page.getByRole("heading", { name: /^Bonjour .+/ })).toBeVisible()
  // New accounts are logged in automatically; clear the session for tests
  // that continue with the unauthenticated password-recovery flow.
  await page.evaluate(() => localStorage.removeItem("access_token"))
}

export async function logInUser(page: Page, email: string, password: string) {
  await page.goto("/login")

  await page.getByTestId("email-input").fill(email)
  await page.getByTestId("password-input").fill(password)
  await page.getByRole("button", { name: "Se connecter" }).click()
  await page.waitForURL("/app")
  await expect(page.getByRole("heading", { name: /^Bonjour .+/ })).toBeVisible()
}
