export type StageId =
  | 'pipeline'
  | 'cwv'
  | 'image'
  | 'ai'
  | 'links'
  | 'facets'

export type DeliveryMode = 'ssg-cdn' | 'ssr' | 'spa'
export type ScriptStrategy = 'blocking' | 'async' | 'defer' | 'module'
export type AnchorQuality = 'generic' | 'descriptive' | 'exact'
export type MetricTone = 'good' | 'needs' | 'poor'

export interface SiteConfig {
  deliveryMode: DeliveryMode
  cdnEnabled: boolean
  criticalCss: boolean
  scriptStrategy: ScriptStrategy
  hydrationHeavy: boolean
  lazyBelowFold: boolean
  fetchPriorityLcp: boolean
  imageDimensions: boolean
  altEnabled: boolean
  altQuality: 'none' | 'keyword-stuff' | 'descriptive'
  pictureModern: boolean
  srcset: boolean
  title: string
  description: string
  canonical: boolean
  robotsIndex: boolean
  landmarks: boolean
  schemaProduct: boolean
  pagesCreated: number
  internalLinks: number
  anchorQuality: AnchorQuality
  facetEnabled: boolean
  facetCombinations: number
  facetCanonical: boolean
  facetNoindexParams: boolean
  facetInternalLinks: boolean
}

export interface MetricScore {
  name: string
  value: string
  score: number
  tone: MetricTone
  note: string
}

export interface LogEntry {
  id: string
  time: string
  level: 'info' | 'warn' | 'ok' | 'error'
  source: string
  message: string
}

export interface SerpResult {
  rank: number
  title: string
  url: string
  snippet: string
  isOurs: boolean
  badges: string[]
}

export interface ImageSearchHit {
  visible: boolean
  reason: string
  altUsed: string
}

export interface AiOverview {
  shown: boolean
  cited: boolean
  summary: string
  reasons: string[]
}

export interface FacetInsight {
  indexableUrls: number
  crawlWaste: number
  risk: MetricTone
  summary: string
  tips: string[]
}

export interface SimulationResult {
  cwv: MetricScore[]
  overallSpeed: number
  serp: SerpResult[]
  ourRank: number
  imageSearch: ImageSearchHit
  ai: AiOverview
  facet: FacetInsight
  logs: LogEntry[]
  pipelineHighlight: string[]
}
