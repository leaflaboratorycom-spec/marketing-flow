# SEM × Webサイト 仕組みシミュレーター

Webの仕組みシミュレーターと同じ「左で操作 → 右で結果が変わる」体験で、SEM/SEOとサイト実装の因果関係を可視化する学習ツールです。

## できること

1. **配信パイプライン** — SSG/CDN/SSR/SPA、script戦略、Hydration が TTFB/FCP/LCP/CLS/INP に与える影響
2. **画像SEO** — `alt` / `lazy` / `srcset` / `fetchpriority` と画像検索ヒットの関係
3. **AI Overview / AI Mode** — ランドマーク・構造化データ・内部リンクが引用に効くか
4. **内部リンク** — ページ作成数とアンカーテキスト品質
5. **ファセット** — 絞り込みURLの組合せ爆発と canonical / noindex / 内部リンク化

## 公開URL（GitHub Pages）

デプロイ後: https://leaflaboratorycom-spec.github.io/marketing-flow/

## 起動

```bash
npm install
npm run dev
```

## 構成

- `src/engine.ts` — 設定から CWV / SERP / AI / 画像検索 / ファセット影響を算出
- `src/App.tsx` — 左右分割 UI
- `src/types.ts` — 型定義

数値は教育用の簡易モデルです（実測の Lighthouse や Search Console の代替ではありません）。
