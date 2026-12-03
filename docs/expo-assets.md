# Expo visual assets

All product imagery is genuine project material. No generated campus photographs, invented application screens, or recreated university marks are used.

| Website asset | Source | Preparation |
| --- | --- | --- |
| `assets/campus.jpg` | Balamandian `assets/onboarding/images/onboarding-library-evening.png` | Original 680 × 451 photograph, JPEG encoding. |
| `assets/university-crest.png` | Balamandian `assets/onboarding/images/university-crest-high-resolution.png` | Transparent padding trimmed; crest resized proportionally to 192 × 192. Artwork unchanged. |
| `assets/favicon.png`, `assets/apple-touch-icon.png` | Same genuine crest | 48 × 48 and 180 × 180 variants. |
| `assets/screenshots/guide.png` | Balamandian `Docs/Images/guide-home.png` | Unmodified 390 × 844 application screenshot. |
| `assets/share.jpg` | Same campus photograph and crest | 1200 × 630 sharing composition with the project slogan. |
| `assets/fonts/Inter-*.woff2` | Balamandian `assets/onboarding/fonts/Inter-*.ttf` | WOFF2 conversion preserving glyphs. SIL OFL included. |
| `assets/icons/*.svg` | [Tabler Icons](https://github.com/tabler/tabler-icons), outline family | Five MIT-licensed icons, stroke set to university blue. License included. |

The locally supplied files did not include a retrievable path for the exact current welcome-screen image visible in the conversation. The hero therefore uses the genuine University Guide screenshot. To substitute the current welcome screen, supply it at **`assets/screenshots/welcome.png`**, update the hero phone image's `src`, `width`, `height`, and `alt` to its real values, and rebuild. Do not reconstruct the screenshot or use a generated substitute.

The application project was read only for genuine assets; no files there were changed. Nothing was imported from the previous review implementation.
