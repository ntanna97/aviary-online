// ---------------------------------------------------------------------------
// Drive a running Aviary instance and check the things that only break once
// the app is installed to a home screen. Screenshots land in scripts/shots/.
//
//   scripts/dev.sh &            # or `npm run dev` wherever it is running
//   node scripts/smoke.js       # defaults to http://localhost:3000
//   node scripts/smoke.js http://localhost:3001
//
// Needs playwright: npm i -D playwright && npx playwright install chromium
// ---------------------------------------------------------------------------
const fs = require("fs");
const path = require("path");
const { chromium, devices } = require("playwright");

const BASE = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const OUT = path.join(__dirname, "shots");

const expect = [];
const check = (name, ok, detail) => {
  expect.push({ name, ok, detail });
  console.log(`${ok ? "  ok  " : " FAIL "} ${name}${detail ? `  — ${detail}` : ""}`);
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  // A container may ship its own Chromium and route egress through a proxy;
  // on a normal machine both of these are simply absent.
  const preinstalled = "/opt/pw-browsers/chromium";
  const browser = await chromium.launch({
    ...(fs.existsSync(preinstalled) ? { executablePath: preinstalled } : {}),
    ...(process.env.HTTPS_PROXY
      ? { proxy: { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } }
      : {}),
  });

  const ctx = await browser.newContext(devices["iPhone 14 Pro"]);
  // Relay the Google Fonts request through Node, which trusts whatever CA the
  // environment uses. Without the webfonts the screenshots are misleading.
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, async (route) => {
    try {
      const r = await fetch(route.request().url());
      route.fulfill({
        status: r.status,
        contentType: r.headers.get("content-type") ?? undefined,
        body: Buffer.from(await r.arrayBuffer()),
      });
    } catch {
      route.continue();
    }
  });

  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));

  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${OUT}/01-home.png` });

  // --- the tags iOS actually reads on "Add to Home Screen" ------------------
  const head = await page.evaluate(() => {
    const meta = (n) => document.querySelector(`meta[name="${n}"]`)?.content;
    const link = (r) => document.querySelector(`link[rel="${r}"]`);
    return {
      manifest: link("manifest")?.href,
      appleIconSizes: link("apple-touch-icon")?.getAttribute("sizes"),
      appleIconHref: link("apple-touch-icon")?.getAttribute("href"),
      capable: meta("apple-mobile-web-app-capable"),
      appleTitle: meta("apple-mobile-web-app-title"),
      statusBar: meta("apple-mobile-web-app-status-bar-style"),
      viewport: meta("viewport"),
    };
  });
  check("manifest link present", !!head.manifest, head.manifest);
  check("apple-touch-icon is 180x180", head.appleIconSizes === "180x180", head.appleIconHref);
  check("apple-mobile-web-app-capable", head.capable === "yes");
  check("apple-mobile-web-app-title", !!head.appleTitle, head.appleTitle);
  check("status bar style set", !!head.statusBar, head.statusBar);
  check("viewport-fit=cover", /viewport-fit=cover/.test(head.viewport || ""), head.viewport);

  // --- the manifest, fetched the way the browser fetches it -----------------
  const mf = await page.evaluate(async (u) => {
    const r = await fetch(u);
    return { status: r.status, type: r.headers.get("content-type"), body: await r.json() };
  }, head.manifest);
  const m = mf.body || {};
  check("manifest serves 200 + correct type", mf.status === 200 &&
    /application\/manifest\+json/.test(mf.type || ""), `${mf.status} ${mf.type}`);
  check("display standalone", m.display === "standalone");
  check("id / start_url / scope all '/'",
    m.id === "/" && m.start_url === "/" && m.scope === "/");
  check("background_color + theme_color set", !!m.background_color && !!m.theme_color,
    `${m.background_color} / ${m.theme_color}`);
  const sizes = (m.icons || []).map((i) => `${i.sizes}:${i.purpose}`);
  check("192 + 512 + maskable 512 icons",
    sizes.includes("192x192:any") && sizes.includes("512x512:any") &&
    sizes.includes("512x512:maskable"), sizes.join(" "));

  // every icon actually resolves
  for (const i of m.icons || []) {
    const r = await page.evaluate(async (u) => {
      const res = await fetch(u);
      return { s: res.status, t: res.headers.get("content-type") };
    }, new URL(i.src, BASE).href);
    check(`icon ${i.src}`, r.s === 200 && r.t === "image/png", `${r.s} ${r.t}`);
  }
  const at = await page.evaluate(async (u) => (await fetch(u)).status, `${BASE}${head.appleIconHref}`);
  check(`icon ${head.appleIconHref}`, at === 200, String(at));

  // --- installed, there is no Safari back button ----------------------------
  await page.goto(`${BASE}/lobby/WREN7`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${OUT}/02-lobby.png` });
  const home = page.locator('[aria-label="Back to Aviary home"]');
  const hasWayOut = await home.count() > 0;
  check("lobby offers an in-app way home", hasWayOut);
  if (hasWayOut) {
    await Promise.all([page.waitForURL(`${BASE}/`), home.click()]);
    check("that link reaches /", page.url() === `${BASE}/`, page.url());
  }

  // --- full-height layout must follow the real viewport, not 100vh ----------
  await page.goto(`${BASE}/lobby/WREN7`, { waitUntil: "networkidle" });
  const layout = await page.evaluate(() => ({
    minHeight: getComputedStyle(document.querySelector("main")).minHeight,
    innerHeight: window.innerHeight,
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    wrapPadding: getComputedStyle(document.querySelector(".wrap")).padding,
  }));
  check("shell height matches the viewport",
    parseInt(layout.minHeight) === layout.innerHeight,
    `${layout.minHeight} vs ${layout.innerHeight}px`);
  check("no horizontal overflow", !layout.overflowX);

  // --- the document, not just <main>, follows the theme ---------------------
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const seen = [];
  for (const [i, name] of [["1", "Aviary"], ["2", "Field Journal"], ["3", "Nightjar"]]) {
    await page.click(`[aria-label="${name} theme"]`);
    await page.waitForTimeout(300);
    seen.push(await page.evaluate(() => ({
      html: getComputedStyle(document.documentElement).backgroundColor,
      scheme: document.documentElement.style.colorScheme,
      meta: document.querySelector('meta[name="theme-color"]').content,
    })));
    await page.screenshot({ path: `${OUT}/03-theme-${i}.png` });
  }
  check("each theme repaints <html>",
    new Set(seen.map((s) => s.html)).size === 3, seen.map((s) => s.html).join(" "));
  check("each theme updates theme-color",
    new Set(seen.map((s) => s.meta)).size === 3, seen.map((s) => s.meta).join(" "));
  check("dark themes set color-scheme: dark",
    seen[1].scheme === "dark" && seen[2].scheme === "dark");

  check("no page errors", errors.length === 0, errors.join(" | "));

  await browser.close();
  const failed = expect.filter((e) => !e.ok);
  console.log(`\n${expect.length - failed.length}/${expect.length} passed — screenshots in ${OUT}`);
  process.exit(failed.length ? 1 : 0);
})();
