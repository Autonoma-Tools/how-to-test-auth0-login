/**
 * fixtures/auth.ts
 *
 * Playwright test fixture that mints an Auth0 access token via the Resource
 * Owner Password grant, then injects it into localStorage using the Auth0
 * SPA SDK key format before navigating to a protected route.
 *
 * Required environment variables (copy .env.example → .env):
 *   AUTH0_DOMAIN        e.g. dev-xxxx.us.auth0.com
 *   AUTH0_CLIENT_ID     application client ID from Auth0 dashboard
 *   AUTH0_CLIENT_SECRET application client secret (confidential apps only)
 *   AUTH0_AUDIENCE      API identifier, e.g. https://your-api-identifier
 *   TEST_USER_EMAIL     test account email (non-production tenant only)
 *   TEST_USER_PASSWORD  test account password
 *
 * Usage:
 *   import { test, expect } from '../fixtures/auth';
 *
 *   test('protected page loads', async ({ authenticatedPage }) => {
 *     await expect(authenticatedPage.locator('h1')).toBeVisible();
 *   });
 */

import { test as base, Page } from '@playwright/test';

// ---- Types ----

/** Shape of a successful Auth0 /oauth/token ROP response. */
interface Auth0TokenResponse {
  access_token: string;
  id_token: string;
  token_type: string;
  expires_in: number;
}

/** Shape of the object Auth0's SPA SDK writes to localStorage. */
interface Auth0LocalStorageEntry {
  body: {
    access_token: string;
    id_token: string;
    token_type: string;
    expires_in: number;
    decodedToken: {
      claims: Record<string, unknown>;
      user: Record<string, unknown>;
    };
  };
  expiresAt: number;
}

// ---- Fixture type declaration ----

type AuthFixtures = {
  /** A Playwright Page with Auth0 token already injected; ready to navigate to protected routes. */
  authenticatedPage: Page;
};

// ---- Token fetch helper ----

/**
 * Calls Auth0's /oauth/token endpoint with the Resource Owner Password grant
 * and returns the raw token response.
 */
async function fetchAuth0Token(): Promise<Auth0TokenResponse> {
  const domain = process.env.AUTH0_DOMAIN;
  const clientId = process.env.AUTH0_CLIENT_ID;
  const clientSecret = process.env.AUTH0_CLIENT_SECRET;
  const audience = process.env.AUTH0_AUDIENCE;
  const username = process.env.TEST_USER_EMAIL;
  const password = process.env.TEST_USER_PASSWORD;

  const missing = [
    ['AUTH0_DOMAIN', domain],
    ['AUTH0_CLIENT_ID', clientId],
    ['AUTH0_CLIENT_SECRET', clientSecret],
    ['AUTH0_AUDIENCE', audience],
    ['TEST_USER_EMAIL', username],
    ['TEST_USER_PASSWORD', password],
  ]
    .filter(([, v]) => !v)
    .map(([k]) => k);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. ` +
        'Copy .env.example to .env and fill in the values.'
    );
  }

  const url = `https://${domain}/oauth/token`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'password',
      username,
      password,
      client_id: clientId,
      client_secret: clientSecret,
      audience,
      scope: 'openid profile email',
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Auth0 token request failed (${response.status} ${response.statusText}): ${errorBody}`
    );
  }

  return response.json() as Promise<Auth0TokenResponse>;
}

// ---- Fixture definition ----

/**
 * Extended Playwright `test` that provides an `authenticatedPage` fixture.
 *
 * The fixture:
 *   1. Fetches an Auth0 access token via the ROP grant.
 *   2. Navigates to a blank page so localStorage is accessible.
 *   3. Injects the token into localStorage using the Auth0 SPA SDK key format:
 *      @@auth0spajs@@::{clientId}::{audience}::openid profile email
 *   4. Navigates to the protected route defined by PLAYWRIGHT_PROTECTED_URL
 *      (falls back to "/" if unset — override in your playwright.config.ts).
 */
export const test = base.extend<AuthFixtures>({
  authenticatedPage: async ({ page }, use) => {
    const clientId = process.env.AUTH0_CLIENT_ID!;
    const audience = process.env.AUTH0_AUDIENCE!;

    // 1. Fetch the token from Auth0
    const tokenResponse = await fetchAuth0Token();

    // 2. Build the localStorage key the Auth0 SPA SDK expects.
    //    The key format is: @@auth0spajs@@::{clientId}::{audience}::{scope}
    //    Inspect your browser's localStorage after a real login to confirm the
    //    exact key your app writes.
    const storageKey = `@@auth0spajs@@::${clientId}::${audience}::openid profile email`;

    // 3. Build the localStorage value.
    //    decodedToken.claims / user are decoded from the JWT at runtime by the
    //    SDK. We set them to empty objects here; Auth0's SPA SDK re-hydrates
    //    them from the stored tokens on page load.
    const storageValue: Auth0LocalStorageEntry = {
      body: {
        access_token: tokenResponse.access_token,
        id_token: tokenResponse.id_token,
        token_type: tokenResponse.token_type,
        expires_in: tokenResponse.expires_in,
        decodedToken: {
          claims: {},
          user: {},
        },
      },
      // expiresAt is a Unix timestamp (seconds)
      expiresAt: Math.floor(Date.now() / 1000) + tokenResponse.expires_in,
    };

    // 4. Navigate to a minimal page so we can set localStorage.
    //    We use "about:blank" and then set localStorage before the real navigation
    //    to avoid a CSP rejection on some apps.
    const appOrigin = process.env.PLAYWRIGHT_APP_ORIGIN ?? 'http://localhost:3000';
    await page.goto(appOrigin);

    // 5. Inject the token into localStorage.
    await page.evaluate(
      ([key, value]: [string, string]) => {
        window.localStorage.setItem(key, value);
      },
      [storageKey, JSON.stringify(storageValue)]
    );

    // 6. Navigate to the protected route. After this navigation the app should
    //    read localStorage, find the token, and render as authenticated.
    const protectedPath =
      process.env.PLAYWRIGHT_PROTECTED_PATH ?? '/dashboard';
    await page.goto(`${appOrigin}${protectedPath}`);

    // 7. Hand the authenticated page to the test.
    await use(page);
  },
});

export { expect } from '@playwright/test';
