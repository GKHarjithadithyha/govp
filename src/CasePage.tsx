import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  AlarmClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  History,
  Mail,
  MapPin,
  Send,
} from 'lucide-react'
import { allowed, directory, transition, type Action, type Complaint } from './model'
import { Back, Badge, date, Photo, useApp } from './shared'
import { displayData, places, type Key } from './i18n'

function Notification({ c }: { c: Complaint }) {
  const { t, lang } = useApp()
  const vendor = directory.find((v) => v.id === c.vendorId)
  return (
    <section className="panel box stack">
      <h2 className="with-icon">
        <Mail size={20} />
        {t('notice')}
      </h2>
      {vendor ? (
        <>
          <div>
            <h3>
              {t('recipient')} · {vendor.alias}
            </h3>
            <p className="hint">
              {t('notified')} · {date(c.events[1].time, lang)}
            </p>
          </div>
          <p className="message">
            {c.id} · {t(c.category)}. {t('message')}
          </p>
          <p className="hint">{t('privacy')}</p>
        </>
      ) : (
        <p>{t('unmatched')}</p>
      )}
    </section>
  )
}
function Timeline({ c }: { c: Complaint }) {
  const { t, lang } = useApp()
  return (
    <section className="panel box">
      <h2 className="with-icon">
        <History size={20} />
        {t('timeline')}
      </h2>
      <ol className="timeline">
        {c.events
          .slice()
          .reverse()
          .map((e) => (
            <li key={e.id}>
              <h3>{t(e.type)}</h3>
              {e.type === 'refer' && <p>{t(`${c.category}Authority`)}</p>}
              {e.note && <p className="whitespace-pre-wrap">{displayData(e.note, lang, c.sample)}</p>}
              <div className="meta">
                {t(e.actor)} · {date(e.time, lang)}
              </div>
            </li>
          ))}
      </ol>
    </section>
  )
}
function VendorActions({ c }: { c: Complaint }) {
  const { t, busy, save } = useApp()
  const [note, setNote] = useState('')
  const [invalid, setInvalid] = useState(false)
  if (!allowed(c, 'reply')) return null
  return (
    <fieldset className="stack" disabled={busy}>
      <section className="panel box stack">
        <h2>{t('vendorResponse')}</h2>
        {allowed(c, 'ack') && (
          <button className="outline-btn" onClick={() => save(transition(c, 'ack'))}>
            <Check size={18} />
            {t('ackButton')}
          </button>
        )}
        {!allowed(c, 'missed') && <p className="hint">{t('oversight')}</p>}
        <div className="field">
          <label htmlFor="response">{t('action')}</label>
          <textarea
            id="response"
            rows={4}
            value={note}
            aria-invalid={invalid}
            onChange={(e) => {
              setNote(e.target.value)
              setInvalid(false)
            }}
            placeholder={t('actionHint')}
          />
          {invalid && (
            <p className="invalid" role="alert">
              {t('required')}
            </p>
          )}
        </div>
        <button
          className="primary"
          onClick={() => {
            if (!note.trim()) return setInvalid(true)
            void save(transition(c, 'reply', note))
          }}
        >
          <Send size={17} />
          {t('send')}
        </button>
      </section>
      {allowed(c, 'missed') && (
        <section className="panel demo-control box stack">
          <h3 className="with-icon">
            <AlarmClock size={20} />
            {t('simulation')}
          </h3>
          <p className="hint">{t('deadline')}</p>
          <button className="outline-btn" onClick={() => save(transition(c, 'missed'))}>
            {t('simulate')}
          </button>
        </section>
      )}
    </fieldset>
  )
}
function OfficeActions({ c }: { c: Complaint }) {
  const { t, save, busy } = useApp()
  const [note, setNote] = useState('')
  const [reviewed, setReviewed] = useState(false)
  const [error, setError] = useState<Key>()
  if (!allowed(c, 'remark')) return null
  async function update(action: Action) {
    if (!note.trim()) return setError('required')
    if (action === 'resolve' && !reviewed) return setError('checkRequired')
    if (await save(transition(c, action, note))) {
      setNote('')
      setError(undefined)
      setReviewed(false)
    }
  }
  return (
    <fieldset className="panel box stack" disabled={busy}>
      <h2 className="with-icon">
        <ClipboardCheck size={21} />
        {t('officeActions')}
      </h2>
      <div className="field">
        <label htmlFor="remark">{t('note')}</label>
        <textarea
          id="remark"
          rows={4}
          value={note}
          aria-invalid={error === 'required'}
          placeholder={t('noteHint')}
          onChange={(e) => {
            setNote(e.target.value)
            setError(undefined)
          }}
        />
        {error === 'required' && (
          <p className="invalid" role="alert">
            {t(error)}
          </p>
        )}
      </div>
      <div className="flex gap-2 flex-wrap">
        <button className="outline-btn grow" onClick={() => update('remark')}>
          {t('add')}
        </button>
        {allowed(c, 'escalate') && (
          <button className="outline-btn red grow" onClick={() => update('escalate')}>
            {t('raise')}
          </button>
        )}
      </div>
      {allowed(c, 'refer') && (
        <>
          <p className="hint">
            {t('authority')} · <b>{t(`${c.category}Authority`)}</b>
          </p>
          <button className="outline-btn" onClick={() => update('refer')}>
            {t('referral')}
          </button>
        </>
      )}
      {allowed(c, 'resolve') && (
        <>
          <label className="check">
            <input
              type="checkbox"
              checked={reviewed}
              onChange={(e) => {
                setReviewed(e.target.checked)
                setError(undefined)
              }}
            />
            {t('checked')}
          </label>
          {error === 'checkRequired' && (
            <p className="invalid" role="alert">
              {t(error)}
            </p>
          )}
          <button className="primary" onClick={() => update('resolve')}>
            {t('confirm')}
          </button>
        </>
      )}
    </fieldset>
  )
}
export function CasePage() {
  const { id } = useParams()
  const { role, t, records, lang } = useApp()
  const location = useLocation()
  const c = records.find((r) => r.id === id)
  const back = role === 'citizen' ? '/complaints' : '/' + role
  if (!c || (!c.vendorId && role === 'vendor'))
    return (
      <>
        <Back to={back} />
        <h1>{t('missing')}</h1>
      </>
    )
  const place = (s: string, i: number) =>
    i === 0 ? displayData(s, lang, c.sample) : (lang === 'kn' && places[s]) || s
  return (
    <>
      <div className="between flex-wrap">
        <Back
          to={back}
          label={role === 'citizen' ? 'my' : role === 'office' ? 'officeTitle' : 'assigned'}
        />
        {role !== 'citizen' && (
          <Link className="text-btn" to={'/complaints/' + id}>
            {t('viewCitizen')}
          </Link>
        )}
      </div>
      {location.state?.submitted && role === 'citizen' && (
        <div role="status" className="success">
          <CheckCircle2 size={21} />
          {t('success')}
        </div>
      )}
      <div className="between flex-wrap gap-2 mb-5">
        <h1>{c.id}</h1>
        <Badge status={c.status} />
      </div>
      <div className="detail-grid">
        <div className="stack">
          <section className="panel box stack">
            <div>
              <h2>{t(c.category)}</h2>
              <p className="hint mt-1">{date(c.createdAt, lang)}</p>
            </div>
            <Photo id={c.photoId} />
            <div>
              <h3>{c.name || t('unknown')}</h3>
              <p className="address">
                <MapPin size={16} />
                {[c.locality, c.constituency, c.district]
                  .filter(
                    (s, i, a) => a.indexOf(s) === i && (i !== 1 || !c.locality.endsWith(', ' + s)),
                  )
                  .map(place)
                  .join(', ')}
              </p>
              {c.gps && (
                <p className="hint">
                  {t('coords')} · {c.gps}
                </p>
              )}
            </div>
            <p className="whitespace-pre-wrap">{displayData(c.description, lang, c.sample)}</p>
            {c.dueAt && allowed(c, 'missed') && (
              <p className="hint">
                <b>{t('due')}</b> · {date(c.dueAt, lang)}
              </p>
            )}
            <p className="hint rule">{t('unverified')}</p>
          </section>
          {c.response && (
            <section className="panel box stack">
              <h2>{t('vendorResponse')}</h2>
              <p className="whitespace-pre-wrap">{displayData(c.response, lang, c.sample)}</p>
              <p className="meta">
                {date(c.events.find((e) => e.type === 'reply' || e.type === 'late')!.time, lang)}
              </p>
            </section>
          )}
          {role !== 'citizen' && (
            <div className="desktop-notice">
              <Notification c={c} />
            </div>
          )}
        </div>
        <div className="stack">
          {role === 'vendor' && <VendorActions key={id} c={c} />}
          {role === 'office' && <OfficeActions key={id} c={c} />}
          {role === 'citizen' && <Notification c={c} />}
          <Timeline c={c} />
          {role !== 'citizen' && (
            <div className="mobile-notice">
              <Notification c={c} />
            </div>
          )}
        </div>
      </div>
    </>
  )
}
