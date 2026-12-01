import type { ResearchDirection, TechRoute } from "@/types/paper";

export const SITE_CONFIG = {
  name: "光伏论文日报",
  description: "全光伏领域学术论文聚合平台，每日自动抓取 arXiv 与 Semantic Scholar 最新研究",
  domain: "pv-paper-daily.example.com",
};

export const TECH_ROUTES: TechRoute[] = [
  "crystalline_silicon",
  "perovskite",
  "organic_pv",
  "dye_sensitized",
  "quantum_dot",
  "tandem",
  "thin_film",
  "concentrator_pv",
];

export const RESEARCH_DIRECTIONS: ResearchDirection[] = [
  "material_design",
  "device_process",
  "characterization",
  "stability",
  "loss_mechanism",
  "computational_simulation",
  "commercialization",
];

interface KeywordConfig {
  base: string[];
  precise: Record<ResearchDirection, string[]>;
}

export const KEYWORDS: KeywordConfig = {
  base: [
    "photovoltaic",
    "solar cell",
    "organic photovoltaics",
    "perovskite solar",
    "silicon solar cell",
    "thin film solar",
    "dye-sensitized",
    "quantum dot solar",
    "tandem solar cell",
    "concentrator photovoltaic",
    "CPV",
    "OPV",
    "PSC",
    "DSC",
  ],
  precise: {
    material_design: [
      "molecular design",
      "active layer material",
      "donor material",
      "acceptor material",
      "band gap",
      "photoactive layer",
      "non-fullerene acceptor",
      "Y-series",
      "perovskite composition",
      "halide perovskite",
      "absorber material",
    ],
    device_process: [
      "device fabrication",
      "spin coating",
      "blade coating",
      "roll-to-roll",
      "printing solar cell",
      "deposition",
      "annealing",
      "interface engineering",
      "passivation layer",
      "electrode",
    ],
    characterization: [
      "J-V characterization",
      "EQE",
      "IPCE",
      "absorbance",
      "photoluminescence",
      "PL",
      "TRPL",
      "AFM",
      "TEM",
      "SEM",
      "X-ray diffraction",
      "XRD",
    ],
    stability: [
      "stability",
      "degradation",
      "lifetime",
      "operational stability",
      "thermal stability",
      "light soaking",
      "humidity stability",
      "encapsulation",
    ],
    loss_mechanism: [
      "recombination",
      "voltage loss",
      "non-radiative",
      "energy loss",
      "E-loss",
      "shunt resistance",
      "series resistance",
      "charge extraction",
    ],
    computational_simulation: [
      "density functional theory",
      "DFT",
      "machine learning",
      "molecular dynamics",
      "finite element",
      "SCAPS",
      "optical simulation",
      "numerical simulation",
    ],
    commercialization: [
      "large area",
      "scalable",
      "manufacturing",
      "industrial",
      "roll-to-roll",
      "module efficiency",
      "energy payback time",
      "EPBT",
      "life cycle assessment",
      "LCA",
    ],
  },
};

export const EXCLUDE_KEYWORDS = [
  "photovoltaic power station",
  "solar farm",
  "power system",
  "grid integration",
  "inverter",
  "energy storage",
  "battery",
  "construction",
  "cable",
  "civil engineering",
];

export const FETCH_CONFIG = {
  maxPapersPerBatch: 20,
  maxBatchesPerRun: 8,
  arxivMaxResults: 40,
  ssMaxResults: 30,
  recentDays: 14,
};

export const STORAGE_KEYS = {
  hot: "pv:papers:hot",
  all: "pv:papers:all",
  dedupeIndex: "pv:dedupe:index",
  stats: "pv:stats",
  cronStatus: "pv:cron:status",
};
