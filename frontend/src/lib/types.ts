/** Tipe data API Yapinet — bentuknya mengikuti rules/api.md. */

export type Tone = 'info' | 'ok' | 'warning' | 'critical' | 'neutral'
export type SummaryStatus = 'ok' | 'warning' | 'critical' | 'degraded'
export type ValueFormat = 'number' | 'currency' | 'percent' | 'date' | 'datetime' | 'text' | 'badge' | 'progress'
export type OpenMode = 'link' | 'new_tab' | 'handoff' | 'oauth'
export type AuthType = 'none' | 'bearer' | 'header'
export type IconType = 'initials' | 'image'

export type MenuIconData = { type: IconType; text: string | null; url: string | null }

export type MenuItem = {
  id: string
  slug: string
  code: string
  name: string
  description: string | null
  icon: MenuIconData
  color: string
  open_mode: OpenMode
  detail_layout: string
  has_summary: boolean
  summary_status?: SummaryStatus | null
}

export type MenuMeta = {
  welcome_title: string
  welcome_subtitle: string | null
  show_status_badge: boolean
  announcement: { text: string; level: 'info' | 'warning' | 'critical' } | null
}

/** v1.1: tampil hanya bila semua key cocok dengan filter terpilih. */
export type When = Record<string, string>

export type Metric = {
  label: string
  value: string | number
  format?: ValueFormat | null
  hint?: string
  progress?: number
  trend?: { text: string; tone: Tone }
  /** v1.2: gambar `progress` sebagai cincin atau gauge setengah lingkaran. */
  display?: 'ring' | 'gauge'
  when?: When
}

/** v1.2: angka utama di panel atas halaman detail. */
export type HeroItem = {
  value: string | number
  format?: ValueFormat | null
  label: string
  /** Kalimat pendek; `**tebal**` ditampilkan tebal. */
  story?: string
  /** Label metric yang digambar di sisi kanan panel (cincin/gauge/angka). */
  side?: string[]
  when?: When
}

export type InsightIcon =
  | 'trend-up'
  | 'trend-down'
  | 'filter'
  | 'building'
  | 'clock'
  | 'people'
  | 'money'
  | 'check'
  | 'alert'
  | 'star'

/** v1.2: kalimat "Sorotan"; `**tebal**` ditampilkan tebal. */
export type Insight = { text: string; tone: Tone; icon?: InsightIcon; when?: When }

export type SummaryFilter = { key: string; label: string; default: string; options: { value: string; label: string }[] }

export type AttentionItem = {
  tone: Tone
  title: string
  description?: string
  link?: string
  link_label?: string
  when?: When
}

export type BadgeValue = { text: string; tone?: Tone }

type SectionBase = { title?: string; when?: When }

export type Section = SectionBase &
  (
    | {
        type: 'stats'
        title?: string
        items: { label: string; value: string | number; format?: ValueFormat; trend?: string }[]
      }
    | {
        type: 'table'
        title?: string
        columns: { key: string; label: string; format?: ValueFormat }[]
        rows: (Record<string, unknown> & { _emphasis?: Record<string, Tone> })[]
        row_link?: string
        /** v1.2: `cards` = kartu orang (kolom pertama jadi nama, kolom terakhir jadi badge). */
        display?: 'table' | 'cards'
      }
    | {
        type: 'list'
        title?: string
        items: { title: string; subtitle?: string; badge?: BadgeValue; link?: string; age_days?: number }[]
        /** v1.2: `aging` = batang umur antrean dengan garis batas `limit_days`. */
        display?: 'list' | 'aging'
        limit_days?: number
      }
    | {
        type: 'progress'
        title?: string
        items: { label: string; value: number }[]
        /** v1.2: garis target 0–1; warna batang mengikuti jarak ke target. */
        target?: number
      }
    | { type: 'alert'; tone?: Tone; title?: string; text: string }
    | {
        type: 'chart'
        title?: string
        variant?: 'horizontal' | 'columns' | 'stacked' | 'area' | 'treemap'
        format?: ValueFormat
        highlight_last?: boolean
        /** v1.2: lencana pembanding di judul grafik, mis. "▼ 41% vs minggu lalu". */
        compare?: { text: string; tone?: Tone }
        series?: { key: string; label: string; tone?: Tone }[]
        items: ({ label: string; value?: number } & Record<string, unknown>)[]
      }
    | { type: 'funnel'; title?: string; items: { label: string; value: number }[] }
    | CompareSection
  )

