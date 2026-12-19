import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, MapPin, Plus, Search } from 'lucide-react'
import { Badge, Photo, Select, date, useApp } from './shared'
import { statuses, type Complaint } from './model'
import { displayData, places } from './i18n'

function Rows({ rows }: { rows: Complaint[] }) {
  const { t, lang, role } = useApp()
  return (
    <div className="panel rows">
      {rows.map((c) => (
        <Link
          className="row"
          key={c.id}
          to={'/' + (role === 'citizen' ? 'complaints' : role) + '/' + c.id}
        >
          <Photo id={c.photoId} small />
          <div className="case-title">
            <h3>{t(c.category)}</h3>
            <div className="address">
              <MapPin size={15} />
              <span>
                {role !== 'citizen' && c.name ? c.name + ' · ' : ''}
                {displayData(c.locality, lang, c.sample)}
              </span>
            </div>
            <div className="metadata">
              {c.id}
              <span>·</span>
              {date(c.createdAt, lang, false)}
            </div>
          </div>
          <Badge status={c.status} />
          <ChevronRight size={20} className="chevron" />
        </Link>
      ))}
      {!rows.length && <p className="p-6 text-center">{t('noResults')}</p>}
    </div>
  )
}
export function Home() {
  const { t, records } = useApp()
  return (
    <>
      <section className="hero">
        <img src="/bengaluru.svg" alt="" />
        <div className="hero-content">
          <div className="place">
            <MapPin size={16} />
            {t('place')}
          </div>
          <h1>{t('portal')}</h1>
          <p>{t('intro')}</p>
          <Link to="/report" className="primary white">
            <Plus size={21} />
            {t('report')}
          </Link>
        </div>
      </section>
      <div className="section-heading">
        <h2>{t('recent')}</h2>
        <Link className="text-btn" to="/complaints">
          {t('viewAll')}
          <ChevronRight size={17} />
        </Link>
      </div>
      <Rows rows={records.slice(0, 3)} />
    </>
  )
}
const groups = ['all', 'pending', 'escalated', 'resolved'] as const
type Group = (typeof groups)[number]
export function Inbox() {
  const { t, records, role, lang } = useApp()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [group, setGroup] = useState<Group>('all')
  const assigned = role === 'vendor' ? records.filter((c) => c.vendorId) : records
  function inGroup(c: Complaint, key: Group) {
    return (
      key === 'all' ||
      (key === 'pending' ? !['resolved', 'escalated'].includes(c.status) : key === c.status)
    )
  }
  const rows = assigned.filter(
    (c) =>
      inGroup(c, group) &&
      (!status || c.status === status) &&
      [
        c.id,
        c.name,
        c.locality,
        c.constituency,
        c.district,
        t(c.category),
        ...(lang === 'kn'
          ? [displayData(c.locality, lang, c.sample), places[c.district], places[c.constituency]]
          : []),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  )
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{t(role === 'office' ? 'officeTitle' : role === 'vendor' ? 'vendorTitle' : 'my')}</h1>
        {role === 'citizen' && (
          <Link to="/report" className="primary">
            <Plus size={20} />
            {t('report')}
          </Link>
        )}
      </div>
      {role === 'vendor' && <p className="mt-2">{t('vendorIntro')}</p>}
      {role === 'office' && (
        <div className="counts">
          {groups.map((k) => (
            <button
              className={'panel ' + k}
              aria-pressed={group === k && !status}
              key={k}
              onClick={() => {
                setStatus('')
                setGroup(k)
                setQuery('')
              }}
            >
              {t(k)}
              <strong>{records.filter((c) => inGroup(c, k)).length}</strong>
            </button>
          ))}
        </div>
      )}
      {role === 'vendor' && <h2 className="mt-6">{t('assigned')}</h2>}
      <div className="filters">
        <label className="search">
          <Search size={18} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search')}
            aria-label={t('search')}
          />
        </label>
        <Select
          aria-label={t('status')}
          value={status}
          onChange={(e) => {
            setGroup('all')
            setStatus(e.target.value)
          }}
        >
          <option value="">{t('allStatus')}</option>
          {statuses.map((k) => (
            <option value={k} key={k}>
              {t(k)}
            </option>
          ))}
        </Select>
      </div>
      <Rows rows={rows} />
    </>
  )
}
