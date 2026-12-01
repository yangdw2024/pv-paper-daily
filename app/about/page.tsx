export const metadata = { title: "关于" };

export default function AboutPage() {
  return (
    <div className="prose prose-slate max-w-3xl">
      <h1>关于 PV Paper Daily</h1>
      <p>
        本项目是全光伏领域的论文聚合平台，每日自动抓取
        <a href="https://arxiv.org/" target="_blank" rel="noopener noreferrer">arXiv</a>
        与
        <a href="https://www.semanticscholar.org/" target="_blank" rel="noopener noreferrer">
          Semantic Scholar
        </a>
        上光伏相关的最新学术论文，依据关键词规则打上「技术路线 × 研究方向」双重标签，方便快速检索与订阅。
      </p>

      <h2>技术路线</h2>
      <ul>
        <li>晶硅电池（Crystalline Silicon）</li>
        <li>钙钛矿电池（Perovskite）</li>
        <li>有机光伏（Organic Photovoltaics / OPV）</li>
        <li>染料敏化电池（Dye-Sensitized / DSC）</li>
        <li>量子点电池（Quantum Dot）</li>
        <li>叠层电池（Tandem）</li>
        <li>薄膜电池（Thin-Film）</li>
        <li>聚光光伏（Concentrator PV / CPV）</li>
      </ul>

      <h2>研究方向</h2>
      <ul>
        <li>材料设计 · 器件工艺 · 表征测试</li>
        <li>稳定性 · 损耗机制 · 计算模拟 · 商业化</li>
      </ul>

      <h2>主要功能</h2>
      <ul>
        <li>双层标签筛选（技术路线 + 研究方向）</li>
        <li>标题 / 摘要 / 作者关键词检索，支持排除关键词</li>
        <li>期刊分区标记（Q1/Q2 高亮）、开放获取标记</li>
        <li>基于浏览器 LocalStorage 的本地收藏</li>
        <li>标准 RSS 2.0 订阅源</li>
        <li>每日新增趋势 & 分布统计</li>
      </ul>

      <h2>技术架构</h2>
      <p>
        Next.js (App Router) + Tailwind CSS；数据层使用 Vercel KV（Redis）
        做三级存储（当日热数据 / 历史全量 / 去重索引）；抓取任务分片执行，兼容
        Vercel Cron 超时限制；API 与首页启用增量静态再生成（ISR）提升响应与
        SEO 收录。
      </p>

      <h2>许可声明</h2>
      <p>
        所有论文版权归原作者/出版社所有。本项目仅对公开元数据做聚合并提供检索入口，
        不对内容二次分发。若您希望移除某条索引，请联系项目维护者。
      </p>
    </div>
  );
}