/** Pasangan nilai `[periode lalu, periode sekarang]`; null = belum ada datanya. */
export type ComparePair = [number | null, number | null]

export type CompareValue = { label: string; values: ComparePair; hint?: string; highlight?: boolean; neutral?: boolean }

/** v1.3: dua periode berdampingan (mis. posisi 31 Okt tahun lalu vs tahun ini). */
export type CompareSection = {
  type: 'compare'
  title?: string
  subtitle?: string
  periods: [{ label: string; caption?: string }, { label: string; caption?: string }]
  metrics?: CompareValue[]
  /** Rasio 0–1 (konversi, keterisian) — ditampilkan sebagai persen. */
  ratios?: CompareValue[]
  columns?: { key: string; label: string; neutral?: boolean }[]
  rows?: { label: string; values: Record<string, ComparePair> }[]
  /** Kolom yang digambar sebagai batang keterisian: value ÷ capacity per baris. */
  fill?: { value: string; capacity: string; title?: string }
  shares?: { label: string; parts: CompareValue[] }[]
  note?: string
}

export type SummaryCard = {
  unit: { id: string; name: string } | null
  status: SummaryStatus
  is_stale: boolean
  headline: string | null
  metrics: Metric[]
  sections: Section[]
  filters: SummaryFilter[]
  attention: AttentionItem[]
  hero?: HeroItem[]
  insights?: Insight[]
  details: Record<string, unknown>
  contract_version: number
  error_message: string | null
  fetched_at: string | null
}

export type AppDetail = MenuItem & { open_url: string; cards: SummaryCard[] }

export type Me = {
  user: {
    id: string
    full_name: string
    primary_email: string
    status: 'active' | 'pending' | 'suspended'
    is_admin: boolean
  }
  app_access: unknown[]
}

export type PublicSettings = {
  'branding.app_name': string
  'branding.logo_url': string | null
  'branding.primary_color': string
  'branding.footer_text': string | null
  'login.headline': string
  'login.subtitle': string | null
  'login.help_text': string | null
  'contact.admin_whatsapp': string | null
  'contact.admin_email': string | null
}

export type Paginated<T> = {
  data: T[]
  meta: { current_page: number; last_page: number; per_page: number; total: number }
}

export type AdminApp = {
  id: string
  code: string
  slug: string
  name: string
  description: string | null
  icon_type: IconType
  icon_text: string | null
  icon_url: string | null
  color: string
  sort_order: number
  is_active: boolean
  open_url: string
  open_mode: OpenMode
  sso_path: string | null
  summary_url: string | null
  auth_type: AuthType
  auth_header: string | null
  has_api_key: boolean
  api_key_hint: string | null
  refresh_minutes: number | null
  detail_layout: string
  grant_to_all: boolean
  users_count?: number
  last_checked_at: string | null
  last_check_ok: boolean | null
  last_check_message: string | null
  updated_at: string | null
}

export type AdminAppPayload = Partial<
  Omit<
    AdminApp,
    | 'id'
    | 'sort_order'
    | 'has_api_key'
    | 'api_key_hint'
    | 'users_count'
    | 'last_checked_at'
    | 'last_check_ok'
    | 'last_check_message'
    | 'updated_at'
  >
> & { api_key?: string; remove_api_key?: boolean }

export type ConnectionTestResult = {
  ok: boolean
  http_status: number | null
  duration_ms: number
  message: string | null
  warnings: string[]
  preview: {
    status: SummaryStatus
    headline: string | null
    metrics: Metric[]
    sections: Section[]
    contract_version: number
  } | null
}

export type AdminUser = {
  id: string
  full_name: string
  primary_email: string
  status: 'active' | 'pending' | 'suspended'
  is_admin: boolean
  apps_count?: number
  has_logged_in?: boolean
  created_at: string | null
}

export type UserAccess = {
  is_admin: boolean
  apps: {
    id: string
    slug: string
    name: string
    is_active: boolean
    icon: MenuIconData
    color: string
    granted: boolean
  }[]
}

export type SettingType = 'string' | 'text' | 'bool' | 'int' | 'color' | 'image' | 'enum'

export type SettingItem = {
  key: string
  group: string
  label: string
  type: SettingType
  options: Record<string, string> | null
  public: boolean
  default: unknown
  value: unknown
  is_default: boolean
}

export type AuditLogEntry = {
  id: string
  action: string
  user: { id: string; full_name: string; primary_email: string } | null
  app: { id: string; slug: string; name: string } | null
  metadata: Record<string, unknown> | null
  created_at: string | null
}
