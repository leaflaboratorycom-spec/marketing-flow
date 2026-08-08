import type {
  AnchorQuality,
  FacetInsight,
  ImageSearchHit,
  LogEntry,
  MetricScore,
  MetricTone,
  SerpResult,
  SimulationResult,
  SiteConfig,
} from './types'

export const DEFAULT_CONFIG: SiteConfig = {
  deliveryMode: 'ssg-cdn',
  cdnEnabled: true,
  criticalCss: true,
  scriptStrategy: 'defer',
  hydrationHeavy: false,
  lazyBelowFold: true,
  fetchPriorityLcp: true,
  imageDimensions: true,
  altEnabled: true,
  altQuality: 'descriptive',
  pictureModern: true,
  srcset: true,
  title: 'スタンディングデスク 比較ガイド｜在宅ワーク向け',
  description:
    '高さ調節・耐荷重・価格帯で比較。在宅ワークに合うスタンディングデスクの選び方とおすすめを解説。',
  canonical: true,
  robotsIndex: true,
  landmarks: true,
  schemaProduct: true,
  pagesCreated: 3,
  internalLinks: 4,
  anchorQuality: 'descriptive',
  facetEnabled: true,
  facetCombinations: 24,
  facetCanonical: true,
  facetNoindexParams: true,
  facetInternalLinks: true,
}

export const STAGES = [
  {
    id: 'pipeline' as const,
    label: '① 配信パイプライン',
    blurb: '作られる→配られる→描画されるまでの流れ',
  },
  {
    id: 'cwv' as const,
    label: '② CWV / 速度',
    blurb: 'TTFB・LCP・CLS・INP が検索体験に効く',
  },
  {
    id: 'image' as const,
    label: '③ 画像SEO',
    blurb: 'alt / lazy / srcset と画像検索の関係',
  },
  {
    id: 'ai' as const,
    label: '④ AI Overview',
    blurb: '構造化・本文品質がAI要約に引用されるか',
  },
  {
    id: 'links' as const,
    label: '⑤ 内部リンク',
    blurb: 'ページ作成とアンカーテキストの影響力',
  },
  {
    id: 'facets' as const,
    label: '⑥ ファセット',
    blurb: '絞り込みURLの増殖とクロール/正規化',
  },
]

function tone(score: number): MetricTone {
  if (score >= 80) return 'good'
  if (score >= 55) return 'needs'
  return 'poor'
}

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)))
}

function nowLabel() {
  const d = new Date()
  return d.toLocaleTimeString('ja-JP', { hour12: false })
}

function pushLog(
  logs: LogEntry[],
  level: LogEntry['level'],
  source: string,
  message: string,
) {
  logs.push({
    id: `${logs.length}-${Math.random().toString(36).slice(2, 7)}`,
    time: nowLabel(),
    level,
    source,
    message,
  })
}

function calcTtfb(c: SiteConfig): MetricScore {
  let ms = 180
  const notes: string[] = []
  if (c.deliveryMode === 'ssg-cdn' && c.cdnEnabled) {
    ms = 45
    notes.push('CDNヒットで即応')
  } else if (c.deliveryMode === 'ssg-cdn' && !c.cdnEnabled) {
    ms = 120
    notes.push('静的だがオリジン直')
  } else if (c.deliveryMode === 'ssr') {
    ms = 280
    notes.push('要求時HTML生成')
  } else {
    ms = 90
    notes.push('殻HTMLは速いが中身はJS待ち')
  }
  const score = clamp(100 - ms / 4)
  return {
    name: 'TTFB',
    value: `${ms}ms`,
    score,
    tone: tone(score),
    note: notes.join(' / '),
  }
}

function calcLcp(c: SiteConfig, ttfbScore: number): MetricScore {
  let score = 50 + ttfbScore * 0.25
  const notes: string[] = []
  if (c.fetchPriorityLcp) {
    score += 12
    notes.push('fetchpriority=high')
  } else {
    score -= 10
    notes.push('LCP画像の優先度なし')
  }
  if (c.lazyBelowFold) {
    score += 6
    notes.push('FV以外lazyで帯域確保')
  } else {
    score -= 8
    notes.push('全画像即時読込で競合')
  }
  if (c.pictureModern || c.srcset) {
    score += 8
    notes.push('最適サイズ/形式配信')
  }
  if (c.criticalCss) {
    score += 6
    notes.push('Critical CSS')
  } else {
    score -= 10
    notes.push('CSSブロック')
  }
  if (c.scriptStrategy === 'blocking') {
    score -= 15
    notes.push('素のscriptでパース停止')
  }
  score = clamp(score)
  const sec = (3.8 - score / 40).toFixed(1)
  return {
    name: 'LCP',
    value: `${sec}s`,
    score,
    tone: tone(score),
    note: notes.slice(0, 3).join(' / '),
  }
}

