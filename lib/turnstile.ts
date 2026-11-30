/**
 * Cloudflare Turnstile verification for the lead forms.
 *
 * On only when BOTH keys are set: NEXT_PUBLIC_TURNSTILE_SITE_KEY puts the
 * widget in the page (it is baked in at build time) and TURNSTILE_SECRET_KEY
 * checks its token here. With the secret alone, the pages would have no widget
 * and every real lead would be refused, so that half-set state counts as off.
 * Off (local dev, previews), every request passes and the honeypot + timing
 * checks in lib/leads.ts are the only bot filter.
 *
 * If Cloudflare itself can't be reached the lead is let through: losing a real
 * enquiry costs more than one spam email.
 */

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export function turnstileEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
}

export async function verifyTurnstile(token: string | undefined, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret || !turnstileEnabled()) return true
  if (!token) {
    console.warn('[lead] turnstile: no token sent, lead refused')
    return false
  }
  try {
    const body = new URLSearchParams({ secret, response: token })
    if (ip) body.set('remoteip', ip)
    const res = await fetch(VERIFY_URL, { method: 'POST', body, signal: AbortSignal.timeout(5_000) })
    const json = (await res.json()) as { success?: boolean; 'error-codes'?: string[] }
    if (json.success !== true) console.warn('[lead] turnstile refused the token:', json['error-codes'])
    return json.success === true
  } catch (err) {
    console.error('[lead] turnstile unreachable, letting the lead through', err)
    return true
  }
}
