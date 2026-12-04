// Runs the Claude Code binary bundled with the Agent SDK: `auth login|status|logout`.
// Usage: npm run claude:login | npm run claude:status | npm run claude:logout
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const exe = process.platform === "win32" ? "claude.exe" : "claude";
const base = path.join(process.cwd(), "node_modules", "@anthropic-ai");
const bin = [`claude-agent-sdk-${process.platform}-${process.arch}`, `claude-agent-sdk-${process.platform}-${process.arch}-musl`]
  .map((p) => path.join(base, p, exe))
  .find((p) => existsSync(p));
if (!bin) {
  console.error("Claude Code binary not found. Run `npm install` first.");
  process.exit(1);
}
const env = { ...process.env };
delete env.ANTHROPIC_API_KEY; // never sign in or run against API billing by accident
delete env.ANTHROPIC_AUTH_TOKEN;
const child = spawn(bin, ["auth", ...process.argv.slice(2)], { stdio: "inherit", env });
child.on("exit", (code) => process.exit(code ?? 0));
