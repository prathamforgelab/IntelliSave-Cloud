# IntelliSave Cloud

IntelliSave Cloud is a deployed energy dashboard with account-based persistence and a read-only Home Assistant sensor connector.

## Live app

https://intellisave-cloud.vercel.app

## What works

- Email and password accounts through Supabase Auth.
- Each account can save a Home Assistant HTTPS URL and energy/power entity IDs.
- **Sync now** reads the configured sensors through Home Assistant's REST API and stores the actual numeric readings in Supabase.
- Readings and meter history are protected by row-level security and scoped to the signed-in account.
- The Home Assistant bearer token is held in page memory only. It is not saved to Supabase or local storage; it must be pasted again after a page refresh.

## Connect a real source

This app cannot discover a household meter by itself. It needs a running Home Assistant instance with a real energy sensor already configured and reachable over HTTPS.

1. Add or confirm an energy sensor in Home Assistant. Use an entity that reports kWh, Wh, or MWh. A power sensor reporting W or kW is optional.
2. In Home Assistant, create a long-lived access token from your user profile's Security page.
3. In IntelliSave, enter the externally reachable HTTPS URL and the entity IDs, save the settings, paste the token, and select **Connect & sync**.
4. Configure Home Assistant's HTTP CORS allow-list to include `https://intellisave-cloud.vercel.app` if the browser blocks the request. Keep Home Assistant behind HTTPS and do not share the token.

The connector is read-only. It does not switch or control appliances. It does not estimate energy cost, carbon, or savings. Without a real sensor connection, the dashboard stays empty instead of showing simulated values.

Home Assistant's official API reference: https://developers.home-assistant.io/docs/api/rest/

## Local setup

Requires Node.js 18 or later.

```bash
npm install
npm run dev
```

Create `.env.local` with:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Use only the Supabase publishable key in the browser. Never expose a service-role key.

## Supabase and Vercel

IntelliSave uses the separate `PrathamForge Production Apps` Supabase project. Its home, device, and reading tables have row-level security enabled. The shared schema and official source seed live in the [SahayakAI Supabase migration](https://github.com/prathamforgelab/SahayakAI/blob/main/supabase/migrations/20261230122100_production_app_data.sql). Set the two `VITE_SUPABASE_*` values for Production, Preview, and Development in Vercel and redeploy. In Supabase Auth URL Configuration, set the Site URL to `https://intellisave-cloud.vercel.app` and allow that origin plus the Vercel preview origin pattern used by this project.

Vercel is currently deployed through uploaded source bundles rather than a GitHub integration, so GitHub pushes do not automatically deploy. Deploy the Vercel project again after code changes.
