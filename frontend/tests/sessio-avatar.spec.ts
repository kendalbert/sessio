import { expect, test } from "@playwright/test"

import { createUser } from "./utils/privateApi"
import { randomEmail, randomPassword } from "./utils/random"
import { logInUser } from "./utils/user"

test.use({ storageState: { cookies: [], origins: [] } })

test("avatar page shows animated hero, textured grid and toolbar icon", async ({
  page,
}) => {
  const email = randomEmail()
  const password = randomPassword()
  await createUser({ email, password })
  await logInUser(page, email, password)

  await page.getByRole("button", { name: "Avatar", exact: true }).click()
  await expect(page.getByTestId("sessio-avatar")).toHaveAttribute(
    "data-ready",
    "true",
  )
  const panel = page.locator("#sessio-panel-avatar")
  await expect(panel.getByRole("heading", { name: "Mon Avatar" })).toBeVisible()
  await expect(
    panel.getByText("Personnalise ton compagnon", { exact: false }),
  ).toHaveCount(0)
  await expect(
    panel.getByText("Les avatars du catalogue sont achetés", {
      exact: false,
    }),
  ).toHaveCount(0)

  const preview = panel.getByTestId("avatar-preview")
  await expect(preview).toBeVisible()
  await expect
    .poll(() =>
      preview.evaluate((node) => {
        const canvas = node as HTMLCanvasElement
        const context = canvas.getContext("2d")
        if (!context) return 0
        const data = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        ).data
        let pixels = 0
        for (let index = 3; index < data.length; index += 4) {
          if (data[index] > 0) pixels += 1
        }
        return pixels
      }),
    )
    .toBeGreaterThan(100)

  const grid = panel.locator("ul.grid")
  await expect(grid).toBeVisible()
  const columns = await grid.evaluate(
    (node) => getComputedStyle(node).gridTemplateColumns.split(" ").length,
  )
  expect(columns).toBe(3)

  await expect
    .poll(() =>
      panel
        .getByTestId("sessio-avatar")
        .locator("canvas")
        .evaluateAll((nodes) =>
          nodes.slice(1).every((node) => {
            const canvas = node as HTMLCanvasElement
            const context = canvas.getContext("2d")
            if (!context) return false
            const data = context.getImageData(
              0,
              0,
              canvas.width,
              canvas.height,
            ).data
            for (let index = 3; index < data.length; index += 4) {
              if (data[index] > 0) return true
            }
            return false
          }),
        ),
    )
    .toBe(true)

  const navPortrait = page.locator("#sessio-nav-avatar canvas")
  await expect(navPortrait).toHaveCount(1)
  await expect
    .poll(() =>
      navPortrait.evaluate((node) => {
        const canvas = node as HTMLCanvasElement
        const context = canvas.getContext("2d")
        if (!context) return 0
        const data = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        ).data
        let pixels = 0
        for (let index = 3; index < data.length; index += 4) {
          if (data[index] > 0) pixels += 1
        }
        return pixels
      }),
    )
    .toBeGreaterThan(100)

  await panel.getByRole("button", { name: "Acheter Cosmo, 5 PA" }).click()
  await expect(page.getByRole("dialog")).toContainText("Acheter Cosmo")
  await expect(page.getByRole("dialog")).toContainText("Il te manque 5 PA")
  await page.getByRole("button", { name: "Annuler" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
})
