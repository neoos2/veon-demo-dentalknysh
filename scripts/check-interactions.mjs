// Interaction checks for the demo homepage (menu, tabs, bottom bar, reveal, reduced motion, links).
// Usage: node scripts/check-interactions.mjs <url> [shotdir]
import { loadPlaywright, launchBrowser } from "/home/manager/Documents/ai-web-studio/quality/scripts/veon_pw.mjs";

const url = process.argv[2];
const shots = process.argv[3];
const { chromium } = loadPlaywright();
const browser = await launchBrowser(chromium);
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " · " + detail : ""}`); };

// Desktop, motion on
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1300);
  const sumOpacity = await page.$eval(".sum__total", (el) => getComputedStyle(el).opacity);
  check("hero sum assembled after load", sumOpacity === "1", `opacity ${sumOpacity}`);
  const h1Opacity = await page.$eval("h1", (el) => getComputedStyle(el).opacity);
  check("H1 visible at once", h1Opacity === "1");
  const h1 = await page.$$eval("h1", (els) => els.map((e) => e.textContent.trim()));
  check("one H1 with concept text", h1.length === 1 && h1[0] === "Стоматологія у Львові: імплантація і вініри з відкритими цінами");

  const links = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")));
  const bad = links.filter((h) => /dentalknysh\.com\.ua/.test(h) || h === "#" || h === "");
  check("no links to the old site, no empty links", bad.length === 0, bad.join(" "));
  const external = [...new Set(links.filter((h) => !h.startsWith("#")))];
  console.log("   external:", external.join(" "));
  const anchors = links.filter((h) => h.startsWith("#") && h.length > 1);
  const missing = [];
  for (const a of anchors) if (!(await page.$(a))) missing.push(a);
  check("all anchors resolve", missing.length === 0, missing.join(" "));
  const fl = await page.$$eval(".future-link", (els) => els.map((e) => [e.getAttribute("aria-disabled"), e.hasAttribute("href")]));
  check("FutureLinks inactive", fl.every(([d, h]) => d === "true" && !h), `${fl.length} items`);
  const demo = await page.evaluate(() => /\bдемо\b|\bdemo\b/i.test(document.body.innerText));
  check("no visible «демо» label", !demo);
  const forbidden = await page.evaluate(() => /дзвін/i.test(document.body.innerText));
  check("no word «дзвінок»", !forbidden);
  const imgs = await page.$$eval("img", (els) => els.map((e) => e.getAttribute("src")));
  check("images local and relative", imgs.every((s) => s.startsWith("img/")), imgs.filter((s) => !s.startsWith("img/")).join(" "));
  const recs = await page.$$eval("[data-rec]", (els) => [...new Set(els.flatMap((e) => e.dataset.rec.split(",")))].sort());
  console.log("   data-rec:", recs.join(" "));

  // Results: reveal + tabs
  await page.evaluate(() => document.querySelector("#rezultaty").scrollIntoView());
  await page.waitForTimeout(1200);
  const revealed = await page.$$eval("#panel-impl [data-reveal]", (els) => els.every((e) => e.classList.contains("is-visible")));
  check("before/after revealed on scroll", revealed);
  await page.click("#tab-ven");
  await page.waitForTimeout(400);
  const venShown = await page.$eval("#panel-ven", (el) => !el.hidden && el.querySelectorAll(".is-visible").length === 3);
  const implHidden = await page.$eval("#panel-impl", (el) => el.hidden);
  check("tab «Вініри» switches the set", venShown && implHidden);
  await page.waitForTimeout(600);
  const venPhotos = await page.$$eval("#panel-ven .ba", (els) => els.map((f) => {
    const img = f.querySelector("img"); const fr = getComputedStyle(f.querySelector(".ba__frame"));
    return img.complete && img.naturalWidth > 0 && (fr.clipPath === "none" || fr.clipPath === "inset(0px)") && fr.opacity === "1";
  }));
  check("all 3 veneer photos fully shown 1 s after the click", venPhotos.length === 3 && venPhotos.every(Boolean), JSON.stringify(venPhotos));
  if (shots) await page.screenshot({ path: `${shots}/1440-rezultaty-viniry.png` });
  await page.keyboard.press("ArrowLeft");
  const implBack = await page.$eval("#panel-impl", (el) => !el.hidden);
  check("arrow keys move between tabs", implBack);

  // Header compacts
  const tr = await page.$eval(".hdr", (el) => getComputedStyle(el).transform);
  check("header compacts after scroll (transform)", tr !== "none", tr);
  // FutureLink note on hover
  const flEl = await page.$("#napryamy .future-link");
  await flEl.scrollIntoViewIfNeeded();
  await flEl.hover();
  await page.waitForTimeout(300);
  const noteOp = await flEl.$eval(".future-link__note", (n) => getComputedStyle(n).opacity);
  check("FutureLink shows «Розділ у розробці» on hover", noteOp === "1");
  if (shots) await page.screenshot({ path: `${shots}/1440-futurelink.png`, clip: await flEl.evaluate((e) => { const b = e.getBoundingClientRect(); return { x: Math.max(0, b.x - 40), y: Math.max(0, b.y - 20), width: 420, height: 120 }; }) });
  await page.close();
}

// Phone, motion on
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await page.goto(url, { waitUntil: "networkidle" });
  const callBox = await page.$eval(".plate__call", (el) => el.getBoundingClientRect().bottom);
  const fl = await page.$("#napryamy .future-link");
  await fl.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(1000);
  await fl.tap({ force: true });
  await page.waitForTimeout(300);
  const tapNote = await fl.$eval(".future-link__note", (n) => getComputedStyle(n).opacity);
  check("390: tap on FutureLink shows «Розділ у розробці»", tapNote === "1");
  if (shots) await page.screenshot({ path: `${shots}/390-futurelink-tap.png` });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  check("call button inside 390x844 fold", callBox < 844, `bottom ${Math.round(callBox)}`);
  const barHidden = await page.$eval(".mbar", (el) => getComputedStyle(el).visibility);
  check("bottom bar hidden while plate visible", barHidden === "hidden");
  await page.click(".hdr__menu-btn");
  await page.waitForTimeout(200);
  if (shots) await page.screenshot({ path: `${shots}/390-menu.png` });
  await page.click(".menu__list a[href='#tsiny']");
  await page.waitForTimeout(2500);
  const menuOpen = await page.$eval("[data-menu]", (el) => el.open);
  check("menu closes after choosing an item", !menuOpen);
  const tsinyTop = await page.$eval("#tsiny", (el) => Math.round(el.getBoundingClientRect().top));
  check("anchor lands under the header", tsinyTop >= 40 && tsinyTop <= 90, `top ${tsinyTop}`);
  await page.waitForTimeout(400);
  const barShown = await page.$eval(".mbar", (el) => el.classList.contains("is-shown") && getComputedStyle(el).visibility === "visible");
  check("bottom bar shown after the plate leaves", barShown);
  await page.click("[data-mbar-toggle]");
  await page.waitForTimeout(300);
  const msgOpen = await page.$eval("#mbar-msg", (el) => !el.hidden);
  check("«Написати» opens Viber/Telegram/WhatsApp", msgOpen);
  if (shots) await page.screenshot({ path: `${shots}/390-bar-open.png` });
  // footer not covered: scroll to bottom and compare footer bottom with bar top
  await page.click("[data-mbar-toggle]");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(400);
  const cover = await page.evaluate(() => {
    const links = document.querySelector(".ftr__links").getBoundingClientRect();
    const bar = document.querySelector(".mbar").getBoundingClientRect();
    return { linksBottom: Math.round(links.bottom), barTop: Math.round(bar.top) };
  });
  check("bottom bar does not cover the footer", cover.linksBottom <= cover.barTop, JSON.stringify(cover));
  if (shots) await page.screenshot({ path: `${shots}/390-bottom.png` });
  await page.close();
}

// Reduced motion: everything in place without scrolling animations
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await page.goto(url, { waitUntil: "networkidle" });
  const state = await page.evaluate(() => {
    const total = getComputedStyle(document.querySelector(".sum__total"));
    const frame = getComputedStyle(document.querySelector("#rezultaty .ba__frame"));
    return { sum: total.opacity, sumT: total.transform, clip: frame.clipPath, anim: frame.animationName, frameOp: frame.opacity };
  });
  check("reduced motion: sum static and visible", state.sum === "1" && state.sumT === "none", JSON.stringify(state));
  check("reduced motion: photos without clip animation", (state.clip === "none" || state.clip === "") && state.frameOp === "1");
  await page.close();
}

// No JS: content visible
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  const vis = await page.evaluate(() => ({
    sum: getComputedStyle(document.querySelector(".sum__total")).opacity,
    panels: [...document.querySelectorAll(".res__panel")].filter((p) => !p.hidden).length,
    frame: getComputedStyle(document.querySelector(".ba__frame")).opacity,
  }));
  check("no JS: sum, both result sets and photos visible", vis.sum === "1" && vis.panels === 2 && vis.frame === "1", JSON.stringify(vis));
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
