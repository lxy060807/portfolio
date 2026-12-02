import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const browser = await chromium.launch({
  headless: true,
  ...(exe && existsSync(exe) ? { executablePath: exe } : {}),
});
const report = { checks: [], errors: [] };
mkdirSync("test-results", { recursive: true });
function check(name, ok) {
  assert.ok(ok, name);
  report.checks.push(name);
}
const base = process.env.TEST_URL || "http://127.0.0.1:5173";
async function dragPath(page, mobile, points) {
  if (mobile) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ ...points[0], id: 1 }],
    });
    for (let i = 1; i < points.length; i++)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ ...points[i], id: 1 }],
      });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await cdp.detach();
  } else {
    await page.mouse.move(points[0].x, points[0].y);
    await page.mouse.down();
    for (let i = 1; i < points.length; i++)
      await page.mouse.move(points[i].x, points[i].y, { steps: 12 });
    await page.mouse.up();
  }
  await page.waitForTimeout(80);
}
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 1000 },
      isMobile: mobile,
      hasTouch: mobile,
      acceptDownloads: true,
    });
    page.on("pageerror", (e) => report.errors.push(e.message));
    await page.goto(base);
    await page.waitForTimeout(2300);
    await page.locator(".playground").scrollIntoViewIfNeeded();
    const panel = page.getByRole("tabpanel");
    await panel.getByRole("button", { name: "PAUSE", exact: true }).click();
    await panel.getByRole("button", { name: "RESET OBJECTS" }).click();
    const canvas = panel.locator("canvas");
    await canvas.scrollIntoViewIfNeeded();
    if (mobile) await canvas.tap({ position: { x: 8, y: 8 } });
    else await canvas.click({ position: { x: 8, y: 8 } });
    check(
      `${mobile ? "Touch" : "Desktop"} adds physical matter`,
      (await panel.locator(".play-instruction").textContent()).includes(
        "13 / 28",
      ),
    );
    const before = await canvas.evaluate((el) => el.toDataURL());
    const r = await canvas.boundingBox();
    await dragPath(page, mobile, [
      { x: r.x + r.width * 0.15, y: r.y + 55 },
      { x: r.x + r.width * 0.3, y: r.y + 100 },
      { x: r.x + r.width * 0.5, y: r.y + 160 },
    ]);
    const after = await canvas.evaluate((el) => el.toDataURL());
    check("Physical objects move under dragging", before !== after);
    await panel.getByRole("button", { name: "PULL", exact: true }).click();
    check(
      "Attraction mode is selectable",
      (await panel
        .getByRole("button", { name: "PULL", exact: true })
        .getAttribute("aria-pressed")) === "true",
    );
    await panel.getByRole("button", { name: "CLEAR OBJECTS" }).click();
    check(
      "Matter can be cleared",
      (await panel.locator(".play-instruction").textContent()).includes(
        "0 / 28",
      ),
    );
    await page.getByRole("tab", { name: /STRINGS/ }).click();
    await panel
      .getByRole("button", { name: "Connect pin 1", exact: true })
      .click();
    await panel
      .getByRole("button", { name: "Connect pin 2", exact: true })
      .click();
    check(
      "Two pins create a new string",
      (await panel.locator(".play-instruction").textContent()).includes(
        "4 STRINGS",
      ),
    );
    await panel
      .getByRole("button", { name: "Pluck string 4", exact: true })
      .focus();
    await page.keyboard.press("Enter");
    check(
      "Strings vibrate when plucked",
      (await panel.locator("animate").count()) > 0,
    );
    await panel.getByRole("button", { name: "SOUND OFF" }).click();
    check(
      "Sound starts only after opt in",
      (await panel
        .getByRole("button", { name: "SOUND ON" })
        .getAttribute("aria-pressed")) === "true",
    );
    await panel.getByRole("button", { name: "WEAVE A WEB" }).click();
    check(
      "Web preset builds eight strings",
      (await panel.locator(".play-instruction").textContent()).includes(
        "8 STRINGS",
      ),
    );
    await panel.getByRole("button", { name: "CLEAR STRINGS" }).click();
    check(
      "String composition clears",
      (await panel.locator(".play-instruction").textContent()).includes(
        "0 STRINGS",
      ),
    );
    await page.getByRole("tab", { name: /GESTURES/ }).click();
    const pad = panel.locator(".gesture-pad");
    await pad.scrollIntoViewIfNeeded();
    const pr = await pad.boundingBox();
    await dragPath(page, mobile, [
      { x: pr.x + pr.width * 0.4, y: pr.y + 100 },
      { x: pr.x + pr.width * 0.7, y: pr.y + 160 },
      { x: pr.x + pr.width * 0.5, y: pr.y + 220 },
    ]);
    check(
      "Gesture pad records a stroke",
      (await panel.locator(".play-instruction").textContent()).includes(
        "1 / 20",
      ),
    );
    await panel.getByRole("button", { name: "8×", exact: true }).click();
    check(
      "Eightfold symmetry multiplies actual paths",
      (await pad.locator("g:not([data-editor]) path").count()) === 8,
    );
    await panel.getByRole("button", { name: "REPLAY", exact: true }).click();
    check(
      "Gesture replay animates recorded paths",
      (await pad.locator("animate").count()) === 16,
    );
    const saved = page.waitForEvent("download");
    await panel.getByRole("button", { name: "SAVE SVG" }).click();
    const file = await saved;
    await file.saveAs(`test-results/gesture-${mobile}.svg`);
    const exported = readFileSync(`test-results/gesture-${mobile}.svg`, "utf8");
    check(
      "Drawing exports usable static SVG",
      exported.includes('xmlns="http://www.w3.org/2000/svg"') &&
        !exported.includes("data-editor") &&
        !exported.includes("<animate"),
    );
    await panel.getByRole("button", { name: "UNDO", exact: true }).click();
    check(
      "Undo removes recorded stroke",
      (await panel.locator(".play-instruction").textContent()).includes(
        "0 / 20",
      ),
    );
    await page.getByRole("tab", { name: /PATTERNS/ }).click();
    await panel.getByRole("slider", { name: "Pattern count" }).focus();
    await page.keyboard.press("End");
    check(
      "Pattern count changes geometry",
      (await panel.locator(".pattern-machine>g").count()) === 40,
    );
    await panel.getByRole("button", { name: "USE SQUARES" }).click();
    check(
      "Generator switches primitive shape",
      (await panel.locator(".pattern-machine>g>rect").count()) === 40,
    );
    const pattern = page.waitForEvent("download");
    await panel.getByRole("button", { name: "SAVE PATTERN" }).click();
    check(
      "Generated pattern can be downloaded",
      (await pattern).suggestedFilename() === "LIANG-pattern.svg",
    );
    await page.screenshot({
      path: `test-results/playground-${mobile ? "mobile" : "desktop"}.png`,
    });
    check(
      "Playground has no horizontal page overflow",
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.close();
  }
  check("No playground runtime errors", report.errors.length === 0);
  console.log(JSON.stringify(report, null, 2));
} finally {
  writeFileSync(
    "test-results/playground-report.json",
    JSON.stringify(report, null, 2),
  );
  await browser.close();
}
