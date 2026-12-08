import { Fragment, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import type { SummaryCard } from '../../../lib/types'
import { EMPTY, formatDate, formatNumber, formatPercent, formatRupiahShort } from '../../../lib/format'
import { AnimatedNumber, InView } from '../viz'
import { monthEnds, sianggarMeeting, type MeetingData, type UnitRow } from './sianggarData'

/**
 * Ringkasan rapat pengawas untuk Sianggar — desain kanvas "Sianggar ·
 * Ringkasan Rapat Pengawas" (Des 2026). Semua angka dari payload ringkasan
 * Sianggar; proyeksi realisasi adalah asumsi belanja merata per hari dan
 * selalu ditulis sebagai asumsi.
 */

const v = (i: number) => ({ '--i': i }) as CSSProperties
const rp = formatRupiahShort
const pct = (n: number) => formatPercent(n)
const ORANGE = '#e07a2e'
const DARK_ORANGE = 'text-[#9a3412]'
/** Skala batang pemakaian 0–100%, sama dengan Sianggar. */
const SCALE = 1

function Card({
  title,
  subtitle,
  aside,
  children,
  className = '',
}: {
  title: string
  subtitle?: ReactNode
  aside?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <InView
      as="section"
      className={`flex min-w-0 flex-col gap-5 rounded-3xl border border-line-soft bg-surface p-5 break-inside-avoid sm:p-6 ${className}`}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
          {subtitle && <p className="mt-1 text-[13px] text-ink-soft">{subtitle}</p>}
        </div>
        {aside}
      </div>
      {children}
    </InView>
  )
}

function Legend({ items }: { items: { label: string; className: string; line?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink/80">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={
              i.line ? `h-0 w-4 border-t-[3px] border-dashed ${i.className}` : `size-2.5 rounded-[3px] ${i.className}`
            }
          />
          {i.label}
        </span>
      ))}
    </div>
  )
}

export default function SianggarMeeting({ card, onOpen }: { card: SummaryCard; onOpen: (path: string) => void }) {
  const data = useMemo(() => sianggarMeeting(card), [card])
  if (!data) {
    return (
      <p className="rounded-2xl bg-surface-soft p-5 text-sm text-ink-soft">
        Data anggaran per unit belum dikirim Sianggar.
      </p>
    )
  }
  const pace = data.day / data.yearDays
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-ink-soft">
        {data.tahun ? `TA ${data.tahun} · ` : ''}posisi per {formatDate(data.asOf)} · hari ke-{data.day} dari{' '}
        {data.yearDays} tahun anggaran (Jul–Jun)
      </p>
      <Hero data={data} pace={pace} />
      <Kpis data={data} />
      <Projection data={data} />
      <Points data={data} pace={pace} />
      <UnitTable data={data} pace={pace} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Allocation data={data} />
        {data.months.length > 0 && <Months data={data} />}
      </div>
      {data.lpjUnits.length > 0 && <LpjChart data={data} />}
      {data.queue.length > 0 && <Queue data={data} onOpen={onOpen} />}
      <p className="text-xs text-ink-soft">Sumber: Sianggar (Anggaran Unit, pengajuan, LPJ) lewat ringkasan Yapinet.</p>
    </div>
  )
}

