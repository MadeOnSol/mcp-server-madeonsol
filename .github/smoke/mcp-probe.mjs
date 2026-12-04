// MCP stdio smoke probe for CI: spawns the given command, sends initialize +
// notifications/initialized + tools/list, and checks the number of tools.
// usage: node mcp-probe.mjs <expected tool count> <command> [args...]
// Makes no API call: tools/list only lists what the server registered at start-up.
import { spawn } from "node:child_process";

const [expectedRaw, cmd, ...args] = process.argv.slice(2);
const expected = Number(expectedRaw);
if (!Number.isInteger(expected) || !cmd) { console.error("usage: mcp-probe.mjs <expected> <cmd> [args...]"); process.exit(2); }

const child = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"] });
let buf = "", stderr = "", id = 0;
const pending = new Map();
child.stdout.on("data", (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    try { const m = JSON.parse(line); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } } catch { /* not JSON-RPC */ }
  }
});
child.stderr.on("data", (d) => { stderr += d; });
child.on("exit", (code) => { for (const r of pending.values()) r({ error: { message: `server exited with code ${code}` } }); });
const send = (method, params) => new Promise((resolve) => {
  const n = ++id; pending.set(n, resolve);
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: n, method, params }) + "\n");
});
const finish = (ok, msg) => {
  console.log(msg);
  if (!ok) console.log("--- server stderr (tail) ---\n" + stderr.slice(-4000));
  child.kill("SIGTERM");
  process.exit(ok ? 0 : 1);
};
setTimeout(() => finish(false, "TIMEOUT waiting for the server"), Number(process.env.PROBE_TIMEOUT_MS || 300000)).unref();

const init = await send("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "ci-smoke", version: "0" } });
if (init.error) finish(false, `initialize failed: ${init.error.message}`);
child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
const list = await send("tools/list", {});
if (list.error) finish(false, `tools/list failed: ${list.error.message}`);
const names = list.result.tools.map((t) => t.name);
const unique = new Set(names).size;
console.log(`server ${init.result.serverInfo.name} ${init.result.serverInfo.version}: ${names.length} tools (${unique} unique)`);
console.log(names.join(" "));
finish(names.length === expected && unique === names.length,
  names.length === expected ? `PASS: ${expected} tools` : `FAIL: expected ${expected} tools, got ${names.length}`);
