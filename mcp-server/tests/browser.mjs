import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const dir = resolve(process.env.VL_WORK || "../tests/evidence");
await mkdir(dir, { recursive: true });
const html = await readFile("dist/ui/index.html", "utf8");
const samples = JSON.parse(await readFile("examples/activities.json", "utf8"));
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
const page = await browser.newPage({
  viewport: { width: 1024, height: 900 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(3500);
const errors = [],
  report = { browser: browser.version(), results: [], errors };
page.on("pageerror", (err) => errors.push(err.message));
try {
  await page.goto(
    (await import("node:url")).pathToFileURL("dist/ui/index.html").href,
  );
  await page.locator(".preview-picker select").selectOption("0");
  await page.locator(".course").waitFor();
  await page.goto("about:blank");
  await page.setContent(
    '<body style="margin:0"><iframe style="width:100%;height:1500px;border:none"></iframe></body>',
  );
  await page.evaluate((src) => {
    const host = document.querySelector("iframe");
    window.addEventListener("message", ({ data, source }) => {
      if (source !== host.contentWindow || !data.method) return;
      const send = (msg) => source.postMessage({ jsonrpc: "2.0", ...msg }, "*");
      if (data.method === "ui/initialize")
        send({
          id: data.id,
          result: {
            protocolVersion: data.params.protocolVersion,
            hostInfo: { name: "acceptance", version: "1" },
            hostCapabilities: {},
            hostContext: { theme: "light" },
          },
        });
      if (data.method === "ui/notifications/initialized") window.ready = true;
      if (data.method === "tools/call") {
        const args = data.params.arguments;
        if (args.checkpoint) window.saved = args.checkpoint;
        send({
          id: data.id,
          result: {
            content: [],
            structuredContent: { checkpoint: window.saved },
          },
        });
      }
    });
    host.srcdoc = src;
  }, html);
  await page.waitForFunction(() => window.ready);
  const f = page.frames()[1];
  const get = (s) => f.locator(s);
  const click = async (name) =>
    f.getByRole("button", { name, exact: true }).first().click();
  const next = () => click("下一步");
  const post = (lesson) =>
    page.evaluate(
      (lesson) =>
        document
          .querySelector("iframe")
          .contentWindow.postMessage(
            {
              jsonrpc: "2.0",
              method: "ui/notifications/tool-input",
              params: { arguments: { lesson } },
            },
            "*",
          ),
      lesson,
    );
  const load = async (lesson) => {
    await post(lesson);
    await f.getByText(lesson.title, { exact: true }).first().waitFor();
    await get(".engine").first().waitFor();
  };
  for (const [i, sample] of samples.entries()) {
    const start = performance.now();
    await load(sample);
    const entry = {
      id: sample.lessonId,
      layout: await get(".engine").first().getAttribute("data-layout"),
      loadMs: Math.round(performance.now() - start),
      widths: [],
    };
    console.log(entry);
    report.results.push(entry);
    if (i === 0) {
      const y = async () =>
        Math.round((await get(".transport").boundingBox()).y);
      const begin = await y();
      let shift = 0;
      for (let n = 0; n < 20; n++) {
        await click(n % 2 ? "上一步" : "下一步");
        shift = Math.max(shift, Math.abs((await y()) - begin));
      }
      entry.shift = shift;
      assert.ok(shift <= 2);
      for (let n = 0; n < 6; n++) {
        await next();
        const step = sample.activities[0].data.steps[n + 1];
        assert.ok(
          (
            await get(".code-line[aria-current] .line-body").textContent()
          ).includes(step.anchor),
        );
        assert.ok(
          (await get(".variables").innerText()).includes(step.variables.total),
        );
      }
      assert.equal(await get(".console-line pre").innerText(), "5");
      await click("只输出 5");
      assert.match(await get(".feedback").innerText(), /缩进/);
      await click("先输出 2，再输出 5");
      await click("保存进度");
      await get(".notice").getByText("已保存进度与答题记录。").waitFor();
      await click("重置演示");
      await click("恢复进度");
      await get(".console-line pre").getByText("5").waitFor();
      await get("[data-activity=predict]").scrollIntoViewIfNeeded();
      await get("[data-activity=loop]").scrollIntoViewIfNeeded();
      assert.equal(await get(".console-line pre").innerText(), "5");
      await click("重置演示");
      await click("播放");
      await page.waitForTimeout(1550);
      await click("暂停");
      assert.equal(await get(".transport output").first().innerText(), "2 / 7");
      await page.waitForTimeout(1350);
      assert.equal(await get(".transport output").first().innerText(), "2 / 7");
      await next();
    }
    if (i === 1) {
      await click("需要复核");
      await next();
      await next();
      assert.match(await get(".inspector").innerText(), /等待确认/);
    }
    if (i === 2 || i === 6) {
      await get(".node-map button").last().click();
      assert.match(
        await get(".inspector").innerText(),
        i === 2 ? /寄存器/ : /tag/,
      );
    }
    if (i === 3) {
      await next();
      assert.match(await get(".inspector").innerText(), /源站 :443 → 浏览器/);
    }
    if (i === 4) {
      const line = await get("polyline").getAttribute("points");
      await get(".inspector input").press("ArrowLeft");
      await get(".inspector input").press("ArrowLeft");
      assert.notEqual(await get("polyline").getAttribute("points"), line);
      assert.match(await get(".inspector output").innerText(), /-3/);
    }
    if (i === 5) {
      await click("文件缺失");
      assert.match(await get(".terminal").innerText(), /No such file/);
    }
    if (i === 7) {
      await click("去除重复值");
      assert.deepEqual(
        JSON.parse(await get(".data-preview").last().innerText()),
        ["alice", "bob"],
      );
    }
    if (i === 8) {
      await click("双向协作");
      assert.match(await get(".decision p").innerText(), /WebSocket/);
    }
    if (i === 9) {
      await next();
      assert.equal(await get(".transport").count(), 2);
      for (let k=0;k<3;k++) await get("[data-activity=parse]").getByText("下一步",{exact:true}).click();
      assert.equal(
        await get(".console-line pre").innerText(),
        JSON.stringify("A\nB"),
      );
      await click("一次");
      assert.match(await get(".feedback").innerText(), /两个/);
      await click("两次");
      await get("[data-activity=wire]").scrollIntoViewIfNeeded();
      assert.equal(await get(".transport output").first().innerText(), "2 / 4");
    }
    for (const width of [1280, 1024, 768, 844, 430, 390, 360]) {
      await page.setViewportSize({ width, height: width === 844 ? 390 : 900 });
      await f.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          ),
      );
      const clipped = await f.evaluate(() =>
        [
          ...document.querySelectorAll(
            ".engine button,.engine h2,.engine .line-body,.engine td,.engine .inspector dd",
          ),
        ]
          .filter((v) => v.clientWidth && v.scrollWidth > v.clientWidth + 2)
          .map((v) => v.textContent.slice(0, 25)),
      );
      assert.deepEqual(
        clipped,
        [],
        entry.id + " " + width + " inner overflow " + clipped,
      );
      const overflow = await f.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.ok(
        overflow <= 1,
        entry.id + " " + width + " overflow " + overflow,
      );
      entry.widths.push(width);
      if (width === 1024 || width === 390)
        await get(".app").screenshot({
          path: dir + "/" + entry.id + "-" + width + ".png",
        });
    }
    await page.setViewportSize({ width: 1024, height: 900 });
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => {
    const host = document.querySelector("iframe");
    host.style.height = "390px";
    host.contentWindow.postMessage(
      {
        jsonrpc: "2.0",
        method: "ui/notifications/host-context-changed",
        params: { theme: "dark" },
      },
      "*",
    );
  });
  await load(samples[0]);
  await next();
  await get(".app[data-theme=dark]").waitFor();
  assert.ok(
    await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await page.screenshot({ path: dir + "/landscape-dark.png" });
  await page.evaluate(
    () => (document.querySelector("iframe").style.height = "1500px"),
  );
  const stress = structuredClone(samples[0]);
  stress.title = "压力测试";
  stress.activities.push(...samples.slice(1).map((x) => x.activities[0]));
  stress.activities[0].data.source += "\n#" + "x".repeat(4000);
  const g = stress.activities[2].data;
  g.nodes[0].name = "层级".repeat(120);
  g.paths[0].visits = Array.from({ length: 60 }, (_, n) => ({
    node: n % 3,
    via: "stage " + n,
  }));
  await page.setViewportSize({ width: 360, height: 800 });
  await load(stress);
  await get(".outline summary").click();
  await get(".lesson-path button").filter({hasText:stress.activities[2].objective}).click();
  await get("[data-activity=state] .node-map button").last().click();
  assert.match(await get("[data-activity=state] .inspector").innerText(), /60 \/ 60/);
  assert.ok(
    await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  const mixed = {
    ...samples[2], title:"同一主题的图解与应用", activities:[
      {id:"panel",concept:"layout", goal:"inspect",intent:"structure",objective:"切换界面状态",
       data:{type:"diagram", diagram:{title:"侧栏", frames:[80,200].map((w,i)=>({
          label:i?"展开":"收起",caption:"宽度 "+w,marks:[{shape:"box",points:[20,20,w,200]}]
       }))}}},
      {id:"why",concept:"layout",goal:"explain",objective:"内容宽度",depth:"brief",
        links:[{target:"panel",relation:"causedBy",why:"侧栏挤占可用宽度"}],
        data:{type:"text",body:"宽度固定时，展开会减少主栏空间。"}}
    ]};
  await load(mixed);
  assert.equal(await get(".transport").count(),0);
  await click("展开");
  const cols = () => get(".study-group").evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(" ").length);
  assert.equal(await cols(),1);
  await page.setViewportSize({width:1280,height:900});
  assert.equal(await cols(),2);
  await click("原因 · 切换界面状态");
  assert.equal(await get("[data-activity=panel]").evaluate(e=>e===document.activeElement),true);
  assert.match(await get("canvas").getAttribute("aria-label"),/200/);
  await post({ ...samples[0], activities: [] });
  await get(".loading").waitFor();
  assert.match(await get(".loading").innerText(), /Python/);
  await post(JSON.parse(await readFile("ui/demo-lesson.json", "utf8")));
  await get(".walkthrough").waitFor();
  await next();
  assert.match(await get(".state-body").innerText(), /A 0/);
  assert.deepEqual(errors, []);
  report.passed = true;
} finally {
  await writeFile(dir + "/browser.json", JSON.stringify(report, null, 2));
  await browser.close();
}