function calcCls(c: SiteConfig): MetricScore {
  let score = 70
  const notes: string[] = []
  if (c.imageDimensions) {
    score += 20
    notes.push('width/heightで枠確保')
  } else {
    score -= 30
    notes.push('画像寸法なし→レイアウトずれ')
  }
  if (c.criticalCss) {
    score += 5
  } else {
    score -= 10
    notes.push('遅延CSSで再レイアウト')
  }
  score = clamp(score)
  const val = (0.25 - score / 500).toFixed(3)
  return {
    name: 'CLS',
    value: val,
    score,
    tone: tone(score),
    note: notes.join(' / ') || '安定',
  }
}

function calcInp(c: SiteConfig): MetricScore {
  let score = 72
  const notes: string[] = []
  if (c.hydrationHeavy) {
    score -= 28
    notes.push('巨大Hydrationでメインスレッド占有')
  } else {
    score += 8
    notes.push('部分/遅延Hydration寄り')
  }
  if (c.scriptStrategy === 'blocking') {
    score -= 20
    notes.push('ブロッキングJS')
  } else if (c.scriptStrategy === 'defer' || c.scriptStrategy === 'module') {
    score += 8
    notes.push(`${c.scriptStrategy}で順序制御`)
  } else {
    score += 2
    notes.push('asyncは独立タグ向き')
  }
  if (c.deliveryMode === 'spa') {
    score -= 10
    notes.push('クライアント描画依存')
  }
  score = clamp(score)
  const ms = Math.round(350 - score * 2.2)
  return {
    name: 'INP',
    value: `${ms}ms`,
    score,
    tone: tone(score),
    note: notes.slice(0, 2).join(' / '),
  }
}

function calcFcp(c: SiteConfig, ttfb: MetricScore): MetricScore {
  let score = ttfb.score * 0.5 + 30
  if (c.criticalCss) score += 15
  else score -= 12
  if (c.scriptStrategy === 'blocking') score -= 18
  if (c.deliveryMode === 'spa') score -= 15
  score = clamp(score)
  const sec = (2.6 - score / 55).toFixed(1)
  return {
    name: 'FCP',
    value: `${sec}s`,
    score,
    tone: tone(score),
    note: c.criticalCss ? '初回ペイント早め' : 'CSS待ちで遅延',
  }
}

function imageSearch(c: SiteConfig): ImageSearchHit {
  if (!c.altEnabled || c.altQuality === 'none') {
    return {
      visible: false,
      reason: 'alt未設定 → 画像の意味をボットが理解できず、画像検索インデックスから除外されやすい',
      altUsed: '(なし)',
    }
  }
  if (c.altQuality === 'keyword-stuff') {
    return {
      visible: false,
      reason: 'キーワード詰め込みaltはスパム扱いリスク。画像検索・通常検索とも評価が下がる',
      altUsed: 'スタンディングデスク 安い おすすめ 比較 ランキング 2026…',
    }
  }
  const extras: string[] = []
  if (c.pictureModern) extras.push('AVIF/WebP配信OK')
  if (c.srcset) extras.push('srcsetで解像度適合')
  if (c.lazyBelowFold) extras.push('FVはeager、以下lazy')
  return {
    visible: true,
    reason: `説明的altにより画像検索候補に載る。${extras.join(' / ')}`,
    altUsed: 'オーク材の電動スタンディングデスク（高さ70–120cm）',
  }
}

