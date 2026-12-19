import { useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Globe, Headset } from 'lucide-react'
import { Modal, useApp } from './shared'
import './sign-in.css'

const demoCode = '123456'

export function SignIn({ toggle, onSuccess }: { toggle: () => void; onSuccess: () => void }) {
  const { lang, t } = useApp()
  const [mobile, setMobile] = useState('')
  const [code, setCode] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [help, setHelp] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  function switchStep(verify: boolean) {
    setVerifying(verify)
    setCode('')
    setInvalid(false)
    input.current?.focus()
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (verifying ? code !== demoCode : !/^[6-9]\d{9}$/.test(mobile)) {
      setInvalid(true)
      input.current?.focus()
      return
    }
    if (verifying) onSuccess()
    else switchStep(true)
  }

  return (
    <main className="sign-in" tabIndex={-1}>
      <div className="sign-in-layout">
        <div className="sign-in-art">
          <button className="sign-in-language" onClick={toggle} lang={lang === 'en' ? 'kn' : 'en'}>
            <Globe />
            {lang === 'en' ? 'ಕನ್ನಡ' : 'English'}
          </button>
        </div>
        <form className="sign-in-form" onSubmit={submit} autoComplete="off" noValidate>
          <p className="sign-in-brand">{t('government')}</p>
          <h1>{t(verifying ? 'verifyOtp' : 'signIn')}</h1>
          <p id="sign-in-prompt" aria-live="polite">
            {verifying ? (
              <>
                {t('demoOtp')} <strong>{demoCode}</strong>
              </>
            ) : (
              t('signInPrompt')
            )}
          </p>
          <div className="sign-in-label">
            <label htmlFor="sign-in-input">{t(verifying ? 'otp' : 'mobileNumber')}</label>
            {verifying && (
              <button type="button" onClick={() => switchStep(false)}>
                {t('changeMobile')}
              </button>
            )}
          </div>
          <div className="sign-in-field">
            {!verifying && <span>+91</span>}
            <input
              ref={input}
              id="sign-in-input"
              type={verifying ? 'text' : 'tel'}
              inputMode="numeric"
              required
              aria-invalid={invalid}
              aria-describedby={invalid ? 'sign-in-error' : 'sign-in-prompt'}
              placeholder={t(verifying ? 'otpPlaceholder' : 'mobilePlaceholder')}
              value={verifying ? code : mobile}
              onChange={(event) => {
                const digits = event.target.value
                  .replace(/[೦-೯]/g, (digit) => String(digit.charCodeAt(0) - '೦'.charCodeAt(0)))
                  .replace(/\D/g, '')
                if (verifying) setCode(digits.slice(0, 6))
                else setMobile(digits.replace(/^91(?=\d{10}$)/, '').slice(0, 10))
                setInvalid(false)
              }}
            />
          </div>
          {invalid && (
            <p id="sign-in-error" role="alert">
              {t(verifying ? 'invalidOtp' : 'invalidMobile')}
            </p>
          )}
          <button type="submit" className="sign-in-submit">
            {t(verifying ? 'verifyOtp' : 'sendOtp')}
            <ArrowRight />
          </button>
          <button type="button" className="sign-in-help" onClick={() => setHelp(true)}>
            <Headset />
            {t('needHelp')}
          </button>
          <p className="sign-in-disclaimer">{t('demoSignIn')}</p>
        </form>
      </div>
      {help && (
        <Modal title={t('needHelp')} close={() => setHelp(false)}>
          <p>{t('signInHelp')}</p>
        </Modal>
      )}
    </main>
  )
}
