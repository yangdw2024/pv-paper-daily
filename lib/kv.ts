import fs from "node:fs";
import path from "node:path";
import type { CronStatus, DailyStats, Paper } from "@/types/paper";
import { STORAGE_KEYS } from "./config";
import { SEED_CRON_STATUS, SEED_PAPERS, SEED_STATS } from "./seed-data";

const STORAGE_DIR = path.join(
  /*turbopackIgnore: true*/ (() => process.cwd())(),
  ".pv-storage"
);

// ============================================================
// 模式检测：优先使用 Vercel KV，否则回退到本地文件系统
// ============================================================
function hasVercelKV(): boolean {
  return !!(process.env.KV_REST_API_TOKEN || process.env.KV_URL);
}

// ============================================================
// Vercel KV 操作封装
// ============================================================
type KvClient = {
  get: <T>(key: string) => Promise<T | null>;
  set: (key: string, value: unknown) => Promise<unknown>;
};

let _kvClient: KvClient | null = null;

async function getKv(): Promise<KvClient | null> {
  if (!hasVercelKV()) return null;
  if (_kvClient) return _kvClient;
  try {
    const mod = await import("@vercel/kv");
    _kvClient = mod.kv as unknown as KvClient;
    return _kvClient;
  } catch {
    return null;
  }
}

async function kvRead<T>(key: string, fallback: T): Promise<T> {
  const client = await getKv();
  if (!client) return fallback;
  try {
    const val = await client.get<T>(key);
    if (val === null || val === undefined) return fallback;
    return val;
  } catch {
    return fallback;
  }
}

async function kvWrite<T>(key: string, value: T): Promise<void> {
  const client = await getKv();
  if (!client) return;
  try {
    await client.set(key, value);
  } catch {
    // 忽略写入错误
  }
}

// ============================================================
// 本地文件系统实现
// ============================================================
function ensureDir() {
  try {
    if (!fs.existsSync(STORAGE_DIR)) fs.mkdirSync(STORAGE_DIR, { recursive: true });
  } catch {
    // 忽略创建目录错误
  }
}

function filePath(key: string): string {
  ensureDir();
  const safeKey = key.replace(/:/g, "-");
  return path.join(STORAGE_DIR, `${safeKey}.json`);
}

