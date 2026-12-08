import type { Metric, Section, SummaryCard } from '../../../lib/types'

/**
 * Mengolah payload ringkasan Sianggar (kontrak v1.1–v1.2) menjadi angka
 * halaman "Ringkasan rapat pengawas". Hanya membaca data yang dikirim
 * Sianggar — tidak ada angka yang ditebak. Bagian yang datanya tidak ada
 * bernilai null/kosong dan tidak ditampilkan.
 */

export type MataAnggaran = { kode: string; nama: string; anggaran: number; realisasi: number }

export type UnitRow = {
  id: string | null
  name: string
  apbs: number
  realisasi: number
  serapan: number
  sisa: number
  mataAnggaran: MataAnggaran[]
}

export type LpjRow = { name: string; total: number; late: number }

export type MonthBar = { label: string; disetujui: number; menunggu: number; ditolak: number }

export type QueueItem = { title: string; unit: string; nominal: string; days: number }

export type MeetingData = {
  tahun: string | null
  asOf: Date
  /** Hari ke- dalam tahun anggaran (1 Jul = 1). */
  day: number
  yearDays: number
  /** Tanggal 1 Juli awal tahun anggaran. */
  start: Date
  totalApbs: number
  realisasi: number
  disahkan: string | null
  pending: { value: number; hint: string | null } | null
  lpj: { value: number; late: number } | null
  units: UnitRow[]
  lpjUnits: LpjRow[]
  months: MonthBar[]
  queue: QueueItem[]
  queueLimit: number
}

const DAY = 86_400_000
const MONTH_ID: Record<string, string> = {
  Jan: 'Jan',
  Feb: 'Feb',
  Mar: 'Mar',
  Apr: 'Apr',
  May: 'Mei',
  Jun: 'Jun',
  Jul: 'Jul',
  Aug: 'Agu',
  Sep: 'Sep',
  Oct: 'Okt',
  Nov: 'Nov',
  Dec: 'Des',
}

const isAll = (x: { when?: Record<string, string> }) => (x.when?.unit ?? 'all') === 'all'
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0)
const lateFrom = (hint?: string) => Number(/(\d+)\s+melewati/.exec(hint ?? '')?.[1] ?? 0)

/** Tanggal di zona WIB tanpa jam, supaya hitungan hari tidak bergeser. */
function wibDate(d: Date): Date {
  const [y, m, day] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, day))
}

