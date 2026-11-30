import { Fragment, type CSSProperties, type ReactNode } from 'react'
import type { ComparePair, CompareSection as CompareData, CompareValue, Tone } from '../../../lib/types'
import { EMPTY, formatNumber, formatPercent } from '../../../lib/format'
import { AnimatedNumber, InView } from '../viz'

/**
 * Section `compare` kontrak v1.3 (rules/detail-pages.md): dua periode
 * berdampingan — mis. posisi PMB 31 Okt tahun lalu vs tahun ini. Desain:
 * kanvas "PMB Okt 2025 vs Okt 2026". Periode lalu selalu abu-abu, periode
 * sekarang warna aksen; nilai null = data belum ada, tampil "—".
 */

const v = (i: number) => ({ '--i': i }) as CSSProperties

const PAST_BG = 'bg-[#a3b1c2]'
const NOW_BG = 'bg-accent'

const CHIP: Record<Tone, string> = {
  ok: 'bg-good-soft text-[#17694a]',
  warning: 'bg-[#fcede3] text-[#a33f0b]',
  critical: 'bg-crit-soft text-crit',
  info: 'bg-accent-soft text-accent-strong',
  neutral: 'bg-surface-soft text-ink-soft',
}

const isNum = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n)
const fmt = (n: number | null | undefined) => (isNum(n) ? formatNumber(n) : EMPTY)
const fmtPct = (n: number | null | undefined) => (isNum(n) ? formatPercent(n) : EMPTY)
const signed = (n: number) => (n > 0 ? `+${formatNumber(n)}` : n < 0 ? `−${formatNumber(Math.abs(n))}` : '0')

/** Selisih sekarang − lalu sebagai lencana; arah naik/turun selalu juga tertulis, bukan hanya warna. */
function delta([past, now]: ComparePair, neutral = false): { text: string; tone: Tone; diff: number | null } {
  if (!isNum(past) || !isNum(now)) return { text: 'belum ada data', tone: 'neutral', diff: null }
  const diff = now - past
  const text = diff > 0 ? `▲ ${signed(diff)}` : diff < 0 ? `▼ ${signed(diff)}` : '= sama'
  return { text, tone: neutral || diff === 0 ? 'neutral' : diff > 0 ? 'ok' : 'warning', diff }
}

function growth([past, now]: ComparePair): string | null {
  if (!isNum(past) || !isNum(now) || past <= 0) return null
  const ratio = now / past
  if (ratio >= 1.5) return `${ratio.toFixed(1).replace('.', ',').replace(',0', '')}× lipat`
  const pct = (ratio - 1) * 100
  return `${pct > 0 ? '+' : pct < 0 ? '−' : ''}${Math.abs(pct).toFixed(1).replace('.', ',')}%`
}

