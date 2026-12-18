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
  await page
    .getByRole("button", { name: /Quitter la séance|Fermer la salle/ })
    .click()
  await expect(
    page.getByRole("navigation", { name: "Navigation principale" }),
  ).toBeVisible()
})
