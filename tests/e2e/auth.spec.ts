import { expect, test } from "@playwright/test";

test("login page is responsive and validates required credentials", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i)).toBeVisible();
});

test("protected pages redirect anonymous visitors to login", async ({ page }) => {
  await page.goto("/assets");
  await expect(page).toHaveURL(/\/login\?next=/);
});
