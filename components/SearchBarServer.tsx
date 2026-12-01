interface Props {
  q?: string;
  techRoute?: string;
  direction?: string;
  onlyOpen?: boolean;
  onlyHighTier?: boolean;
  hideClear?: boolean;
  actionPath?: string;
}

export function SearchBarServer({ q, techRoute, direction, onlyOpen, onlyHighTier, actionPath = "/" }: Props) {
  const hasFilters = q || techRoute || direction || onlyOpen || onlyHighTier;

  return (
    <form action={actionPath} className="flex items-stretch gap-2 w-full">
      <input
        name="q"
        defaultValue={q || ""}
        placeholder="搜索标题、摘要、作者…"
        className="flex-1 rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-solar-400"
      />
      {techRoute && <input type="hidden" name="techRoute" value={techRoute} />}
      {direction && <input type="hidden" name="direction" value={direction} />}
      {onlyOpen && <input type="hidden" name="onlyOpen" value="1" />}
      {onlyHighTier && <input type="hidden" name="onlyHighTier" value="1" />}
      <button
        type="submit"
        className="rounded-lg bg-solar-600 text-white px-4 py-2 text-sm font-medium hover:bg-solar-700"
      >
        搜索
      </button>
      {hasFilters && (
        <a
          href={actionPath}
          className="rounded-lg border px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 flex items-center whitespace-nowrap"
        >
          清除筛选
        </a>
      )}
    </form>
  );
}
