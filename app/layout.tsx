import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: {
    default: "光晶研选 · 光伏论文每日精选",
    template: "%s · 光晶研选",
  },
  description:
    "覆盖晶硅、钙钛矿、有机光伏、染料敏化、量子点、叠层、薄膜、聚光光伏八大技术路线的学术论文聚合平台。智能分类、期刊分区、分组收藏、每日推荐。",
  keywords: [
    "photovoltaic",
    "solar cell",
    "perovskite",
    "organic photovoltaics",
    "tandem",
    "OPV",
    "PSC",
    "钙钛矿",
    "光伏论文",
    "文献管理",
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <Header />
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