function aiOverview(c: SiteConfig, speed: number): {
  ai: SimulationResult['ai']
  logs: Omit<LogEntry, 'id' | 'time'>[]
} {
  const reasons: string[] = []
  const logs: Omit<LogEntry, 'id' | 'time'>[] = []
  let score = 40

  if (c.robotsIndex) {
    score += 10
    reasons.push('index許可')
  } else {
    reasons.push('noindexのためAIにも引用されにくい')
    logs.push({
      level: 'error',
      source: 'AI Mode',
      message: 'robots noindex → Overview/AI Modeの引用候補から除外',
    })
    return {
      ai: {
        shown: false,
        cited: false,
        summary: 'このページはインデックス対象外のため、AI Overviewに現れません。',
        reasons,
      },
      logs,
    }
  }

  if (c.landmarks) {
    score += 12
    reasons.push('main/articleで主題が明確')
    logs.push({
      level: 'ok',
      source: 'Crawler',
      message: '<main> / <article> を検出。主要コンテンツ範囲を確定',
    })
  } else {
    reasons.push('ランドマーク不足で主題抽出が曖昧')
    logs.push({
      level: 'warn',
      source: 'Crawler',
      message: 'ランドマーク欠如 → 本文境界の推定が不安定',
    })
  }

  if (c.schemaProduct) {
    score += 12
    reasons.push('Product構造化データ')
    logs.push({
      level: 'ok',
      source: 'AI Overview',
      message: 'JSON-LD Product を抽出。価格・仕様を要約に利用可能',
    })
  }

  if (c.description.length >= 60) {
    score += 8
    reasons.push('明確なdescription')
  }
  if (c.pagesCreated >= 3 && c.internalLinks >= 3) {
    score += 10
    reasons.push('関連ページ群と内部リンクでトピック権威')
  }
  if (speed >= 70) {
    score += 8
    reasons.push('良好なページ体験')
  } else {
    reasons.push('体験速度が弱く引用優先度が下がる')
  }

  const cited = score >= 70
  const shown = score >= 55
  const summary = cited
    ? `在宅ワーク向けスタンディングデスクは、高さ調節範囲・耐荷重・天板サイズで選ぶのが基本です。比較時は「電動/手動」「ケーブル配線」「保証」も確認すると失敗が減ります。`
    : shown
      ? `候補には上がるが、構造化や内部リンクが弱く、競合サイトが先に引用されています。`
      : `情報の塊が不明瞭で、AI Overviewの生成ソースに選ばれませんでした。`

  if (cited) {
    logs.push({
      level: 'ok',
      source: 'AI Overview',
      message: '自サイトを引用ソースに採用（AI Modeでも要約根拠として表示）',
    })
  } else if (shown) {
    logs.push({
      level: 'warn',
      source: 'AI Overview',
      message: 'トピックは関連するが、引用は競合が優先',
    })
  }

  return {
    ai: { shown, cited, summary, reasons },
    logs,
  }
}

function linkBoost(c: SiteConfig): { boost: number; notes: string[] } {
  const notes: string[] = []
  let boost = 0
  boost += Math.min(c.pagesCreated * 3, 15)
  notes.push(`関連ページ ${c.pagesCreated} 本`)
  boost += Math.min(c.internalLinks * 2.5, 14)
  notes.push(`内部リンク ${c.internalLinks} 本`)

  const anchorMap: Record<AnchorQuality, { b: number; label: string }> = {
    generic: { b: -6, label: '「こちら」「詳細」は意味が薄い' },
    descriptive: { b: 10, label: '説明的アンカーが対象ページの主題を補強' },
    exact: { b: 6, label: '完全一致は有効だが過剰は不自然' },
  }
  const a = anchorMap[c.anchorQuality]
  boost += a.b
  notes.push(a.label)
  return { boost, notes }
}

