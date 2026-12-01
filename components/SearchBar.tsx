"use client";

import { useEffect, useState } from "react";

interface Props {
  value?: string;
  onQuery: (q: string) => void;
}

export function SearchBar({ value = "", onQuery }: Props) {
  const [q, setQ] = useState(value);

  useEffect(() => {
    setQ(value);
  }, [value]);

  return (
    <div className="flex items-stretch gap-2">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onQuery(q.trim());
        }}
        placeholder="搜索标题、摘要或作者…"
        className="flex-1 rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-solar-400"
      />
      <button
        onClick={() => onQuery(q.trim())}
        className="rounded-lg bg-solar-600 text-white px-4 py-2 text-sm font-medium hover:bg-solar-700"
      >
        搜索
      </button>
      <button
        onClick={() => {
          setQ("");
          onQuery("");
        }}
        className="rounded-lg border px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
      >
        清除
      </button>
    </div>
  );
}
