"use client";

import { computeJournalBadge } from "@/lib/journals";
import type { JournalInfo } from "@/lib/journals";

interface Props {
  journal?: string;
  existingTier?: string;
  compact?: boolean;
}

export function JournalBadge({ journal, existingTier, compact = false }: Props) {
  const info = computeJournalBadge(journal, existingTier);
  if (!info) {
    return null;
  }
  return <BadgeInner info={info} compact={compact} />;
}

function BadgeInner({ info, compact }: { info: JournalInfo; compact?: boolean }) {
  const tierStyle = {
    Q1: "bg-gradient-to-br from-rose-500 to-rose-700 text-white",
    Q2: "bg-gradient-to-br from-orange-500 to-orange-700 text-white",
    Q3: "bg-gradient-to-br from-amber-500 to-amber-700 text-white",
    Q4: "bg-slate-400 text-white",
    preprint: "bg-sky-500 text-white",
    unknown: "bg-slate-200 text-slate-700",
  }[info.tier];

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold rounded shadow-sm ${tierStyle}`}
        title={`${info.name} · ${info.field}`}
      >
        {info.tier === "preprint" ? "预印本" : info.tier}
        {info.if2024 ? ` · IF ${info.if2024.toFixed(1)}` : ""}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span
        className={`inline-flex items-center justify-center min-w-[40px] h-6 px-2 text-xs font-bold rounded shadow-sm ${tierStyle}`}
        title={`${info.name} · ${info.field}`}
      >
        {info.tier === "preprint" ? "预印本" : info.tier}
      </span>
      {info.if2024 && (
        <span className="text-xs text-slate-700 font-medium">
          IF {info.if2024.toFixed(1)}
        </span>
      )}
      {info.casPartition && (
        <span className="text-xs text-slate-600">{info.casPartition}</span>
      )}
    </div>
  );
}
