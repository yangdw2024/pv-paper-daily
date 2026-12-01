"use client";

import { DIRECTION_LABELS, TECH_ROUTE_LABELS } from "@/types/paper";
import type { DailyStats, ResearchDirection, TechRoute } from "@/types/paper";

interface Props {
  stats: DailyStats | null;
  totalCount: number;
  lastRunAt?: string;
}

export function StatsOverview({ stats, totalCount, lastRunAt }: Props) {
  const techRoutes = stats?.byTechRoute ?? {};
  const directions = stats?.byDirection ?? {};
  const techTotal = (Object.values(techRoutes) as number[]).reduce((s, v) => s + v, 0) || 1;
  const dirTotal = (Object.values(directions) as number[]).reduce((s, v) => s + v, 0) || 1;

  return (
    <section className="grid gap-4 md:grid-cols-3">
      <div className="rounded-xl border bg-white p-5">
        <div className="text-xs uppercase tracking-wide text-slate-500">聚合总览</div>
        <div className="mt-2 text-3xl font-bold text-slate-900">
          {totalCount}
          <span className="ml-2 text-sm font-medium text-slate-500">篇论文</span>
        </div>
        <div className="mt-2 text-sm text-slate-600">
          今日新增 <span className="font-semibold text-solar-700">{stats?.newCount ?? 0}</span> 篇
        </div>
        {lastRunAt && (
          <div className="mt-1 text-xs text-slate-400">
            最后抓取 {new Date(lastRunAt).toLocaleString()}
          </div>
        )}
      </div>

      <div className="rounded-xl border bg-white p-5">
        <div className="text-xs uppercase tracking-wide text-slate-500">技术路线占比</div>
        <ul className="mt-3 space-y-2">
          {(Object.entries(techRoutes) as [string, number][])
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([k, v]) => {
              const pct = Math.round((v / techTotal) * 100);
              const label = TECH_ROUTE_LABELS[k as TechRoute] ?? k;
              return (
                <li key={k} className="text-xs">
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-700">{label}</span>
                    <span className="text-slate-500">
                      {v} · {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-solar-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
        </ul>
      </div>

      <div className="rounded-xl border bg-white p-5">
        <div className="text-xs uppercase tracking-wide text-slate-500">研究方向分布</div>
        <ul className="mt-3 space-y-2">
          {(Object.entries(directions) as [string, number][])
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([k, v]) => {
              const pct = Math.round((v / dirTotal) * 100);
              const label = DIRECTION_LABELS[k as ResearchDirection] ?? k;
              return (
                <li key={k} className="text-xs">
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-700">{label}</span>
                    <span className="text-slate-500">
                      {v} · {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
        </ul>
      </div>
    </section>
  );
}
