# AutoDM Studio (24/7 Vercel-Only Next.js App)

A free, 24/7 dashboard for **Instagram Autoposting**, **Auto-DM keyword replies**, and **3-tier AI captions** (`Gemini → Groq → OpenRouter`) — no n8n or laptop uptime required.

## 1. Local development
Copy `.env.example` to `.env.local` and fill in your keys:
```bash
npm run dev
```
Open http://localhost:3000.

## 2. Deploy free to Vercel (24/7)
1. Push this folder to a **GitHub** repo (make sure `.env.local` is gitignored — it is by default!).
2. Go to https://vercel.com/new → import your GitHub repo.
3. Add the environment variables from `.env.example` inside **Vercel → Project Settings → Environment Variables**.
4. Click **Deploy**.

## 3. Connect Instagram Auto-DM Webhook
1. Open your deployed site → **Auto-DM Rules** → copy your Callback URL:
   `https://<your-app>.vercel.app/api/webhooks/instagram`
2. In **Meta Developer Dashboard → Webhooks → Instagram**:
   - Paste the Callback URL + your `META_WEBHOOK_VERIFY_TOKEN`.
   - Subscribe to the **`comments`** field.

## Note on persistent rules
Auto-DM rules currently use an in-memory store (`src/lib/store.ts`) so you can test immediately with zero database setup. For permanent 24/7 rules across Vercel cold starts, swap `src/lib/store.ts` to **Neon Free** or **Supabase Free**.
