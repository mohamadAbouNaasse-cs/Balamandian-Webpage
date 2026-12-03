# Expo redesign review

Prepared against source commit `f104312` on `feature/expo-website-polish`. The redesign was initially reviewed and verified in a separate local copy, then applied to this branch for commit and push at the user's request.

## Design and changed files

- Rebuilt `index.html` and `style.css`: real crest, established slogan, campus photography and an actual app screen, five flat feature groups, a focused Android demonstration, three installation steps, and compact university/project attribution.
- Light theme, navy typography, university blue controls, restrained yellow emphasis, Inter matching the app, and exhibition-inspired geometry. No new framework or decorative animation.
- Added section navigation, a skip link, 44px-or-larger copy controls, visible keyboard focus, selectable credentials, and long-password wrapping.
- Added genuine favicon variants, sharing artwork and social metadata. Assets and WOFF2 fonts are self-hosted. See `expo-assets.md` for provenance and the optional welcome-screen substitution.
- `build.mjs` now copies `assets/`. Origin validation, CSP injection, environment variables, and the static Vercel architecture are retained.
- Added dependency-free, isolated browser verification under `test/`, excluded from the build. Added `test-results/` to `.gitignore`.
- `README.md` links to these review notes.
- `demo.js`, `vercel.json`, `.env.example`, and the architecture documents remain identical to the baseline. All original JavaScript IDs and copy data attributes are retained.

## Verification on December 3, 2026

Node.js 24.22.2 build and JavaScript syntax checks passed. Build completed with both the documented local origin (`http://127.0.0.1:3000`) and isolated fixture origin (`http://127.0.0.1:8174`). The local page returned HTTP 200.

Real Chrome ran the isolated fixture harness: **17 checks passed, 0 failed**. The saved result is `test-results/browser-results.json`.

Checks covered: no automatic allocation; navigation targets and native button semantics; loading and duplicate-click protection; credential display; three copy actions and manual-copy feedback; token and credential recovery after reload without another allocation; passwords absent from localStorage; countdown/expiry/retry; used-account state; unavailable pool/service; rate-limit cooldown; network failure; authorized HTTPS download integration; APK errors; insecure-download rejection; image loading; and absence of uncaught script errors during normal state checks.

The `none`, `reserved`, `expired`, and `used` states passed overflow and asset checks at **320, 360, 390, 430, 768, 1024, and 1440px**, including a deliberately long fixture password. The result JSON and desktop screenshot are retained locally in the separate `Balamandian-Webpage-review/test-results/` folder; generated evidence is excluded from Git.

Clipboard success was captured by a test-only clipboard replacement; the real Android clipboard and OS installer were not tested. Authorized URLs were captured without navigating to storage. No live account pool, real credentials, storage bucket, or production APK was used. These checks verify website integration against fixtures, not the live backend or an installed Android app.

The exact welcome-screen image shown in chat is the outstanding optional asset substitution. A genuine project Guide screenshot is already in place.

## Repeat the isolated checks

```powershell
$env:DEMO_API_ORIGIN = 'http://127.0.0.1:8174'
node build.mjs
node test/preview.mjs
```

Open `http://127.0.0.1:8173/__qa/?run=1` in a browser. The preview binds only to loopback and never forwards to a live backend. Stop with Ctrl+C.

Visual review:

- Website: `http://127.0.0.1:8173/`
- Mobile: `http://127.0.0.1:8173/__qa/?width=390&clean=1`
- Mobile credentials: `http://127.0.0.1:8173/__qa/?width=390&clean=1&reserved=1`

Follow the original README for API-backed local configuration. Deployment configuration is unchanged.
