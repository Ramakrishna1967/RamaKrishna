// Dream gameplay check: open dream, click Begin (skip crack), fly forward, screenshot.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const [exe, profile, out] = process.argv.slice(2);
const chrome = spawn(exe, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}`, "--remote-debugging-port=9224", "--window-size=1280,800", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 40 && !wsUrl; i++) {
  try { const l = await (await fetch("http://127.0.0.1:9224/json/list")).json(); wsUrl = (l.find((t) => t.type === "page") || {}).webSocketDebuggerUrl; } catch {}
  if (!wsUrl) await sleep(250);
}
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0; const pending = new Map();
ws.addEventListener("message", (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } });
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((r) => pending.set(id, r)); };
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true }); if (r.exceptionDetails) console.log("ERR", JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result && r.result.value; };
await send("Page.enable"); await send("Runtime.enable");
await send("Page.navigate", { url: "http://127.0.0.1:8137/?enter=1" });
await sleep(3500);
await ev(`document.querySelector('#preEnter').click()`);
await sleep(1200);
await ev(`document.getElementById('enterDreamBtn').click()`);
await sleep(2500);
const hasDream = await ev(`!!window.__openDream && !document.getElementById('dreamOverlay').hidden`);
console.log("dreamOpen:", hasDream);
await ev(`document.getElementById('dsStartBtn').click()`);
await sleep(2500); // dive/shrink phase
await send("Input.dispatchKeyEvent", { type: "keyDown", code: "KeyW", key: "w", windowsVirtualKeyCode: 87 });
await sleep(3500);
await send("Input.dispatchKeyEvent", { type: "keyUp", code: "KeyW", key: "w", windowsVirtualKeyCode: 87 });
await sleep(400);
const hud = await ev(`document.getElementById('dsTimer').textContent + ' | ' + document.getElementById('dsHeld').textContent + ' | hint=' + document.getElementById('dsHint').textContent`);
console.log("HUD:", hud);
const { data } = await send("Page.captureScreenshot", { format: "png" });
writeFileSync(out, Buffer.from(data, "base64"));
console.log("saved", out);
ws.close(); chrome.kill(); process.exit(0);
