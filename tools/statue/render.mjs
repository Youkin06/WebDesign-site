// 諭吉像を1周回しながらコマを書き出し、横に並べた1枚の画像にする
// 使い方: node tools/statue/render.mjs <three.module.js のパス> <出力先フォルダ> [コマ数] [1コマの幅]
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const [threePath, outDir, framesArg = "24", widthArg = "240"] = process.argv.slice(2);
const FRAMES = Number(framesArg), FW = Number(widthArg), FH = Math.round(FW * 4 / 3);
const here = dirname(fileURLToPath(import.meta.url));
mkdirSync(outDir, { recursive: true });

const server = createServer((req, res) => {
  if (req.url.startsWith("/three.module.js")) { res.setHeader("content-type", "text/javascript"); return res.end(readFileSync(threePath)); }
  if (req.url.startsWith("/three.core.js")) { res.setHeader("content-type", "text/javascript"); return res.end(readFileSync(join(dirname(threePath), "three.core.js"))); }
  if (req.url.startsWith("/addons/")) { res.setHeader("content-type", "text/javascript"); return res.end(readFileSync(join(dirname(threePath), "../examples/jsm", req.url.slice(8)))); }
  res.setHeader("content-type", "text/html; charset=utf-8"); res.end(readFileSync(join(here, "statue.html")));
}).listen(0);
const httpPort = server.address().port;

const port = 9600 + Math.floor(Math.random() * 90);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "chr-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let t; for (let i = 0; i < 50; i++) { try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === "page"); if (t) break; } catch {} await sleep(200); }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pend = new Map(); ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); pend.get(m.id)?.(m); });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Emulation.setDeviceMetricsOverride", { width: FW, height: FH, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
await send("Page.navigate", { url: `http://127.0.0.1:${httpPort}/?w=${FW}` });
for (let i = 0; i < 50; i++) { const r = await send("Runtime.evaluate", { expression: "window.ready === true", returnByValue: true }); if (r.result?.result?.value) break; await sleep(200); }
for (let f = 0; f < FRAMES; f++) {
  await send("Runtime.evaluate", { expression: `setAngle(${(f / FRAMES) * Math.PI * 2})` });
  const s = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: FW, height: FH, scale: 1 } });
  writeFileSync(join(outDir, `f${String(f).padStart(2, "0")}.png`), Buffer.from(s.result.data, "base64"));
}
console.log(`${FRAMES} frames ${FW}x${FH} -> ${outDir}`);
ws.close(); chrome.kill(); server.close();
