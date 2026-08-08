import { useMemo, useState } from 'react'
import './App.css'
import { DEFAULT_CONFIG, STAGES, simulate } from './engine'
import type {
  AnchorQuality,
  DeliveryMode,
  MetricTone,
  ScriptStrategy,
  SiteConfig,
  StageId,
} from './types'

type SerpTab = 'all' | 'ai' | 'images' | 'facets'

const PRESETS: { label: string; patch: Partial<SiteConfig> }[] = [
  {
    label: '理想構成',
    patch: { ...DEFAULT_CONFIG },
  },
  {
    label: '遅いSPA',
    patch: {
      deliveryMode: 'spa',
      cdnEnabled: false,
      criticalCss: false,
      scriptStrategy: 'blocking',
      hydrationHeavy: true,
      lazyBelowFold: false,
      fetchPriorityLcp: false,
      imageDimensions: false,
    },
  },
  {
    label: 'altなし',
    patch: {
      altEnabled: false,
      altQuality: 'none',
    },
  },
  {
    label: 'ファセット爆発',
    patch: {
      facetEnabled: true,
      facetCombinations: 120,
      facetCanonical: false,
      facetNoindexParams: false,
      facetInternalLinks: false,
    },
  },
]

function toneClass(t: MetricTone) {
  return t
}

function scoreTone(score: number): MetricTone {
  if (score >= 80) return 'good'
  if (score >= 55) return 'needs'
  return 'poor'
}

function Toggle({
  checked,
  onChange,
  children,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  children: React.ReactNode
}) {
  return (
    <label className="toggle">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{children}</span>
    </label>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="control">
      <label>{label}</label>
      {children}
    </div>
  )
}