function Hero({ data, pace }: { data: MeetingData; pace: number }) {
  const ratio = data.totalApbs > 0 ? data.realisasi / data.totalApbs : 0
  const gap = pace - ratio
  const shouldBe = data.totalApbs * pace
  return (
    <InView
      as="section"
      aria-label="Serapan dibanding waktu berjalan"
      className="flex flex-wrap gap-x-10 gap-y-7 rounded-[28px] bg-accent-deep p-6 text-white break-inside-avoid sm:p-8"
    >
      <div className="flex flex-[1_1_16rem] flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-[0.07em] text-[#a9c8e2]">
          Total anggaran · {data.units.length} unit
        </span>
        <AnimatedNumber
          value={data.totalApbs}
          format="currency"
          className="font-display text-5xl font-bold leading-none"
        />
        {data.disahkan && (
          <span className="text-sm text-[#cfe0ee]">{data.disahkan.replace(/^disahkan/, 'Disahkan')}</span>
        )}
      </div>
      <div className="flex min-w-0 flex-[2_1_28rem] flex-col gap-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <span className="text-[15px] font-semibold">Pemakaian vs waktu berjalan</span>
          <span
            className={`rounded-full px-3 py-1 text-[13px] font-semibold ${gap > 0.05 ? 'bg-[#6b3410] text-[#ffdcc2]' : 'bg-[#1e5a3e] text-[#cff5e2]'}`}
          >
            {gap > 0.005 ? `Tertinggal ${Math.round(gap * 100)} poin` : 'Sejalan dengan waktu'}
          </span>
        </div>
        <div className="relative h-8 rounded-[10px] bg-[#1d3f6b]">
          <div
            className="anim-grow-x absolute inset-y-0 left-0 rounded-[10px] bg-[#7fb0d9]"
            style={{ width: `${Math.min(1, ratio) * 100}%` }}
          />
          <div
            aria-hidden="true"
            className="absolute -inset-y-2 w-[3px] rounded bg-[#ffc48a]"
            style={{ left: `${pace * 100}%` }}
          />
        </div>
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-[#cfe0ee]">
          <span>
            <strong className="text-xl text-white tabular-nums">{pct(ratio)}</strong> dipakai · {rp(data.realisasi)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-sm bg-[#ffc48a]" />
            <strong className="text-xl text-white tabular-nums">{pct(pace)}</strong> tahun anggaran berlalu
          </span>
        </div>
        {gap > 0.005 && (
          <p className="text-[13px] leading-relaxed text-[#a9c8e2]">
            Bila serapan seiring waktu, belanja sudah sekitar {rp(shouldBe)} — selisih {rp(shouldBe - data.realisasi)}{' '}
            belum terealisasi.
          </p>
        )}
      </div>
    </InView>
  )
}

function Kpis({ data }: { data: MeetingData }) {
  const ratio = data.totalApbs > 0 ? data.realisasi / data.totalApbs : 0
  const monthsLeft = (data.yearDays - data.day) / 30.4
  const items: { label: string; value: string; hint: string; warn?: boolean }[] = [
    { label: 'Dipakai', value: rp(data.realisasi), hint: `${pct(ratio)} dari total anggaran` },
    {
      label: 'Sisa anggaran',
      value: rp(data.totalApbs - data.realisasi),
      hint: `untuk ${formatNumber(Math.round(monthsLeft * 10) / 10)} bulan tersisa`,
    },
  ]
  if (data.pending)
    items.push({
      label: 'Pengajuan menunggu',
      value: formatNumber(data.pending.value),
      hint: data.pending.hint ?? '',
      warn: true,
    })
  if (data.lpj)
    items.push({
      label: 'LPJ belum masuk',
      value: formatNumber(data.lpj.value),
      hint: `${formatNumber(data.lpj.late)} melewati 30 hari`,
      warn: data.lpj.late > 0,
    })
  return (
    <InView as="section" aria-label="Angka kunci" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((k, i) => (
        <div
          key={k.label}
          className="anim-fade-up rounded-[20px] border border-line-soft bg-surface p-4 sm:p-5"
          style={v(i)}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{k.label}</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums sm:text-3xl">{k.value}</p>
          <p className={`mt-1 text-[13px] ${k.warn ? `font-semibold ${DARK_ORANGE}` : 'text-ink-soft'}`}>{k.hint}</p>
        </div>
      ))}
    </InView>
  )
}

const TARGETS = [0.8, 0.9, 1]

function Projection({ data }: { data: MeetingData }) {
  const ends = useMemo(() => monthEnds(data), [data])
  const [target, setTarget] = useState(1)
  const [monthIndex, setMonthIndex] = useState(0)
  if (ends.length === 0 || data.day <= 0) return null

  const { day: now, yearDays: Y, realisasi: act, totalApbs: tot } = data
  const runRate = act / now
  const tRate = Math.max(0, (target * tot - act) / (Y - now))
  const rows = ends.map((e, i) => {
    const from = i === 0 ? now : ends[i - 1].day
    return {
      ...e,
      from,
      plan: (tot * e.day) / Y,
      run: act + runRate * (e.day - now),
      tgt: act + tRate * (e.day - now),
      spend: tRate * (e.day - from),
      runSpend: runRate * (e.day - from),
    }
  })
  const sel = rows[Math.min(monthIndex, rows.length - 1)]
  const final = rows[rows.length - 1]
  const perMonth = tRate * 30.4

  // Grafik: x = hari ke- (0–Y), y = rupiah (0–max).
  const max = Math.max(tot, final.run) * 1.02
  const X = (d: number) => 60 + (d / Y) * 920
  const Yp = (val: number) => 260 - (val / max) * 240
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max)
  const tickMonths = Array.from({ length: 12 }, (_, i) => {
    const mid = new Date(Date.UTC(data.start.getUTCFullYear(), 6 + i, 15))
    return {
      x: X((mid.getTime() - data.start.getTime()) / 86_400_000),
      label: new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' }).format(mid),
    }
  })
  const chip = (on: boolean) =>
    `min-h-9 rounded-full px-3 text-[13px] font-semibold transition-colors ${on ? 'border border-[#e07a2e] bg-[#fff4ea] text-[#7a3e0c]' : 'border border-line bg-surface text-ink/80 hover:border-accent/40'}`

  return (
    <Card
      title={`Asumsi realisasi s.d. akhir TA (${final.label})`}
      subtitle={`Laju saat ini = rata-rata sejak 1 Jul: ${rp(runRate)}/hari ≈ ${rp(runRate * 30.4)}/bulan. Skenario target = sisa anggaran dibagi rata ke ${Y - now} hari tersisa.`}
      aside={
        <div
          role="group"
          aria-label="Asumsi serapan akhir tahun"
          className="flex items-center gap-1 rounded-xl bg-surface-soft p-1 print:hidden"
        >
          <span className="px-2 text-xs font-semibold text-ink-soft">Target serapan</span>
          {TARGETS.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={t === target}
              onClick={() => setTarget(t)}
              className={`min-h-9 min-w-12 rounded-lg px-3 text-[13px] font-semibold ${t === target ? 'bg-accent-deep text-white' : 'text-ink/80 hover:text-ink'}`}
            >
              {Math.round(t * 100)}%
            </button>
          ))}
        </div>
      }
    >
      <div role="group" aria-label="Pilih bulan" className="flex flex-wrap items-center gap-1.5 print:hidden">
        <span className="mr-1 text-xs font-semibold text-ink-soft">Bulan</span>
        {rows.map((r, i) => (
          <button
            key={r.label}
            type="button"
            aria-pressed={r === sel}
            onClick={() => setMonthIndex(i)}
            className={chip(r === sel)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="flex flex-col gap-3 rounded-2xl border border-line p-4 sm:p-5">
        <div className="flex flex-wrap justify-between gap-2">
          <span className="font-display text-base font-bold text-ink">Posisi akhir {sel.label}</span>
          <span className="text-[13px] text-ink-soft">
            hari ke-{sel.day} dari {Y} · {sel.day - now} hari dari tanggal data
          </span>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Rencana linear" value={rp(sel.plan)} hint={`${pct(sel.plan / tot)} dari total anggaran`} muted />
          <Stat
            label="Laju saat ini"
            value={rp(sel.run)}
            hint={`${pct(sel.run / tot)} · kurang ${rp(Math.max(0, sel.plan - sel.run))} dari rencana`}
          />
          <Stat
            label={`Skenario target ${Math.round(target * 100)}%`}
            value={rp(sel.tgt)}
            hint={`${pct(sel.tgt / tot)} dari total anggaran`}
            orange
          />
          <Stat label="Belanja bulan ini (target)" value={rp(sel.spend)} hint={`laju saat ini: ${rp(sel.runSpend)}`} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-surface-soft p-4">
          <p className="text-xs text-ink-soft">Proyeksi laju saat ini · akhir TA</p>
          <p className="font-display text-xl font-bold text-ink tabular-nums">
            {rp(final.run)} · {pct(final.run / tot)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#fff4ea] p-4">
          <p className="text-xs text-[#7a3e0c]">Skenario target · akhir TA</p>
          <p className="font-display text-xl font-bold text-[#7a3e0c] tabular-nums">
            {rp(target * tot)} · {Math.round(target * 100)}%
          </p>
        </div>
        <div className="rounded-2xl bg-surface-soft p-4">
          <p className="text-xs text-ink-soft">Belanja yang dibutuhkan</p>
          <p className="font-display text-xl font-bold text-ink tabular-nums">{rp(perMonth)} / bulan</p>
          {runRate > 0 && (
            <p className={`text-xs font-semibold ${DARK_ORANGE}`}>
              {formatNumber(Math.round((perMonth / (runRate * 30.4)) * 10) / 10)}× laju saat ini
            </p>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          role="img"
          aria-label="Realisasi kumulatif: aktual, rencana linear, proyeksi laju saat ini, dan skenario target"
          viewBox="0 0 1000 300"
          className="block h-auto w-full min-w-[40rem]"
        >
          <g fontSize="12" fill="#6b7785">
            {grid.map((g) => (
              <Fragment key={g}>
                <line x1="60" x2="980" y1={Yp(g)} y2={Yp(g)} stroke={g === 0 ? '#dfe6ec' : '#eef1f4'} />
                <text x="52" y={Yp(g) + 4} textAnchor="end">
                  {g === 0 ? '0' : rp(g).replace('Rp', '')}
                </text>
              </Fragment>
            ))}
            {tickMonths.map((t) => (
              <text key={t.label} x={t.x} y="285" textAnchor="middle">
                {t.label}
              </text>
            ))}
          </g>
          <rect x={X(sel.from)} y="14" width={X(sel.day) - X(sel.from)} height="246" fill="#2e6da4" opacity="0.07" />
          <line x1={X(now)} x2={X(now)} y1="14" y2="260" stroke="#212b36" strokeDasharray="2 4" />
          <text x={X(now) + 6} y="28" fontSize="12" fontWeight="600" fill="#212b36">
            {formatDate(data.asOf).replace(/ \d{4}$/, '')}
          </text>
          <line x1={X(0)} y1={Yp(0)} x2={X(Y)} y2={Yp(tot)} stroke="#a3b1c2" strokeWidth="2" strokeDasharray="6 6" />
          <line x1={X(0)} y1={Yp(0)} x2={X(now)} y2={Yp(act)} stroke="#0f2a52" strokeWidth="4" strokeLinecap="round" />
          <line
            x1={X(now)}
            y1={Yp(act)}
            x2={X(Y)}
            y2={Yp(final.run)}
            stroke="#2e6da4"
            strokeWidth="3"
            strokeDasharray="8 6"
          />
          <line
            x1={X(now)}
            y1={Yp(act)}
            x2={X(Y)}
            y2={Yp(target * tot)}
            stroke={ORANGE}
            strokeWidth="3"
            strokeDasharray="8 6"
          />
          <line x1={X(sel.day)} x2={X(sel.day)} y1="14" y2="260" stroke={ORANGE} strokeWidth="1.5" />
          <circle cx={X(sel.day)} cy={Yp(sel.plan)} r="5" fill="#a3b1c2" />
          <circle cx={X(sel.day)} cy={Yp(sel.run)} r="5" fill="#2e6da4" stroke="#fff" strokeWidth="2" />
          <circle cx={X(sel.day)} cy={Yp(sel.tgt)} r="5" fill={ORANGE} stroke="#fff" strokeWidth="2" />
          <circle cx={X(now)} cy={Yp(act)} r="6" fill="#0f2a52" />
        </svg>
      </div>
      <Legend
        items={[
          { label: `Aktual (${rp(act)})`, className: 'bg-accent-deep' },
          { label: 'Proyeksi laju saat ini', className: 'border-accent', line: true },
          { label: 'Skenario target', className: 'border-[#e07a2e]', line: true },
          { label: 'Rencana linear (anggaran ÷ 12 bulan)', className: 'border-ink-faint', line: true },
        ]}
      />

      <div className="overflow-x-auto rounded-2xl border border-line-soft">
        <table className="w-full min-w-[44rem] border-collapse text-[13px]">
          <thead className="bg-paper text-right text-ink/80">
            <tr>
              <th scope="col" className="px-3.5 py-2.5 text-left font-semibold">
                Akhir bulan
              </th>
              <th scope="col" className="px-3.5 py-2.5 font-semibold">
                Rencana linear
              </th>
              <th scope="col" className="px-3.5 py-2.5 font-semibold">
                Laju saat ini
              </th>
              <th scope="col" className="px-3.5 py-2.5 font-semibold text-[#7a3e0c]">
                Skenario target
              </th>
              <th scope="col" className="px-3.5 py-2.5 font-semibold">
                Belanja bulan itu (target)
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.label}
                className={`border-t border-line-soft text-right tabular-nums ${r === sel ? 'bg-[#fff4ea] shadow-[inset_3px_0_0_#e07a2e]' : ''}`}
              >
                <th scope="row" className="px-3.5 py-2.5 text-left font-semibold text-ink">
                  {r.label}
                </th>
                <td className="px-3.5 py-2.5 text-ink-soft">{rp(r.plan)}</td>
                <td className="px-3.5 py-2.5 text-ink">
                  {rp(r.run)} · {pct(r.run / tot)}
                </td>
                <td className="px-3.5 py-2.5 font-bold text-[#7a3e0c]">
                  {rp(r.tgt)} · {pct(r.tgt / tot)}
                </td>
                <td className="px-3.5 py-2.5 text-ink">{rp(r.spend)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-soft">
        Asumsi, bukan prediksi: belanja dianggap merata per hari. Pola musiman (THR, gaji ke-13, awal semester) belum
        dihitung karena Sianggar belum mengirim realisasi per bulan.
      </p>
    </Card>
  )
}

function Stat({
  label,
  value,
  hint,
  muted,
  orange,
}: {
  label: string
  value: string
  hint: string
  muted?: boolean
  orange?: boolean
}) {
  const tone = orange ? 'text-[#7a3e0c]' : muted ? 'text-ink-soft' : 'text-ink'
  return (
    <div className="flex flex-col gap-0.5">
      <span className={`text-xs ${orange ? 'text-[#7a3e0c]' : 'text-ink-soft'}`}>{label}</span>
      <span className={`text-lg font-bold tabular-nums ${tone}`}>{value}</span>
      <span className={`text-xs tabular-nums ${orange ? 'text-[#7a3e0c]' : 'text-ink-soft'}`}>{hint}</span>
    </div>
  )
}

function Points({ data, pace }: { data: MeetingData; pace: number }) {
  const ratio = data.totalApbs > 0 ? data.realisasi / data.totalApbs : 0
  const points: { head: string; body: string }[] = []
  points.push(
    ratio < pace - 0.005
      ? {
          head: 'Serapan tertinggal.',
          body: `Baru ${pct(ratio)} anggaran dipakai saat ${pct(pace)} tahun anggaran berlalu.`,
        }
      : { head: 'Serapan sejalan.', body: `${pct(ratio)} anggaran dipakai, ${pct(pace)} tahun anggaran berlalu.` },
  )
  const behind = [...data.units].sort((a, b) => b.apbs * pace - b.realisasi - (a.apbs * pace - a.realisasi))[0]
  if (behind && behind.serapan < pace / 2) {
    const rank = data.units.indexOf(behind) + 1
    points.push({
      head: `${behind.name} ${pct(behind.serapan)}.`,
      body: `Pos terbesar ke-${rank} (${rp(behind.apbs)}) dan paling jauh dari laju waktu; sisa ${rp(behind.sisa)}.`,
    })
  }
  const zero = data.units.filter((u) => u.apbs > 1 && u.realisasi === 0)
  if (zero.length > 0) {
    points.push({
      head: zero.length === 1 ? 'Satu unit belum belanja.' : `${zero.length} unit belum belanja.`,
      body: `${zero.map((u) => `${u.name} (${rp(u.apbs)})`).join(', ')} masih 0%.`,
    })
  }
  const oldest = data.queue[0]
  if ((data.lpj?.late ?? 0) > 0 || oldest) {
    const parts = [
      data.lpj?.late ? `${formatNumber(data.lpj.late)} LPJ terlambat > 30 hari` : null,
      oldest ? `pengajuan tertua menunggu ${oldest.days} hari` : null,
    ]
    points.push({ head: 'Tertib administrasi.', body: `${parts.filter(Boolean).join('; ')}.` })
  }
  if (data.day > 0 && data.day < data.yearDays) {
    const runEnd = (data.realisasi / data.day) * data.yearDays
    const need = ((data.totalApbs - data.realisasi) / (data.yearDays - data.day)) * 30.4
    points.push({
      head: 'Proyeksi akhir TA.',
      body: `Dengan laju sekarang serapan ±${pct(runEnd / data.totalApbs)} (${rp(runEnd)}); untuk 100% perlu ±${rp(need)}/bulan.`,
    })
  }
  return (
    <Card title="Poin untuk dibahas">
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {points.map((p, i) => (
          <li key={p.head} className="anim-fade-up flex gap-3 rounded-2xl bg-surface-soft p-4" style={v(i)}>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent-deep text-[13px] font-bold text-white">
              {i + 1}
            </span>
            <span className="text-sm leading-relaxed text-ink/90">
              <strong className="text-ink">{p.head}</strong> {p.body}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  )
}

function SerapanBar({
  value,
  pace,
  low,
  index,
  thin,
}: {
  value: number
  pace: number
  low: boolean
  index: number
  thin?: boolean
}) {
  return (
    <span aria-hidden="true" className={`relative block rounded-full bg-surface-soft ${thin ? 'h-2.5' : 'h-3.5'}`}>
      <span
        className={`anim-grow-x anim-size absolute inset-y-0 left-0 rounded-full ${low ? 'bg-[#e07a2e]' : 'bg-accent'}`}
        style={{ width: `${Math.min(100, Math.max(0.8, (value / SCALE) * 100))}%`, ...v(index) }}
      />
      <span
        className="absolute -inset-y-1 w-0.5 bg-[#e07a2e]"
        style={{ left: `${Math.min(1, pace / SCALE) * 100}%` }}
      />
    </span>
  )
}

/** Catatan per tab, sama dengan halaman Anggaran Unit Sianggar. */
const TAB_NOTE: Record<string, string> = {
  'Semua sumber': 'Total = APBS + Sarpras + DIP + Investasi Besar. Non-APBS dan BOS/BOP ada di tabnya sendiri.',
  APBS: 'Pagu APBS unit sekolah dan unit kerja. Bagian Umum tidak dihitung di sini; anggarannya ada di tab Sarpras, DIP, dan Investasi Besar.',
  Sarpras: 'Anggaran pemeliharaan gedung dan fasilitas yang dikelola Bagian Umum untuk setiap unit.',
  DIP: 'Anggaran sarana prasarana dan K3 yang dikelola Bagian Umum untuk setiap unit.',
  'Investasi Besar': 'Proyek pembangunan dan investasi besar; setiap baris satu proyek.',
  'Non-APBS': 'Pemakaian dana di luar APBS. Tidak punya pagu tetap, jadi sisa dan pemakaian tidak dihitung.',
  'BOS/BOP': 'Dana BOS dan BOP yang dicatat sendiri oleh unit sekolah, tidak lewat alur pengajuan.',
}

function UnitTable({ data, pace }: { data: MeetingData; pace: number }) {
  const tabs = data.sumber
  const [tab, setTab] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const current = tabs[Math.min(tab, tabs.length - 1)]
  if (!current) return null
  const total = current.rows.reduce((a, r) => a + r.anggaran, 0)
  const used = current.rows.reduce((a, r) => a + r.dipakai, 0)
  const noPagu = current.rows.every((r) => r.pemakaian === null)
  const cols =
    'grid grid-cols-[minmax(12rem,1.4fr)_8rem_8rem_8rem_minmax(9rem,1fr)_minmax(6rem,9rem)] items-center gap-3.5'
  return (
    <Card
      title="Anggaran unit"
      subtitle={`Sama dengan halaman Anggaran Unit di Sianggar. Garis jingga = waktu berjalan ${pct(pace)}.`}
      aside={
        <Legend
          items={[
            { label: 'Pemakaian ≥ separuh laju waktu', className: 'bg-accent' },
            { label: `Di bawah separuh laju (< ${pct(pace / 2)})`, className: 'bg-[#e07a2e]' },
          ]}
        />
      }
    >
      <div role="tablist" aria-label="Sumber dana" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 print:hidden">
        {tabs.map((t, i) => (
          <button
            key={t.label}
            type="button"
            role="tab"
            aria-selected={t === current}
            onClick={() => {
              setTab(i)
              setOpen(null)
            }}
            className={`min-h-9 shrink-0 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
              t === current ? 'bg-accent-deep text-white' : 'text-ink-soft hover:bg-surface-soft hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <h4 className="hidden font-display text-base font-bold text-ink print:block">{current.label}</h4>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-soft px-4 py-3">
        <p className="max-w-3xl text-[13px] text-ink/80">{TAB_NOTE[current.label] ?? ''}</p>
        <p className="text-[13px] tabular-nums text-ink">
          {!noPagu && (
            <>
              <strong>{rp(total)}</strong> · {current.columns.dipakai.toLowerCase()} <strong>{rp(used)}</strong>
              {total > 1 && <> ({pct(used / total)})</>}
            </>
          )}
          {noPagu && (
            <>
              {current.columns.dipakai} <strong>{rp(used)}</strong>
            </>
          )}
          <span className="text-ink-soft"> · {current.rows.length} baris</span>
        </p>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[54rem]">
          <div className={`${cols} border-b border-line-soft px-1.5 pb-2 text-xs font-semibold text-ink-soft`}>
            <span>{current.columns.first}</span>
            <span className="text-right">{current.columns.anggaran}</span>
            <span className="text-right">{current.columns.dipakai}</span>
            <span className="text-right">Sisa</span>
            <span>Pemakaian</span>
            <span className="text-right">{current.columns.info}</span>
          </div>
          {current.rows.map((r, i) => {
            const key = `${current.label}-${r.kode ?? ''}-${r.nama}-${i}`
            const isOpen = open === key
            const q = r.pemakaian
            const low = q !== null && q < pace / 2
            const expandable = r.mataAnggaran.length > 0
            return (
              <Fragment key={key}>
                <button
                  type="button"
                  aria-expanded={expandable ? isOpen : undefined}
                  disabled={!expandable}
                  onClick={() => setOpen(isOpen ? null : key)}
                  className={`${cols} w-full rounded-lg border-b border-line-soft px-1.5 py-2.5 text-left text-[13px] text-ink transition-colors enabled:cursor-pointer enabled:hover:bg-surface-soft ${isOpen ? 'bg-accent-soft' : ''}`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <svg
                      aria-hidden="true"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      className={`shrink-0 text-ink-soft transition-transform print:hidden ${isOpen ? 'rotate-90' : ''} ${expandable ? '' : 'opacity-0'}`}
                    >
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold" title={r.nama}>
                        {r.nama}
                      </span>
                      {(r.kode || r.sub) && (
                        <span className="block truncate text-xs text-ink-soft">
                          {[r.kode, r.sub].filter(Boolean).join(' · ')}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="text-right tabular-nums">
                    {r.pemakaian === null && r.anggaran <= 1 ? EMPTY : rp(r.anggaran)}
                  </span>
                  <span className="text-right tabular-nums">{rp(r.dipakai)}</span>
                  <span className="text-right tabular-nums text-ink/80">
                    {r.pemakaian === null ? EMPTY : rp(r.sisa)}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="flex-1">
                      {q !== null ? <SerapanBar value={q} pace={pace} low={low} index={i} thin /> : null}
                    </span>
                    <span
                      className={`w-12 text-right font-bold tabular-nums ${q !== null && q > 1 ? 'text-crit' : low ? DARK_ORANGE : 'text-ink'}`}
                    >
                      {q === null ? EMPTY : pct(q)}
                    </span>
                  </span>
                  <span className="truncate text-right text-xs text-ink-soft">{r.info}</span>
                </button>
                {isOpen && (
                  <UnitDetail
                    unit={{
                      id: null,
                      name: r.nama,
                      apbs: r.anggaran,
                      realisasi: r.dipakai,
                      serapan: q ?? 0,
                      sisa: r.sisa,
                      mataAnggaran: r.mataAnggaran,
                    }}
                    pace={pace}
                  />
                )}
              </Fragment>
            )
          })}
        </div>
      </div>
    </Card>
  )
}

function UnitDetail({ unit, pace }: { unit: UnitRow; pace: number }) {
  const cols = 'grid grid-cols-[6rem_minmax(0,1fr)_7rem_7rem_minmax(9rem,11rem)_7rem] items-center gap-3'
  return (
    <InView className="my-2 flex flex-col gap-4 rounded-2xl border border-line bg-paper p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-display text-[15px] font-bold text-ink">{unit.name} · pemakaian per mata anggaran</span>
        <span className="text-xs text-ink-soft">{unit.mataAnggaran.length} mata anggaran · urut anggaran terbesar</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total anggaran" value={rp(unit.apbs)} hint="" />
        <Stat label="Dipakai" value={rp(unit.realisasi)} hint="" />
        <Stat label="Pemakaian" value={pct(unit.serapan)} hint="" />
        <Stat label="Sisa" value={rp(unit.sisa)} hint="" />
      </div>
      <div className="rounded-xl border border-line-soft bg-surface">
        <div className={`${cols} border-b border-line-soft px-3.5 py-2.5 text-xs font-semibold text-ink-soft`}>
          <span>Kode</span>
          <span>Mata anggaran</span>
          <span className="text-right">Anggaran</span>
          <span className="text-right">Dipakai</span>
          <span>Pemakaian</span>
          <span className="text-right">Sisa</span>
        </div>
        {unit.mataAnggaran.map((m, i) => {
          const q = m.anggaran > 0 ? m.realisasi / m.anggaran : 0
          const low = q < pace / 2
          return (
            <div
              key={`${m.kode}-${m.nama}`}
              className={`${cols} border-b border-line-soft px-3.5 py-2.5 text-[13px] last:border-b-0`}
            >
              <span className="tabular-nums text-ink-soft">{m.kode}</span>
              <span className="font-semibold text-ink">{m.nama}</span>
              <span className="text-right tabular-nums">{rp(m.anggaran)}</span>
              <span className="text-right tabular-nums">{rp(m.realisasi)}</span>
              <span className="flex items-center gap-2">
                <span className="flex-1">
                  <SerapanBar value={q} pace={pace} low={low} index={i} thin />
                </span>
                <span
                  className={`w-12 text-right font-bold tabular-nums ${q > 1 ? 'text-crit' : low ? DARK_ORANGE : 'text-ink'}`}
                >
                  {pct(q)}
                </span>
              </span>
              <span className="text-right tabular-nums text-ink/80">{rp(m.anggaran - m.realisasi)}</span>
            </div>
          )
        })}
      </div>
    </InView>
  )
}

const ALLOC_BG = ['bg-accent-deep', 'bg-accent', 'bg-[#7fb0d9]', 'bg-[#c9d6e3]']

function Allocation({ data }: { data: MeetingData }) {
  const top = data.units.slice(0, 3)
  const rest = data.units.slice(3)
  const parts = [
    ...top.map((u) => ({ name: u.name, value: u.apbs })),
    ...(rest.length ? [{ name: `${rest.length} unit lainnya`, value: rest.reduce((a, u) => a + u.apbs, 0) }] : []),
  ]
  const topShare = top.reduce((a, u) => a + u.apbs, 0) / data.totalApbs
  return (
    <Card
      title="Ke mana anggaran dialokasikan"
      subtitle={`Tiga pos terbesar memegang ${pct(topShare)} total anggaran.`}
    >
      <div aria-hidden="true" className="flex h-10 gap-0.5 overflow-hidden rounded-xl">
        {parts.map((p, i) => (
          <div
            key={p.name}
            className={`anim-grow-x h-full ${ALLOC_BG[i]}`}
            style={{ width: `${(p.value / data.totalApbs) * 100}%`, ...v(i) }}
          />
        ))}
      </div>
      <ul className="flex flex-col gap-2.5">
        {parts.map((p, i) => (
          <li key={p.name} className="grid grid-cols-[0.75rem_minmax(0,1fr)_auto_3.5rem] items-center gap-2.5 text-sm">
            <span aria-hidden="true" className={`size-3 rounded-[3px] ${ALLOC_BG[i]}`} />
            <span className="truncate font-medium text-ink">{p.name}</span>
            <span className="tabular-nums text-ink/80">{rp(p.value)}</span>
            <span className="text-right font-bold tabular-nums text-ink">{pct(p.value / data.totalApbs)}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Months({ data }: { data: MeetingData }) {
  const totals = data.months.map((m) => m.disetujui + m.menunggu + m.ditolak)
  const sum = totals.reduce((a, b) => a + b, 0)
  const approved = data.months.reduce((a, m) => a + m.disetujui, 0)
  const max = Math.max(1, ...totals)
  return (
    <Card
      title="Pengajuan per bulan"
      subtitle={`${formatNumber(sum)} pengajuan · ${pct(sum ? approved / sum : 0)} disetujui · bulan berjalan belum penuh`}
      aside={
        <Legend
          items={[
            { label: 'Disetujui', className: 'bg-accent' },
            { label: 'Menunggu', className: 'bg-[#f2b84b]' },
            { label: 'Ditolak', className: 'bg-[#9a3412]' },
          ]}
        />
      }
    >
      <div
        className="flex h-56 items-end gap-3 border-b border-line pt-6"
        role="img"
        aria-label={`Pengajuan per bulan: ${data.months.map((m, i) => `${m.label} ${totals[i]}`).join(', ')}`}
      >
        {data.months.map((m, i) => (
          <div key={m.label} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end">
            <div className="relative flex w-full max-w-12 flex-col" style={{ height: `${(totals[i] / max) * 100}%` }}>
              <span className="absolute inset-x-0 bottom-full mb-1 text-center text-xs font-semibold tabular-nums text-ink">
                {totals[i]}
              </span>
              <div
                className="anim-grow-y anim-size flex h-full w-full flex-col overflow-hidden rounded-t-md"
                style={v(i)}
              >
                <span className="bg-[#9a3412]" style={{ flexGrow: m.ditolak }} />
                <span className="bg-[#f2b84b]" style={{ flexGrow: m.menunggu }} />
                <span className="bg-accent" style={{ flexGrow: m.disetujui }} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="-mt-3 flex gap-3">
        {data.months.map((m) => (
          <span key={m.label} className="flex-1 text-center text-xs text-ink/80">
            {m.label}
          </span>
        ))}
      </div>
    </Card>
  )
}

function LpjChart({ data }: { data: MeetingData }) {
  const total = data.lpj?.value ?? data.lpjUnits.reduce((a, r) => a + r.total, 0)
  const late = data.lpj?.late ?? data.lpjUnits.reduce((a, r) => a + r.late, 0)
  const max = Math.max(1, ...data.lpjUnits.map((r) => r.total))
  const clean = data.units.filter((u) => !data.lpjUnits.some((r) => r.name === u.name)).map((u) => u.name)
  const top4 = data.lpjUnits.slice(0, 4).reduce((a, r) => a + r.late, 0)
  return (
    <Card
      title="Pengajuan yang belum di-LPJ-kan"
      subtitle="Sudah dibayar, LPJ belum diajukan atau masih draf/revisi. Batas waktu 30 hari sejak dibayar."
      aside={
        <Legend
          items={[
            { label: 'Lewat 30 hari', className: 'bg-[#9a3412]' },
            { label: 'Masih dalam batas', className: 'bg-[#f2b84b]' },
          ]}
        />
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl bg-surface-soft p-4">
          <p className="text-xs text-ink-soft">Belum di-LPJ-kan</p>
          <p className="font-display text-2xl font-bold tabular-nums">{formatNumber(total)}</p>
          <p className="text-xs text-ink-soft">dari {data.lpjUnits.length} unit</p>
        </div>
        <div className="rounded-2xl bg-[#fbede6] p-4">
          <p className="text-xs text-[#7a2a0c]">Lewat 30 hari</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#9a3412]">
            {formatNumber(late)} · {pct(total ? late / total : 0)}
          </p>
          {top4 > 0 && <p className="text-xs text-[#7a2a0c]">4 unit teratas menyumbang {formatNumber(top4)}</p>}
        </div>
        <div className="rounded-2xl bg-[#fff7e6] p-4">
          <p className="text-xs text-[#6b4a08]">Masih dalam batas</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#6b4a08]">{formatNumber(total - late)}</p>
          <p className="text-xs text-[#6b4a08]">akan jatuh tempo bila tidak segera diajukan</p>
        </div>
        <div className="rounded-2xl bg-good-soft p-4">
          <p className="text-xs text-[#17573a]">Tertib LPJ</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#17573a]">{clean.length} unit</p>
          <p className="truncate text-xs text-[#17573a]" title={clean.join(', ')}>
            {clean.length ? clean.join(', ') : 'semua unit punya LPJ tertunda'}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {data.lpjUnits.map((r, i) => (
          <div
            key={r.name}
            className="grid grid-cols-[minmax(0,12rem)_minmax(0,1fr)_7rem] items-center gap-3.5 text-[13px]"
          >
            <span className="truncate font-semibold text-ink">{r.name}</span>
            <span aria-hidden="true" className="flex h-[18px] gap-0.5">
              {r.late > 0 && (
                <span
                  className="anim-grow-x rounded bg-[#9a3412]"
                  style={{ width: `${(r.late / max) * 100}%`, ...v(i) }}
                />
              )}
              {r.total - r.late > 0 && (
                <span
                  className="anim-grow-x rounded bg-[#f2b84b]"
                  style={{ width: `${((r.total - r.late) / max) * 100}%`, ...v(i) }}
                />
              )}
            </span>
            <span className="text-right tabular-nums">
              <strong>{r.total}</strong> <span className={`font-semibold ${DARK_ORANGE}`}>· {r.late} lewat</span>
            </span>
          </div>
        ))}
      </div>
    </Card>
  )
}

function Queue({ data, onOpen }: { data: MeetingData; onOpen: (path: string) => void }) {
  const max = Math.max(data.queueLimit, ...data.queue.map((q) => q.days))
  return (
    <Card
      title="Pengajuan tertahan terlama"
      subtitle={`${data.pending ? `${formatNumber(data.pending.value)} menunggu persetujuan · ` : ''}garis = batas ${data.queueLimit} hari`}
      aside={
        <button
          type="button"
          onClick={() => onOpen('/pengajuan')}
          className="min-h-9 text-[13px] font-semibold text-accent hover:underline print:hidden"
        >
          Lihat antrean di Sianggar
        </button>
      }
    >
      <div className="flex flex-col gap-3">
        {data.queue.map((q, i) => (
          <div
            key={`${q.title}-${i}`}
            className="grid grid-cols-[minmax(0,1fr)_minmax(6rem,12rem)_4rem] items-center gap-3 text-[13px]"
          >
            <span className="min-w-0">
              <span className="block truncate font-semibold text-ink" title={q.title}>
                {q.title}
              </span>
              <span className="text-ink-soft">
                {q.unit} · {q.nominal}
              </span>
            </span>
            <span aria-hidden="true" className="relative h-2.5 rounded-full bg-surface-soft">
              <span
                className={`anim-grow-x absolute inset-y-0 left-0 rounded-full ${q.days > data.queueLimit ? 'bg-[#e07a2e]' : 'bg-accent'}`}
                style={{ width: `${(q.days / max) * 100}%`, ...v(i) }}
              />
              <span
                className="absolute -inset-y-1 w-0.5 bg-ink"
                style={{ left: `${(data.queueLimit / max) * 100}%` }}
              />
            </span>
            <span
              className={`text-right font-bold tabular-nums ${q.days > data.queueLimit ? DARK_ORANGE : 'text-ink'}`}
            >
              {q.days} hr
            </span>
          </div>
        ))}
      </div>
    </Card>
  )
}
