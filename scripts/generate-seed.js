import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const inputPath = path.join(projectRoot, ".pv-storage", "pv-papers-all.json");
const outputPath = path.join(projectRoot, "lib", "seed-data.ts");

const raw = fs.readFileSync(inputPath, "utf-8");
const allPapers = JSON.parse(raw);

const top300 = allPapers.slice(0, 300);

function normalizePaper(p) {
  const pdfUrl =
    typeof p.pdfUrl === "string"
      ? p.pdfUrl
      : p.pdfUrl && typeof p.pdfUrl === "object"
        ? p.pdfUrl.url || ""
        : "";

  return {
    id: p.id,
    title: p.title,
    summary: p.summary || "",
    authors: Array.isArray(p.authors) ? p.authors : [],
    publishedAt: p.publishedAt,
    ...(p.updatedAt ? { updatedAt: p.updatedAt } : {}),
    source: p.source,
    ...(p.primaryCategory ? { primaryCategory: p.primaryCategory } : {}),
    categories: Array.isArray(p.categories) ? p.categories : [],
    ...(p.doi ? { doi: p.doi } : {}),
    ...(p.arxivId ? { arxivId: p.arxivId } : {}),
    ...(pdfUrl ? { pdfUrl } : {}),
    ...(p.htmlUrl ? { htmlUrl: p.htmlUrl } : {}),
    ...(p.journal ? { journal: p.journal } : {}),
    ...(p.journalTier ? { journalTier: p.journalTier } : {}),
    ...(typeof p.citationCount === "number" ? { citationCount: p.citationCount } : {}),
    ...(typeof p.isOpenAccess === "boolean" ? { isOpenAccess: p.isOpenAccess } : {}),
    tags: {
      techRoutes: Array.isArray(p.tags?.techRoutes) ? p.tags.techRoutes : [],
      researchDirections: Array.isArray(p.tags?.researchDirections) ? p.tags.researchDirections : [],
    },
    fetchedAt: p.fetchedAt,
    normalizedTitle: p.normalizedTitle,
  };
}

const seedPapers = top300.map(normalizePaper);

const byTechRoute = {
  crystalline_silicon: 0,
  perovskite: 0,
  organic_pv: 0,
  dye_sensitized: 0,
  quantum_dot: 0,
  tandem: 0,
  thin_film: 0,
  concentrator_pv: 0,
};
const byDirection = {
  material_design: 0,
  device_process: 0,
  characterization: 0,
  stability: 0,
  loss_mechanism: 0,
  computational_simulation: 0,
  commercialization: 0,
};

for (const paper of seedPapers) {
  for (const tr of paper.tags.techRoutes) {
    if (tr in byTechRoute) byTechRoute[tr]++;
  }
  for (const rd of paper.tags.researchDirections) {
    if (rd in byDirection) byDirection[rd]++;
  }
}

const seedStats = {
  date: new Date().toISOString().slice(0, 10),
  totalCount: seedPapers.length,
  newCount: seedPapers.length,
  byTechRoute,
  byDirection,
};

const seedCronStatus = {
  lastRunAt: new Date().toISOString(),
  lastRunSuccess: true,
  lastRunDurationMs: 0,
  lastRunNewCount: seedPapers.length,
  lastRunFetchedCount: seedPapers.length,
};

function toTSLiteral(value, indent = 0) {
  const pad = "  ".repeat(indent);
  const padInner = "  ".repeat(indent + 1);
  if (value === null || value === undefined) return "null";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const items = value
      .map((v) => `${padInner}${toTSLiteral(v, indent + 1)}`)
      .join(",\n");
    return `[\n${items},\n${pad}]`;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value);
    if (entries.length === 0) return "{}";
    const items = entries
      .map(([k, v]) => `${padInner}${k}: ${toTSLiteral(v, indent + 1)}`)
      .join(",\n");
    return `{\n${items},\n${pad}}`;
  }
  return "null";
}

const tsContent = `import type { Paper, DailyStats, CronStatus } from "@/types/paper";

export const SEED_PAPERS: Paper[] = ${toTSLiteral(seedPapers, 1)};

export const SEED_STATS: DailyStats = ${toTSLiteral(seedStats, 1)};

export const SEED_CRON_STATUS: CronStatus = ${toTSLiteral(seedCronStatus, 1)};
`;

fs.writeFileSync(outputPath, tsContent, "utf-8");
console.log(`生成种子数据: ${seedPapers.length} 篇论文 -> ${outputPath}`);
