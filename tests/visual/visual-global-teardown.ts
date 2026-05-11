import fs from "node:fs";
import path from "node:path";

export default async function visualGlobalTeardown() {
  const stateDir = process.env.VALUE_TRAK_VISUAL_STATE_DIR;
  if (!stateDir) {
    return;
  }

  const resolvedStateDir = path.resolve(stateDir);
  if (!fs.existsSync(resolvedStateDir)) {
    return;
  }

  for (const entry of fs.readdirSync(resolvedStateDir)) {
    if (!/^visual-server-\d+-\d+\.(lock|json|pid)$/.test(entry)) {
      continue;
    }
    fs.rmSync(path.join(resolvedStateDir, entry), {
      recursive: true,
      force: true,
    });
  }
}
