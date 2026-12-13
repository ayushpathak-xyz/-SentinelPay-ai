# Deploy in 10 minutes (free tier)

Both services deploy from `render.yaml`.

1. Push the repo to GitHub.
2. In Render: **New → Blueprint**, pick the repo. It creates `sentinelpay-api` (backend) and `sentinelpay` (frontend).
3. On `sentinelpay-api`, set:
   - `GEMINI_API_KEY`: from Google AI Studio. **Set this**, otherwise screenshot checks and the multilingual messages stay off.
   - `ALLOWED_ORIGINS`: the frontend URL, for example `https://sentinelpay.onrender.com`.
4. On `sentinelpay`, set `VITE_API_BASE_URL` to the API URL, then redeploy it (Vite bakes this in at build time).
5. Open the frontend. The amber "Demo mode" banner disappears once Gemini is live.

Notes
- Free instances sleep after inactivity. Open the site a minute before presenting so the first request isn't a cold start. The model is trained during the Docker build, so wake-up is fast.
- Prefer Vercel or Netlify for the frontend? Build command `npm run build`, output `dist`, env var `VITE_API_BASE_URL`. Add that origin to `ALLOWED_ORIGINS`.
- Never put your Gemini key in the frontend. It lives only on the API service.
- `SENTINELPAY_API_KEY` is optional. A `VITE_API_KEY` would be visible in the browser, so skip both for a public demo and rely on the rate limits.
