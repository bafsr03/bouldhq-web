'use client'

import { useEffect, useRef, useState } from 'react'
import type { LeadPayload, LeadSource } from '@/lib/leads'
import type { Field } from '@/lib/formFields'
import { trackBookingClick, trackLeadSubmit } from '@/lib/track'
import { BOOKING_URL } from '@/lib/site'
import { readUtm } from '@/lib/utm'

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  reset: (id: string) => void
  remove: (id: string) => void
}

declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

/** Loads the Turnstile script once per page, however many forms ask for it. */
let turnstileLoading: Promise<Turnstile | undefined> | null = null
function loadTurnstile(): Promise<Turnstile | undefined> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  turnstileLoading ??= new Promise((resolve) => {
    const s = document.createElement('script')
    s.src = TURNSTILE_SRC
    s.async = true
    s.onload = () => resolve(window.turnstile)
    s.onerror = () => {
      turnstileLoading = null
      resolve(undefined)
    }
    document.head.appendChild(s)
  })
  return turnstileLoading
}

/**
 * The shared lead form.
 *
 * `extra` carries anything the page knows that the visitor should not have to
 * type — on a results page, which check they were looking at.
 *
 * `formId` keeps input ids unique when one page shows the same form twice
 * (the Minnesota page has one at the top and one at the bottom). It defaults
 * to the source.
 *
 * When NEXT_PUBLIC_TURNSTILE_SITE_KEY is set, a Cloudflare Turnstile widget is
 * rendered above the button. It adds its token to the form as
 * `cf-turnstile-response`, which the API route verifies (lib/turnstile.ts).
 * It stays invisible unless Cloudflare wants the visitor to tick a box, so
 * nearly everyone just fills the form in; a paid ad click shouldn't meet a
 * puzzle. The check runs while they type, and a submit that beats it waits
 * for the token rather than bouncing off the server.
 */