function facetInsight(c: SiteConfig): FacetInsight {
  if (!c.facetEnabled) {
    return {
      indexableUrls: c.pagesCreated,
      crawlWaste: 0,
      risk: 'good',
      summary: 'ファセット未使用。URL爆発リスクなし（EC規模では探索性とのトレードオフ）。',
      tips: ['カテゴリ×属性の組み合わせが増えたら、このパネルで再検証'],
    }
  }

  const raw = c.facetCombinations
  let indexable = raw
  let waste = raw
  const tips: string[] = []

  if (c.facetCanonical) {
    indexable = Math.max(c.pagesCreated, Math.round(raw * 0.25))
    waste = Math.round(raw * 0.35)
    tips.push('canonicalで並び替え/多重パラメータを正規URLへ集約')
  }
  if (c.facetNoindexParams) {
    indexable = Math.min(indexable, c.pagesCreated + 4)
    waste = Math.round(waste * 0.4)
    tips.push('低価値な絞り込みパラメータは noindex または robots で制御')
  }
  if (!c.facetInternalLinks) {
    waste += Math.round(raw * 0.2)
    tips.push('クロール可能な内部リンクがないと、重要ファセットも発見されにくい')
  } else {
    tips.push('主要ファセットだけを内部リンク化し、クロール優先度を制御')
  }
  if (!c.facetCanonical && !c.facetNoindexParams) {
    waste = raw
    indexable = raw
    tips.push('対策なし → 組み合わせ爆発でクロール予算を浪費')
  }

  const risk: MetricTone =
    waste > 40 ? 'poor' : waste > 12 ? 'needs' : 'good'

  return {
    indexableUrls: indexable,
    crawlWaste: waste,
    risk,
    summary:
      risk === 'poor'
        ? `${raw} 通りの絞り込みURLがほぼそのままクロール対象。重複・薄いページが増え、重要ページの発見が遅れる。`
        : risk === 'needs'
          ? `一部は抑制できているが、まだ約 ${waste} URL 分の無駄クロールが残る。`
          : `主要ページにクロールを集中できている（インデックス候補 ≒ ${indexable}）。`,
    tips,
  }
}

function buildSerp(
  c: SiteConfig,
  speed: number,
  link: { boost: number },
  aiCited: boolean,
  img: ImageSearchHit,
): { serp: SerpResult[]; ourRank: number } {
  let relevance = 50
  if (c.title.includes('スタンディング') || c.title.includes('デスク')) relevance += 12
  if (c.description.length > 40) relevance += 8
  if (c.canonical) relevance += 5
  if (c.robotsIndex) relevance += 8
  else relevance -= 40
  if (c.landmarks) relevance += 6
  if (c.schemaProduct) relevance += 8
  relevance += link.boost
  relevance += (speed - 60) * 0.25
  if (aiCited) relevance += 4
  if (img.visible) relevance += 3

  const ourScore = clamp(relevance)
  const competitors = [
    { name: '家具モールA｜昇降デスク特集', score: 78, url: 'https://mall-a.example/standing' },
    { name: 'ワークスタイル研究所', score: 72, url: 'https://worklab.example/desk' },
    { name: '価格比較ドットコム', score: 68, url: 'https://kakaku.example/standing-desk' },
    { name: 'インテリアBlog', score: 60, url: 'https://interior.example/posts/12' },
  ]

  const ours: SerpResult = {
    rank: 0,
    title: c.title || '(title未設定)',
    url: 'https://yoursite.example/standing-desk',
    snippet: c.description || 'meta description がありません',
    isOurs: true,
    badges: [
      ...(aiCited ? ['AI引用'] : []),
      ...(img.visible ? ['画像あり'] : []),
      ...(speed >= 80 ? ['高速'] : speed < 55 ? ['体験低下'] : []),
      ...(c.schemaProduct ? ['構造化'] : []),
    ],
  }

  const ranked = [
    ...competitors.map((x) => ({
      rank: 0,
      title: x.name,
      url: x.url,
      snippet: '競合ページのスニペット…',
      isOurs: false,
      badges: [] as string[],
      score: x.score,
    })),
    { ...ours, score: ourScore },
  ]
    .sort((a, b) => b.score - a.score)
    .map((r, i) => {
      const { score: _s, ...rest } = r
      return { ...rest, rank: i + 1 }
    })

  const ourRank = ranked.find((r) => r.isOurs)?.rank ?? 5
  return { serp: ranked, ourRank }
}

