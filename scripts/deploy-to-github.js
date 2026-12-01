// deploy-to-github.js
// Usage: node deploy-to-github.js <github-token>
const https = require("https");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const StreamZip = require("node:stream/zip");

const TOKEN = process.argv[2];
const REPO_NAME = "pv-paper-daily";
const OWNER = "yangdw2024";

if (!TOKEN) {
  console.error("Usage: node deploy-to-github.js <github-token>");
  process.exit(1);
}

function githubApi(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: "api.github.com",
      path,
      method,
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "User-Agent": "pv-paper-daily-deploy",
        Accept: "application/vnd.github+json",
        ...(data ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) } : {}),
      },
    };
    const req = https.request(options, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(d) }); }
        catch { resolve({ status: res.statusCode, data: d }); }
      });
    });
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

async function main() {
  console.log("Step 1: Creating GitHub repo...");
  // Delete existing repo if any
  await githubApi("DELETE", `/repos/${OWNER}/${REPO_NAME}`);

  const createResult = await githubApi("POST", "/user/repos", {
    name: REPO_NAME,
    description: "每日 PV 论文精选 - Advanced PV paper aggregator with filters",
    private: false,
    auto_init: false,
  });
  console.log(`Repo created: ${createResult.status}`, createResult.data.html_url || createResult.data.message);

  // Build file tree, excluding node_modules, .next, .git, etc.
  const EXCLUDE = new Set([
    "node_modules", ".next", ".git", ".pv-storage", ".vercel",
    ".env", ".env.local", "package-lock.json",
    ".DS_Store", "Thumbs.db", ".gitignore",
  ]);

  const files = [];
  function walk(dir, base) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (EXCLUDE.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      const rel = base ? path.join(base, entry.name) : entry.name;
      if (entry.isDirectory()) {
        walk(full, rel);
      } else {
        files.push({ path: rel, content: fs.readFileSync(full) });
      }
    }
  }

  const projectRoot = ".";
  walk(projectRoot);

  console.log(`Step 2: Uploading ${files.length} files...`);

  // Create initial empty commit first
  const treeData = { tree: [] };
  for (const f of files) {
    treeData.tree.push({
      path: f.path.replace(/\\/g, "/"),
      mode: "100644",
      type: "blob",
      content: f.content.toString("base64"),
    });
  }

  const treeResult = await githubApi("POST", `/repos/${OWNER}/${REPO_NAME}/git/trees`, treeData);
  if (treeResult.status !== 201) {
    console.error("Tree creation failed:", treeResult.data);
    return;
  }

  const commitResult = await githubApi("POST", `/repos/${OWNER}/${REPO_NAME}/git/commits`, {
    message: "Initial commit: PV paper daily with advanced filters + KV storage",
    tree: treeResult.data.sha,
    parents: [],
  });
  console.log(`Commit created: ${commitResult.status}`, commitResult.data.sha);

  // Update branch ref
  const refResult = await githubApi("PATCH", `/repos/${OWNER}/${REPO_NAME}/git/refs/heads/main`, {
    sha: commitResult.data.sha,
    force: true,
  });
  console.log(`Branch updated: ${refResult.status}`);
  console.log("\nSuccess!");
  console.log(`GitHub repo: https://github.com/${OWNER}/${REPO_NAME}`);
}

main().catch(console.error);
