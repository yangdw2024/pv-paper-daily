import type { Paper } from "@/types/paper";
import { FETCH_CONFIG } from "./config";

interface SsPaper {
  paperId: string;
  externalIds?: { DOI?: string; ArXiv?: string };
  title: string;
  abstract?: string;
  authors?: { name?: string }[];
  publicationDate?: string;
  journal?: { name?: string };
  externalAbstract?: string;
  citationCount?: number;
  isOpenAccess?: boolean;
  openAccessPdf?: string;
  url?: string;
  fieldsOfStudy?: string[];
  venue?: string;
  s2FieldsOfStudy?: { category: string }[];
}

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function searchSemanticScholar(
  query: string,
  maxResults: number = FETCH_CONFIG.ssMaxResults
): Promise<Paper[]> {
  const params = new URLSearchParams({
    query,
    limit: String(maxResults),
    fields:
      "paperId,externalIds,title,abstract,authors,publicationDate,journal,citationCount,isOpenAccess,openAccessPdf,url,venue",
    year: String(new Date().getFullYear()),
  });

  const url = `https://api.semanticscholar.org/graph/v1/paper/search?${params.toString()}`;

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "pv-paper-daily/1.0" },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: SsPaper[] };
    if (!data.data) return [];
    return data.data.map(transform);
  } catch {
    return [];
  }
}

function estimateTier(journalName?: string): "Q1" | "Q2" | "Q3" | "Q4" | "unknown" {
  if (!journalName) return "unknown";
  const q1 = new Set([
    "nature",
    "science",
    "nature energy",
    "nature materials",
    "nature nanotechnology",
    "nature photonics",
    "jacs",
    "journal of the american chemical society",
    "advanced materials",
    "advanced energy materials",
    "advanced functional materials",
    "joule",
    "energy & environmental science",
    "energy and environmental science",
    "j mater chem a",
    "journal of materials chemistry a",
    "acs energy letters",
    "acs nano",
    "nano letters",
  ]);
  const q2 = new Set([
    "solar energy materials and solar cells",
    "sol. energy mater. sol. cells",
    "solar energy",
    "progress in photovoltaics",
    "prog photovoltaics",
    "applied energy",
    "applied physics letters",
    "ieee journal of photovoltaics",
    "organic electronics",
    "acs applied materials & interfaces",
    "small",
    "nanoscale",
    "chemistry of materials",
  ]);
  const key = journalName.toLowerCase().trim();
  if (q1.has(key)) return "Q1";
  if (q2.has(key)) return "Q2";
  if (Array.from(q1).some((k) => key.includes(k))) return "Q1";
  if (Array.from(q2).some((k) => key.includes(k))) return "Q2";
  return "unknown";
}

function transform(raw: SsPaper): Paper {
  const now = new Date().toISOString();
  const doi = raw.externalIds?.DOI;
  const arxivId = raw.externalIds?.ArXiv;
  const authors = (raw.authors ?? [])
    .map((a) => a.name)
    .filter(Boolean) as string[];

  return {
    id: `ss:${raw.paperId}`,
    title: raw.title ?? "",
    summary: raw.abstract ?? "",
    authors,
    publishedAt: raw.publicationDate ?? now,
    source: "semantic_scholar",
    primaryCategory: undefined,
    categories: (raw.fieldsOfStudy ?? []).filter(Boolean),
    doi,
    arxivId,
    pdfUrl: raw.openAccessPdf,
    htmlUrl: raw.url,
    journal: raw.journal?.name ?? raw.venue,
    journalTier: estimateTier(raw.journal?.name ?? raw.venue),
    citationCount: raw.citationCount,
    isOpenAccess: raw.isOpenAccess,
    tags: { techRoutes: [], researchDirections: [] },
    fetchedAt: now,
    normalizedTitle: normalizeTitle(raw.title ?? ""),
  };
}