export function simulate(c: SiteConfig): SimulationResult {
  const logs: LogEntry[] = []
  const pipelineHighlight: string[] = []

  pushLog(logs, 'info', 'DNS', 'yoursite.example → 最寄りCDN PoP へ解決')
  pipelineHighlight.push('dns')

  if (c.cdnEnabled && c.deliveryMode === 'ssg-cdn') {
    pushLog(logs, 'ok', 'CDN', 'Cache HIT — 静的HTMLをエッジから返却 (TTFB短縮)')
    pipelineHighlight.push('cdn', 'ssg')
  } else if (c.deliveryMode === 'ssr') {
    pushLog(logs, 'warn', 'SSR', 'オリジンでHTML生成 — DB/テンプレ遅延がTTFBに直結')
    pipelineHighlight.push('ssr')
  } else if (c.deliveryMode === 'spa') {
    pushLog(logs, 'warn', 'SPA', '殻HTMLのみ配信。本文はJS実行後に出現 → クローラ/LCPに不利な場合あり')
    pipelineHighlight.push('spa')
  } else {
    pushLog(logs, 'info', 'Origin', 'CDNなし。オリジンから静的ファイル配信')
    pipelineHighlight.push('origin')
  }

  pushLog(logs, 'info', 'TLS', 'TLS1.3 / HTTP/2 で接続確立')
  pipelineHighlight.push('tls')

  if (c.scriptStrategy === 'blocking') {
    pushLog(logs, 'error', 'HTML Parse', '<script> がパーサをブロック — FCP/LCP悪化')
    pipelineHighlight.push('parse-block')
  } else {
    pushLog(
      logs,
      'ok',
      'HTML Parse',
      `<script ${c.scriptStrategy === 'module' ? 'type="module" defer' : c.scriptStrategy}> で非ブロッキング`,
    )
    pipelineHighlight.push('parse-ok')
  }

  if (c.hydrationHeavy) {
    pushLog(logs, 'warn', 'Hydration', '巨大水和 — INP悪化リスク')
    pipelineHighlight.push('hydration')
  }

  const ttfb = calcTtfb(c)
  const fcp = calcFcp(c, ttfb)
  const lcp = calcLcp(c, ttfb.score)
  const cls = calcCls(c)
  const inp = calcInp(c)
  const cwv = [ttfb, fcp, lcp, cls, inp]
  const overallSpeed = clamp(
    ttfb.score * 0.15 + fcp.score * 0.15 + lcp.score * 0.35 + cls.score * 0.15 + inp.score * 0.2,
  )

  pushLog(
    logs,
    tone(overallSpeed) === 'good' ? 'ok' : tone(overallSpeed) === 'needs' ? 'warn' : 'error',
    'CWV',
    `総合体験スコア ${overallSpeed} — LCP ${lcp.value} / CLS ${cls.value} / INP ${inp.value}`,
  )

  const img = imageSearch(c)
  pushLog(
    logs,
    img.visible ? 'ok' : 'warn',
    'Image Search',
    img.visible
      ? `画像インデックス候補: alt="${img.altUsed}"`
      : img.reason,
  )

  const { ai, logs: aiLogs } = aiOverview(c, overallSpeed)
  for (const l of aiLogs) pushLog(logs, l.level, l.source, l.message)

  const link = linkBoost(c)
  pushLog(logs, 'info', 'Internal Links', link.notes.join(' / '))
  if (c.anchorQuality === 'generic') {
    pushLog(logs, 'warn', 'Anchor', '汎用アンカーテキストは対象ページの主題シグナルが弱い')
  } else {
    pushLog(logs, 'ok', 'Anchor', `アンカー品質: ${c.anchorQuality}`)
  }

  const facet = facetInsight(c)
  pushLog(
    logs,
    facet.risk === 'good' ? 'ok' : facet.risk === 'needs' ? 'warn' : 'error',
    'Facets',
    `組合せ ${c.facetEnabled ? c.facetCombinations : 0} → インデックス候補 ${facet.indexableUrls} / 浪費クロール目安 ${facet.crawlWaste}`,
  )

  const { serp, ourRank } = buildSerp(c, overallSpeed, link, ai.cited, img)
  pushLog(
    logs,
    ourRank <= 2 ? 'ok' : ourRank <= 3 ? 'warn' : 'error',
    'SERP',
    c.robotsIndex
      ? `クエリ「スタンディングデスク おすすめ」で ${ourRank} 位相当`
      : 'noindexのためSERP非表示',
  )

  return {
    cwv,
    overallSpeed,
    serp: c.robotsIndex ? serp : serp.filter((s) => !s.isOurs),
    ourRank: c.robotsIndex ? ourRank : 99,
    imageSearch: img,
    ai,
    facet,
    logs: logs.reverse(),
    pipelineHighlight,
  }
}
