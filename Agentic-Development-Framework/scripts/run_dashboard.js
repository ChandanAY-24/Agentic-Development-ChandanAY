#!/usr/bin/env node
/**
 * SDD-Vibe Project Dashboard Single-Command Launcher
 *
 * Starts both the Project Dashboard backend (:4000) and frontend (:3000)
 * in a single terminal session, with optional browser open and /analytics
 * (charts) focus.
 *
 * Usage:
 *   node scripts/run_dashboard.js
 *   node scripts/run_dashboard.js --charts
 *   node scripts/run_dashboard.js --open
 *   npm run dashboard
 *   npm run project-dashboard
 */

const { spawn, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const DASHBOARD_DIR = path.join(ROOT, "project-dashboard");
const BACKEND_DIR = path.join(DASHBOARD_DIR, "backend");
const FRONTEND_DIR = path.join(DASHBOARD_DIR, "frontend");

const rawArgs = process.argv.slice(2);
const args = new Set(rawArgs);
const chartsMode = args.has("--charts") || args.has("--analytics");
const shouldOpen = args.has("--open") || chartsMode;
const autoInstall = args.has("--install");

function parseArgValue(flag) {
  for (let i = 0; i < rawArgs.length; i += 1) {
    const a = rawArgs[i];
    if (a.startsWith(`${flag}=`)) return a.slice(flag.length + 1);
    if (a === flag && i + 1 < rawArgs.length) return rawArgs[i + 1];
  }
  return undefined;
}

const isWindows = process.platform === "win32";
const npmCmd = isWindows ? "npm.cmd" : "npm";

const FRONTEND_PORT = parseArgValue("--frontend-port") || process.env.FRONTEND_PORT || "4300";
const BACKEND_PORT = parseArgValue("--backend-port") || process.env.BACKEND_PORT || process.env.PORT || "4100";
const PROJECT_TOPIC = parseArgValue("--topic") || process.env.PROJECT_TOPIC || "ADLC · Multi-Agent, 14-Team Ecosystem & FDE";
const targetPath = chartsMode ? "/analytics" : "/home";
const frontendUrl = `http://127.0.0.1:${FRONTEND_PORT}${targetPath}`;
const chartsUrl = `http://127.0.0.1:${FRONTEND_PORT}/analytics`;
const backendHealthUrl = `http://127.0.0.1:${BACKEND_PORT}/api/v1/health`;

function ensureDependencies(dir, label) {
  const nodeModules = path.join(dir, "node_modules");
  if (fs.existsSync(nodeModules)) {
    return true;
  }
  if (!autoInstall) {
    console.error(
      `[dashboard] Missing dependencies in ${label} (${nodeModules}).\n` +
        `Run: cd "${dir}" && ${npmCmd} install\n` +
        `Or re-run with --install.`
    );
    return false;
  }
  console.log(`[dashboard] Installing dependencies in ${label}...`);
  const res = require("node:child_process").spawnSync(npmCmd, ["install"], {
    cwd: dir,
    stdio: "inherit",
    shell: isWindows,
  });
  return res.status === 0;
}

function openBrowser(url) {
  const cmd =
    process.platform === "win32"
      ? "cmd"
      : process.platform === "darwin"
        ? "open"
        : "xdg-open";
  const cmdArgs =
    process.platform === "win32" ? ["/c", "start", "", url] : [url];
  const child = spawn(cmd, cmdArgs, {
    detached: true,
    stdio: "ignore",
  });
  child.unref();
}

function main() {
  if (!fs.existsSync(BACKEND_DIR) || !fs.existsSync(FRONTEND_DIR)) {
    console.error(
      `[dashboard] project-dashboard directories not found under ${DASHBOARD_DIR}`
    );
    process.exit(1);
  }

  const okBackend = ensureDependencies(BACKEND_DIR, "project-dashboard/backend");
  const okFrontend = ensureDependencies(
    FRONTEND_DIR,
    "project-dashboard/frontend"
  );
  if (!okBackend || !okFrontend) {
    process.exit(1);
  }

  console.log("============================================================");
  console.log("  SDD-Vibe Project Dashboard Launcher");
  console.log("============================================================");
  console.log(`  Workspace : ${ROOT}`);
  console.log(`  Backend   : http://localhost:${BACKEND_PORT}`);
  console.log(`  Frontend  : http://localhost:${FRONTEND_PORT}`);
  console.log(`  Charts    : ${chartsUrl}`);
  console.log(`  Health    : ${backendHealthUrl}`);
  console.log("============================================================");

  const children = [];
  let shuttingDown = false;

  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n[dashboard] Stopping services (${signal})...`);
    for (const child of children) {
      if (child && !child.killed) {
        try {
          if (isWindows && child.pid) {
            spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
              stdio: "ignore",
            });
          } else {
            child.kill("SIGTERM");
          }
        } catch {
          // ignore
        }
      }
    }
    setTimeout(() => process.exit(0), 500);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  const backend = spawn(npmCmd, ["run", "dev"], {
    cwd: BACKEND_DIR,
    stdio: "inherit",
    shell: isWindows,
    env: {
      ...process.env,
      PORT: BACKEND_PORT,
      BACKEND_PORT,
      FRONTEND_PORT,
      PROJECT_TOPIC,
      SDD_WORKSPACE_ROOT: process.env.SDD_WORKSPACE_ROOT || ROOT,
    },
  });
  children.push(backend);

  const viteBin = path.join(FRONTEND_DIR, "node_modules", "vite", "bin", "vite.js");
  const frontend = fs.existsSync(viteBin)
    ? spawn(process.execPath, [viteBin, "--port", FRONTEND_PORT], {
        cwd: FRONTEND_DIR,
        stdio: "inherit",
        env: {
          ...process.env,
          FRONTEND_PORT,
          BACKEND_PORT,
          PROJECT_TOPIC,
        },
      })
    : spawn(npmCmd, ["run", "dev"], {
        cwd: FRONTEND_DIR,
        stdio: "inherit",
        shell: isWindows,
        env: {
          ...process.env,
          FRONTEND_PORT,
          BACKEND_PORT,
          PROJECT_TOPIC,
        },
      });
  children.push(frontend);

  const onChildExit = (name) => (code) => {
    if (!shuttingDown && code !== 0 && code !== null) {
      console.error(`[dashboard] ${name} exited with code ${code}`);
      shutdown(`${name}-exit`);
    }
  };

  backend.on("exit", onChildExit("backend"));
  frontend.on("exit", onChildExit("frontend"));

  if (shouldOpen) {
    const waitAndOpen = async () => {
      const http = require("node:http");
      const checkReady = (url) =>
        new Promise((resolve) => {
          const req = http.get(url, (res) => {
            res.resume();
            resolve(res.statusCode && res.statusCode < 500);
          });
          req.on("error", () => resolve(false));
          req.setTimeout(1000, () => {
            req.destroy();
            resolve(false);
          });
        });

      for (let i = 0; i < 30 && !shuttingDown; i++) {
        if (await checkReady(frontendUrl)) {
          console.log(`[dashboard] Opening browser at ${frontendUrl}`);
          openBrowser(frontendUrl);
          return;
        }
        await new Promise((r) => setTimeout(r, 500));
      }
      if (!shuttingDown) {
        console.log(`[dashboard] Opening browser at ${frontendUrl}`);
        openBrowser(frontendUrl);
      }
    };
    void waitAndOpen();
  }
}

main();