export default function App() {
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_CONFIG)
  const [stage, setStage] = useState<StageId>('pipeline')
  const [serpTab, setSerpTab] = useState<SerpTab>('all')

  const result = useMemo(() => simulate(config), [config])
  const stageMeta = STAGES.find((s) => s.id === stage)!

  const patch = (p: Partial<SiteConfig>) => setConfig((c) => ({ ...c, ...p }))

  const focus = (ids: StageId[]) =>
    ids.includes(stage) ? '' : 'hidden-on-stage'

  const anchorLabel =
    config.anchorQuality === 'generic'
      ? 'こちら'
      : config.anchorQuality === 'exact'
        ? 'スタンディングデスク'
        : '高さ調節デスクの選び方'

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>SEM × Webサイト 仕組みシミュレーター</h1>
          <p className="sub">Marketing Flow Workshop — 操作すると検索側の見え方が変わります</p>
        </div>
        <p className="hint">
          左で配信・タグ・リンク・ファセットを操作 / 右で SERP・AI Overview・画像検索・CWV
          への影響を確認
        </p>
      </header>

      <nav className="stage-bar" aria-label="学習ステージ">
        {STAGES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`stage-chip ${stage === s.id ? 'active' : ''}`}
            onClick={() => {
              setStage(s.id)
              if (s.id === 'ai') setSerpTab('ai')
              else if (s.id === 'image') setSerpTab('images')
              else if (s.id === 'facets') setSerpTab('facets')
              else setSerpTab('all')
            }}
          >
            {s.label}
          </button>
        ))}
      </nav>
      <p className="stage-note">{stageMeta.blurb}</p>

      <div className="workspace">
        <section className="panel" aria-label="技術の内側">
          <div className="panel-head">
            <h2>技術の内側（配信・描画・クローラ）</h2>
            <span className="tag">左の操作 = サイト側の実装選択</span>
          </div>
          <div className="panel-body">
            <div className="preset-row">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setConfig({ ...DEFAULT_CONFIG, ...p.patch })}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flow" aria-label="検索エンジンの流れ">
              {[
                { id: 'user', label: 'ユーザー', sub: '検索クエリ' },
                { id: 'crawl', label: 'クロール', sub: '取得・描画理解' },
                { id: 'index', label: 'インデックス', sub: '意味づけ保存' },
                { id: 'rank', label: 'ランキング', sub: '関連×体験' },
                { id: 'serp', label: 'SERP / AI', sub: '結果・Overview' },
              ].map((n) => (
                <div
                  key={n.id}
                  className={`flow-node ${
                    result.pipelineHighlight.length && n.id !== 'user'
                      ? 'active'
                      : n.id === 'user'
                        ? 'active'
                        : ''
                  }`}
                >
                  <strong>{n.label}</strong>
                  {n.sub}
                </div>
              ))}
            </div>

            <div className={`metrics ${focus(['pipeline', 'cwv'])}`}>
              {result.cwv.map((m) => (
                <div key={m.name} className={`metric ${toneClass(m.tone)}`}>
                  <div className="name">{m.name}</div>
                  <div className="val">{m.value}</div>
                  <div className="note">{m.note}</div>
                </div>
              ))}
            </div>

            <div
              className={`score-pill ${scoreTone(result.overallSpeed)}`}
              style={{ alignSelf: 'flex-start' }}
            >
              体験スコア {result.overallSpeed}
              <span className="muted" style={{ fontWeight: 500 }}>
                （検索のページ体験シグナルの簡易モデル）
              </span>
            </div>

            <div className="grid-3">
              <div className={`card ${focus(['pipeline', 'cwv'])}`}>
                <h3>作られる / 配られる</h3>
                <div className="control-list">
                  <Field label="配信モード">
                    <select
                      value={config.deliveryMode}
                      onChange={(e) =>
                        patch({ deliveryMode: e.target.value as DeliveryMode })
                      }
                    >
                      <option value="ssg-cdn">SSG + CDN</option>
                      <option value="ssr">SSR（都度生成）</option>
                      <option value="spa">SPA（CSR）</option>
                    </select>
                  </Field>
                  <Toggle
                    checked={config.cdnEnabled}
                    onChange={(v) => patch({ cdnEnabled: v })}
                  >
                    CDNキャッシュ有効
                  </Toggle>
                  <Toggle
                    checked={config.criticalCss}
                    onChange={(v) => patch({ criticalCss: v })}
                  >
                    Critical CSS
                  </Toggle>
                  <Field label="script戦略">
                    <select
                      value={config.scriptStrategy}
                      onChange={(e) =>
                        patch({
                          scriptStrategy: e.target.value as ScriptStrategy,
                        })
                      }
                    >
                      <option value="blocking">素のscript（ブロック）</option>
                      <option value="async">async</option>
                      <option value="defer">defer</option>
                      <option value="module">type=module + defer</option>
                    </select>
                  </Field>
                  <Toggle
                    checked={config.hydrationHeavy}
                    onChange={(v) => patch({ hydrationHeavy: v })}
                  >
                    巨大Hydration
                  </Toggle>
                  <Toggle
                    checked={config.fetchPriorityLcp}
                    onChange={(v) => patch({ fetchPriorityLcp: v })}
                  >
                    LCPに fetchpriority=high
                  </Toggle>
                  <Toggle
                    checked={config.lazyBelowFold}
                    onChange={(v) => patch({ lazyBelowFold: v })}
                  >
                    折返し下 loading=lazy
                  </Toggle>
                  <Toggle
                    checked={config.imageDimensions}
                    onChange={(v) => patch({ imageDimensions: v })}
                  >
                    画像 width/height（CLS対策）
                  </Toggle>
                </div>
              </div>

              <div className={`card ${focus(['image', 'ai'])}`}>
                <h3>HTML / 画像 / メタ</h3>
                <div className="control-list">
                  <Field label="title">
                    <input
                      type="text"
                      value={config.title}
                      onChange={(e) => patch({ title: e.target.value })}
                    />
                  </Field>
                  <Field label="meta description">
                    <textarea
                      value={config.description}
                      onChange={(e) => patch({ description: e.target.value })}
                    />
                  </Field>
                  <Toggle
                    checked={config.canonical}
                    onChange={(v) => patch({ canonical: v })}
                  >
                    link rel=canonical
                  </Toggle>
                  <Toggle
                    checked={config.robotsIndex}
                    onChange={(v) => patch({ robotsIndex: v })}
                  >
                    robots index 許可
                  </Toggle>
                  <Toggle
                    checked={config.landmarks}
                    onChange={(v) => patch({ landmarks: v })}
                  >
                    main / nav / article ランドマーク
                  </Toggle>
                  <Toggle
                    checked={config.schemaProduct}
                    onChange={(v) => patch({ schemaProduct: v })}
                  >
                    Product 構造化データ
                  </Toggle>
                  <Toggle
                    checked={config.altEnabled}
                    onChange={(v) =>
                      patch({
                        altEnabled: v,
                        altQuality: v ? 'descriptive' : 'none',
                      })
                    }
                  >
                    img alt あり
                  </Toggle>
                  <Field label="alt の質">
                    <select
                      value={config.altQuality}
                      disabled={!config.altEnabled}
                      onChange={(e) =>
                        patch({
                          altQuality: e.target.value as SiteConfig['altQuality'],
                        })
                      }
                    >
                      <option value="descriptive">説明的（推奨）</option>
                      <option value="keyword-stuff">KW詰め込み</option>
                      <option value="none">なし</option>
                    </select>
                  </Field>
                  <Toggle
                    checked={config.pictureModern}
                    onChange={(v) => patch({ pictureModern: v })}
                  >
                    picture / AVIF・WebP
                  </Toggle>
                  <Toggle
                    checked={config.srcset}
                    onChange={(v) => patch({ srcset: v })}
                  >
                    srcset / sizes
                  </Toggle>
                </div>
              </div>

              <div className={`card ${focus(['links', 'facets'])}`}>
                <h3>内部リンク / ファセット</h3>
                <div className="control-list">
                  <Field label={`関連ページ数: ${config.pagesCreated}`}>
                    <input
                      type="range"
                      min={1}
                      max={8}
                      value={config.pagesCreated}
                      onChange={(e) =>
                        patch({ pagesCreated: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <Field label={`内部リンク本数: ${config.internalLinks}`}>
                    <input
                      type="range"
                      min={0}
                      max={12}
                      value={config.internalLinks}
                      onChange={(e) =>
                        patch({ internalLinks: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <Field label="アンカーテキスト">
                    <select
                      value={config.anchorQuality}
                      onChange={(e) =>
                        patch({
                          anchorQuality: e.target.value as AnchorQuality,
                        })
                      }
                    >
                      <option value="descriptive">説明的（推奨）</option>
                      <option value="exact">完全一致KW</option>
                      <option value="generic">「こちら」等の汎用</option>
                    </select>
                  </Field>

                  <div className="link-map" aria-label="内部リンク概念図">
                    <span className="link-node hub">比較ガイド</span>
                    {Array.from({ length: Math.min(config.pagesCreated, 4) }).map(
                      (_, i) => (
                        <span key={i} style={{ display: 'contents' }}>
                          <span className="link-edge">—{anchorLabel}→</span>
                          <span className="link-node">P{i + 1}</span>
                        </span>
                      ),
                    )}
                  </div>

                  <hr
                    style={{
                      border: 0,
                      borderTop: '1px solid var(--line)',
                      margin: '4px 0',
                    }}
                  />

                  <Toggle
                    checked={config.facetEnabled}
                    onChange={(v) => patch({ facetEnabled: v })}
                  >
                    ファセットナビを使う
                  </Toggle>
                  <Field
                    label={`絞り込み組合せ: ${config.facetCombinations}`}
                  >
                    <input
                      type="range"
                      min={4}
                      max={120}
                      step={4}
                      disabled={!config.facetEnabled}
                      value={config.facetCombinations}
                      onChange={(e) =>
                        patch({ facetCombinations: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <Toggle
                    checked={config.facetCanonical}
                    onChange={(v) => patch({ facetCanonical: v })}
                  >
                    ファセットに canonical
                  </Toggle>
                  <Toggle
                    checked={config.facetNoindexParams}
                    onChange={(v) => patch({ facetNoindexParams: v })}
                  >
                    低価値パラメータ noindex
                  </Toggle>
                  <Toggle
                    checked={config.facetInternalLinks}
                    onChange={(v) => patch({ facetInternalLinks: v })}
                  >
                    主要ファセットだけ内部リンク化
                  </Toggle>
                </div>
              </div>
            </div>

            <div className="card">
              <h3>クローラ / 評価ログ</h3>
              <div className="log" role="log" aria-live="polite">
                {result.logs.length === 0 ? (
                  <div className="log-empty">操作するとここに流れが表示されます</div>
                ) : (
                  result.logs.map((l) => (
                    <div key={l.id} className="log-line">
                      <span className={`lvl ${l.level}`}>{l.level}</span>
                      <span className="src">{l.source}</span>
                      <span>{l.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="panel" aria-label="検索結果側">
          <div className="panel-head">
            <h2>検索側の見え方（SERP / AI / 画像）</h2>
            <span className="tag">右 = ユーザーとボットが見る結果</span>
          </div>
          <div className="panel-body">
            <div className="serp-query">
              <span className="muted" aria-hidden>
                Q
              </span>
              <span className="q">スタンディングデスク おすすめ</span>
            </div>

            <div className="serp-tabs" role="tablist">
              {(
                [
                  ['all', 'すべて'],
                  ['ai', 'AI Overview'],
                  ['images', '画像'],
                  ['facets', 'ファセット'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={serpTab === id}
                  className={serpTab === id ? 'active' : ''}
                  onClick={() => setSerpTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            {(serpTab === 'all' || serpTab === 'ai') && (
              <div
                className={`ai-box ${result.ai.cited ? 'cited' : ''}`}
                aria-label="AI Overview"
              >
                <h4>
                  AI Overview
                  {result.ai.cited ? (
                    <span className="badge">自サイト引用</span>
                  ) : result.ai.shown ? (
                    <span className="badge soft">候補のみ</span>
                  ) : (
                    <span className="badge soft">非表示</span>
                  )}
                </h4>
                <p>{result.ai.summary}</p>
                <ul>
                  {result.ai.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            {(serpTab === 'all' || serpTab === 'images') && (
              <div className="card">
                <h3>画像検索イメージ</h3>
                <div className="image-grid">
                  <div
                    className={`image-card ${
                      result.imageSearch.visible ? 'ours' : 'miss'
                    }`}
                  >
                    <div className="thumb">
                      {result.imageSearch.visible
                        ? '自サイト画像'
                        : 'インデックス外'}
                    </div>
                    <div className="meta">
                      <strong>
                        {result.imageSearch.visible
                          ? 'ヒット'
                          : '表示されない'}
                      </strong>
                      alt: {result.imageSearch.altUsed}
                      <div className="muted" style={{ marginTop: 4 }}>
                        {result.imageSearch.reason}
                      </div>
                    </div>
                  </div>
                  <div className="image-card">
                    <div className="thumb">競合画像</div>
                    <div className="meta">
                      <strong>競合A</strong>
                      alt: 電動デスク 正面
                    </div>
                  </div>
                </div>
              </div>
            )}

            {(serpTab === 'all' || serpTab === 'facets') && (
              <div className="card">
                <h3>ファセット（絞り込み）の結果</h3>
                <div className="facet-demo">
                  <aside className="facet-side">
                    <h5>絞り込み</h5>
                    <label>
                      <input type="checkbox" defaultChecked readOnly /> 電動
                    </label>
                    <label>
                      <input type="checkbox" defaultChecked readOnly /> オーク
                    </label>
                    <label>
                      <input type="checkbox" readOnly /> 〜5万円
                    </label>
                    <label>
                      <input type="checkbox" readOnly /> 幅120cm
                    </label>
                  </aside>
                  <div className="facet-main">
                    <p className="muted" style={{ margin: '0 0 8px' }}>
                      {result.facet.summary}
                    </p>
                    <div className="facet-stats">
                      <div className="stat">
                        <div className="k">インデックス候補URL</div>
                        <div className="v">{result.facet.indexableUrls}</div>
                      </div>
                      <div className="stat">
                        <div className="k">浪費クロール目安</div>
                        <div className="v">{result.facet.crawlWaste}</div>
                      </div>
                    </div>
                    <ul className="muted" style={{ marginTop: 8 }}>
                      {result.facet.tips.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {serpTab !== 'images' && serpTab !== 'facets' && (
              <div className="card">
                <h3>
                  検索結果
                  {config.robotsIndex ? (
                    <span className="muted">
                      {' '}
                      — 自サイトは概ね {result.ourRank} 位相当
                    </span>
                  ) : (
                    <span className="muted"> — noindex のため非表示</span>
                  )}
                </h3>
                {result.serp.map((item) => (
                  <article
                    key={item.url + item.rank}
                    className={`serp-item ${item.isOurs ? 'ours' : ''}`}
                  >
                    <div className="url">
                      {item.rank}. {item.url}
                    </div>
                    <div className="title">{item.title}</div>
                    <p className="snippet">{item.snippet}</p>
                    {item.badges.length > 0 && (
                      <div className="badges">
                        {item.badges.map((b) => (
                          <span key={b} className="chip">
                            {b}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
