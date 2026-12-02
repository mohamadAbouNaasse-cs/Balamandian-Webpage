# Balamandian expo website

The static landing page at `https://balamandian.vercel.app` reserves a demo
account through Balamandian-API and opens an authorized download from private
Cloudflare R2. Keep the QR code pointed to the homepage across APK releases.

## Build and deploy

Keep the existing Vercel project connected to `main`, with the **Other**
framework preset and the repository root. Verify the production domain in a
private browser window before printing the QR code.

Use Node.js 24. Set the public Vercel build variable `DEMO_API_ORIGIN` to the
Balamandian API HTTPS origin without a trailing slash. The current app origin
is `https://balamandian-api.onrender.com`. Vercel uses `node build.mjs` and
serves `dist/` using the checked-in project configuration. The API allows the
exact website origin in its `DEMO_WEBSITE_ORIGIN` setting. Preview deployments
need their own matching staging API configuration.

For local testing, configure an isolated local API and set
`DEMO_WEBSITE_ORIGIN=http://127.0.0.1:8000` in its process. Build and serve
the local site with these commands.

```powershell
$env:DEMO_API_ORIGIN = 'http://127.0.0.1:3000'
node build.mjs
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

The website persists the random visitor token so a refresh can recover the
reservation. SIS credentials stay in page memory. Clearing site storage or
switching browsers prevents recovery. Keep real keys and APK files out of
the website repository. See the [API rollout and reservation contract](https://github.com/alialnabulsi/Balamandian-API/blob/dev/docs/demo-reservations.md).
