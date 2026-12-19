import { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import {
  ChevronDown,
  ClipboardList,
  House,
  Landmark,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Store,
  UserRound,
} from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource-variable/noto-sans-kannada'
import './style.css'
import { messages, type Key, type Language } from './i18n'
import { readCases, resetCases, saveCase } from './storage'
import { type Complaint, type Role } from './model'
import { blank, Context, Modal, useApp } from './shared'
import { Home, Inbox } from './Inbox'
import { Categories, Report } from './Report'
import { CasePage } from './CasePage'
import { SignIn } from './SignIn'

const paths = { citizen: '/', vendor: '/vendor', office: '/office' }
function Header({ toggle }: { toggle: () => void }) {
  const { lang, t, role } = useApp()
  const navigate = useNavigate()
  const RoleIcon = { citizen: UserRound, vendor: Store, office: Landmark }[role]
  return (
    <header>
      <div className="shell top">
        <Link to={paths[role]} className="brand">
          <img src="/mark.svg" alt="" />
          <div>
            Jana Samparka<span lang="kn">ಜನಸಂಪರ್ಕ</span>
          </div>
        </Link>
        {role === 'citizen' && (
          <nav aria-label={t('nav')}>
            <NavLink to="/" end>
              <House />
              {t('home')}
            </NavLink>
            <NavLink to="/complaints">
              <ClipboardList />
              {t('my')}
            </NavLink>
          </nav>
        )}
        <div className="tools">
          <div className="language" role="group" aria-label={t('lang')}>
            <button
              lang="en"
              aria-label="English"
              aria-pressed={lang === 'en'}
              onClick={() => {
                if (lang !== 'en') toggle()
              }}
            >
              <span className="long">English</span>
              <span className="short">EN</span>
            </button>
            <button
              lang="kn"
              aria-pressed={lang === 'kn'}
              onClick={() => {
                if (lang !== 'kn') toggle()
              }}
            >
              ಕನ್ನಡ
            </button>
          </div>
          <label className="role">
            <RoleIcon size={20} />
            <span>
              <small>{t('role')}</small>
              {t(role)}
            </span>
            <ChevronDown size={16} />
            <select
              aria-label={t('role')}
              value={role}
              onChange={(e) => navigate(paths[e.target.value as Role])}
            >
              <option value="citizen">{t('citizen')}</option>
              <option value="vendor">{t('vendor')}</option>
              <option value="office">{t('office')}</option>
            </select>
          </label>
        </div>
      </div>
    </header>
  )
}
function preference() {
  try {
    return localStorage.getItem('js:lang') === 'kn' ? 'kn' : 'en'
  } catch {
    return 'en'
  }
}
function App() {
  const [lang, setLang] = useState<Language>(preference)
  const [signedIn, setSignedIn] = useState(() => {
    try {
      return sessionStorage.getItem('js:demo') === 'active'
    } catch {
      return false
    }
  })
  const [records, setRecords] = useState<Complaint[]>([])
  const [draft, setDraft] = useState(blank)
  const [reset, setReset] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [flash, setFlash] = useState<Key>()
  const lock = useRef(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const role = pathname.startsWith('/office')
    ? 'office'
    : pathname.startsWith('/vendor')
      ? 'vendor'
      : 'citizen'
  const t = (key: Key) => messages[lang][key]
  const toggleLanguage = () => setLang(lang === 'en' ? 'kn' : 'en')
  function changeSession(active: boolean) {
    try {
      if (active) sessionStorage.setItem('js:demo', 'active')
      else sessionStorage.removeItem('js:demo')
    } catch {
      /* Continue in memory if storage is unavailable. */
    }
    setSignedIn(active)
    if (!active) {
      setDraft(blank)
      setRecords([])
      setFlash(undefined)
      navigate('/', { replace: true })
    }
  }
  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('js:lang', lang)
      localStorage.setItem('js:role', role)
    } catch {
      /* In-memory preferences still work. */
    }
  }, [lang, role])
  useEffect(() => {
    setFlash((previous) => (previous === 'saved' ? undefined : previous))
    window.scrollTo(0, 0)
    document.querySelector('main')?.focus({ preventScroll: true })
  }, [pathname, signedIn])
  useEffect(() => {
    if (!signedIn) return
    const load = () =>
      readCases()
        .then(setRecords)
        .catch(() => setError(true))
    void load()
    const refresh = (e: StorageEvent) => {
      if (e.key === 'js:complaints') void load()
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [signedIn])
  useEffect(() => {
    if (flash) {
      const timer = setTimeout(() => setFlash(undefined), 4200)
      return () => clearTimeout(timer)
    }
  }, [flash])
  async function persist(record?: Complaint, photo?: Blob) {
    if (lock.current) return false
    lock.current = true
    setBusy(true)
    setFlash(undefined)
    try {
      setRecords(await (record ? saveCase(record, photo) : resetCases()))
      if (!record || photo) setDraft(blank)
      if (!record) {
        setReset(false)
        navigate('/')
        setFlash('resetDone')
      } else if (!photo) setFlash('saved')
      return true
    } catch {
      setReset(false)
      setFlash('saveError')
      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  if (signedIn && !records.length)
    return (
      <main className="shell py-12">
        <h2>{t(error ? 'loadError' : 'loading')}</h2>
        {error && (
          <button className="primary mt-5" onClick={() => location.reload()}>
            {t('retry')}
          </button>
        )}
      </main>
    )
  return (
    <Context.Provider
      value={{
        lang,
        t,
        records,
        role,
        draft,
        edit: (changes) => setDraft((d) => ({ ...d, ...changes })),
        busy,
        save: persist,
      }}
    >
      {!signedIn ? (
        <SignIn toggle={toggleLanguage} onSuccess={() => changeSession(true)} />
      ) : (
        <>
          <Header toggle={toggleLanguage} />
          <div className={'shell body ' + role}>
            <main tabIndex={-1}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/report" element={<Categories />} />
                <Route path="/report/details" element={<Report />} />
                <Route path="/complaints" element={<Inbox />} />
                <Route path="/complaints/:id" element={<CasePage />} />
                {['vendor', 'office'].map((path) => (
                  <Route key={path} path={'/' + path}>
                    <Route index element={<Inbox key={path} />} />
                    <Route path=":id" element={<CasePage />} />
                  </Route>
                ))}
                <Route path="*" element={<Navigate replace to="/" />} />
              </Routes>
            </main>
            <footer>
              <div>
                <ShieldCheck size={20} />
                <span>
                  <b>{t('demo')}</b> · {t('privacy')}
                </span>
              </div>
              <button className="text-btn" disabled={busy} onClick={() => setReset(true)}>
                <RotateCcw size={15} />
                {t('reset')}
              </button>
              <button className="text-btn" disabled={busy} onClick={() => changeSession(false)}>
                <LogOut size={15} />
                {t('signOut')}
              </button>
            </footer>
          </div>
          {reset && (
            <Modal title={t('resetTitle')} close={() => setReset(false)}>
              <p>{t('resetText')}</p>
              <div className="flex gap-3 mt-5 flex-wrap justify-end">
                <button className="outline-btn" onClick={() => setReset(false)}>
                  {t('cancel')}
                </button>
                <button className="primary danger" onClick={() => persist()} disabled={busy}>
                  {t('reset')}
                </button>
              </div>
            </Modal>
          )}
          {flash && (
            <div role="status" className={'toast ' + (flash === 'saveError' ? 'danger' : '')}>
              {t(flash)}
            </div>
          )}
        </>
      )}
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
