/**
 * The email a lead gets the moment their form is accepted.
 *
 * Speed to lead: the first business that answers usually gets the job, and a
 * two-person studio can't promise a human reply within minutes at 9 PM. This
 * can. It says what happens next, offers the booking page so the lead can pick
 * a time without an email back-and-forth, and gives the phone number.
 *
 * Plain text from leads@bouldhq.com, replies going to Jake. Same transport as
 * the internal lead email (Resend, a plain fetch) and the same rule: it
 * degrades rather than throws, so a failed auto-reply never costs us the lead.
 */

import type { LeadPayload } from './leads'
import { BOOKING_URL, EMAIL, LEGAL_NAME, PHONE_DISPLAY } from './site'

const RESEND_KEY = process.env.RESEND_API_KEY

/** Off with AUTO_REPLY=off, e.g. while the copy is being reworded. On by default once Resend is set. */
export function autoReplyEnabled(): boolean {
  return Boolean(RESEND_KEY) && process.env.AUTO_REPLY !== 'off'
}

/**
 * The first name, only if it looks like one.
 *
 * Nothing else the visitor typed goes into this email. Anyone can put someone
 * else's address in the form, so echoing free text back would let a spammer
 * send their own words to a stranger from bouldhq.com.
 */
function firstName(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? ''
  return /^\p{L}[\p{L}'’-]{0,24}$/u.test(first) ? first : 'there'
}

/** Matches what each form's own success screen promises. */
function nextStep(lead: LeadPayload): string {
  if (lead.source === 'ranking-check') {
    return "We'll check where you show up on Google Maps against the top 3 businesses near you, and Jake will call you within one business day with what we find."
  }
  if (lead.source === 'minnesota-quote') return 'Jake will call you within one business day.'
  return 'We read every message ourselves, and Jake or Brian will reply within one business day.'
}

export function renderAutoReply(lead: LeadPayload): { subject: string; text: string } {
  const lines = [`Hi ${firstName(lead.name)},`, '', `Thanks for reaching out to ${LEGAL_NAME}. We got your request.`, '', nextStep(lead), '']
  if (BOOKING_URL) {
    lines.push('Rather pick a time yourself? Book a free 15-minute call here:', BOOKING_URL, '')
  }
  lines.push(
    `Want to talk now? Call ${PHONE_DISPLAY}.`,
    '',
    'Jake Knudsen',
    `${LEGAL_NAME} · Websites for local businesses`,
    `${PHONE_DISPLAY} · bouldhq.com`
  )
  const subject = lead.source === 'ranking-check' ? 'We got your ranking check request' : 'We got your request'
  return { subject, text: lines.join('\n') }
}

export async function sendAutoReply(lead: LeadPayload): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!autoReplyEnabled()) return { ok: false, error: 'Auto-reply off' }
  if (!lead.email) return { ok: false, error: 'No email on the lead' }
  const { subject, text } = renderAutoReply(lead)
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `Jake at ${LEGAL_NAME} <leads@bouldhq.com>`,
        to: [lead.email],
        reply_to: EMAIL,
        subject,
        text,
      }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}: ${(await res.text()).slice(0, 200)}` }
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) }
  }
}