function Chip({ pair, neutral, className = '' }: { pair: ComparePair; neutral?: boolean; className?: string }) {
  const d = delta(pair, neutral)
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${CHIP[d.tone]} ${className}`}
    >
      {d.text}
    </span>
  )
}

function Card({
  title,
  subtitle,
  children,
  className = '',
}: {
  title: string
  subtitle?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <InView
      as="section"
      className={`flex min-w-0 flex-col gap-5 rounded-3xl border border-line-soft bg-surface p-5 sm:p-6 ${className}`}
    >
      <div>
        <h4 className="font-display text-base font-bold text-ink">{title}</h4>
        {subtitle && <p className="mt-1 text-[13px] text-ink-soft">{subtitle}</p>}
      </div>
      {children}
    </InView>
  )
}

function Bar({ ratio, tone, thick, index }: { ratio: number; tone: 'past' | 'now'; thick?: boolean; index: number }) {
  return (
    <div className={`overflow-hidden rounded-full bg-surface-soft ${thick ? 'h-3.5' : 'h-2'}`} aria-hidden="true">
      <div
        className={`anim-grow-x anim-size h-full rounded-full ${tone === 'now' ? NOW_BG : PAST_BG}`}
        style={{ width: `${Math.max(0, Math.min(1, ratio)) * 100}%`, ...v(index) }}
      />
    </div>
  )
}

export default function CompareSection({ section }: { section: CompareData }) {
  const [past, now] = section.periods
  const metrics = section.metrics ?? []
  const ratios = section.ratios ?? []
  const rows = section.rows ?? []
  const columns = section.columns ?? []
  const highlight = metrics.find((m) => m.highlight)
  const fill = section.fill
  const chartColumn = columns.find((c) => !c.neutral && c.key !== fill?.value)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {section.title && <h3 className="font-display text-xl font-bold text-ink">{section.title}</h3>}
          {section.subtitle && <p className="mt-1 text-sm text-ink-soft">{section.subtitle}</p>}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Legenda periode">
          {[
            { p: past, bg: PAST_BG },
            { p: now, bg: NOW_BG },
          ].map(({ p, bg }) => (
            <span
              key={p.label}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink"
            >
              <span aria-hidden="true" className={`size-2.5 rounded-[3px] ${bg}`} />
              {p.label}
              {p.caption && <span className="text-ink-soft max-sm:hidden">· {p.caption}</span>}
            </span>
          ))}
        </div>
      </div>

      {highlight && <Highlight metric={highlight} ratios={ratios} past={past.label} now={now.label} />}

      {metrics.length > 0 && (
        <InView
          as="section"
          aria-label="Ringkasan perbandingan"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {metrics.map((m, i) => (
            <MetricCard key={m.label} metric={m} index={i} past={past.label} now={now.label} />
          ))}
        </InView>
      )}

      {fill && rows.length > 0 && (
        <Card
          title={fill.title ?? 'Keterisian'}
          subtitle={`Bar penuh = semua kursi terisi. Atas ${now.label}, bawah ${past.label}.`}
        >
          <div className="flex flex-col gap-4">
            {rows.map((row, i) => {
              const value = row.values[fill.value] ?? [null, null]
              const cap = row.values[fill.capacity] ?? [null, null]
              const r = (k: 0 | 1) => (isNum(value[k]) && isNum(cap[k]) && cap[k]! > 0 ? value[k]! / cap[k]! : null)
              return (
                <div
                  key={row.label}
                  className="grid grid-cols-[minmax(0,1fr)_6rem] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[minmax(9rem,13rem)_minmax(0,1fr)_5.5rem]"
                >
                  <div className="col-span-2 min-w-0 sm:col-span-1 sm:row-span-2">
                    <p className="truncate text-sm font-semibold text-ink">{row.label}</p>
                    <p className="text-xs text-ink-soft">
                      {isNum(cap[1]) ? `${fmt(cap[1])} kursi` : 'kursi belum diatur'}
                    </p>
                  </div>
                  <Bar ratio={r(1) ?? 0} tone="now" thick index={i} />
                  <span className="text-right text-[13px] font-semibold tabular-nums text-ink">
                    {fmt(value[1])} · {fmtPct(r(1))}
                  </span>
                  <Bar ratio={r(0) ?? 0} tone="past" index={i} />
                  <span className="text-right text-xs tabular-nums text-ink-soft">
                    {fmt(value[0])} · {fmtPct(r(0))}
                  </span>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {(chartColumn && rows.length > 1) || (section.shares?.length ?? 0) > 0 ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {chartColumn && rows.length > 1 && <PairedColumns rows={rows} column={chartColumn} />}
          {(section.shares?.length ?? 0) > 0 && <Shares shares={section.shares!} past={past.label} now={now.label} />}
        </div>
      ) : null}

      {rows.length > 0 && columns.length > 0 && <CompareTable section={section} />}

      {section.note && <p className="text-xs leading-relaxed text-ink-soft">{section.note}</p>}
    </div>
  )
}

function Highlight({
  metric,
  ratios,
  past,
  now,
}: {
  metric: CompareValue
  ratios: CompareValue[]
  past: string
  now: string
}) {
  const [p, n] = metric.values
  const d = delta(metric.values)
  const g = growth(metric.values)
  return (
    <InView
      as="section"
      aria-label={`${metric.label}: ${now} dibanding ${past}`}
      className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-accent-deep p-6 text-white sm:p-8"
    >
      <div className="flex min-w-0 flex-[1_1_22rem] flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#a9c8e2]">
          {metric.label}
          {metric.hint ? ` · ${metric.hint}` : ''}
        </span>
        <div className="flex flex-wrap items-baseline gap-4">
          {isNum(n) ? (
            <AnimatedNumber value={n} className="font-display text-6xl font-bold leading-none sm:text-7xl" />
          ) : (
            <span className="font-display text-6xl font-bold leading-none">{EMPTY}</span>
          )}
          {d.diff !== null && (
            <span
              className={`anim-pop rounded-full px-3 py-1 text-sm font-semibold ${d.diff >= 0 ? 'bg-[#1e5a3e] text-[#cff5e2]' : 'bg-[#6b2e10] text-[#ffdcc7]'}`}
            >
              {d.text}
              {g ? ` · ${g}` : ''}
            </span>
          )}
        </div>
        <p className="text-[15px] leading-relaxed text-[#d5e3ef]">
          {now} dibanding {past} di tanggal yang sama: <strong className="text-white">{fmt(p)}</strong>.
        </p>
      </div>
      {ratios.length > 0 && (
        <div className="flex flex-wrap gap-7">
          {ratios.map((r) => (
            <div key={r.label} className="flex flex-col gap-1">
              <span className="text-[13px] text-[#a9c8e2]">{r.label}</span>
              <span className="font-display text-3xl font-bold tabular-nums">{fmtPct(r.values[1])}</span>
              <span className="text-[13px] text-[#a9c8e2]">
                {past}: {fmtPct(r.values[0])}
              </span>
            </div>
          ))}
        </div>
      )}
    </InView>
  )
}

function MetricCard({ metric, index, past, now }: { metric: CompareValue; index: number; past: string; now: string }) {
  const [p, n] = metric.values
  const max = Math.max(1, isNum(p) ? p : 0, isNum(n) ? n : 0)
  const g = growth(metric.values)
  return (
    <article
      className="anim-fade-up flex flex-col gap-3.5 rounded-[20px] border border-line-soft bg-surface p-5"
      style={v(index)}
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-ink">{metric.label}</h4>
        <Chip pair={metric.values} neutral={metric.neutral} />
      </div>
      <div className="flex items-end gap-4">
        <div className="flex flex-col">
          <span className="text-xs text-ink-soft">{now}</span>
          {isNum(n) ? (
            <AnimatedNumber value={n} className="font-display text-3xl font-bold text-ink" />
          ) : (
            <span className="font-display text-3xl font-bold text-ink-faint">{EMPTY}</span>
          )}
        </div>
        <div className="flex flex-col pb-1">
          <span className="text-xs text-ink-soft">{past}</span>
          <span className="text-lg font-semibold tabular-nums text-ink-soft">{fmt(p)}</span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Bar ratio={isNum(n) ? n / max : 0} tone="now" index={index} />
        <Bar ratio={isNum(p) ? p / max : 0} tone="past" index={index} />
      </div>
      {(g || metric.hint) && (
        <p className="text-xs leading-snug text-ink-soft">
          {g && !metric.neutral ? `${g} · ` : ''}
          {metric.hint}
        </p>
      )}
    </article>
  )
}

function PairedColumns({
  rows,
  column,
}: {
  rows: NonNullable<CompareData['rows']>
  column: { key: string; label: string }
}) {
  const pairs = rows.map((r) => r.values[column.key] ?? [null, null])
  const total = pairs.reduce<[number, number]>((acc, [p, n]) => [acc[0] + (p ?? 0), acc[1] + (n ?? 0)], [0, 0])
  const max = Math.max(1, ...pairs.flatMap(([p, n]) => [p ?? 0, n ?? 0]))
  return (
    <Card title={`${column.label} per unit`} subtitle={`Total ${fmt(total[1])} vs ${fmt(total[0])}.`}>
      <div className="overflow-x-auto">
        <div
          className="flex h-64 min-w-[30rem] items-end gap-3 border-b border-line"
          role="img"
          aria-label={`${column.label} per unit, dua periode`}
        >
          {rows.map((row, i) => {
            const [p, n] = pairs[i]
            return (
              <div key={row.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <Chip pair={pairs[i]} />
                <div className="flex h-[12.5rem] items-end gap-1.5">
                  {[
                    { value: p, bg: PAST_BG, cls: 'text-ink-soft' },
                    { value: n, bg: NOW_BG, cls: 'font-semibold text-ink' },
                  ].map((b, k) => (
                    <div key={k} className="flex h-full flex-col items-center justify-end gap-1">
                      <span className={`text-[11px] tabular-nums ${b.cls}`}>{fmt(b.value)}</span>
                      <div
                        className={`anim-grow-y anim-size w-5 rounded-t-md sm:w-6 ${b.bg}`}
                        style={{
                          height: `calc((100% - 1.25rem) * ${Math.max(0.01, (b.value ?? 0) / max)})`,
                          ...v(i * 2 + k),
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
        <div className="flex min-w-[30rem] gap-3 pt-2.5">
          {rows.map((row) => (
            <span key={row.label} className="min-w-0 flex-1 text-center text-xs font-medium leading-tight text-ink/80">
              {shortUnit(row.label)}
            </span>
          ))}
        </div>
      </div>
    </Card>
  )
}

/** "SMP Islam Al Azhar 12" → "SMP 12" untuk label sumbu yang sempit. */
function shortUnit(label: string): string {
  const m = /^(\w+)\b.*?\b(\d+)$/.exec(label.trim())
  return m ? `${m[1]} ${m[2]}` : label
}

const SHARE_BG = ['bg-accent-strong', 'bg-[#8ec1e6]', 'bg-[#d6e6f3]', 'bg-ink-faint']

function Shares({ shares, past, now }: { shares: NonNullable<CompareData['shares']>; past: string; now: string }) {
  const legend = shares[0]?.parts.map((p) => p.label) ?? []
  return (
    <Card title="Asal calon murid" subtitle="Dalam = dari unit Al Azhar YAPI sendiri.">
      {shares.map((share, si) => (
        <div key={share.label} className="flex flex-col gap-3">
          {([1, 0] as const).map((k) => {
            const parts = share.parts.map((p) => p.values[k])
            const total = parts.reduce<number>((a, b) => a + (b ?? 0), 0)
            const known = parts.some(isNum) && total > 0
            return (
              <div key={k} className="flex flex-col gap-1.5">
                <span className="text-[13px] font-semibold text-ink">
                  {share.label} · {k === 1 ? now : past} {known ? `(${fmt(total)})` : ''}
                </span>
                {known ? (
                  <>
                    <div className="flex h-6 overflow-hidden rounded-md" aria-hidden="true">
                      {share.parts.map((p, pi) =>
                        (p.values[k] ?? 0) > 0 ? (
                          <div
                            key={p.label}
                            className={`anim-grow-x anim-size h-full ${SHARE_BG[pi % SHARE_BG.length]}`}
                            style={{ width: `${((p.values[k] ?? 0) / total) * 100}%`, ...v(si * 2 + pi) }}
                          />
                        ) : null,
                      )}
                    </div>
                    <p className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs tabular-nums text-ink-soft">
                      {share.parts
                        .filter((p) => (p.values[k] ?? 0) > 0)
                        .map((p) => (
                          <span key={p.label}>
                            <strong className="text-ink">{fmt(p.values[k])}</strong> {p.label.toLowerCase()} ·{' '}
                            {formatPercent((p.values[k] ?? 0) / total)}
                          </span>
                        ))}
                    </p>
                  </>
                ) : (
                  <p className="rounded-md border border-dashed border-line px-3 py-1.5 text-xs text-ink-soft">
                    Belum ada data.
                  </p>
                )}
              </div>
            )
          })}
        </div>
      ))}
      <div className="mt-auto flex flex-wrap gap-4 text-xs text-ink/80">
        {legend.map((l, i) => (
          <span key={l} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-2.5 rounded-[3px] ${SHARE_BG[i % SHARE_BG.length]}`} />
            {l}
          </span>
        ))}
      </div>
    </Card>
  )
}

