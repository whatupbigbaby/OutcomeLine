#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("..", import.meta.url));
const nodeCommand = process.execPath;
const tsc = path.join(rootDir, "node_modules", "typescript", "bin", "tsc");
const ng = path.join(
  rootDir,
  "node_modules",
  "@angular",
  "cli",
  "bin",
  "ng.js",
);
const apiMain = path.join(rootDir, "apps", "api", "dist", "main.js");
const webDist = path.join(rootDir, "apps", "web", "dist", "web", "browser");
const webIndex = path.join(webDist, "index.html");
const apiUrl = new URL(
  process.env.VALUE_TRAK_API_URL ?? "http://127.0.0.1:3000",
);
const webUrl = new URL(
  process.env.VALUE_TRAK_WEB_URL ?? "http://127.0.0.1:4300",
);
const skipVisualBuild = process.env.PLAYWRIGHT_SKIP_VISUAL_BUILD === "1";
const apiPort = Number(
  apiUrl.port || (apiUrl.protocol === "https:" ? 443 : 80),
);
const webPort = Number(
  webUrl.port || (webUrl.protocol === "https:" ? 443 : 80),
);
const webHost = process.env.VALUE_TRAK_WEB_HOST ?? webUrl.hostname;
const apiHealthUrl = `${apiUrl.origin}/api/v1/health`;
const webApiHealthUrl = new URL("/api/v1/health", webUrl).toString();
const runId =
  process.env.PLAYWRIGHT_VISUAL_RUN_ID ??
  `${new Date().toISOString().replace(/[:.]/g, "-")}-${process.pid}`;
const stateDir = process.env.VALUE_TRAK_VISUAL_STATE_DIR
  ? path.resolve(rootDir, process.env.VALUE_TRAK_VISUAL_STATE_DIR)
  : path.join(rootDir, "test-results", "visual-server");
const logDir = path.basename(stateDir) === runId ? stateDir : path.join(stateDir, runId);
const launcherLog = path.join(logDir, "launcher.log");
const webDistSnapshot = path.join(logDir, "web-dist");
const lockDir = path.join(logDir, `visual-server-${apiPort}-${webPort}.lock`);
const pidPath = path.join(logDir, `visual-server-${apiPort}-${webPort}.pid`);
const statePath = path.join(
  logDir,
  `visual-server-${apiPort}-${webPort}.json`,
);
const children = [];
let staticServer;
let servedWebDist = webDist;
let servedWebIndex = webIndex;
let lockAcquired = false;
let shuttingDown = false;
let apiRestartCount = 0;
let apiRestartInFlight = false;
let apiSpawnSpec;
let staticRestartCount = 0;
let staticRestartInFlight = false;

fs.mkdirSync(logDir, { recursive: true });

function step(message) {
  const line = `[visual-server] ${message}`;
  console.log(line);
  fs.appendFileSync(launcherLog, `${line}\n`);
}

function report(message) {
  const line = `[visual-server] ${message}`;
  console.error(line);
  fs.appendFileSync(launcherLog, `${line}\n`);
}

