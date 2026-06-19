# how-to-test-auth0-login

Companion code for the Auth0 E2E testing guide: a shell script to mint an access token via the Resource Owner Password grant and a Playwright fixture that fetches and injects the token before tests run.

> Companion code for the Autonoma blog post: **[How to Test Auth0 Login in an E2E Suite](https://getautonoma.com/blog/how-to-test-auth0-login)**

## Requirements

- Node 20+
- `curl` (for `fetch-token.sh`)
- An Auth0 non-production tenant with the Password grant type enabled and a Default Directory set

## Quickstart

```bash
git clone https://github.com/Autonoma-Tools/how-to-test-auth0-login.git
cd how-to-test-auth0-login
cp .env.example .env   # fill in your Auth0 tenant values
npm install
npx playwright install chromium
```

### Mint a token with the shell script

```bash
source .env
bash fetch-token.sh
```

The script POSTs to `https://${AUTH0_DOMAIN}/oauth/token` with the Resource Owner Password grant and prints the full JSON response — including `access_token`, `id_token`, `token_type`, and `expires_in`.

### Run the Playwright fixture example

```bash
npx playwright test examples/protected-route.test.ts
```

The `authenticatedPage` fixture in `fixtures/auth.ts` fetches a fresh token before each test, injects it into `localStorage` using Auth0's SPA SDK key format, and navigates to the protected route specified by `PLAYWRIGHT_PROTECTED_PATH`.

## Project structure

```
how-to-test-auth0-login/
├── fetch-token.sh                       # Bash script: mint token via ROP grant
├── fixtures/
│   └── auth.ts                          # Playwright fixture: inject token before tests
├── examples/
│   └── protected-route.test.ts          # Example test using the fixture
├── .env.example                         # Template for required env vars
├── package.json
├── .gitignore
└── LICENSE
```

- `fetch-token.sh` — a self-contained curl script that exchanges credentials for an Auth0 access token. Good for quick manual checks and CI smoke tests.
- `fixtures/` — Playwright fixture that automates token minting and injection. Import `test` from here instead of `@playwright/test` in any test file that needs an authenticated page.
- `examples/` — runnable end-to-end test you can adapt to your app.

## Environment variables

Copy `.env.example` to `.env` and fill in the values. Never commit `.env`.

| Variable | Description |
|---|---|
| `AUTH0_DOMAIN` | Your Auth0 tenant domain, e.g. `dev-xxxx.us.auth0.com` |
| `AUTH0_CLIENT_ID` | Application client ID from the Auth0 dashboard |
| `AUTH0_CLIENT_SECRET` | Application client secret (confidential apps) |
| `AUTH0_AUDIENCE` | API identifier, e.g. `https://your-api-identifier` |
| `TEST_USER_EMAIL` | Test account email (non-production tenant only) |
| `TEST_USER_PASSWORD` | Test account password |
| `PLAYWRIGHT_APP_ORIGIN` | Origin of the app under test (default: `http://localhost:3000`) |
| `PLAYWRIGHT_PROTECTED_PATH` | Path of a protected route (default: `/dashboard`) |

## Auth0 tenant setup

1. Open your **non-production** Auth0 tenant dashboard.
2. Go to **Applications** and open (or create) the application for your E2E suite.
3. Under **Advanced Settings > Grant Types**, enable **Password**.
4. Go to **Tenant Settings > General** and set a **Default Directory** (e.g. `Username-Password-Authentication`).
5. Create a dedicated test user in the configured database connection.

Never enable the Password grant on a production Auth0 tenant.

## About

This repository is maintained by [Autonoma](https://getautonoma.com) as reference material for the linked blog post. Autonoma builds autonomous AI agents that plan, execute, and maintain end-to-end tests directly from your codebase.

If something here is wrong, out of date, or unclear, please [open an issue](https://github.com/Autonoma-Tools/how-to-test-auth0-login/issues/new).

## License

Released under the [MIT License](./LICENSE) © 2026 Autonoma Labs.
