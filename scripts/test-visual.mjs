import puppeteer from "puppeteer";

const BASE = "http://localhost:3000";

async function run() {
  const browser = await puppeteer.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log("[PAGE ERROR]", msg.text());
  });
  page.on("pageerror", (err) => console.log("[PAGE CRASH]", err.message));

  // 1. Set cookies and go directly
  console.log("1. Setting auth cookies...");
  await page.setCookie(
    { name: "token", value: "test", domain: "localhost", path: "/" },
    { name: "role", value: "CLIENT", domain: "localhost", path: "/" },
    { name: "company", value: "default-company", domain: "localhost", path: "/" },
    { name: "onboardingCompleted", value: "true", domain: "localhost", path: "/" },
    { name: "orgMappingCompleted", value: "true", domain: "localhost", path: "/" },
    { name: "userEmail", value: "client@gmail.com", domain: "localhost", path: "/" }
  );

  // 2. Navigate to Materiality dashboard
  console.log("2. Navigating to Materiality dashboard...");
  await page.goto(BASE + "/dashboard/materiality", { waitUntil: "networkidle0", timeout: 30000 });
  await new Promise((r) => setTimeout(r, 2000));

  let url = page.url();
  console.log("   Current URL: " + url);

  if (url.includes("login")) {
    console.log("   Redirected to login, trying to login first...");
    // Go to login, fill form
    await page.goto(BASE + "/login?callbackUrl=%2Fdashboard%2Fmateriality", { waitUntil: "networkidle0", timeout: 30000 });
    const emailInput = await page.$("input[type='email'], input[name='email'], input[placeholder*='mail']");
    const passInput = await page.$("input[type='password'], input[name='password']");
    if (emailInput && passInput) {
      await emailInput.type("client@gmail.com");
      await passInput.type("client123");
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll("button"));
        const b = btns.find((el) => el.textContent.toLowerCase().includes("sign") || el.textContent.toLowerCase().includes("log") || el.type === "submit");
        if (b) b.click();
      });
      await new Promise((r) => setTimeout(r, 3000));
    }

    // Retry setting cookies after login
    await page.setCookie(
      { name: "token", value: "test", domain: "localhost", path: "/" },
      { name: "role", value: "CLIENT", domain: "localhost", path: "/" },
      { name: "company", value: "default-company", domain: "localhost", path: "/" },
      { name: "onboardingCompleted", value: "true", domain: "localhost", path: "/" },
      { name: "orgMappingCompleted", value: "true", domain: "localhost", path: "/" }
    );

    await page.goto(BASE + "/dashboard/materiality", { waitUntil: "networkidle0", timeout: 30000 });
    await new Promise((r) => setTimeout(r, 2000));
    console.log("   After retry: " + page.url());
  }

  // Screenshot dashboard
  await page.screenshot({ path: "scripts/01-dashboard.png", fullPage: true });

  // Check for invisible text
  console.log("\n3. Checking text visibility on dashboard...");
  const allElements = await page.$$eval("*", (els) =>
    els.filter((el) => {
      const text = (el.textContent || "").trim();
      if (!text.length) return false;
      const cs = getComputedStyle(el);
      const color = cs.color;
      const bg = cs.backgroundColor;
      if (color !== "rgb(255, 255, 255)") return false;
      if (bg === "rgb(255, 255, 255)") return true; // white on white
      if (bg === "rgba(0, 0, 0, 0)" || bg === "rgba(0,0,0,0)") return false; // transparent bg
      return false; // white on colored bg is fine
    }).map((el) => ({ tag: el.tagName, text: el.textContent.trim().substring(0, 50), className: el.className.substring(0, 80) }))
  );
  if (allElements.length > 0) {
    console.log("   WARNING: " + allElements.length + " white-text-on-white elements:");
    allElements.slice(0, 5).forEach((w) => console.log("      <" + w.tag + "> '" + w.text + "' class: " + w.className));
  } else {
    console.log("   OK: No white-text-on-white");
  }

  // Also check gray-400 on white
  const grayOnWhite = await page.$$eval("*", (els) =>
    els.filter((el) => {
      const text = (el.textContent || "").trim();
      if (!text.length) return false;
      const cs = getComputedStyle(el);
      return cs.color === "rgb(156, 163, 175)" && cs.backgroundColor === "rgb(255, 255, 255)";
    }).map((el) => ({ tag: el.tagName, text: el.textContent.trim().substring(0, 50) }))
  );
  if (grayOnWhite.length > 0) {
    console.log("   WARNING: " + grayOnWhite.length + " gray-400-on-white elements:");
    grayOnWhite.slice(0, 5).forEach((w) => console.log("      <" + w.tag + "> '" + w.text + "'"));
  } else {
    console.log("   OK: No gray-400-on-white");
  }

  // 4. Open wizard
  console.log("\n4. Opening wizard...");
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const b = btns.find((el) => el.textContent.includes("New Assessment"));
    if (b) { b.click(); return true; }
    return false;
  });
  await new Promise((r) => setTimeout(r, 2000));
  await page.screenshot({ path: "scripts/02-wizard-modal.png", fullPage: true });

  // Check wizard for white text issues
  console.log("\n5. Checking text visibility in wizard...");
  const wizardWhite = await page.$$eval("*", (els) =>
    els.filter((el) => {
      const text = (el.textContent || "").trim();
      if (!text.length) return false;
      const cs = getComputedStyle(el);
      const color = cs.color;
      const bg = cs.backgroundColor;
      if (color !== "rgb(255, 255, 255)") return false;
      if (bg === "rgb(255, 255, 255)") return true;
      return false;
    }).map((el) => ({ tag: el.tagName, text: el.textContent.trim().substring(0, 50), id: el.id || "" }))
  );
  if (wizardWhite.length > 0) {
    console.log("   WARNING: " + wizardWhite.length + " white-text-on-white elements in wizard:");
    wizardWhite.forEach((w) => console.log("      <" + w.tag + "> '" + w.text + "' id: " + w.id));
  } else {
    console.log("   OK: No white-text-on-white in wizard");
  }

  // Check inputs
  const inputs = await page.$$("input, select");
  let inputIssues = 0;
  for (const inp of inputs) {
    const color = await inp.evaluate((el) => getComputedStyle(el).color);
    const bg = await inp.evaluate((el) => getComputedStyle(el).backgroundColor);
    if (color === "rgb(255, 255, 255)" && bg === "rgb(255, 255, 255)") {
      const p = await inp.evaluate((el) => el.getAttribute("placeholder") || el.getAttribute("name") || "input");
      console.log("   WARNING: Input " + p + " has white text on white bg");
      inputIssues++;
    }
  }
  if (inputIssues === 0) console.log("   OK: All inputs have visible text");

  // 6. Fill in required fields to advance
  console.log("\n6. Filling company profile...");

  // Fill geography
  const geoInput = await page.$("input[placeholder*='Country'], input[name='geography'], input[placeholder*='Geography']");
  if (geoInput) {
    await geoInput.click();
    await geoInput.type("United States");
    console.log("   Filled geography");
  }

  // Fill industry description
  const descInput = await page.$("textarea, input[placeholder*='Description'], input[placeholder*='describe']");
  if (descInput) {
    await descInput.click();
    await descInput.type("Technology software company");
    console.log("   Filled industry description");
  }

  // Go to Value Chain tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const b = btns.find((el) => el.textContent.includes("Continue to Value Chain"));
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 1500));
  await page.screenshot({ path: "scripts/03-valuechain.png", fullPage: true });

  // Add some activities to enable the Save button
  // Click "+ Add Node"
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const b = btns.find((el) => el.textContent.includes("Add Node") || el.textContent.includes("+"));
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 500));

  // Now click Save & Continue
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const b = btns.find((el) => el.textContent.includes("Save & Continue"));
    if (b) b.click();
  });
  console.log("   Clicked Save & Continue");
  await new Promise((r) => setTimeout(r, 3000));

  // Check if we advanced
  await page.screenshot({ path: "scripts/04-stakeholders.png", fullPage: true });

  const stakeholderTitle = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll("h1, h2, h3, h4"));
    const t = els.find((el) => el.textContent.toLowerCase().includes("stakeholder"));
    return t ? t.textContent : null;
  });
  if (stakeholderTitle) {
    console.log("   OK: At StakeholderStep - '" + stakeholderTitle + "'");

    // Check text visibility on StakeholderStep
    const stWhite = await page.$$eval("*", (els) =>
      els.filter((el) => {
        const text = (el.textContent || "").trim();
        if (!text.length) return false;
        const cs = getComputedStyle(el);
        const color = cs.color;
        const bg = cs.backgroundColor;
        if (color !== "rgb(255, 255, 255)") return false;
        if (bg === "rgb(255, 255, 255)") return true;
        return false;
      }).map((el) => ({ tag: el.tagName, text: el.textContent.trim().substring(0, 50) }))
    );
    if (stWhite.length > 0) {
      console.log("   WARNING: " + stWhite.length + " white-text-on-white in StakeholderStep:");
      stWhite.forEach((w) => console.log("      <" + w.tag + "> '" + w.text + "'"));
    } else {
      console.log("   OK: No white-text-on-white in StakeholderStep");
    }

    // Check gray-400 on white
    const stGray = await page.$$eval("*", (els) =>
      els.filter((el) => {
        const text = (el.textContent || "").trim();
        if (!text.length) return false;
        const cs = getComputedStyle(el);
        return cs.color === "rgb(156, 163, 175)" && cs.backgroundColor === "rgb(255, 255, 255)";
      }).map((el) => ({ tag: el.tagName, text: el.textContent.trim().substring(0, 50) }))
    );
    if (stGray.length > 0) {
      console.log("   WARNING: " + stGray.length + " gray-400-on-white in StakeholderStep:");
      stGray.slice(0, 8).forEach((w) => console.log("      <" + w.tag + "> '" + w.text + "'"));
    } else {
      console.log("   OK: No gray-400-on-white in StakeholderStep");
    }

    // Check StakeholderStep structure
    const tableHeaders = await page.$$eval("th", (els) => els.map((el) => el.textContent.trim()));
    console.log("   Table headers: " + (tableHeaders.length ? tableHeaders.join(" | ") : "NOT FOUND"));

    const defaultGroups = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll("td, .group-name"));
      return els.slice(0, 8).map((el) => el.textContent.trim());
    });
    console.log("   Default groups: " + (defaultGroups.length > 0 ? defaultGroups.join(", ") : "NOT FOUND"));

  } else {
    console.log("   NOTE: StakeholderStep not reached - current state captured in screenshot");
    const currentText = await page.evaluate(() => {
      const h = document.querySelector("h1, h2");
      return h ? h.textContent : "no h1/h2 found";
    });
    console.log("   Current heading: " + currentText);
  }

  await browser.close();
  console.log("\nOK: Visual audit complete");
}

run().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
