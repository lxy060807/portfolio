import { chromium } from "@playwright/test";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const installed = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const browser = await chromium.launch({
  headless: true,
  ...(installed && existsSync(installed) ? { executablePath: installed } : {}),
});
mkdirSync("test-results", { recursive: true });
const report = { errors: [], checks: [], viewports: [] };
const check = (name, ok) => {
  assert.ok(ok, name);
  report.checks.push(name);
};
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, locale: "en-US" });
page.on("pageerror", (e) => report.errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") report.errors.push(m.text());
});
const base = process.env.TEST_URL || "http://127.0.0.1:5173";
try {
  await page.goto(base);
  await page.waitForTimeout(2600);
  check(
    "WebGL canvas is present",
    (await page.locator(".sculpture canvas").count()) === 2,
  );
  await page.screenshot({ path: "test-results/desktop-hero.png" });
  await page.locator(".form-story").evaluate((el) => scrollTo(0, el.offsetTop));
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "EXPLODE FORM" }).click();
  check(
    "3D deconstruction button changes state",
    (await page.locator(".form-control").getAttribute("aria-pressed")) ===
      "true",
  );
  await page.getByRole("button", { name: "RELEASE FORM" }).click();
  await page
    .locator(".form-story")
    .evaluate((el) =>
      scrollTo(0, el.offsetTop + (el.offsetHeight - innerHeight) * 0.5),
    );
  await page.waitForTimeout(1000);
  check(
    "Scroll advances deconstruction chapter",
    (await page.locator(".form-copy h2").textContent()) === "TAKE ITAPART.",
  );
  await page
    .locator(".form-story")
    .evaluate((el) =>
      scrollTo(0, el.offsetTop + (el.offsetHeight - innerHeight) * 0.9),
    );
  await page.waitForTimeout(1000);
  check(
    "Scroll recomposes into final chapter",
    (await page.locator(".form-copy h2").textContent()).includes("MAKE ROOM"),
  );
  await page.locator(".particle-stage").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  const particleBefore = await page
    .locator(".particle-stage canvas")
    .evaluate((el) => el.toDataURL());
  await page.locator(".particle-stage").click();
  await page.waitForTimeout(80);
  const particleAfter = await page
    .locator(".particle-stage canvas")
    .evaluate((el) => el.toDataURL());
  check(
    "Particle canvas responds to scattering",
    particleBefore !== particleAfter,
  );
  await page.getByRole("button", { name: "TURN INTO FLOW" }).click();
  check(
    "Particle field switches to flowing form",
    (await page.locator(".particle-toggle").getAttribute("aria-pressed")) ===
      "true",
  );
  await page.getByRole("button", { name: "RETURN TO FORM" }).click();
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(750);
  check(
    "Menu receives keyboard focus",
    await page
      .locator(".menu-close")
      .evaluate((el) => el === document.activeElement),
  );
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "02 LAB" })
    .click();
  await page.waitForTimeout(1800);
  check(
    "Menu navigation reaches Lab",
    Math.abs(
      (await page
        .locator("#lab")
        .evaluate((el) => el.getBoundingClientRect().top)) - 74,
    ) < 12,
  );
  const tilt = page.locator(".tilt-stage");
  await tilt.scrollIntoViewIfNeeded();
  let r = await tilt.boundingBox();
  await page.mouse.move(r.x + r.width * 0.78, r.y + r.height * 0.3);
  await page.waitForTimeout(450);
  check(
    "Tilt responds to pointer",
    await page
      .locator(".tilt-card")
      .evaluate((el) => getComputedStyle(el).transform !== "none"),
  );
  const magnet = page.locator(".lab-magnet");
  await magnet.scrollIntoViewIfNeeded();
  r = await magnet.boundingBox();
  await page.mouse.move(r.x + r.width * 0.7, r.y + r.height * 0.4);
  await page.waitForTimeout(300);
  check(
    "Magnetic button moves",
    await magnet.evaluate((el) => getComputedStyle(el).transform !== "none"),
  );
  await magnet.click();
  const liquid = page.locator(".liquid-blob");
  await liquid.scrollIntoViewIfNeeded();
  r = await liquid.boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width / 2 + 45, r.y + r.height / 2 + 22, {
    steps: 12,
  });
  await page.mouse.up();
  check(
    "Liquid responds to drag",
    await liquid.evaluate((el) => getComputedStyle(el).transform !== "none"),
  );
  const obj = page.locator(".draggable.square");
  await obj.scrollIntoViewIfNeeded();
  await obj.focus();
  await page.keyboard.press("ArrowRight");
  check(
    "Objects support keyboard movement",
    await obj.evaluate((el) => el.dataset.x === "12"),
  );
  const distort = page.locator(".distort-stage");
  await distort.hover();
  await page.waitForTimeout(650);
  check(
    "Line field distorts on hover",
    await distort
      .locator("i")
      .first()
      .evaluate((el) => getComputedStyle(el).transform !== "none"),
  );
  await page.locator("#lab").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/desktop-lab.png" });
  await page.locator("#work").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Next project", exact: true }).click();
  await page.waitForTimeout(850);
  check(
    "Horizontal rail advances",
    await page.locator(".project-rail").evaluate((el) => el.scrollLeft > 100),
  );
  await page
    .locator(".project-rail")
    .evaluate((el) => el.scrollTo({ left: 0, behavior: "instant" }));
  await page
    .getByRole("link", { name: "View Blind Box Movie Picker", exact: true })
    .click();
  await page.waitForTimeout(1200);
  check("Project opens independent route", page.url().endsWith("/project/01"));
  check(
    "Case study includes its design process",
    (await page
      .getByRole("heading", { name: "Make the reveal part of a complete flow", exact: true })
      .count()) === 1,
  );
  await page.screenshot({ path: "test-results/project-template.png" });
  await page.reload();
  await page.waitForTimeout(1500);
  check(
    "Direct project URL survives reload",
    (await page.locator(".project-heading h1").textContent()) === "Blind Box Movie Picker",
  );
  await page.locator(".next-project").click();
  await page.waitForTimeout(300);
  check("Next project navigates", page.url().endsWith("/project/02"));
  await page.getByRole("link", { name: "Back to projects", exact: true }).click();
  await page.waitForTimeout(600);
  check(
    "About connects the three disciplines to published case studies",
    (await page.locator("#about .portfolio-focus a").count()) === 3,
  );
  check(
    "Sharing section has a working control instead of empty contact fields",
    (await page.locator("#contact").getByRole("button", { name: "Copy portfolio link" }).count()) === 1,
  );
  check(
    "Website experiments are initially collapsed after returning to work",
    await page.locator(".website-lab").evaluate((el) => !el.open),
  );
  for (const width of [1440, 1280, 768, 390, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base);
    await page.waitForTimeout(2300);
    let maxOverflow = 0;
    for (const section of ["home", "work", "lab", "about", "contact"]) {
      await page.locator("#" + section).scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      maxOverflow = Math.max(maxOverflow, overflow);
    }
    check(`No page overflow at ${width}px`, maxOverflow <= 1);
    report.viewports.push({ width, overflow: maxOverflow });
    // Visit the actual reading path so below-the-fold reveal masks have entered view.
    const height = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    for (let y = 0; y < height; y += 650) {
      await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y);
      await page.waitForTimeout(90);
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(1000);
    if (width === 390 || width === 768)
      await page.screenshot({
        path: `test-results/viewport-${width}.png`,
        fullPage: true,
      });
  }
  const touch = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale: "en-US",
    isMobile: true,
    hasTouch: true,
  });
  await touch.goto(base);
  await touch.waitForTimeout(2300);
  check(
    "Touch has no custom cursor",
    !(await touch
      .locator("html")
      .evaluate((el) => el.classList.contains("custom-cursor"))),
  );
  await touch.getByRole("button", { name: "Open menu", exact: true }).tap();
  await touch.getByRole("dialog").waitFor();
  await touch.waitForTimeout(750);
  await touch
    .getByRole("dialog")
    .getByRole("button", { name: "01 WORK" })
    .tap();
  await touch.waitForTimeout(1300);
  await touch.waitForFunction(()=>{
    const heading=document.querySelector('#work h2');
    return heading && getComputedStyle(heading.parentElement).clipPath==='inset(0px 0px 0%)';
  });
  check(
    "Mobile title reveals after navigation",
    await touch
      .locator("#work h2")
      .evaluate(
        (el) =>
          getComputedStyle(el.parentElement).clipPath === "inset(0px 0px 0%)",
      ),
  );
  await touch
    .locator(".project-rail")
    .evaluate((el) => el.scrollTo({ left: 250, behavior: "instant" }));
  check(
    "Touch gallery scrolls",
    await touch.locator(".project-rail").evaluate((el) => el.scrollLeft > 100),
  );
  await touch.locator('.form-story').evaluate(el=>scrollTo(0,el.offsetTop));
  await touch.getByRole('button',{name:'EXPLODE FORM'}).tap();
  check('Touch can deconstruct 3D form',await touch.locator('.form-control').getAttribute('aria-pressed')==='true');
  await touch.locator('.particle-stage').scrollIntoViewIfNeeded();
  await touch.getByRole('button',{name:'TURN INTO FLOW'}).tap();
  check('Touch can morph particle field',await touch.locator('.particle-toggle').getAttribute('aria-pressed')==='true');
  await touch.close();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(base);
  await page.waitForTimeout(1500);
  check(
    "Reduced motion disables cursor",
    !(await page
      .locator("html")
      .evaluate((el) => el.classList.contains("custom-cursor"))),
  );
  check(
    "Reduced motion bypasses loader",
    !(await page.locator(".loader").isVisible()),
  );
  check("No browser runtime or console errors", report.errors.length === 0);
  console.log(JSON.stringify(report, null, 2));
} finally {
  writeFileSync("test-results/report.json", JSON.stringify(report, null, 2));
  await browser.close();
}
