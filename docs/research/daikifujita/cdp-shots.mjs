// Real-time CDP screenshots (avoids --virtual-time-budget tiling artifacts).
// Usage: node cdp-shots.mjs <chromeExe> <profileDir> <outDir> <baseUrl>
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";

const [exe, profile, outDir, base] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const chrome = spawn(exe, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars",
  `--user-data-dir=${profile}`, "--remote-debugging-port=9223",
  "--window-size=1440,900", "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getWs() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch("http://127.0.0.1:9223/json/list");
      const list = await res.json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error("no CDP endpoint");
}

const ws = new WebSocket(await getWs());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const pending = new Map();
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
});
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}
async function shot(name) {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${outDir}/${name}.png`, Buffer.from(data, "base64"));
  console.log("shot", name);
}
async function evalJs(expr) {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true });
  if (r.exceptionDetails) console.log("EVAL ERR", JSON.stringify(r.exceptionDetails).slice(0, 300));
  return r.result && r.result.value;
}

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: base + "/" });
await sleep(3500);
await evalJs(`document.querySelector('#preEnter').click()`);
await sleep(5000);
await shot("cdp-hero");
await evalJs(`document.getElementById('about').scrollIntoView()`);
await sleep(1800);
await shot("cdp-about");
await evalJs(`document.getElementById('disciplines').scrollIntoView()`);
await sleep(1400);
await shot("cdp-disciplines");
await evalJs(`(()=>{const el=document.getElementById('work');window.scrollTo(0, el.offsetTop + (el.offsetHeight-innerHeight)*0.45);})()`);
await sleep(1200);
await shot("cdp-work");
await evalJs(`document.getElementById('dream-mode').scrollIntoView()`);
await sleep(1400);
await shot("cdp-dream");
await evalJs(`document.getElementById('awards').scrollIntoView()`);
await sleep(1400);
await shot("cdp-awards");
await evalJs(`document.getElementById('contact').scrollIntoView()`);
await sleep(1400);
await shot("cdp-contact");
/* case overlay */
await evalJs(`document.getElementById('work').scrollIntoView()`);
await sleep(800);
await evalJs(`document.querySelector('[data-open-case="0"]').click()`);
await sleep(2200);
await shot("cdp-case");
await evalJs(`document.getElementById('caseBack').click()`);
await sleep(600);
/* dream mode */
await evalJs(`document.getElementById('enterDreamBtn').click()`);
await sleep(3000);
await shot("cdp-dream-game");
await evalJs(`window.__closeDream && window.__closeDream()`);
await sleep(500);
/* mobile */
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send("Page.navigate", { url: base + "/?enter=1" });
await sleep(4000);
await shot("cdp-mobile");
await evalJs(`document.getElementById('menuBtn') && document.getElementById('menuBtn').click()`);
await sleep(1000);
await shot("cdp-mobile-menu");

ws.close();
chrome.kill();
console.log("DONE");
process.exit(0);
