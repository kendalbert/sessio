import { expect, test } from "@playwright/test"

test("Sessio changes tabs without changing URL or making API requests", async ({
  page,
}) => {
  await page.goto("/app")
  // Wait for the real authenticated profile before measuring navigation.
  await expect(page.getByRole("heading", { name: /^Bonjour .+/ })).toBeVisible()
  // Statistics and badges now preload once, independently of tab selection.
  await expect(page.getByTestId("sessio-statistics")).toHaveAttribute(
    "data-ready",
    "true",
  )
  await expect(page.getByTestId("sessio-avatar")).toHaveAttribute(
    "data-ready",
    "true",
  )
  await expect(page.getByTestId("sessio-notification-bell")).toHaveAttribute(
    "data-ready",
    "true",
  )
  const apiRequests: string[] = []
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/v1/")) {
      apiRequests.push(`${request.method()} ${request.url()}`)
    }
  })

  const nav = page.getByRole("navigation", { name: "Navigation principale" })
  for (const [label, id] of [
    ["Statistiques", "statistics"],
    ["Avatar", "avatar"],
    ["Accueil", "home"],
    ["Pause active", "active-pause"],
    ["Paramètres", "settings"],
    ["Accueil", "home"],
  ]) {
    await nav.getByRole("button", { name: label, exact: true }).click()
    await expect(
      nav.getByRole("button", { name: label, exact: true }),
    ).toHaveAttribute("aria-current", "page")
    await expect(page.locator(`#sessio-panel-${id}`)).not.toHaveAttribute(
      "inert",
      "",
    )
    await expect(page.locator(`#sessio-panel-${id}`)).toBeInViewport({
      ratio: 0.99,
    })
    await expect(page.locator(".sessio-page[inert]")).toHaveCount(4)
    await expect(page.locator(".sessio-page")).toHaveCount(5)
    await expect(page).toHaveURL(/\/app\/?$/)
  }

  await page.getByRole("button", { name: "Ouvrir la pause active" }).click()
  await expect(
    nav.getByRole("button", { name: "Pause active", exact: true }),
  ).toHaveAttribute("aria-current", "page")
  await expect(page.locator("#sessio-panel-active-pause")).toBeInViewport({
    ratio: 0.99,
  })
  expect(apiRequests).toEqual([])
})

test.describe("Sessio authentication", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("requires a session to access /app", async ({ page }) => {
    await page.goto("/app")
    await expect(page).toHaveURL(/\/login\/?$/)
  })
})
