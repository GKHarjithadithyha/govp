import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronDown,
  ChevronLeft,
  CircleAlert,
  CircleCheck,
  Clock3,
  FileSearch,
  Landmark,
  MailCheck,
  MessageSquareText,
  X,
  type LucideIcon,
} from 'lucide-react'
import { type Key, type Language } from './i18n'
import { type Complaint, type Details, type Status, type Role } from './model'
import { readPhoto } from './storage'

export type Draft = Details & {
  photo?: Blob
  vendorOption: string
  districtOption: string
  constituencyOption: string
}
export const blank: Draft = {
  category: 'food',
  name: '',
  vendorOption: '',
  districtOption: 'Bengaluru Urban',
  district: 'Bengaluru Urban',
  constituencyOption: 'Jayanagar',
  constituency: 'Jayanagar',
  locality: '',
  description: '',
}
export type Session = {
  records: Complaint[]
  lang: Language
  t: (key: Key) => string
  role: Role
  draft: Draft
  edit: (changes: Partial<Draft>) => void
  busy: boolean
  save: (caseData: Complaint, photo?: Blob) => Promise<boolean>
}
export const Context = createContext<Session>(null!)
export function useApp() {
  return useContext(Context)
}
export function date(time: number, lang: Language, clock = true) {
  return new Intl.DateTimeFormat(lang === 'kn' ? 'kn-IN' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(clock ? { hour: 'numeric', minute: '2-digit', hour12: true } : {}),
  }).format(time)
}
const icons: Record<Status, LucideIcon> = {
  awaiting: Clock3,
  acknowledged: MailCheck,
  responded: MessageSquareText,
  escalated: CircleAlert,
  referred: Landmark,
  review: FileSearch,
  resolved: CircleCheck,
}
export function Badge({ status }: { status: Status }) {
  const { t } = useApp(),
    Icon = icons[status]
  return (
    <span className={'badge ' + status}>
      <Icon size={16} />
      {t(status)}
    </span>
  )
}
export function Back({ to, label = 'back' }: { to: string; label?: Key }) {
  const { t } = useApp()
  return (
    <Link className="back inline-flex items-center gap-1" to={to}>
      <ChevronLeft size={18} />
      {t(label)}
    </Link>
  )
}
export function Select({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="select-wrap">
      <select {...props}>{children}</select>
      <ChevronDown size={17} />
    </div>
  )
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { t } = useApp()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2>{title}</h2>
          <button className="icon" aria-label={t('close')} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Photo({ id, blob, small = false }: { id?: string; blob?: Blob; small?: boolean }) {
  const [url, setUrl] = useState('')
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const { t } = useApp()
  useEffect(() => {
    let active = true,
      objectUrl = ''
    setUrl('')
    setError(false)
    const loading = blob ? Promise.resolve(blob) : readPhoto(id!)
    loading
      .then((file) => {
        if (active) {
          objectUrl = URL.createObjectURL(file)
          setUrl(objectUrl)
        }
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [id, blob])
  const image = url ? (
    <img src={url} alt={small ? '' : t('evidence')} onError={() => setError(true)} />
  ) : null
  if (small) return <div className="thumb">{image}</div>
  if (error) return <p role="alert">{t('photoUnavailable')}</p>
  return (
    <>
      <button
        className="photo"
        disabled={!url}
        type="button"
        aria-label={t('preview')}
        onClick={() => setOpen(true)}
      >
        {image}
      </button>
      {open && (
        <Modal title={t('evidence')} close={() => setOpen(false)}>
          <div className="full-photo">{image}</div>
        </Modal>
      )}
    </>
  )
}
