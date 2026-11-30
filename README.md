# Balamandian website

A small, dependency-free placeholder for the Balamandian senior project app.
Project details, an Android APK download, and installation instructions will be added here later.

## Deploy on Vercel

1. Create a Vercel project and import `mohamadAbouNaasse-cs/Balamandian-Webpage`.
2. Use the **Other** framework preset and the repository root (`./`).
3. Leave the build command unset; no install step or environment variables are needed.
4. Use the default static output (repository root) and deploy.
5. Copy the project's **production domain** from its Domains settings. Open it in a private browser window to confirm public access.

Create the poster QR code only after verifying that exact production URL.
Do not use a one-off preview/deployment URL for the poster.

## Keep the same URL and QR code

Keep the same Vercel project and its production domain. Future commits to the connected
production branch (`main`) will update the website behind that domain. Editing the
page or adding the APK does not require changing the poster QR code.

Avoid renaming/removing the production domain or deleting the Vercel project.
If you later choose a custom domain, the printed QR will still use its original
URL; keep that original domain active or redirect it.

## Update later

Edit `index.html` to build the full page. When a release is ready, link the
download button to the real APK (for example, a versioned GitHub Release asset).
Keep the QR pointing to the website homepage so you can change the APK link later.

## Local preview

Open `index.html` directly, or run `python -m http.server 8000` from this directory.
