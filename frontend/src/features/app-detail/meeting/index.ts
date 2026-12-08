import type { ComponentType } from 'react'
import type { SummaryCard } from '../../../lib/types'
import SianggarMeeting from './SianggarMeeting'

/** Halaman "Ringkasan rapat pengawas" per slug aplikasi; tampil sebagai tab bawaan di halaman detail. */
export const MEETING_VIEWS: Record<string, ComponentType<{ card: SummaryCard; onOpen: (path: string) => void }>> = {
  sianggar: SianggarMeeting,
}
