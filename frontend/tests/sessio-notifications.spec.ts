import { expect, test } from "@playwright/test"

test("notification preferences persist locally after a reload", async ({
  page,
}) => {
  await page.goto("/app")
  const openPreferences = async () => {
    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("button", { name: "Paramètres", exact: true })
      .click()
    await page
      .getByRole("region", { name: "Préférences et calendrier" })
      .getByRole("button", { name: /^Notifications/ })
      .click()
  }
  await openPreferences()
  const push = page.getByRole("switch", { name: "Notifications push" })
  const daily = page.getByRole("switch", { name: "Rappels quotidiens" })
  const emails = page.getByRole("switch", { name: "Notifications par e-mail" })
  // Use native inputs; checking labels also exercises the visible switch.
  await expect(push).not.toBeChecked()
  await page.getByText("Notifications push", { exact: true }).click()
  await page.getByText("Rappels quotidiens", { exact: true }).click()
  await expect(push).toBeChecked()
  await expect(daily).toBeChecked()
  await expect(emails).not.toBeChecked()
  await page.reload()
  await openPreferences()
  await expect(push).toBeChecked()
  await expect(daily).toBeChecked()
  await expect(emails).not.toBeChecked()
  await page.getByText("Notifications push", { exact: true }).click()
  await expect(push).not.toBeChecked()
})

test("home bell displays the inbox and marks a message as read", async ({
  page,
}) => {
  const entry = {
    id: "00000000-0000-4000-8000-000000000001",
    title: "Test notification",
    message: "Test message",
    created_at: "2026-01-01T12:00:00Z",
    is_read: false,
  }
  // Isolate this UI test from shared development account notifications.
  await page.route(/\/api\/v1\/notifications\/$/, async (route) => {
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, PATCH, OPTIONS",
      "access-control-allow-headers": "authorization, content-type",
    }
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers })
      return
    }
    if (route.request().method() === "PATCH") {
      expect(route.request().postDataJSON()).toEqual({
        notification_id: entry.id,
        is_read: true,
      })
      entry.is_read = true
      await route.fulfill({ json: entry, headers })
      return
    }
    await route.fulfill({ json: [entry], headers })
  })
  await page.goto("/app")
  const bell = page.getByTestId("sessio-notification-bell")
  await expect(bell).toHaveAttribute("aria-label", "Notifications (1 non lues)")
  await bell.click()
  const inbox = page.getByRole("dialog", { name: "Notifications" })
  await expect(inbox.getByText("Test notification")).toBeVisible()
  await inbox.getByRole("button", { name: "Marquer comme lue" }).click()
  await expect(inbox.getByText("0 non lue(s)")).toBeVisible()
  await expect(
    inbox.getByRole("button", { name: "Marquer comme lue" }),
  ).toHaveCount(0)
  await page.keyboard.press("Escape")
  await expect(inbox).not.toBeVisible()
  await expect(bell).toHaveAttribute("aria-label", "Notifications")
})
