const visitorStorageKey = "balamandian.expo.visitor.v1";
const apiOrigin = document.querySelector(
  'meta[name="demo-api-origin"]',
).content;
const heading = document.getElementById("demo-title");
const status = document.getElementById("reservation-status");
const countdown = document.getElementById("countdown");
const credentials = document.getElementById("credentials");
const sisId = document.getElementById("sis-id");
const password = document.getElementById("password");
const reserveButton = document.getElementById("reserve");
const downloadButton = document.getElementById("download");
const notice = document.getElementById("notice");

let visitor;
let reservation;
let checked = false;
let action = "";
let deadline = 0;
let retryAt = 0;
let nextSyncAt = 0;
let syncing = false;
let viewVersion = 0;

function persistentVisitor() {
  const saved = localStorage.getItem(visitorStorageKey);
  if (/^[a-f0-9]{64}$/.test(saved)) return saved;
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = Array.from(bytes, (value) =>
    value.toString(16).padStart(2, "0"),
  ).join("");
  localStorage.setItem(visitorStorageKey, token);
  return token;
}

async function request(path, method = "GET") {
  const started = performance.now();
  const response = await fetch(`${apiOrigin}/api/v1/demo/${path}`, {
    method,
    headers: { Authorization: `Bearer demo_${visitor}` },
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(60_000),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error("The demo request failed.");
    error.code = body?.error?.code;
    if (response.status === 429) {
      error.code = "RATE_LIMITED";
      error.retryAfter = Number(response.headers.get("Retry-After")) || 60;
    }
    throw error;
  }
  if (!body?.data) throw new Error("The demo response was incomplete.");
  // The API samples PostgreSQL just before responding. Cap the transit estimate
  // so a slow server startup cannot eat into a newly issued reservation.
  return {
    data: body.data,
    transit: Math.min((performance.now() - started) / 2, 1000),
  };
}

function setNotice(message = "", error = false) {
  notice.textContent = message;
  notice.dataset.error = String(error);
}

function showError(error) {
  const messages = {
    DEMO_POOL_EMPTY:
      "All demo accounts are taken right now. Try again shortly.",
    DEMO_UNAVAILABLE:
      "The Android demo is currently unavailable. Try again shortly.",
    DEMO_APK_UNAVAILABLE:
      "The APK is temporarily unavailable. You can retry the download here.",
    DEMO_RESERVATION_EXPIRED:
      "Your reservation expired. Get another account to continue.",
    DEMO_RESERVATION_REQUIRED: "Get a demo account before downloading the APK.",
    RATE_LIMITED: "Too many requests. Wait a moment and try again.",
  };
  if (error.code === "RATE_LIMITED")
    retryAt = performance.now() + Math.min(error.retryAfter, 300) * 1000;
  setNotice(
    messages[error.code] ??
      "Couldn’t reach the demo service. Check your connection and try again.",
    true,
  );
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function render() {
  const state = reservation?.status ?? "none";
  const hasCredentials = state === "reserved" || state === "used";
  const waiting = performance.now() < retryAt;
  const labels = {
    none: "Get a demo account when you’re ready to install and sign in.",
    reserved: "Complete your first login before the timer runs out.",
    expired:
      "Your reservation expired. If you already installed the app, use it with your next account.",
    used: "First login complete. You can keep using this demo account.",
  };
  setText(status, checked ? labels[state] : "Checking demo availability…");
  credentials.hidden = !hasCredentials;
  setText(sisId, hasCredentials ? reservation.credentials.sisId : "");
  setText(password, hasCredentials ? reservation.credentials.password : "");
  countdown.hidden = state !== "reserved";
  if (!countdown.hidden) {
    const seconds = Math.max(
      0,
      Math.ceil((deadline - performance.now()) / 1000),
    );
    setText(
      countdown,
      `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} left`,
    );
  }

  const retryLabel = `Try again in ${Math.ceil((retryAt - performance.now()) / 1000)}s`;
  reserveButton.hidden = hasCredentials;
  reserveButton.disabled = !checked || !visitor || !!action || waiting;
  const reserveLabel =
    state === "expired" ? "Get another account" : "Get Android Demo";
  setText(
    reserveButton,
    action === "reserve" ? "Reserving…" : waiting ? retryLabel : reserveLabel,
  );
  downloadButton.hidden = !hasCredentials;
  downloadButton.disabled = !!action || waiting;
  setText(
    downloadButton,
    action === "download"
      ? "Preparing download…"
      : waiting
        ? retryLabel
        : "Download APK",
  );
}

function applyReservation({ data, transit }) {
  if (!["none", "reserved", "expired", "used"].includes(data.status))
    throw new Error("Unexpected reservation status.");
  if (data.status === "reserved" || data.status === "used") {
    if (
      typeof data.credentials?.sisId !== "string" ||
      typeof data.credentials?.password !== "string" ||
      !Number.isFinite(data.remainingMs)
    )
      throw new Error("Incomplete demo reservation.");
  }
  if (reservation?.status !== data.status) setNotice();
  reservation = data;
  deadline =
    data.status === "reserved"
      ? performance.now() + data.remainingMs - transit
      : 0;
  nextSyncAt = performance.now() + 15_000;
}

async function syncReservation() {
  if (!visitor || action || syncing || performance.now() < retryAt) return;
  syncing = true;
  const version = viewVersion;
  try {
    const result = await request("reservation");
    if (version === viewVersion) applyReservation(result);
  } catch (error) {
    if (version === viewVersion && (!checked || error.code === "RATE_LIMITED"))
      showError(error);
  } finally {
    syncing = false;
    checked = true;
    nextSyncAt = performance.now() + 15_000;
    tick();
  }
}

function tick() {
  const now = performance.now();
  const expired = reservation?.status === "reserved" && deadline <= now;
  if (expired) {
    reservation = { status: "expired" };
    setNotice();
  }
  render();
  if (
    !document.hidden &&
    (expired || (reservation?.status === "reserved" && now >= nextSyncAt))
  ) {
    if (now >= retryAt) void syncReservation();
  }
}

async function runAction(kind, perform) {
  if (action || !visitor || performance.now() < retryAt) return;
  action = kind;
  viewVersion += 1;
  setNotice();
  render();
  try {
    await perform();
  } catch (error) {
    showError(error);
  } finally {
    action = "";
    tick();
  }
}

reserveButton.addEventListener("click", () => {
  void runAction("reserve", async () => {
    applyReservation(await request("reserve", "POST"));
    heading.focus();
  });
});

downloadButton.addEventListener("click", () => {
  void runAction("download", async () => {
    try {
      const { data } = await request("download");
      const url = new URL(data.url);
      if (url.protocol !== "https:") throw new Error("Invalid download URL.");
      const link = document.createElement("a");
      link.href = url.href;
      link.rel = "noreferrer";
      link.click();
      setNotice("If the download doesn’t start, tap Download APK again.");
    } catch (error) {
      if (
        error.code === "DEMO_RESERVATION_EXPIRED" ||
        error.code === "DEMO_RESERVATION_REQUIRED"
      ) {
        applyReservation(await request("reservation"));
      }
      throw error;
    }
  });
});

credentials.addEventListener("click", async (event) => {
  const field = event.target.closest("button[data-copy]")?.dataset.copy;
  if (!field || !reservation?.credentials) return;
  const values = reservation.credentials;
  const value =
    field === "all"
      ? `SIS ID: ${values.sisId}\nPassword: ${values.password}`
      : values[field];
  try {
    await navigator.clipboard.writeText(value);
    setNotice(
      field === "all"
        ? "SIS ID and password copied."
        : field === "sisId"
          ? "SIS ID copied."
          : "Password copied.",
    );
  } catch {
    setNotice(
      "Copy wasn’t available. Select the SIS ID or password to copy it manually.",
      true,
    );
  }
});

function refreshVisibleReservation() {
  if (document.hidden) return;
  tick();
  void syncReservation();
}
document.addEventListener("visibilitychange", refreshVisibleReservation);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) refreshVisibleReservation();
});

async function start() {
  if (!apiOrigin) {
    checked = true;
    setNotice("The Android demo is currently unavailable.", true);
    render();
    return;
  }
  try {
    visitor = navigator.locks
      ? await navigator.locks.request(visitorStorageKey, persistentVisitor)
      : persistentVisitor();
  } catch {
    checked = true;
    setNotice(
      "Use a browser that allows site storage to keep your reservation after refreshing.",
      true,
    );
    render();
    return;
  }
  await syncReservation();
  window.setInterval(tick, 250);
}

void start();
