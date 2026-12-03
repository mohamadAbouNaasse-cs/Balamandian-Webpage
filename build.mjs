import { copyFile, cp, mkdir, readFile, writeFile } from "node:fs/promises";

const rawOrigin = process.env.DEMO_API_ORIGIN;
const origin = URL.parse(rawOrigin ?? "");
const localHttp =
  origin?.protocol === "http:" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
if (
  !origin ||
  origin.origin !== rawOrigin ||
  (origin.protocol !== "https:" && (process.env.VERCEL || !localHttp))
) {
  throw new Error(
    "Set DEMO_API_ORIGIN to the HTTPS Balamandian API origin, without a trailing slash.",
  );
}

const output = new URL("./dist/", import.meta.url);
const source = await readFile(new URL("./index.html", import.meta.url), "utf8");
const apiMeta = /(<meta\s+name="demo-api-origin"\s+content=")"/;
const connectPolicy = "connect-src 'none'";
if (!apiMeta.test(source) || !source.includes(connectPolicy)) {
  throw new Error("The site template is missing its API configuration.");
}
const html = source
  .replace(apiMeta, (_match, prefix) => `${prefix}${origin.origin}"`)
  .replace(connectPolicy, `connect-src ${origin.origin}`);

await mkdir(output, { recursive: true });
await Promise.all([
  writeFile(new URL("index.html", output), html),
  ...["demo.js", "style.css"].map((file) =>
    copyFile(new URL(file, import.meta.url), new URL(file, output)),
  ),
  cp(new URL("./assets/", import.meta.url), new URL("assets/", output), {
    recursive: true,
  }),
]);
