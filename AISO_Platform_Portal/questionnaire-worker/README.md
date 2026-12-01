# Questionnaire backend (Cloudflare Worker + KV)

Each company has its own id and its own password; its answers are stored under its own key, so one company never sees another's. Passwords are stored only as salted PBKDF2 hashes. Secrets are never in Git.

## One-time setup (run on the Mac, in this folder)

```bash
npx wrangler login
npx wrangler kv namespace create QZ
```
Paste the printed `id` into `wrangler.toml` (replace `REPLACE_WITH_THE_ID_PRINTED_BY_WRANGLER`).

```bash
openssl rand -base64 32 | npx wrangler secret put SESSION_SECRET
openssl rand -base64 32 | tee /dev/stderr | npx wrangler secret put ADMIN_TOKEN
```
The second command also prints the admin token once: keep it in your password manager (it is the key to create companies and read answers).

```bash
npx wrangler deploy
```
Copy the printed `https://aiso-questionnaire.<your-subdomain>.workers.dev` address and send it to Claude: it goes into `questionnaire-config.js`.

## Create a company (or reset its password)

```bash
read -s ADMIN; PW=$(openssl rand -base64 18); echo "password: $PW"
curl -s -X POST "$URL/api/admin/company" -H "X-Admin-Token: $ADMIN" -H "Content-Type: application/json" \
  -d "{\"slug\":\"acme\",\"name\":\"ACME Corp\",\"password\":\"$PW\"}"
```
`slug` (2-40 chars, a-z 0-9 and -) is the company id the customer types. Give the id and the password to the customer through different channels.

## Read a company's answers

```bash
curl -s "$URL/api/admin/answers?company=acme" -H "X-Admin-Token: $ADMIN"
curl -s "$URL/api/admin/companies" -H "X-Admin-Token: $ADMIN"
```

## Safety built in
- 8 wrong passwords in 15 minutes lock that company for the rest of the window; resetting the password clears the lock.
- Sign-in answers the same way for a wrong company and a wrong password.
- Sessions last 12 hours; every request is checked against the company in the token.
- Answers are never logged. Only `https://wcsodw1.github.io` is allowed by CORS.

Tests: `node --test worker.test.mjs` (passwords and secrets are generated at run time).