function runStep(label, command, args, options = {}) {
  step(label);
  const result = spawnSync(command, args, {
    cwd: rootDir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    shell: false,
    windowsHide: true,
    ...options,
  });
  if (result.stdout) {
    process.stdout.write(result.stdout);
    fs.appendFileSync(launcherLog, result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
    fs.appendFileSync(launcherLog, result.stderr);
  }
  if (result.error) {
    throw new Error(`${label} failed: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(
      `${label} failed with exit code ${result.status ?? "unknown"}.`,
    );
  }
}

function prepareServedWebDist() {
  if (!fs.existsSync(webIndex)) {
    throw new Error(`Web index was not found at ${webIndex}.`);
  }
  fs.rmSync(webDistSnapshot, { recursive: true, force: true });
  fs.cpSync(webDist, webDistSnapshot, { recursive: true });
  servedWebDist = webDistSnapshot;
  servedWebIndex = path.join(servedWebDist, "index.html");
  step(`Serving web artifact snapshot from ${path.relative(rootDir, servedWebDist)}`);
}

function runNetstat() {
  const netstat = process.env.WINDIR
    ? path.join(process.env.WINDIR, "System32", "netstat.exe")
    : "netstat";
  const result = spawnSync(netstat, ["-ano"], {
    cwd: rootDir,
    encoding: "utf8",
    shell: false,
  });
  return result.status === 0 ? result.stdout : "";
}

function pidsOnPort(port) {
  if (process.platform !== "win32") {
    return [];
  }
  const pids = new Set();
  for (const line of runNetstat().split(/\r?\n/)) {
    const match = /^\s*TCP\s+(\S+)\s+\S+\s+LISTENING\s+(\d+)\s*$/.exec(line);
    const portMatch = match ? /:(\d+)$/.exec(match[1]) : null;
    if (Number(portMatch?.[1] ?? 0) === port) {
      pids.add(Number(match[2]));
    }
  }
  return [...pids].filter((pid) => pid && pid !== process.pid);
}

function killTree(pid) {
  if (!pid || pid === process.pid) {
    return;
  }
  if (process.platform === "win32") {
    spawnSync("taskkill.exe", ["/PID", String(pid), "/T", "/F"], {
      stdio: "ignore",
    });
    return;
  }
  try {
    process.kill(-pid, "SIGTERM");
  } catch {
    try {
      process.kill(pid, "SIGTERM");
    } catch {
      // Already gone.
    }
  }
}

function writeState() {
  const state = {
    launcherPid: process.pid,
    runId,
    apiUrl: apiUrl.href,
    webUrl: webUrl.href,
    childPids: children.map(({ label, child }) => ({
      label,
      pid: child.pid ?? null,
    })),
    logDir: path.relative(rootDir, logDir),
    updatedAt: new Date().toISOString(),
  };
  const tempPath = `${statePath}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(pidPath, `${process.pid}\n`);
    fs.writeFileSync(tempPath, `${JSON.stringify(state, null, 2)}\n`);
    fs.renameSync(tempPath, statePath);
  } catch (error) {
    try {
      fs.rmSync(tempPath, { force: true });
    } catch {
      // Best-effort cleanup only.
    }
    report(
      `Visual server state update skipped: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}

function removeState() {
  try {
    if (lockAcquired) {
      fs.rmSync(pidPath, { force: true });
      fs.rmSync(statePath, { force: true });
    }
  } catch {
    // Best-effort cleanup only. A stale state file is safe for the wrapper to retire.
  }
}

async function clearPort(port) {
  let pids = pidsOnPort(port);
  if (!pids.length) {
    return;
  }
  step(`Retiring stale listener PID(s) ${pids.join(", ")} on port ${port}`);
  for (const pid of pids) {
    killTree(pid);
  }
  for (let attempt = 0; attempt < 40; attempt += 1) {
    pids = pidsOnPort(port);
    if (!pids.length) {
      return;
    }
    await delay(250);
  }
  throw new Error(
    `Port ${port} is still in use by PID(s) ${pids.join(", ")} after cleanup.`,
  );
}

function isRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error?.code === "EPERM";
  }
}

function startParentWatchdog() {
  const parentPid = process.ppid;
  if (!parentPid || parentPid === process.pid) {
    return;
  }
  const watchdog = setInterval(() => {
    if (shuttingDown) {
      return;
    }
    if (!isRunning(parentPid)) {
      report(`Parent process ${parentPid} exited; shutting down visual server.`);
      shutdown(0);
    }
  }, 1_000);
  watchdog.unref?.();
}

function acquireLock() {
  try {
    fs.mkdirSync(lockDir, { recursive: false });
    fs.writeFileSync(path.join(lockDir, "owner.txt"), `pid=${process.pid}\n`);
    lockAcquired = true;
    writeState();
    return true;
  } catch (error) {
    if (error?.code !== "EEXIST") {
      throw error;
    }
    const ownerText = fs.existsSync(path.join(lockDir, "owner.txt"))
      ? fs.readFileSync(path.join(lockDir, "owner.txt"), "utf8")
      : "";
    const ownerPid = Number(/^pid=(\d+)$/m.exec(ownerText)?.[1] ?? 0);
    if (ownerPid && isRunning(ownerPid)) {
      step(`Reusing active launcher PID ${ownerPid}.`);
      return false;
    }
    fs.rmSync(lockDir, { recursive: true, force: true });
    return acquireLock();
  }
}

function releaseLock() {
  if (lockAcquired) {
    fs.rmSync(lockDir, { recursive: true, force: true });
  }
}

async function isReady(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2_000) });
    return response.status < 500;
  } catch {
    return false;
  }
}

async function waitFor(url, label, child, options = {}) {
  const deadline = Date.now() + (options.timeoutMs ?? 180_000);
  let lastError = "";
  while (Date.now() < deadline) {
    if (options.failOnChildExit && child && child.exitCode !== null) {
      throw new Error(`${label} child exited before ${url} became ready.`);
    }
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
      if (response.status < 500) {
        step(`${label} ready at ${url}`);
        return;
      }
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await delay(1_000);
  }
  throw new Error(`${label} not ready at ${url}: ${lastError}`);
}

function spawnOwned(label, command, args, options = {}) {
  const safe = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const outPath = path.join(logDir, `${safe}.out.log`);
  const errPath = path.join(logDir, `${safe}.err.log`);
  const out = fs.openSync(outPath, "a");
  const err = fs.openSync(errPath, "a");
  const child = spawn(command, args, {
    cwd: options.cwd ?? rootDir,
    env: { ...process.env, ...(options.env ?? {}) },
    stdio: ["ignore", out, err],
    shell: false,
    detached: process.platform !== "win32",
    windowsHide: true,
  });
  children.push({ label, child, out, err, errPath });
  step(`${label} PID ${child.pid}`);
  writeState();
  child.on("exit", (code, signal) => {
    try {
      fs.closeSync(out);
      fs.closeSync(err);
    } catch {
      // Already closed.
    }
    const index = children.findIndex((entry) => entry.child === child);
    if (index >= 0) {
      children.splice(index, 1);
      writeState();
    }
    if (!shuttingDown) {
      const reason = signal ? `signal ${signal}` : `exit code ${code}`;
      const tail = fs.existsSync(errPath)
        ? fs
            .readFileSync(errPath, "utf8")
            .split(/\r?\n/)
            .filter(Boolean)
            .slice(-40)
        : [];
      if (label === "API") {
        void restartApi(command, args, options, reason, tail);
        return;
      }
      report(`${label} exited with ${reason}.`);
      for (const line of tail) {
        report(line);
      }
      shutdown(1);
    }
  });
  return child;
}

async function restartApi(command, args, options, reason, tail = []) {
  if (shuttingDown || apiRestartInFlight) {
    return;
  }
  if (apiRestartCount >= 5) {
    report(`API exited with ${reason}; restart limit reached.`);
    for (const line of tail) {
      report(line);
    }
    shutdown(1);
    return;
  }

  apiRestartCount += 1;
  apiRestartInFlight = true;
  report(`API exited with ${reason}; restarting (${apiRestartCount}/5).`);
  for (const line of tail) {
    report(line);
  }

  try {
    await delay(1_000);
    await clearPort(apiPort);
    await delay(500);
    const api = spawnOwned("API", command, args, options);
    await waitFor(apiHealthUrl, "API", api, {
      failOnChildExit: true,
      timeoutMs: 45_000,
    });
  } catch (error) {
    report(
      `API restart failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    setTimeout(() => {
      apiRestartInFlight = false;
      void restartApi(command, args, options, "restart failure");
    }, 1_000);
    return;
  }

  apiRestartInFlight = false;
}

async function keepApiHealthy() {
  if (shuttingDown || apiRestartInFlight || !apiSpawnSpec) {
    return;
  }
  if (await isReady(apiHealthUrl)) {
    return;
  }
  await restartApi(
    apiSpawnSpec.command,
    apiSpawnSpec.args,
    apiSpawnSpec.options,
    "failed health check",
  );
}

async function restartStaticWeb(reason) {
  if (shuttingDown || staticRestartInFlight) {
    return;
  }
  if (staticRestartCount >= 5) {
    report(`Static web unavailable after ${reason}; restart limit reached.`);
    shutdown(1);
    return;
  }

  staticRestartCount += 1;
  staticRestartInFlight = true;
  report(
    `Static web unavailable after ${reason}; restarting (${staticRestartCount}/5).`,
  );

  try {
    if (staticServer) {
      await new Promise((resolve) => {
        staticServer.close(() => resolve());
      });
      staticServer = undefined;
    }
    await startStaticServer();
    await waitFor(webUrl.href, "Static web");
    await waitFor(webApiHealthUrl, "Static web API proxy");
  } catch (error) {
    report(
      `Static web restart failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    setTimeout(() => {
      staticRestartInFlight = false;
      void restartStaticWeb("restart failure");
    }, 1_000);
    return;
  }

  staticRestartInFlight = false;
}

async function keepStaticWebHealthy() {
  if (shuttingDown || staticRestartInFlight) {
    return;
  }
  const webReady =
    (await isReady(webUrl.href)) && (await isReady(webApiHealthUrl));
  if (webReady) {
    return;
  }
  await restartStaticWeb("failed health check");
}

function staticFileFor(requestUrl) {
  const urlPath = new URL(requestUrl ?? "/", webUrl).pathname;
  const requested = path.resolve(
    servedWebDist,
    urlPath === "/" ? "index.html" : decodeURIComponent(urlPath.slice(1)),
  );
  const relative = path.relative(servedWebDist, requested);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return servedWebIndex;
  }
  return fs.existsSync(requested) && fs.statSync(requested).isFile()
    ? requested
    : servedWebIndex;
}

async function proxyApiRequest(request, response) {
  const sourceUrl = new URL(request.url ?? "/", webUrl);
  const targetUrl = `${apiUrl.origin}${sourceUrl.pathname}${sourceUrl.search}`;
  const headers = new Headers();
  for (const [key, value] of Object.entries(request.headers)) {
    if (key === "host" || value === undefined) {
      continue;
    }
    headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }
  const chunks = [];
  request.on("data", (chunk) => chunks.push(chunk));
  request.on("end", async () => {
    try {
      const method = request.method ?? "GET";
      const apiResponse = await fetch(targetUrl, {
        method,
        headers,
        body: ["GET", "HEAD"].includes(method)
          ? undefined
          : Buffer.concat(chunks),
        signal: AbortSignal.timeout(30_000),
      });
      response.statusCode = apiResponse.status;
      for (const [key, value] of apiResponse.headers.entries()) {
        if (!["content-encoding", "transfer-encoding"].includes(key)) {
          response.setHeader(key, value);
        }
      }
      response.end(Buffer.from(await apiResponse.arrayBuffer()));
    } catch (error) {
      response.statusCode = 502;
      response.setHeader("Content-Type", "application/json; charset=utf-8");
      response.end(
        JSON.stringify({
          error: "Visual static server could not reach the API.",
          detail: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  });
}

function createStaticServer() {
  return http.createServer((request, response) => {
    const requestPath = new URL(request.url ?? "/", webUrl).pathname;
    if (requestPath.startsWith("/api/")) {
      void proxyApiRequest(request, response);
      return;
    }
    const filePath = staticFileFor(request.url);
    const type =
      {
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".json": "application/json; charset=utf-8",
      }[path.extname(filePath)] ?? "application/octet-stream";
    response.setHeader("Content-Type", type);
    response.setHeader("Cache-Control", "no-store");
    if (request.method === "HEAD") {
      response.statusCode = 200;
      response.end();
      return;
    }
    const stream = fs.createReadStream(filePath);
    stream.on("error", (error) => {
      response.statusCode = 503;
      response.setHeader("Content-Type", "text/plain; charset=utf-8");
      response.end(
        `Visual static server could not read ${path.basename(filePath)}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    });
    stream.pipe(response);
  });
}

async function listenStaticServer() {
  await new Promise((resolve, reject) => {
    staticServer.once("error", reject);
    staticServer.listen(webPort, webHost, () => {
      staticServer.off("error", reject);
      step(`Static web listening at ${webUrl.href}`);
      resolve();
    });
  });
}

async function startStaticServer() {
  if (!fs.existsSync(servedWebIndex)) {
    throw new Error(`Web index was not found at ${servedWebIndex}.`);
  }
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await clearPort(webPort);
    staticServer = createStaticServer();
    try {
      await listenStaticServer();
      return;
    } catch (error) {
      try {
        staticServer.close();
      } catch {
        // Server never finished binding.
      }
      staticServer = undefined;
      if (
        !(error instanceof Error) ||
        error.message.includes("EADDRINUSE") === false ||
        attempt === 3
      ) {
        throw error;
      }
      step(`Static web port ${webPort} was claimed late; retrying startup.`);
      await delay(500);
    }
  }
}

