# IntelliSave Cloud

An interactive smart-home energy dashboard for demonstrating appliance controls and energy-saving insights.

## MVP features

- Responsive energy overview with estimated daily usage, cost, and carbon figures.
- Appliance on/off switches with state saved in the current browser.
- Hourly usage chart and example energy-saving recommendations.
- Overview, Appliances, and Insights screens.

## Run locally

Requires Node.js 18 or later.

```bash
npm install
npm run dev
```

## Deploy on Vercel

Import this repository into Vercel. The included `vercel.json` configures the Vite build and `dist` output directory. Pushes to `main` can be used for production deployments.

## Demo scope

Readings, recommendations, appliance power values, and prices are simulated. Switch states are stored in browser `localStorage`; this MVP does not connect to IoT hardware, provide accounts, or sync data between devices. No real appliance is controlled and estimated savings are examples, not measured results.

