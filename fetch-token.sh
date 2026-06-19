#!/usr/bin/env bash
# fetch-token.sh
# Mint an Auth0 access token via the Resource Owner Password grant.
#
# Prerequisites:
#   - curl installed
#   - An Auth0 non-production tenant with:
#       * Password grant type enabled on the application
#       * A Default Directory set (e.g. "Username-Password-Authentication")
#
# Usage:
#   export AUTH0_DOMAIN="dev-xxxx.us.auth0.com"
#   export CLIENT_ID="your-client-id"
#   export CLIENT_SECRET="your-client-secret"
#   export TEST_USER_EMAIL="test@example.com"
#   export TEST_USER_PASSWORD="TestPassword123!"
#   export AUTH0_AUDIENCE="https://your-api-identifier"
#   export AUTH0_SCOPE="openid profile email"
#   bash fetch-token.sh
#
# The script exits with a non-zero code if any required variable is missing
# or if the Auth0 request fails.

set -euo pipefail

# ---- Validate required environment variables ----
required_vars=(
  AUTH0_DOMAIN
  CLIENT_ID
  CLIENT_SECRET
  TEST_USER_EMAIL
  TEST_USER_PASSWORD
  AUTH0_AUDIENCE
  AUTH0_SCOPE
)

for var in "${required_vars[@]}"; do
  if [[ -z "${!var:-}" ]]; then
    echo "ERROR: Required environment variable \$${var} is not set." >&2
    exit 1
  fi
done

# ---- POST to /oauth/token with the Resource Owner Password grant ----
#
# grant_type=password  : the Resource Owner Password grant
# username             : the test user's email address
# password             : the test user's password
# client_id            : identifies the application configured in your Auth0 tenant
# client_secret        : required for confidential applications
# audience             : the API identifier that the returned access token should be valid for
# scope                : space-separated list of requested OAuth scopes
#
RESPONSE=$(curl --silent --fail --show-error \
  --request POST \
  --url "https://${AUTH0_DOMAIN}/oauth/token" \
  --header "Content-Type: application/json" \
  --data "{
    \"grant_type\": \"password\",
    \"username\": \"${TEST_USER_EMAIL}\",
    \"password\": \"${TEST_USER_PASSWORD}\",
    \"client_id\": \"${CLIENT_ID}\",
    \"client_secret\": \"${CLIENT_SECRET}\",
    \"audience\": \"${AUTH0_AUDIENCE}\",
    \"scope\": \"${AUTH0_SCOPE}\"
  }")

# ---- Output the full JSON response ----
#
# A successful response looks like:
# {
#   "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ...",
#   "id_token":     "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ...",
#   "token_type":   "Bearer",
#   "expires_in":   86400
# }
echo "${RESPONSE}"