function fileRead<T>(key: string, fallback: T): T {
  try {
    const p = filePath(key);
    if (!fs.existsSync(p)) return fallback;
    const raw = fs.readFileSync(p, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function fileWrite<T>(key: string, value: T): void {
  try {
    fs.writeFileSync(filePath(key), JSON.stringify(value, null, 2), "utf-8");
  } catch {
    // 忽略写入错误
  }
}

function fileReadList<T>(key: string): T[] {
  const v = fileRead<T[]>(key, []);
  if (!Array.isArray(v)) return [];
  return v;
}

// ============================================================
// 种子数据初始化
// ============================================================
const SEEDED_FLAG_KEY = STORAGE_KEYS.all + ":seeded";

let fileSeeded = false;

function maybeSeedFile(): void {
  if (fileSeeded) return;
  fileSeeded = true;
  const papers = fileReadList<Paper>(STORAGE_KEYS.all);
  if (papers.length === 0) {
    fileWrite(STORAGE_KEYS.all, SEED_PAPERS);
    fileWrite(STORAGE_KEYS.hot, SEED_PAPERS.slice(0, 100));
  }
  const stats = fileRead<DailyStats | null>(STORAGE_KEYS.stats, null);
  if (!stats) fileWrite(STORAGE_KEYS.stats, SEED_STATS);
  const cron = fileRead<CronStatus | null>(STORAGE_KEYS.cronStatus, null);
  if (!cron) fileWrite(STORAGE_KEYS.cronStatus, SEED_CRON_STATUS);
  const dedupe = fileRead<Record<string, boolean>>(STORAGE_KEYS.dedupeIndex, {});
  if (Object.keys(dedupe).length === 0) {
    const idx: Record<string, boolean> = {};
    for (const p of SEED_PAPERS) {
      if (p.doi) idx[`doi:${p.doi}`] = true;
      if (p.arxivId) idx[`arxiv:${p.arxivId}`] = true;
      idx[`title:${p.normalizedTitle}`] = true;
    }
    fileWrite(STORAGE_KEYS.dedupeIndex, idx);
  }
}

let kvSeeded = false;

async function maybeSeedKV(): Promise<void> {
  if (kvSeeded) return;
  kvSeeded = true;
  const client = await getKv();
  if (!client) return;
  try {
    const seeded = await client.get<boolean>(SEEDED_FLAG_KEY);
    if (seeded) return;

    const papers = await client.get<Paper[]>(STORAGE_KEYS.all);
    if (!papers || papers.length === 0) {
      await client.set(STORAGE_KEYS.all, SEED_PAPERS);
      await client.set(STORAGE_KEYS.hot, SEED_PAPERS.slice(0, 100));
    }

    const stats = await client.get<DailyStats>(STORAGE_KEYS.stats);
    if (!stats) await client.set(STORAGE_KEYS.stats, SEED_STATS);

    const cron = await client.get<CronStatus>(STORAGE_KEYS.cronStatus);
    if (!cron) await client.set(STORAGE_KEYS.cronStatus, SEED_CRON_STATUS);

    const dedupe = await client.get<Record<string, boolean>>(STORAGE_KEYS.dedupeIndex);
    if (!dedupe || Object.keys(dedupe).length === 0) {
      const idx: Record<string, boolean> = {};
      for (const p of SEED_PAPERS) {
        if (p.doi) idx[`doi:${p.doi}`] = true;
        if (p.arxivId) idx[`arxiv:${p.arxivId}`] = true;
        idx[`title:${p.normalizedTitle}`] = true;
      }
      await client.set(STORAGE_KEYS.dedupeIndex, idx);
    }

    await client.set(SEEDED_FLAG_KEY, true);
  } catch {
    // 忽略种子数据写入失败
  }
}

// ============================================================
// 公共导出 API
// ============================================================
export async function getHotPapers(limit = 30): Promise<Paper[]> {
  if (hasVercelKV()) {
    await maybeSeedKV();
    const client = await getKv();
    if (client) {
      const papers = await client.get<Paper[]>(STORAGE_KEYS.hot);
      if (papers && papers.length > 0) return papers.slice(0, limit);
      const all = await client.get<Paper[]>(STORAGE_KEYS.all);
      return (all || []).slice(0, limit);
    }
  }
  maybeSeedFile();
  const papers = fileReadList<Paper>(STORAGE_KEYS.hot);
  if (papers.length === 0) {
    const all = fileReadList<Paper>(STORAGE_KEYS.all);
    return all.slice(0, limit);
  }
  return papers.slice(0, limit);
}

export async function getAllPapers(offset = 0, limit = 50): Promise<Paper[]> {
  if (hasVercelKV()) {
    await maybeSeedKV();
    const client = await getKv();
    if (client) {
      const all = await client.get<Paper[]>(STORAGE_KEYS.all);
      return (all || []).slice(offset, offset + limit);
    }
  }
  maybeSeedFile();
  const all = fileReadList<Paper>(STORAGE_KEYS.all);
  return all.slice(offset, offset + limit);
}

export async function getTotalCount(): Promise<number> {
  if (hasVercelKV()) {
    await maybeSeedKV();
    const client = await getKv();
    if (client) {
      const all = await client.get<Paper[]>(STORAGE_KEYS.all);
      return (all || []).length;
    }
  }
  maybeSeedFile();
  return fileReadList<Paper>(STORAGE_KEYS.all).length;
}

export async function getDedupeIndex(): Promise<Record<string, boolean>> {
  if (hasVercelKV()) {
    await maybeSeedKV();
    return kvRead<Record<string, boolean>>(STORAGE_KEYS.dedupeIndex, {});
  }
  maybeSeedFile();
  return fileRead<Record<string, boolean>>(STORAGE_KEYS.dedupeIndex, {});
}

export async function isDuplicated(
  index: Record<string, boolean>,
  {
    doi,
    arxivId,
    normalizedTitle,
  }: { doi?: string; arxivId?: string; normalizedTitle: string }
): Promise<boolean> {
  if (doi && index[`doi:${doi}`]) return true;
  if (arxivId && index[`arxiv:${arxivId}`]) return true;
  if (index[`title:${normalizedTitle}`]) return true;
  return false;
}

export async function appendDedupeIndex(
  ids: { doi?: string; arxivId?: string; normalizedTitle: string }[]
): Promise<void> {
  if (hasVercelKV()) {
    await maybeSeedKV();
    const client = await getKv();
    if (client) {
      const cur = await client.get<Record<string, boolean>>(STORAGE_KEYS.dedupeIndex);
      const next = cur || {};
      for (const item of ids) {
        if (item.doi) next[`doi:${item.doi}`] = true;
        if (item.arxivId) next[`arxiv:${item.arxivId}`] = true;
        next[`title:${item.normalizedTitle}`] = true;
      }
      await client.set(STORAGE_KEYS.dedupeIndex, next);
      return;
    }
  }
  maybeSeedFile();
  const cur = fileRead<Record<string, boolean>>(STORAGE_KEYS.dedupeIndex, {});
  for (const item of ids) {
    if (item.doi) cur[`doi:${item.doi}`] = true;
    if (item.arxivId) cur[`arxiv:${item.arxivId}`] = true;
    cur[`title:${item.normalizedTitle}`] = true;
  }
  fileWrite(STORAGE_KEYS.dedupeIndex, cur);
}

export async function savePapers(papers: Paper[]): Promise<void> {
  if (papers.length === 0) return;
  if (hasVercelKV()) {
    await maybeSeedKV();
    const client = await getKv();
    if (client) {
      const cur = await client.get<Paper[]>(STORAGE_KEYS.all);
      const next = [...papers, ...(cur || [])];
      await client.set(STORAGE_KEYS.all, next);
      await client.set(STORAGE_KEYS.hot, next.slice(0, 100));
      return;
    }
  }
  maybeSeedFile();
  const cur = fileReadList<Paper>(STORAGE_KEYS.all);
  const next = [...papers, ...cur];
  fileWrite(STORAGE_KEYS.all, next);
  fileWrite(STORAGE_KEYS.hot, next.slice(0, 100));
}

export async function getStats(): Promise<DailyStats | null> {
  if (hasVercelKV()) {
    await maybeSeedKV();
    const client = await getKv();
    if (client) {
      const v = await client.get<DailyStats | null>(STORAGE_KEYS.stats);
      return v || null;
    }
  }
  maybeSeedFile();
  return fileRead<DailyStats | null>(STORAGE_KEYS.stats, null);
}

export async function saveStats(stats: DailyStats): Promise<void> {
  if (hasVercelKV()) {
    await maybeSeedKV();
    kvWrite(STORAGE_KEYS.stats, stats);
    return;
  }
  maybeSeedFile();
  fileWrite(STORAGE_KEYS.stats, stats);
}

export async function getCronStatus(): Promise<CronStatus | null> {
  if (hasVercelKV()) {
    await maybeSeedKV();
    const client = await getKv();
    if (client) {
      const v = await client.get<CronStatus | null>(STORAGE_KEYS.cronStatus);
      return v || null;
    }
  }
  maybeSeedFile();
  return fileRead<CronStatus | null>(STORAGE_KEYS.cronStatus, null);
}

export async function saveCronStatus(status: CronStatus): Promise<void> {
  if (hasVercelKV()) {
    await maybeSeedKV();
    kvWrite(STORAGE_KEYS.cronStatus, status);
    return;
  }
  maybeSeedFile();
  fileWrite(STORAGE_KEYS.cronStatus, status);
}

export async function exportAllPapersJson(): Promise<Paper[]> {
  if (hasVercelKV()) {
    await maybeSeedKV();
    const client = await getKv();
    if (client) {
      const all = await client.get<Paper[]>(STORAGE_KEYS.all);
      return all || [];
    }
  }
  maybeSeedFile();
  return fileReadList<Paper>(STORAGE_KEYS.all);
}