function CompareTable({ section }: { section: CompareData }) {
  const [past, now] = section.periods
  const columns = section.columns ?? []
  const rows = section.rows ?? []
  const fill = section.fill
  const totals = columns.map((c) => {
    const sum = (k: 0 | 1) => {
      const vals = rows.map((r) => r.values[c.key]?.[k]).filter(isNum)
      return vals.length ? vals.reduce((a, b) => a + b, 0) : null
    }
    return [sum(0), sum(1)] as ComparePair
  })
  const gap = (row: Record<string, ComparePair>, k: 0 | 1) => {
    if (!fill) return null
    const val = row[fill.value]?.[k]
    const cap = row[fill.capacity]?.[k]
    return isNum(val) && isNum(cap) ? val - cap : null
  }
  const totalGap = (k: 0 | 1) => {
    if (!fill) return null
    const vi = columns.findIndex((c) => c.key === fill.value)
    const ci = columns.findIndex((c) => c.key === fill.capacity)
    const val = totals[vi]?.[k]
    const cap = totals[ci]?.[k]
    return isNum(val) && isNum(cap) ? val - cap : null
  }
  const pastYear = past.label.replace(/^\D+/, '')
  const nowYear = now.label.replace(/^\D+/, '')
  const th = 'px-3.5 py-2 text-right font-medium'
  const sep = 'border-l border-line-soft'

  const cells = (key: string, pair: ComparePair, neutral: boolean | undefined, strong = false) => (
    <Fragment key={key}>
      <td className={`${sep} px-3.5 py-3 text-right tabular-nums text-ink-soft ${strong ? 'font-semibold' : ''}`}>
        {fmt(pair[0])}
      </td>
      <td className={`px-3.5 py-3 text-right tabular-nums text-ink ${strong ? 'font-bold' : 'font-semibold'}`}>
        {fmt(pair[1])}
      </td>
      {!neutral && (
        <td className="px-3.5 py-3 text-right">
          <Chip pair={pair} />
        </td>
      )}
    </Fragment>
  )
  const signedOrEmpty = (n: number | null) => (n === null ? EMPTY : signed(n))

  return (
    <Card
      title="Rincian per unit"
      subtitle={fill ? 'Selisih kursi = uang masuk − tempat tersedia (negatif = kursi masih kosong).' : undefined}
    >
      <div className="overflow-x-auto rounded-2xl border border-line-soft">
        <table className="w-full min-w-[56rem] border-collapse text-[13px]">
          <thead className="bg-paper text-ink/80">
            <tr>
              <th rowSpan={2} scope="col" className="border-b border-line-soft px-3.5 py-3 text-left font-semibold">
                Unit
              </th>
              {columns.map((c) => (
                <th
                  key={c.key}
                  colSpan={c.neutral ? 2 : 3}
                  scope="colgroup"
                  className={`${sep} px-3.5 pt-2.5 font-semibold`}
                >
                  {c.label}
                </th>
              ))}
              {fill && (
                <th colSpan={2} scope="colgroup" className={`${sep} px-3.5 pt-2.5 font-semibold`}>
                  Selisih kursi
                </th>
              )}
            </tr>
            <tr className="text-xs text-ink-soft">
              {[...columns, ...(fill ? [{ key: '_gap', neutral: true }] : [])].map((c) => (
                <FragmentHead key={c.key} neutral={c.neutral} pastYear={pastYear} nowYear={nowYear} th={th} sep={sep} />
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-line-soft">
                <th scope="row" className="whitespace-nowrap px-3.5 py-3 text-left font-medium text-ink">
                  {row.label}
                </th>
                {columns.map((c) => cells(c.key, row.values[c.key] ?? [null, null], c.neutral))}
                {fill && (
                  <>
                    <td className={`${sep} px-3.5 py-3 text-right tabular-nums text-ink-soft`}>
                      {signedOrEmpty(gap(row.values, 0))}
                    </td>
                    <td className="px-3.5 py-3 text-right font-semibold tabular-nums text-ink">
                      {signedOrEmpty(gap(row.values, 1))}
                    </td>
                  </>
                )}
              </tr>
            ))}
            {rows.length > 1 && (
              <tr className="bg-paper">
                <th scope="row" className="px-3.5 py-3 text-left font-bold text-ink">
                  Jumlah
                </th>
                {columns.map((c, i) => cells(c.key, totals[i], c.neutral, true))}
                {fill && (
                  <>
                    <td className={`${sep} px-3.5 py-3 text-right font-semibold tabular-nums text-ink-soft`}>
                      {signedOrEmpty(totalGap(0))}
                    </td>
                    <td className="px-3.5 py-3 text-right font-bold tabular-nums text-ink">
                      {signedOrEmpty(totalGap(1))}
                    </td>
                  </>
                )}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

function FragmentHead({
  neutral,
  pastYear,
  nowYear,
  th,
  sep,
}: {
  neutral?: boolean
  pastYear: string
  nowYear: string
  th: string
  sep: string
}) {
  return (
    <>
      <th scope="col" className={`${sep} ${th}`}>
        {pastYear}
      </th>
      <th scope="col" className={`${th} font-semibold text-ink`}>
        {nowYear}
      </th>
      {!neutral && (
        <th scope="col" className={th}>
          Δ
        </th>
      )}
    </>
  )
}
