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

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || 'there'
}

function nextStep(lead: LeadPayload): string {
  if (lead.source === 'ranking-check') {
    return `We're running your ranking check now: where ${lead.business} shows up on Google next to the top 3 ${lead.industry ? `${lead.industry} businesses` : 'businesses'} near ${lead.city ?? 'you'}. Jake will reach out within one business day to walk you through it.`
  }
  if (lead.source === 'minnesota-quote') {
    return `Jake will call you shortly to talk through what ${lead.business} needs.`
  }
  return 'We read every message ourselves, and Jake or Brian will reply within one business day.'
}

export function renderAutoReply(lead: LeadPayload): { subject: string; text: string } {
  const lines = [`Hi ${firstName(lead.name)},`, '', `Thanks for reaching out to ${LEGAL_NAME}. We got your request.`, '', nextStep(lead), '']
  if (BOOKING_URL) {
    lines.push('Rather pick a time yourself? Book a free 15-minute call here:', BOOKING_URL, '')
  }
  lines.push(
    `Want to talk now? Call or text ${PHONE_DISPLAY}.`,
    '',
    'Jake Knudsen',
    `${LEGAL_NAME} · Websites for local businesses`,
    `${PHONE_DISPLAY} · bouldhq.com`
  )
  const subject =
    lead.source === 'ranking-check' ? 'Your free ranking check is on its way' : `We got your request, ${firstName(lead.name)}`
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
