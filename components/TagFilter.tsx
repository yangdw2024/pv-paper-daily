"use client";

import { useEffect, useState } from "react";
import { DIRECTION_LABELS, TECH_ROUTE_LABELS } from "@/types/paper";
import { RESEARCH_DIRECTIONS, TECH_ROUTES } from "@/lib/config";

interface Props {
  onFilters: {
    techRoute?: string;
    direction?: string;
    exclude?: string;
    q?: string;
    onlyOpen?: boolean;
    onlyHighTier?: boolean;
  };
  onChange: (next: Props["onFilters"]) => void;
}

export function TagFilter({ onFilters, onChange }: Props) {
  const [tech, setTech] = useState(onFilters.techRoute ?? "");
  const [dir, setDir] = useState(onFilters.direction ?? "");
  const [open, setOpen] = useState(!!onFilters.onlyOpen);
  const [high, setHigh] = useState(!!onFilters.onlyHighTier);

  useEffect(() => {
    onChange({
      ...onFilters,
      techRoute: tech || undefined,
      direction: dir || undefined,
      onlyOpen: open,
      onlyHighTier: high,
    });
  }, [tech, dir, open, high]);

  return (
    <div className="rounded-xl border bg-white p-4">
      <div className="mb-3 text-xs uppercase tracking-wide text-slate-500">
        技术路线
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTech("")}
          className={`rounded-md px-2.5 py-1 text-xs font-medium ${
            !tech
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          全部
        </button>
        {TECH_ROUTES.map((r) => (
          <button
            key={r}
            onClick={() => setTech(tech === r ? "" : r)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              tech === r
                ? "bg-solar-700 text-white"
                : "bg-solar-50 text-solar-800 hover:bg-solar-100"
            }`}
          >
            {TECH_ROUTE_LABELS[r]}
          </button>
        ))}
      </div>

      <div className="mb-3 mt-5 text-xs uppercase tracking-wide text-slate-500">
        研究方向
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setDir("")}
          className={`rounded-md px-2.5 py-1 text-xs font-medium ${
            !dir
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          全部
        </button>
        {RESEARCH_DIRECTIONS.map((d) => (
          <button
            key={d}
            onClick={() => setDir(dir === d ? "" : d)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              dir === d
                ? "bg-emerald-700 text-white"
                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            {DIRECTION_LABELS[d]}
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={open}
            onChange={(e) => setOpen(e.target.checked)}
            className="h-4 w-4"
          />
          仅开放获取 (OA)
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={high}
            onChange={(e) => setHigh(e.target.checked)}
            className="h-4 w-4"
          />
          仅 Q1/Q2 顶刊
        </label>
      </div>
    </div>
  );
}
