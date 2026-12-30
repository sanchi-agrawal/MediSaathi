import { useEffect, useState } from 'react'
import { Activity, RefreshCw } from 'lucide-react'
import { useLanguage } from '../lib/language'

/** How long the page keeps retrying by itself before asking the visitor to check again. */
export const WAKE_RETRY_SECONDS = 90

/**
 * Shown while the account check waits for the API. The free Render server sleeps
 * when idle, so the first request after a quiet period can take 30-60 seconds.
 */
export function ServerWaking({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const { t } = useLanguage()
  const [started, setStarted] = useState(() => Date.now())
  const [now, setNow] = useState(() => Date.now())
  const seconds = Math.max(0, Math.floor((now - started) / 1000))
  const gaveUp = failed && seconds >= WAKE_RETRY_SECONDS

  useEffect(() => {
    if (gaveUp) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [gaveUp])

  useEffect(() => {
    if (!failed || gaveUp) return
    const timer = setInterval(onRetry, 4000)
    return () => clearInterval(timer)
  }, [failed, gaveUp, onRetry])

  function checkAgain() { setStarted(Date.now()); setNow(Date.now()); onRetry() }

  return <main className="server-waking" id="main-content">
    <section className="panel server-waking-panel" role={gaveUp ? 'alert' : 'status'} aria-live="polite">
      <span className={`server-waking-mark${gaveUp ? ' stopped' : ''}`} aria-hidden="true"><Activity size={30} strokeWidth={2.4} /></span>
      <span className="eyebrow">{t(gaveUp ? 'SERVER NOT ANSWERING' : 'STARTING UP')}</span>
      <h1>{t(gaveUp ? 'The server is not answering' : 'Waking up MediSaathi')}</h1>
      <p>{t(gaveUp ? 'Check your internet connection, then try again.' : 'The free demo server sleeps when nobody is using it. The first visit can take up to a minute. This page continues by itself.')}</p>
      {!gaveUp && <p className="server-waking-time">{t('{0} s', [seconds])}{failed && <span> · {t('Still waking up. Trying again automatically…')}</span>}</p>}
      {gaveUp && <button className="button secondary" onClick={checkAgain}><RefreshCw size={16} />{t('Check again')}</button>}
    </section>
  </main>
}
