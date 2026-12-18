import { expect, test } from "@playwright/test"

import { createUser } from "./utils/privateApi"
import { randomEmail, randomPassword } from "./utils/random"
import { logInUser } from "./utils/user"

test.use({ storageState: { cookies: [], origins: [] } })

test("active session hides navigation and is restored after refresh", async ({
  page,
}) => {
  const email = randomEmail()
  const password = randomPassword()
  await createUser({ email, password })
  await logInUser(page, email, password)

  await page.getByRole("button", { name: "Ouvrir la pause active" }).click()
  await page.getByRole("button", { name: /Sessio en solo/ }).click()
  await page.getByRole("button", { name: "Commencer la séance" }).click()

  await expect(
    page.getByRole("button", { name: "Passer le mouvement" }),
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Passer le mouvement" }),
  ).toBeInViewport()
  await expect(
    page.getByRole("progressbar", { name: "Progression de la session" }),
  ).toBeVisible()
  await expect(page.getByTestId("participant-avatars")).toBeVisible()
  await expect
    .poll(async () =>
      page.getByTestId("participant-avatars").evaluate((node) => {
        const canvas = node as HTMLCanvasElement
        const context = canvas.getContext("2d")
        if (!context || canvas.width === 0 || canvas.height === 0) return 0
        const pixels = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        ).data
        let visible = 0
        for (let index = 3; index < pixels.length; index += 4) {
          if (pixels[index] > 0) visible += 1
        }
        return visible
      }),
    )
    .toBeGreaterThan(100)
  await expect(page.getByText(/^Mouvement \d+ \/ \d+$/)).toHaveCount(0)
  await expect(
    page.getByText("Animation et détection", { exact: false }),
  ).toHaveCount(0)
  await expect(
    page.getByText("Synchronisation automatique", { exact: false }),
  ).toHaveCount(0)
  await expect(page.getByText(/Participants \(/)).toHaveCount(0)
  await expect(page.getByTestId("avatar-name")).toHaveCount(0)
  const progressFill = page.getByTestId("session-progress-fill")
  const initialWidth = await progressFill.evaluate((node) =>
    Number.parseFloat((node as HTMLElement).style.width),
  )
  await expect
    .poll(() =>
      progressFill.evaluate((node) =>
        Number.parseFloat((node as HTMLElement).style.width),
      ),
    )
    .toBeGreaterThan(initialWidth)
  await expect(page.locator("#sessio-panel-active-pause")).not.toHaveAttribute(
    "inert",
    "",
  )
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" }),
  ).toHaveCount(0)
  await expect(
    page.getByRole("button", { name: "Reprendre ma salle" }),
  ).toHaveCount(0)

  await page.reload()

  await expect(
    page.getByRole("button", { name: "Passer le mouvement" }),
  ).toBeVisible()
  await expect(page.locator("#sessio-panel-active-pause")).not.toHaveAttribute(
    "inert",
    "",
  )
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" }),
  ).toHaveCount(0)
  await expect(
    page.getByRole("button", { name: "Reprendre ma salle" }),
  ).toHaveCount(0)
  await expect(page.locator("#sessio-panel-active-pause")).toBeInViewport({
    ratio: 0.99,
  })

  page.once("dialog", (dialog) => void dialog.accept())
  await page.getByRole("button", { name: "Quitter", exact: true }).click()
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" }),
  ).toBeVisible()
})

test("group waiting room lists participants and shows names under avatars", async ({
  page,
}) => {
  const email = randomEmail()
  const password = randomPassword()
  await createUser({ email, password })
  await logInUser(page, email, password)

  await page.getByRole("button", { name: "Ouvrir la pause active" }).click()
  await page.getByRole("button", { name: "Créer une salle" }).click()

  const participantsHeading = page.getByRole("heading", {
    name: "Participants (1)",
  })
  await expect(participantsHeading).toBeVisible()
  await expect(
    participantsHeading.locator("..").getByText("Test User"),
  ).toBeVisible()
  await expect(page.getByText("Code à partager")).toBeVisible()
  const quitButton = page.getByRole("button", { name: "Quitter", exact: true })
  const modeBadge = page.getByText("Mode collectif")
  await expect(quitButton).toBeVisible()
  const quitBox = await quitButton.boundingBox()
  const modeBox = await modeBadge.boundingBox()
  expect(quitBox && modeBox && quitBox.x < modeBox.x).toBe(true)
  expect(quitBox && modeBox && Math.abs(quitBox.y - modeBox.y) < 24).toBe(true)

  await page.getByRole("button", { name: "Commencer la séance" }).click()

  const avatarName = page.getByTestId("avatar-name").filter({
    hasText: "Test User",
  })
  await expect(avatarName).toBeVisible()
  await expect(avatarName).toHaveCSS("opacity", "1")
  await expect(page.getByText("Code à partager")).toHaveCount(0)
  await expect(page.getByText(/^Salle \d{4}$/)).toHaveCount(0)
  await expect(
    page.getByRole("button", { name: "Partager le code" }),
  ).toHaveCount(0)

  page.once("dialog", (dialog) => void dialog.accept())
  await page.getByRole("button", { name: "Quitter", exact: true }).click()
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" }),
  ).toBeVisible()
})