export function sianggarMeeting(card: SummaryCard): MeetingData | null {
  const sections = card.sections ?? []
  const metrics = card.metrics ?? []
  const table = sections.find(
    (s): s is Extract<Section, { type: 'table' }> =>
      s.type === 'table' && isAll(s) && (s.title ?? '').startsWith('Serapan anggaran per unit'),
  )
  if (!table) return null

  const unitIds = new Map((card.filters?.[0]?.options ?? []).map((o) => [o.label, o.value]))
  const unitNames = new Map((card.filters?.[0]?.options ?? []).map((o) => [o.value, o.label]))

  const maByUnit = new Map<string, MataAnggaran[]>()
  for (const s of sections) {
    if (s.type !== 'table' || isAll(s) || !(s.title ?? '').startsWith('Serapan per mata anggaran')) continue
    maByUnit.set(
      s.when!.unit,
      s.rows.map((r) => ({
        kode: String(r.kode ?? '—'),
        nama: String(r.mata_anggaran ?? '—'),
        anggaran: num(r.anggaran),
        realisasi: num(r.realisasi),
      })),
    )
  }

  const units: UnitRow[] = table.rows
    .map((r) => {
      const name = String(r.unit ?? '—')
      const id = unitIds.get(name) ?? null
      return {
        id,
        name,
        apbs: num(r.apbs),
        realisasi: num(r.realisasi),
        serapan: num(r.serapan),
        sisa: num(r.sisa),
        mataAnggaran: id ? (maByUnit.get(id) ?? []) : [],
      }
    })
    .sort((a, b) => b.apbs - a.apbs)

  const metric = (label: string, unit = 'all'): Metric | undefined =>
    metrics.find((m) => m.label === label && (m.when?.unit ?? 'all') === unit)

  const apbsMetric = metric('Total APBS')
  const totalApbs = num(apbsMetric?.value) || units.reduce((a, u) => a + u.apbs, 0)
  const realisasi = units.reduce((a, u) => a + u.realisasi, 0)
  const pendingM = metric('Pengajuan menunggu')
  const lpjM = metric('LPJ belum masuk')

  const lpjUnits: LpjRow[] = metrics
    .filter((m) => m.label === 'LPJ belum masuk' && !isAll(m))
    .map((m) => ({ name: unitNames.get(m.when!.unit) ?? m.when!.unit, total: num(m.value), late: lateFrom(m.hint) }))
    .filter((r) => r.total > 0)
    .sort((a, b) => b.late - a.late || b.total - a.total)

  const stacked = sections.find(
    (s): s is Extract<Section, { type: 'chart' }> => s.type === 'chart' && s.variant === 'stacked' && isAll(s),
  )
  const months: MonthBar[] = (stacked?.items ?? []).map((i) => ({
    label: MONTH_ID[String(i.label)] ?? String(i.label),
    disetujui: num(i.disetujui),
    menunggu: num(i.menunggu),
    ditolak: num(i.ditolak),
  }))

  const aging = sections.find(
    (s): s is Extract<Section, { type: 'list' }> => s.type === 'list' && s.display === 'aging' && isAll(s),
  )
  const queue: QueueItem[] = (aging?.items ?? [])
    .filter((i) => typeof i.age_days === 'number')
    .map((i) => {
      const [unit, nominal] = (i.subtitle ?? '').split(' · ')
      return { title: i.title, unit: unit ?? '', nominal: nominal ?? '', days: i.age_days ?? 0 }
    })

  // Tahun anggaran Jul–Jun dari judul tabel ("· 2026/2027"); cadangan: tanggal data.
  const asOf = wibDate(card.fetched_at ? new Date(card.fetched_at) : new Date())
  const tahun = /(\d{4})\/(\d{4})/.exec(table.title ?? '')
  const startYear = tahun
    ? Number(tahun[1])
    : asOf.getUTCMonth() >= 6
      ? asOf.getUTCFullYear()
      : asOf.getUTCFullYear() - 1
  const start = new Date(Date.UTC(startYear, 6, 1))
  const end = new Date(Date.UTC(startYear + 1, 5, 30))
  const yearDays = Math.round((end.getTime() - start.getTime()) / DAY) + 1
  const day = Math.min(yearDays, Math.max(1, Math.round((asOf.getTime() - start.getTime()) / DAY)))

  return {
    tahun: tahun ? `${tahun[1]}/${tahun[2]}` : null,
    asOf,
    day,
    yearDays,
    start,
    totalApbs,
    realisasi,
    disahkan:
      apbsMetric?.hint
        ?.split('·')
        .map((x) => x.trim())
        .find((x) => x.startsWith('disahkan')) ?? null,
    pending: pendingM ? { value: num(pendingM.value), hint: pendingM.hint ?? null } : null,
    lpj: lpjM ? { value: num(lpjM.value), late: lateFrom(lpjM.hint) } : null,
    units,
    lpjUnits,
    months,
    queue,
    queueLimit: aging?.limit_days ?? 14,
  }
}

/** Akhir tiap bulan dari bulan data sampai Juni, sebagai hari ke- dalam tahun anggaran. */
export function monthEnds(data: MeetingData): { label: string; day: number }[] {
  const out: { label: string; day: number }[] = []
  const fmt = new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' })
  for (let i = 0; i < 12; i++) {
    const endOfMonth = new Date(Date.UTC(data.start.getUTCFullYear(), 6 + i + 1, 0))
    const day = Math.round((endOfMonth.getTime() - data.start.getTime()) / DAY) + 1
    if (day >= data.day) out.push({ label: fmt.format(endOfMonth), day })
  }
  return out
}
