# OmAccounts

OmAccounts is a centralized account and single-sign-on platform for apps on `omhackz.top` and its subdomains.

```text
Browser
  |
  | OmAccounts pages + SDK
  v
Vercel Serverless API  --->  JSONBin private bin
  |
  +-- signed HttpOnly cookie for .omhackz.top
```

Users register and sign in once on `account.omhackz.top`. A signed session cookie is scoped to the parent domain, so trusted OmHackz subdomains can call `/api/session` with credentials and identify the current user.

## Setup

1. Create a JSONBin.io account.
2. Create a **private** bin.
3. Put this initial record in the bin:

```json
{
  "meta": { "version": 0, "updatedAt": "" },
  "users": []
}
```

4. Copy the JSONBin Master Key and Bin ID.

## Environment variables

| Variable | Purpose |
|---|---|
| `JSONBIN_MASTER_KEY` | Server-side JSONBin X-Master-Key |
| `JSONBIN_USERS_BIN_ID` | Private users bin ID |
| `JWT_SECRET` | JWT signing secret, at least 48 characters |
| `ROOT_DOMAIN` | Parent domain, normally `omhackz.top` |
| `COOKIE_DOMAIN` | Cookie domain, normally `.omhackz.top` |
| `ACCOUNT_ORIGIN` | Account site origin |
| `ALLOW_LOCALHOST` | `true` only for local development |

Generate a JWT secret:

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Local development

```sh
npm install
vercel dev
```

Set `ALLOW_LOCALHOST=true` in the local environment. The app then allows `http://localhost:3000` and omits the cookie `Domain` and `Secure` flags.

## Deploy to Vercel

1. Push this project to GitHub.
2. Import the repository in Vercel.
3. Set all environment variables in the Vercel dashboard.
4. Deploy.
5. Add `account.omhackz.top` as a custom domain.
6. Create a CNAME record for `account` pointing to the value Vercel provides, usually `cname.vercel-dns.com`.
7. Wait for Vercel SSL to finish provisioning.

JSONBin environment variables must remain server-only. Never add them to browser JavaScript or expose the Master Key.

## Integrate an app on a subdomain

Add the SDK and call it from plain JavaScript:

```html
<script src="https://account.omhackz.top/js/omaccounts-sdk.js"></script>
<script>
  OmAccounts.getUser().then(function (user) {
    document.querySelector("#who").textContent =
      user ? "Hi, " + user.displayName : "Please sign in";
  });
</script>
```

The host application's CSP must allow the account origin in `script-src` and `connect-src`. For example:

```text
script-src 'self' https://account.omhackz.top;
connect-src 'self' https://account.omhackz.top;
```

Local subdomain testing requires a host mapping and HTTPS setup appropriate to the browser and OS. In local development, use `http://localhost:3000` and OmAccounts local mode.

Apps on a different root domain cannot use this parent-domain cookie method. They would require an OAuth-style flow, future work for this project.

## Security notes

- Passwords use bcrypt cost 10.
- JWT sessions use HS256 and are verified with `algorithms: ["HS256"]`.
- Cookies are HttpOnly, SameSite=Lax, Path=/, and scoped to `.omhackz.top` in production.
- Password changes increment `tokenVersion` and revoke older sessions.
- Account lockout after five failures lasts 15 minutes.
- Per-IP rate limits are best-effort because serverless memory is not shared.
- JSONBin mutation retries narrow lost-update races but JSONBin has no transactions.
- All state-changing account endpoints require JSON plus `X-Requested-With: omaccounts`.
- Public profile responses never expose email or date of birth.

### Trust boundary

Every trusted app on an `omhackz.top` subdomain can read `/api/session` for the logged-in user and can set parent-domain cookies. Only host trusted applications on subdomains, and never host user-generated content or untrusted scripts there.

## Known limitations

- JSONBin rewrites the whole bin on every change.
- JSONBin has size and request limits on free plans; check the current limits before use.
- JSONBin is suitable for hobby or small-scale use, not a high-volume account system.
- The mutation race protection is not a transaction. High concurrent writes can still conflict.
- Per-IP limiting is instance-local and not a substitute for database account lockout.
- This project has no email verification or password reset.
- Rich social previews for public profiles require server-rendered Open Graph tags and are not included.

For growth, consider migrating to Supabase, a managed PostgreSQL database, or Upstash Redis.

## Future ideas

- Email verification
- Password reset by email
- Two-factor authentication
- OAuth2/OIDC
- Avatar image uploads
- Admin panel
- Apps on root domains outside `omhackz.top`
- Server-rendered profile Open Graph tags

## Manual test checklist

### Routing and guards

- [ ] Logged-out `/` → `/landing`; logged-in `/` → `/dashboard`.
- [ ] Logged-out `/dashboard` or `/settings` → `/login?redirect=…`.
- [ ] A stale or invalid `om_session` cookie never causes a redirect loop.
- [ ] `/@validuser` renders the profile; `/@nobody` shows the not-found state; random paths show `404`.

### Auth

- [ ] DOB exactly 13 years ago today is allowed; 13 years minus one day is blocked on client and server.
- [ ] Invalid, future and over-120 DOB values are rejected.
- [ ] Duplicate usernames and emails are rejected regardless of letter case.
- [ ] Reserved usernames are rejected.
- [ ] Login works with email and username.
- [ ] Wrong-password login returns the generic credential error.
- [ ] Five failures lock the account for 15 minutes.
- [ ] Register → `/success` → `/dashboard`; login → `/success` → `/dashboard`.
- [ ] Changing the password logs out other devices but not the current one.
- [ ] Deleting an account removes it from the database and clears the cookie.

### SSO and security

- [ ] Cookie is `HttpOnly; Secure; SameSite=Lax; Domain=.omhackz.top`.
- [ ] A test page on another OmHackz subdomain gets the user from `OmAccounts.getUser()`.
- [ ] `https://evil.com` receives no CORS headers.
- [ ] `POST /api/login` from another origin is rejected.
- [ ] Evil, mismatched, credentialed, protocol-relative, and malformed redirect values fall back to `/dashboard`.
- [ ] Script markup in public profile fields renders as text.
- [ ] Responses never contain `passwordHash`, `dob`, or the JWT secret.

### UI

- [ ] Light/dark slider works on every page and persists.
- [ ] First-visit theme follows the system theme and has no paint flash.
- [ ] Navbar shrinks on scroll and mobile navigation is keyboard-operable.
- [ ] Every page is usable at 360px width.
- [ ] Landing, login and profile are keyboard-navigable.
- [ ] Lighthouse accessibility scores are at least 95 on landing, login and profile.
