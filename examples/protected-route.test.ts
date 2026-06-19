/**
 * examples/protected-route.test.ts
 *
 * Example Playwright test that uses the authenticatedPage fixture from
 * fixtures/auth.ts to verify that a protected route is accessible after
 * Auth0 token injection.
 *
 * Before running:
 *   1. Copy .env.example to .env and fill in your Auth0 + app values.
 *   2. npm install
 *   3. npx playwright install chromium
 *   4. npx playwright test examples/protected-route.test.ts
 */

import { test, expect } from '../fixtures/auth';

test('protected dashboard is accessible after token injection', async ({
  authenticatedPage,
}) => {
  // The fixture has already navigated to the protected route.
  // Assert the page did not redirect back to a login page.
  await expect(authenticatedPage).not.toHaveURL(/login/);
});

test('authenticated user sees their content', async ({
  authenticatedPage,
}) => {
  // Replace the selector below with a locator that exists only when
  // the user is logged in (e.g. a user avatar, a "Log out" button, etc.)
  const loggedInIndicator = authenticatedPage.locator('[data-testid="user-menu"]');
  await expect(loggedInIndicator).toBeVisible();
});
