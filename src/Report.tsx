import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Camera,
  ChevronRight,
  Construction,
  Droplets,
  ImagePlus,
  LocateFixed,
  MapPin,
  MessageSquareMore,
  Trash2,
  Utensils,
} from 'lucide-react'
import { Back, Photo, Select, useApp } from './shared'
import { directory, matchVendor, register, type Category } from './model'
import { compress } from './storage'
import { places, type Key } from './i18n'

const icons = {
  food: Utensils,
  waste: Trash2,
  roads: Construction,
  water: Droplets,
  other: MessageSquareMore,
}
const districts: Record<string, string[]> = {
  'Bengaluru Urban': ['Jayanagar', 'Basavanagudi', 'BTM Layout'],
  Mysuru: ['Chamaraja', 'Krishnaraja'],
  Dharwad: ['Hubballi Central'],
}
export function Categories() {
  const { t, draft, edit } = useApp()
  const navigate = useNavigate()
  return (
    <div className="narrow">
      <div className="between">
        <Back to="/" label="home" />
        <span className="meta">{t('step1')}</span>
      </div>
      <h1>{t('choose')}</h1>
      <div className="panel categories">
        {(Object.keys(icons) as Category[]).map((k) => {
          const Icon = icons[k]
          return (
            <button
              key={k}
              onClick={() => {
                if (draft.category !== k) edit({ category: k, vendorOption: '', name: '' })
                navigate('/report/details')
              }}
            >
              <span className="tile">
                <Icon />
              </span>
              <span>
                <strong>{t(k)}</strong>
                <small>{t(`${k}Help`)}</small>
              </span>
              <ChevronRight className="chevron" size={20} />
            </button>
          )
        })}
      </div>
    </div>
  )
}
function Invalid({ show, message = 'required' }: { show: boolean; message?: Key }) {
  const { t } = useApp()
  return show ? <p className="invalid">{t(message)}</p> : null
}
function Evidence({
  invalid,
  working,
  setWorking,
}: {
  invalid: boolean
  working: boolean
  setWorking: (v: boolean) => void
}) {
  const { t, draft, edit } = useApp()
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const [warning, setWarning] = useState<Key>()
  useEffect(() => {
    const input = camera.current
    const cancelled = () => setWarning('fallback')
    input?.addEventListener('cancel', cancelled)
    return () => input?.removeEventListener('cancel', cancelled)
  }, [])
  async function fileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) {
      setWarning('fallback')
      return
    }
    setWorking(true)
    setWarning(undefined)
    try {
      edit({ photo: await compress(file) })
    } catch {
      setWarning('photoError')
    } finally {
      setWorking(false)
    }
  }
  function choose(input: HTMLInputElement | null) {
    try {
      input?.click()
    } catch {
      setWarning('fallback')
    }
  }
  return (
    <section className="panel box stack">
      <h2 className="with-icon">
        <Camera size={21} />
        {t('evidence')}
      </h2>
      <p className="hint">{t('safe')}</p>
      <input
        ref={camera}
        hidden
        type="file"
        accept="image/*"
        capture="environment"
        aria-label={t('take')}
        onChange={fileChange}
      />
      <input
        ref={gallery}
        hidden
        type="file"
        accept="image/*"
        aria-label={t('upload')}
        onChange={fileChange}
      />
      {draft.photo && <Photo blob={draft.photo} />}
      <div className="photo-actions">
        <button
          type="button"
          disabled={working}
          onClick={() => choose(camera.current)}
          className="primary"
          aria-invalid={invalid}
        >
          <Camera size={19} />
          {t(draft.photo ? 'retake' : 'take')}
        </button>
        <button
          type="button"
          className="outline-btn"
          disabled={working}
          onClick={() => choose(gallery.current)}
        >
          <ImagePlus size={20} />
          {t(draft.photo ? 'replace' : 'upload')}
        </button>
        {draft.photo && (
          <button
            className="text-btn red"
            type="button"
            disabled={working}
            onClick={() => {
              edit({ photo: undefined })
              setWarning(undefined)
            }}
          >
            <Trash2 size={17} />
            {t('remove')}
          </button>
        )}
      </div>
      {working && <p role="status">{t('processing')}</p>}
      {warning && (
        <p className="invalid" role="alert">
          {t(warning)}
        </p>
      )}
      <Invalid show={invalid} message="needPhoto" />
      {!draft.photo && warning !== 'fallback' && <p className="hint">{t('fallback')}</p>}
    </section>
  )
}
function LocationButton() {
  const { draft, edit, t } = useApp()
  const [status, setStatus] = useState<'loading' | 'gpsFail'>()
  const mounted = useRef(true)
  useEffect(
    () => () => {
      mounted.current = false
    },
    [],
  )
  function locate() {
    setStatus('loading')
    const fail = () => {
      if (mounted.current) setStatus('gpsFail')
    }
    if (!navigator.geolocation) return fail()
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!mounted.current) return
        edit({ gps: coords.latitude.toFixed(5) + ', ' + coords.longitude.toFixed(5) })
        setStatus(undefined)
      },
      fail,
      { timeout: 8000 },
    )
  }
  return (
    <div>
      {draft.gps ? (
        <div className="between flex-wrap">
          <span>
            {t('coords')} · {draft.gps}
          </span>
          <button className="text-btn red" type="button" onClick={() => edit({ gps: undefined })}>
            {t('remove')}
          </button>
        </div>
      ) : (
        <button className="text-btn" type="button" onClick={locate} disabled={status === 'loading'}>
          <LocateFixed size={18} />
          {t(status === 'loading' ? 'loading' : 'gps')}
        </button>
      )}
      {status === 'gpsFail' && (
        <p role="status" className="hint">
          {t(status)}
        </p>
      )}
    </div>
  )
}
export function Report() {
  const { draft: d, edit, lang, t, busy, save } = useApp()
  const [checked, setChecked] = useState(false)
  const [working, setWorking] = useState(false)
  const navigate = useNavigate()
  const form = useRef<HTMLFormElement>(null)
  const food = d.category === 'food'
  const matched = matchVendor(d.category, d.name)
  const length = d.description.trim().length
  const errors = {
    photo: !d.photo,
    name: !d.name.trim() && (food || d.vendorOption === 'manual'),
    district: !d.district.trim(),
    constituency: !d.constituency.trim(),
    locality: !d.locality.trim(),
    description: length < 10 || length > 500,
  }
  const invalid = Object.values(errors).some(Boolean)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy || working) return
    setChecked(true)
    if (invalid || !d.photo) {
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      )
      return
    }
    const record = register({
      category: d.category,
      name: d.name.trim(),
      locality: d.locality.trim(),
      district: d.district.trim(),
      constituency: d.constituency.trim(),
      description: d.description.trim(),
      gps: d.gps,
    })
    if (await save(record, d.photo))
      navigate('/complaints/' + record.id, { replace: true, state: { submitted: true } })
  }
  function area(field: 'district' | 'constituency', options: string[]) {
    const option = field === 'district' ? d.districtOption : d.constituencyOption
    return (
      <div className="field">
        <label htmlFor={field}>{t(field)}</label>
        <Select
          id={field}
          value={option}
          aria-invalid={checked && errors[field] && option !== 'manual'}
          onChange={(e) => {
            const value = e.target.value
            if (field === 'district') {
              const first = districts[value]?.[0]
              edit({
                districtOption: value,
                district: value === 'manual' ? '' : value,
                constituencyOption: first ?? 'manual',
                constituency: first ?? '',
              })
            } else edit({ constituencyOption: value, constituency: value === 'manual' ? '' : value })
          }}
        >
          {options.map((v) => (
            <option key={v} value={v}>
              {lang === 'kn' ? places[v] : v}
            </option>
          ))}
          <option value="manual">{t('manual')}</option>
        </Select>
        {option === 'manual' && (
          <input
            aria-label={t(field)}
            aria-invalid={checked && errors[field]}
            placeholder={t(field)}
            value={d[field]}
            onChange={(e) => edit({ [field]: e.target.value })}
          />
        )}
        <Invalid show={checked && errors[field]} />
      </div>
    )
  }
  return (
    <div className="narrow">
      <div className="between">
        <Back to="/report" label="category" />
        <span className="meta">{t('step2')}</span>
      </div>
      <h1>{t(d.category)}</h1>
      <form noValidate onSubmit={submit} ref={form}>
        <fieldset disabled={busy} className="stack mt-5">
          <Evidence invalid={checked && errors.photo} working={working} setWorking={setWorking} />
          <section className="panel box stack">
            <h2>{t('details')}</h2>
            <div className="field">
              <label htmlFor="vendor">{t(food ? 'establishment' : 'party')}</label>
              <Select
                id="vendor"
                value={d.vendorOption}
                aria-invalid={checked && errors.name && d.vendorOption !== 'manual'}
                onChange={(e) => {
                  const id = e.target.value
                  const vendor = directory.find((v) => v.id === id)
                  const previous = directory.find((v) => v.id === d.vendorOption)
                  const autoArea =
                    vendor &&
                    d.constituency === 'Jayanagar' &&
                    d.district === 'Bengaluru Urban' &&
                    (!d.locality || d.locality === previous?.area)
                  edit({
                    vendorOption: id,
                    name: vendor?.name ?? '',
                    ...(autoArea ? { locality: vendor.area } : {}),
                  })
                }}
              >
                <option value="">{t(food ? 'select' : 'unknown')}</option>
                {directory
                  .filter((v) => v.category === d.category)
                  .map((v) => (
                    <option value={v.id} key={v.id}>
                      {v.name}
                    </option>
                  ))}
                <option value="manual">{t('manual')}</option>
              </Select>
              {d.vendorOption === 'manual' && (
                <input
                  value={d.name}
                  aria-label={t('enterName')}
                  aria-invalid={checked && errors.name}
                  placeholder={t('enterName')}
                  onChange={(e) => edit({ name: e.target.value })}
                />
              )}
              <Invalid show={checked && errors.name} />
              <p className={'hint ' + (matched ? 'green' : '')}>{t(matched ? 'matched' : 'direct')}</p>
            </div>
            <div className="field">
              <div className="between">
                <label htmlFor="description">{t('description')}</label>
                <span className="meta">{length} / 500</span>
              </div>
              <textarea
                id="description"
                rows={4}
                placeholder={t('describe')}
                value={d.description}
                aria-invalid={checked && errors.description}
                onChange={(e) => edit({ description: e.target.value })}
              />
              <p className={checked && errors.description ? 'invalid' : 'hint'}>{t('descError')}</p>
            </div>
          </section>
          <section className="panel box stack">
            <h2 className="with-icon">
              <MapPin size={20} />
              {t('location')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {area('district', Object.keys(districts))}
              {area('constituency', districts[d.districtOption] ?? [])}
            </div>
            <div className="field">
              <label htmlFor="locality">{t('locality')}</label>
              <input
                id="locality"
                placeholder={t('areaHint')}
                value={d.locality}
                aria-invalid={checked && errors.locality}
                onChange={(e) => edit({ locality: e.target.value })}
              />
              <Invalid show={checked && errors.locality} />
            </div>
            <LocationButton />
          </section>
          {checked && invalid && (
            <p role="alert" className="invalid">
              {t('errors')}
            </p>
          )}
          <button className="primary" type="submit" disabled={working || busy}>
            {t(busy ? 'saving' : 'submit')}
          </button>
        </fieldset>
      </form>
    </div>
  )
}
