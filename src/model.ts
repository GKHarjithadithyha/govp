import { messages } from './i18n'
export const categories = ['food', 'roads', 'waste', 'water', 'other'] as const
export type Category = (typeof categories)[number]
export const statuses = [
  'awaiting',
  'acknowledged',
  'responded',
  'review',
  'escalated',
  'referred',
  'resolved',
] as const
export type Status = (typeof statuses)[number]
export type Role = 'citizen' | 'vendor' | 'office'
export type Action = 'ack' | 'reply' | 'missed' | 'escalate' | 'remark' | 'refer' | 'resolve'
export type EventType = Action | 'submitted' | 'notified' | 'unmatched' | 'late'
export type Entry = { id: string; actor: Role | 'system'; type: EventType; time: number; note: string }
export const directory = [
  {
    id: 'v1',
    name: 'Nila Courtyard Café',
    area: '4th Block, Jayanagar',
    alias: 'Nila • 01',
    category: 'food',
  },
  {
    id: 'v2',
    name: 'Siri Tiffin Corner',
    area: '9th Block, Jayanagar',
    alias: 'Siri • 02',
    category: 'food',
  },
  {
    id: 'v3',
    name: 'Navapatha Road Works',
    area: '3rd Block, Jayanagar',
    alias: 'Navapatha • 03',
    category: 'roads',
  },
  {
    id: 'v4',
    name: 'Hasiru Lane Services',
    area: '5th Block, Jayanagar',
    alias: 'Hasiru • 04',
    category: 'waste',
  },
  {
    id: 'v5',
    name: 'Jala Mitra Maintenance',
    area: '7th Block, Jayanagar',
    alias: 'Jala • 05',
    category: 'water',
  },
  {
    id: 'v6',
    name: 'Deepa Lighting Works',
    area: '2nd Block, Jayanagar',
    alias: 'Deepa • 06',
    category: 'other',
  },
]
export type Details = {
  category: Category
  name: string
  district: string
  constituency: string
  locality: string
  description: string
  gps?: string
}
export type Complaint = Details & {
  id: string
  vendorId: string | null
  photoId: string
  status: Status
  createdAt: number
  dueAt: number | null
  updatedAt: number
  response: string
  officeRemarks: string[]
  referral: string
  events: Entry[]
  sample?: boolean
}
const hour = 3600000
const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => n.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
function event(actor: Entry['actor'], type: EventType, time: number, note = ''): Entry {
  return { id: uid(), actor, type, time, note }
}
export function matchVendor(category: Category, name: string) {
  return directory.find(
    (v) => v.category === category && v.name.toLowerCase() === name.trim().toLowerCase(),
  )
}
export function register(data: Details, time = Date.now(), id = 'JS-' + uid()): Complaint {
  const vendor = matchVendor(data.category, data.name)
  return {
    ...data,
    id,
    photoId: id,
    vendorId: vendor?.id ?? null,
    status: vendor ? 'awaiting' : 'review',
    createdAt: time,
    updatedAt: time,
    dueAt: vendor ? time + 48 * hour : null,
    response: '',
    referral: '',
    officeRemarks: [],
    events: [
      event('citizen', 'submitted', time),
      event('system', vendor ? 'notified' : 'unmatched', time),
    ],
  }
}
export function allowed(c: Complaint, a: Action) {
  const pending = c.status === 'awaiting' || c.status === 'acknowledged'
  const oversight = c.status === 'escalated' || c.status === 'referred'
  switch (a) {
    case 'ack':
      return c.status === 'awaiting'
    case 'missed':
      return pending
    case 'reply':
      return !!c.vendorId && !c.response && (pending || oversight)
    case 'remark':
      return c.status !== 'resolved'
    case 'escalate':
      return pending || c.status === 'responded' || c.status === 'review'
    case 'refer':
      return c.status === 'escalated' || c.status === 'review'
    case 'resolve':
      return oversight || c.status === 'review' || c.status === 'responded'
  }
}
const nextStatus: Record<Exclude<Action, 'remark'>, Status> = {
  ack: 'acknowledged',
  missed: 'escalated',
  reply: 'responded',
  escalate: 'escalated',
  refer: 'referred',
  resolve: 'resolved',
}
export function transition(c: Complaint, a: Action, text = '', time = Date.now()): Complaint {
  const note = text.trim()
  if (!allowed(c, a) || (!note && a !== 'ack' && a !== 'missed')) throw new Error('Invalid transition')
  const late = a === 'reply' && (c.status === 'escalated' || c.status === 'referred')
  const actor = a === 'missed' ? 'system' : a === 'reply' || a === 'ack' ? 'vendor' : 'office'
  return {
    ...c,
    status: late || a === 'remark' ? c.status : nextStatus[a],
    updatedAt: time,
    response: a === 'reply' ? note : c.response,
    referral: a === 'refer' ? c.category + 'Authority' : c.referral,
    officeRemarks: actor === 'office' ? [...c.officeRemarks, note] : c.officeRemarks,
    events: [...c.events, event(actor, late ? 'late' : a, time, note)],
  }
}
export function seed() {
  const now = Date.now()
  function sample(index: number, v: number, age: number, description: string, unknown = false) {
    const vendor = directory[v]
    return register(
      {
        category: vendor.category as Category,
        name: unknown ? '' : vendor.name,
        district: 'Bengaluru Urban',
        constituency: 'Jayanagar',
        locality: vendor.area,
        description,
      },
      now - age * hour,
      'JS-' + new Date(now).getFullYear() + '-00' + (45 - index),
    )
  }
  const data = messages.en
  const food = sample(0, 0, 2, data.sampleFood)
  const roads = transition(sample(1, 2, 74, data.sampleRoads), 'missed', '', now - 26 * hour)
  const waste = transition(
    transition(sample(2, 3, 112, data.sampleWaste), 'reply', data.sampleCleanup, now - 92 * hour),
    'resolve',
    data.sampleCheck,
    now - 72 * hour,
  )
  const water = transition(
    sample(3, 4, 130, data.sampleWater),
    'reply',
    data.sampleRepair,
    now - 110 * hour,
  )
  const other = sample(4, 5, 157, data.sampleOther, true)
  return [food, roads, waste, water, other].map((c) => ({ ...c, sample: true }))
}