const TOKEN_WAIT_MS = 10_000
export default function LeadForm({
  source,
  fields,
  extra,
  submitLabel = 'Send it over',
  successTitle = 'Got it.',
  successBody = 'We will be in touch within one business day.',
  note,
  formId,
}: {
  source: LeadSource
  fields: Field[]
  extra?: Partial<LeadPayload>
  submitLabel?: string
  successTitle?: string
  successBody?: React.ReactNode
  note?: React.ReactNode
  formId?: string
}) {
  const idPrefix = formId ?? source
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const mountedAt = useRef(Date.now())
  const successRef = useRef<HTMLDivElement>(null)
  const turnstileRef = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)
  const token = useRef('')
  const tokenWaiters = useRef<Array<(token: string) => void>>([])
  const [challengeShown, setChallengeShown] = useState(false)

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !turnstileRef.current) return
    let cancelled = false
    const el = turnstileRef.current
    loadTurnstile().then((t) => {
      if (cancelled || !t) return
      widgetId.current = t.render(el, {
        sitekey: TURNSTILE_SITE_KEY,
        // Shows up in Cloudflare's analytics per form.
        action: source,
        theme: 'light',
        size: 'flexible',
        appearance: 'interaction-only',
        callback: (value: string) => {
          token.current = value
          tokenWaiters.current.splice(0).forEach((resolve) => resolve(value))
        },
        'expired-callback': () => {
          token.current = ''
        },
        'error-callback': () => {
          token.current = ''
        },
        'before-interactive-callback': () => setChallengeShown(true),
      })
    })
    return () => {
      cancelled = true
      if (widgetId.current) window.turnstile?.remove(widgetId.current)
      widgetId.current = null
    }
  }, [source])

  /** The current Turnstile token, waiting up to `ms` for one if the check is still running. */
  function waitForToken(ms: number): Promise<string> {
    if (token.current) return Promise.resolve(token.current)
    return new Promise((resolve) => {
      tokenWaiters.current.push(resolve)
      setTimeout(() => resolve(token.current), ms)
    })
  }

  // Move focus to the confirmation so the outcome is announced rather than
  // silently swapped in below the fold.
  useEffect(() => {
    if (state === 'done') successRef.current?.focus()
  }, [state])

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state === 'sending') return

    const data = new FormData(event.currentTarget)
    const payload: Record<string, unknown> = {
      ...extra,
      source,
      utm: readUtm(),
      elapsedMs: Date.now() - mountedAt.current,
    }
    data.forEach((value, key) => {
      payload[key] = typeof value === 'string' ? value.trim() : value
    })

    setState('sending')
    setErrors({})
    setFormError('')

    if (TURNSTILE_SITE_KEY && widgetId.current) {
      // Cloudflare is waiting on the visitor's tick, so waiting here would just stall.
      if (challengeShown && !token.current) {
        setFormError('Please tick the "Verify you are human" box above the button, then send again.')
        setState('error')
        return
      }
      payload['cf-turnstile-response'] = await waitForToken(TOKEN_WAIT_MS)
    }
    // No widget at all (script blocked, or keys not set): send anyway. The
    // server decides, and its refusal gives the visitor our phone number.

    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = (await res.json()) as {
        ok: boolean
        error?: string
        fields?: Record<string, string>
      }

      if (!json.ok) {
        // A Turnstile token is single-use: get a fresh one for the retry.
        token.current = ''
        if (widgetId.current) window.turnstile?.reset(widgetId.current)
        setErrors(json.fields ?? {})
        setFormError(json.error ?? 'Something went wrong. Please try again.')
        setState('error')
        return
      }

      // The success message replaces the form: take the widget out while its box still exists.
      if (widgetId.current) window.turnstile?.remove(widgetId.current)
      widgetId.current = null
      trackLeadSubmit(source)
      setState('done')
    } catch {
      setFormError(
        'We could not reach the server. Please try again, or email jake@bouldhq.com.'
      )
      setState('error')
    }
  }

  if (state === 'done') {
    return (
      <div
        className="bould-contact__success"
        ref={successRef}
        tabIndex={-1}
        role="status"
      >
        <p className="bould-contact__success-title">{successTitle}</p>
        <div className="bould-contact__success-text">{successBody}</div>
        {BOOKING_URL && (
          <p className="bould-contact__success-text">
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener"
              className="bould-btn bould-btn--primary"
              onClick={() => trackBookingClick(source)}
            >
              Pick a time for a 15-minute call
            </a>
          </p>
        )}
      </div>
    )
  }

  return (
    /*
      `method="post"` and `action` are set even though onSubmit always calls
      preventDefault and posts as JSON. If the JS ever fails to hydrate, the
      browser's own submit runs — and a GET form would put the visitor's name,
      email, and phone in the URL, where they land in history, in the Referer
      header, and in server logs.

      Native validation is left ON (no `noValidate`). The server validates too
      and is the authority, but a required field should turn red before the
      round trip, not after it.
    */
    <form
      className="bould-lead-form"
      onSubmit={onSubmit}
      method="post"
      action="/api/lead"
    >
      {/*
        Honeypot. Hidden from sight and from assistive technology, never
        focusable — a real person cannot fill it, so anything that does is
        automated. Validated server-side in lib/leads.ts.
      */}
      <div className="bould-hp" aria-hidden="true">
        <label htmlFor={`hp-${idPrefix}`}>Do not fill this in</label>
        <input
          id={`hp-${idPrefix}`}
          type="text"
          name="company_website_confirm"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="bould-lead-form__grid">
        {fields.map((f) => {
          const id = `${idPrefix}-${f.name}`
          const err = errors[f.name]
          return (
            <div
              key={f.name}
              className={`bould-contact__field${f.type === 'textarea' ? ' bould-contact__field--wide' : ''}`}
            >
              <label className="bould-contact__label" htmlFor={id}>
                {f.label}
                {f.required && <span aria-hidden="true"> *</span>}
                {f.required && <span className="bould-sr-only"> (required)</span>}
              </label>

              {f.type === 'textarea' ? (
                <textarea
                  id={id}
                  name={f.name}
                  rows={5}
                  className="bould-contact__textarea"
                  placeholder={f.placeholder}
                  required={f.required}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={err ? `${id}-error` : undefined}
                />
              ) : f.type === 'select' ? (
                <select
                  id={id}
                  name={f.name}
                  className="bould-contact__select"
                  defaultValue=""
                  required={f.required}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={err ? `${id}-error` : undefined}
                >
                  <option value="">Choose one</option>
                  {f.options?.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={id}
                  name={f.name}
                  type={f.type ?? 'text'}
                  className="bould-contact__input"
                  inputMode={f.inputMode}
                  placeholder={f.placeholder}
                  autoComplete={f.autoComplete}
                  required={f.required}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={err ? `${id}-error` : undefined}
                />
              )}

              {err && (
                <p className="bould-contact__error" id={`${id}-error`}>
                  {err}
                </p>
              )}
            </div>
          )
        })}
      </div>

      {TURNSTILE_SITE_KEY && (
        <div
          className={`bould-lead-form__turnstile${challengeShown ? ' is-shown' : ''}`}
          ref={turnstileRef}
        />
      )}

      {note && <p className="bould-contact__disclaimer">{note}</p>}

      {formError && (
        <p className="bould-contact__error" role="alert">
          {formError}
        </p>
      )}

      <button
        type="submit"
        className="bould-btn bould-btn--primary bould-contact__submit"
        disabled={state === 'sending'}
      >
        {state === 'sending' ? 'Sending…' : submitLabel}
      </button>
    </form>
  )
}