function shutdown(code = 0) {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  if (staticServer) {
    staticServer.close();
  }
  for (const { child } of [...children].reverse()) {
    killTree(child.pid);
  }
  removeState();
  releaseLock();
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
process.on("SIGHUP", () => shutdown(0));
process.on("exit", () => {
  removeState();
  releaseLock();
});

startParentWatchdog();

try {
  const ownsLock = acquireLock();
  if (!ownsLock) {
    await waitFor(apiHealthUrl, "existing API");
    await waitFor(webUrl.href, "existing web");
    await waitFor(webApiHealthUrl, "existing web API proxy");
    setInterval(() => {}, 60_000);
  } else {
    const apiReady = await isReady(apiHealthUrl);
    const webReady =
      (await isReady(webUrl.href)) && (await isReady(webApiHealthUrl));

    if (!skipVisualBuild) {
      runStep("Build shared types", nodeCommand, [
        tsc,
        "-p",
        "packages/types/tsconfig.json",
      ]);
      runStep("Build web", nodeCommand, [ng, "build"], {
        cwd: path.join(rootDir, "apps", "web"),
      });
    } else {
      step("Using prebuilt visual artifacts");
    }

    apiSpawnSpec = {
      command: nodeCommand,
      args: [apiMain],
      options: {
        cwd: path.join(rootDir, "apps", "api"),
        env: { PORT: String(apiPort), WEB_ORIGIN: webUrl.origin },
      },
    };

    if (!apiReady) {
      if (!skipVisualBuild) {
        runStep("Build API", nodeCommand, [
          tsc,
          "-p",
          "apps/api/tsconfig.build.json",
          "--pretty",
          "false",
          "--incremental",
          "false",
        ]);
      }
      if (!fs.existsSync(apiMain)) {
        throw new Error(`API main was not found at ${apiMain}.`);
      }
      await clearPort(apiPort);
      const api = spawnOwned(
        "API",
        apiSpawnSpec.command,
        apiSpawnSpec.args,
        apiSpawnSpec.options,
      );
      await waitFor(apiHealthUrl, "API");
    } else {
      step(`Reusing healthy API at ${apiUrl.origin}`);
    }

    prepareServedWebDist();

    if (!webReady) {
      await startStaticServer();
      await waitFor(webUrl.href, "Static web");
      await waitFor(webApiHealthUrl, "Static web API proxy");
    } else {
      step(`Reusing healthy web at ${webUrl.href}`);
    }

    step(`Ready for Playwright at ${webUrl.href}`);
    setInterval(() => {}, 60_000);
  }
} catch (error) {
  report(error instanceof Error ? error.message : String(error));
  shutdown(1);
}
