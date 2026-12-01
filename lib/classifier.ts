import { EXCLUDE_KEYWORDS, KEYWORDS, RESEARCH_DIRECTIONS, TECH_ROUTES } from "./config";
import type { Paper, ResearchDirection, TechRoute } from "@/types/paper";

const TECH_ROUTE_RULES: Record<TechRoute, RegExp[]> = {
  organic_pv: [
    /organic ?(?:solar|photo)/i,
    /\bOPV\b/,
    /organic photovoltaics?/i,
    /polymer solar/i,
    /non[- ]fullerene/i,
    /\bY6\b/,
    /\bY14\b/,
    /bulk heterojunction/i,
    /\bBHJ\b/,
  ],
  perovskite: [
    /perovskite/i,
    /halide perovskite/i,
    /\bFAPb/i,
    /\bMAPb\b/,
    /\bPSC\b/,
    /\bCsPb\b/i,
    /\bCH3NH3Pb\b/i,
  ],
  crystalline_silicon: [
    /crystalline silicon/i,
    /\bc[- ]?Si\b/i,
    /silicon solar/i,
    /solar silicon/i,
    /passivated emitter/i,
    /\bPERC\b/,
    /\bTOPCon\b/i,
    /\bHJT\b/,
    /\bSHJ\b/,
    /\bIBC\b/,
  ],
  thin_film: [
    /thin film/i,
    /\bCIGS\b/,
    /\bCdTe\b/,
    /\ba[- ]?Si\b/i,
    /amorphous silicon/i,
    /\bGaAs\b/,
    /\bCZTSe\b/i,
  ],
  dye_sensitized: [
    /dye[- ]sensitiz/i,
    /\bDSC\b/,
    /sensitized solar/i,
  ],
  quantum_dot: [
    /quantum dot/i,
    /\bQD[- ]?solar/i,
    /\bCQD\b/i,
    /colloidal quantum dot/i,
  ],
  tandem: [
    /tandem/i,
    /multi[- ]junction/i,
    /\bMJSC\b/i,
    /perovskite\/silicon/i,
    /perovskite[- ]organic/i,
    /2[- ]junction/i,
    /3[- ]junction/i,
  ],
  concentrator_pv: [
    /concentrator photovoltaic/i,
    /\bCPV\b/,
    /concentrator solar/i,
    /multi[- ]junction concentrator/i,
  ],
};

const DIRECTION_RULES: Record<ResearchDirection, RegExp[]> = {
  material_design: [
    /molecular design/i,
    /photoactive layer/i,
    /photoactive material/i,
    /band gap/i,
    /\bY[- ]series/i,
    /\bY6\b/,
    /donor material/i,
    /acceptor material/i,
    /halide perovskite/i,
    /crystal engineering/i,
  ],
  device_process: [
    /device fabrication/i,
    /spin[- ]coat/i,
    /blade[- ]coat/i,
    /roll[- ]to[- ]roll/i,
    /printing/i,
    /deposition/i,
    /annealing/i,
    /interface engineering/i,
    /passivation layer/i,
    /electrode/i,
  ],
  characterization: [
    /\bJ[- ]?V\b/i,
    /\bEQE\b/,
    /\bIPCE\b/,
    /absorbance/i,
    /photoluminescence/i,
    /\bTRPL\b/,
    /\bAFM\b/,
    /\bTEM\b/,
    /\bSEM\b/,
    /\bXRD\b/,
    /X[- ]ray diffraction/i,
  ],
  stability: [
    /operational stability/i,
    /stability of (?:solar|photovoltaic|perovskite)/i,
    /light soaking/i,
    /thermal stability/i,
    /humidity stability/i,
    /encapsulation/i,
    /device degradation/i,
    /shelf life/i,
  ],
  loss_mechanism: [
    /\brecombination\b/i,
    /voltage loss/i,
    /non[- ]radiative/i,
    /energy loss/i,
    /nonradiative/i,
    /\bE[- ]loss\b/i,
    /shunt resistance/i,
    /series resistance/i,
    /charge extraction/i,
  ],
  computational_simulation: [
    /density functional theory/i,
    /\bDFT\b/,
    /machine learning/i,
    /molecular dynamics/i,
    /finite element/i,
    /\bSCAPS\b/,
    /optical simulation/i,
    /numerical simulation/i,
    /\bMD\b/,
  ],
  commercialization: [
    /large[- ]area/i,
    /scalable/i,
    /manufacturing/i,
    /industrial/i,
    /module efficiency/i,
    /energy payback/i,
    /\bEPBT\b/,
    /life cycle assessment/i,
    /\bLCA\b/,
  ],
};

const BASIC_PHOTOVOLTAIC: RegExp[] = [
  /\bphotovoltaic/i,
  /\bsolar cell/i,
  /solar energy conversion/i,
  /photoelectrochemical cell/i,
];

function detect(patterns: RegExp[], text: string): number {
  let score = 0;
  for (const p of patterns) {
    if (p.test(text)) score += 1;
  }
  return score;
}

export function classifyPaper(paper: Paper): Paper {
  const text = `${paper.title} ${paper.summary}`.toLowerCase();

  const isPv = BASIC_PHOTOVOLTAIC.some((p) => p.test(text));
  if (!isPv) {
    return { ...paper, tags: { techRoutes: [], researchDirections: [] } };
  }

  const techRouteScores: Record<string, number> = {};
  const directionScores: Record<string, number> = {};

  for (const route of TECH_ROUTES) {
    techRouteScores[route] = detect(TECH_ROUTE_RULES[route], text);
  }
  for (const dir of RESEARCH_DIRECTIONS) {
    directionScores[dir] = detect(DIRECTION_RULES[dir], text);
  }

  const maxTech = Math.max(...Object.values(techRouteScores));
  const maxDir = Math.max(...Object.values(directionScores));

  const matchedTech = (TECH_ROUTES.filter(
    (r) => techRouteScores[r] > 0 && techRouteScores[r] >= maxTech * 0.5
  ) as TechRoute[]).slice(0, 4);

  const matchedDir = (RESEARCH_DIRECTIONS.filter(
    (d) => directionScores[d] > 0 && directionScores[d] >= maxDir * 0.5
  ) as ResearchDirection[]).slice(0, 4);

  return {
    ...paper,
    tags: {
      techRoutes: matchedTech,
      researchDirections: matchedDir,
    },
  };
}

export function hasExcludedKeywords(text: string): boolean {
  const lower = text.toLowerCase();
  for (const excl of getExcludeList()) {
    if (lower.includes(excl.toLowerCase())) return true;
  }
  return false;
}

export function getBaseQueries(): string[] {
  return KEYWORDS.base;
}

function getExcludeList(): string[] {
  return EXCLUDE_KEYWORDS;
}

export function isPhotovoltaicPaper(paper: Paper): boolean {
  const text = `${paper.title} ${paper.summary}`.toLowerCase();
  return BASIC_PHOTOVOLTAIC.some((p) => p.test(text));
}

export function hasValidTechRoute(paper: Paper): boolean {
  return paper.tags.techRoutes.length > 0;
}
