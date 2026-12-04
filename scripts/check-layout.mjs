// Layout checks for the demo homepage: horizontal overflow at 320–1440, elements wider than the viewport,
// optional screenshots of the viewport after scrolling to a selector.
// Usage: node scripts/check-layout.mjs <url> [outdir] [--shots "390:#kontakty,1440:#hero"] [--reduce]
import { loadPlaywright, launchBrowser } from "/home/manager/Documents/ai-web-studio/quality/scripts/veon_pw.mjs";

const args = process.argv.slice(2);
const url = args[0];
const out = args[1] && !args[1].startsWith("--") ? args[1] : null;
const shotsArg = args.includes("--shots") ? args[args.indexOf("--shots") + 1] : "";
const reduce = args.includes("--reduce");
const widths = [320, 375, 390, 768, 1024, 1280, 1440];

const { chromium } = loadPlaywright();
const browser = await launchBrowser(chromium);
let failed = 0;
for (const w of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 }, reducedMotion: reduce ? "reduce" : "no-preference" });
  await page.goto(url, { waitUntil: "networkidle" });
  const r = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
    const wide = [];
    for (const el of document.querySelectorAll("body *")) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || el.closest("[hidden],.res__row,.visually-hidden,.future-link__note,details:not([open]) > :not(summary)")) continue;
      const b = el.getBoundingClientRect();
      if (b.width && (b.right > vw + 1 || b.left < -1)) wide.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} ${Math.round(b.left)}..${Math.round(b.right)}`);
    }
    return { vw, sw, wide: wide.slice(0, 8) };
  });
  const ok = r.sw <= r.vw && r.wide.length === 0;
  if (!ok) failed++;
  console.log(`${w}px: scrollWidth ${r.sw} / ${r.vw} ${ok ? "OK" : "FAIL"}${r.wide.length ? "\n   " + r.wide.join("\n   ") : ""}`);
  await page.close();
}
if (out && shotsArg) {
  for (const spec of shotsArg.split(",")) {
    const [w, sel] = spec.split(":");
    const page = await browser.newPage({ viewport: { width: Number(w), height: Number(w) < 768 ? 844 : 900 }, deviceScaleFactor: 1, reducedMotion: reduce ? "reduce" : "no-preference" });
    await page.goto(url, { waitUntil: "networkidle" });
    if (sel !== "top") {
      await page.evaluate((s) => { const el = document.querySelector(s); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); }, sel);
      await page.waitForTimeout(1200);
    }
    const name = `${out}/${w}-${sel.replace(/[^a-z0-9]/gi, "") || "top"}.png`;
    await page.screenshot({ path: name });
    console.log("shot", name);
    await page.close();
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
