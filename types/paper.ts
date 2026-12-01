export type TechRoute =
  | "crystalline_silicon"
  | "perovskite"
  | "organic_pv"
  | "dye_sensitized"
  | "quantum_dot"
  | "tandem"
  | "thin_film"
  | "concentrator_pv";

export type ResearchDirection =
  | "material_design"
  | "device_process"
  | "characterization"
  | "stability"
  | "loss_mechanism"
  | "computational_simulation"
  | "commercialization";

export type PaperSource = "arxiv" | "semantic_scholar";

export interface Paper {
  id: string;
  title: string;
  summary: string;
  authors: string[];
  publishedAt: string;
  updatedAt?: string;
  source: PaperSource;
  primaryCategory?: string;
  categories: string[];
  doi?: string;
  arxivId?: string;
  pdfUrl?: string;
  htmlUrl?: string;
  journal?: string;
  journalTier?: "Q1" | "Q2" | "Q3" | "Q4" | "preprint" | "unknown";
  citationCount?: number;
  isOpenAccess?: boolean;
  tags: {
    techRoutes: TechRoute[];
    researchDirections: ResearchDirection[];
  };
  fetchedAt: string;
  normalizedTitle: string;
}

export interface DailyStats {
  date: string;
  totalCount: number;
  newCount: number;
  byTechRoute: Record<TechRoute, number>;
  byDirection: Record<ResearchDirection, number>;
}

export interface CronStatus {
  lastRunAt?: string;
  lastRunSuccess: boolean;
  lastRunDurationMs?: number;
  lastRunNewCount?: number;
  lastRunFetchedCount?: number;
  lastRunError?: string;
}

export const TECH_ROUTE_LABELS: Record<TechRoute, string> = {
  crystalline_silicon: "晶硅电池",
  perovskite: "钙钛矿电池",
  organic_pv: "有机光伏",
  dye_sensitized: "染料敏化电池",
  quantum_dot: "量子点电池",
  tandem: "叠层电池",
  thin_film: "薄膜电池",
  concentrator_pv: "聚光光伏",
};

export const DIRECTION_LABELS: Record<ResearchDirection, string> = {
  material_design: "材料设计",
  device_process: "器件工艺",
  characterization: "表征测试",
  stability: "稳定性",
  loss_mechanism: "损耗机制",
  computational_simulation: "计算模拟",
  commercialization: "商业化",
};
