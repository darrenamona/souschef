# Bot Protection Setup

This app uses a dual-layer defense:
- Cloudflare Turnstile Pre-clearance at the edge
- Google reCAPTCHA v3 scoring inside the app for sensitive actions

## Cloudflare Turnstile (Edge)
1. Enable Cloudflare proxy (orange cloud) for your domain and all public routes.
2. Security → Bots → Turnstile → Pre-clearance: set to Interactive.
3. Verify a `cf_clearance` cookie is issued after the one-time challenge.
4. Ensure returning users are not re-challenged unnecessarily.

## reCAPTCHA v3 (In-App)
- Frontend (web only): set `EXPO_PUBLIC_RECAPTCHA_V3_SITE_KEY` in `apps/app/.env`.
- Backend: set `RECAPTCHA_V3_SECRET_KEY` in `services/api/.env`.

Sensitive actions are gated with reCAPTCHA v3 (score ≥ 0.5):
- Sign in / Sign up
- Email update
- Password update

Flow:
1. On submit, frontend executes reCAPTCHA and obtains a token.
2. Frontend POSTs token to backend `POST /verify/recaptcha-v3`.
3. Backend verifies with Google and enforces score ≥ 0.5.
4. Only then the Supabase Auth call proceeds.

Notes:
- Secrets are never exposed in frontend.
- In development, register `localhost` and `127.0.0.1` in reCAPTCHA and Turnstile consoles.
- Optionally add an Invisible Turnstile fallback on low scores.

