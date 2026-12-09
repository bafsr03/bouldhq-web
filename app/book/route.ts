import { BOOKING_URL, SITE_URL } from '@/lib/site'

/**
 * bouldhq.com/book: a short link to the 15-minute call booking page, for cold
 * emails, texts and the GBP. Falls back to /contact until NEXT_PUBLIC_BOOKING_URL
 * is set, so the link never 404s.
 */
export function GET() {
  return Response.redirect(BOOKING_URL || new URL('/contact', SITE_URL).toString(), 307)
}
