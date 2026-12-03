# Balamandian Expo Website

The Expo website gives senior-project visitors a demo account and a path to install the Balamandian Android app. The public QR entry point is the [Expo homepage](https://balamandian.vercel.app). The site uses static HTML, CSS and JavaScript served by Vercel.

![Expo visitor reservation, SIS verification and signed Android APK distribution](docs/architecture/14-demo-account-reservation-apk.svg)

[Reservation architecture](docs/architecture/README.md) · [Application API contract](https://github.com/alialnabulsi/Balamandian-API/blob/dev/docs/demo-reservations.md)

## Visitor workflow

1. A visitor requests a synthetic account. Balamandian-API grants a five-minute reservation and returns the SIS sign-in details for display and copying.
2. The browser stores a random visitor token and can use it to recover the reservation after refresh. Credentials are held in page memory.
3. The visitor requests the APK. The API checks the reservation and returns a short-lived HTTPS link to the APK in private Cloudflare R2.
4. The visitor installs the APK and signs in before the deadline. The API records the first sign-in as consumption. An expired, unused reservation requires a new account.

Availability depends on the enabled reservation service, the account pool and whether the operator has configured an approved APK object. Clearing browser storage or changing browsers prevents recovery with that visitor token.

## Build and run locally

Use Node.js 24. The build has no package install step. Set `DEMO_API_ORIGIN` to the origin of a local application API without a trailing slash. Configure the local API to allow exactly `http://127.0.0.1:8000` using `DEMO_WEBSITE_ORIGIN`.

```powershell
$env:DEMO_API_ORIGIN = 'http://127.0.0.1:3000'
node build.mjs
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open the local site at `http://127.0.0.1:8000`. [index.html](index.html) holds the page template, [style.css](style.css) its styling, and [demo.js](demo.js) handles reservation recovery, countdown, copying and download. [build.mjs](build.mjs) injects the API origin and produces the ignored `dist/` output.

## Vercel and security

[vercel.json](vercel.json) uses the repository root build command `node build.mjs` and publishes `dist/`. Use the Other preset and an HTTPS `DEMO_API_ORIGIN` in Vercel. Preview origins need an API configured to allow the exact preview site origin. The build sets an origin-specific browser connection policy, Vercel applies response headers and the API verifies the incoming visitor origin. Signing credentials, demo-account provisioning and private storage access stay with the backend and release operator.

## Related repositories

[Balamandian Android App](https://github.com/alialnabulsi/Balamandian) · [Balamandian Application API](https://github.com/alialnabulsi/Balamandian-API) · [SIS-API](https://github.com/alialnabulsi/SIS-API)

## Visual redesign review

See [review notes and verification](docs/expo-review.md) and [asset provenance](docs/expo-assets.md). The dependency-free build copies the public assets directory. Reservation logic and deployment security headers are unchanged.
