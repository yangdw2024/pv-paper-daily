export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-12 border-t bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-slate-500 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div>
          © {year} 光晶研选 SolarPaper · 数据来源 arXiv / Semantic Scholar
        </div>
        <div className="flex items-center gap-4">
          <a href="/about" className="hover:text-solar-700">关于</a>
          <a href="/api/health" className="hover:text-solar-700">健康状态</a>
          <a href="/api/papers?rss=1" className="hover:text-solar-700">RSS 订阅</a>
        </div>
      </div>
    </footer>
  );
}
