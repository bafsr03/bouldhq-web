import { GOOGLE_REVIEWS_URL } from '@/lib/site'

/**
 * bouldhq.com/review: a short link to text clients and print on a QR card at
 * project close. Temporary (307) so the destination can change without browsers
 * caching the old one.
 */
export function GET() {
  return Response.redirect(GOOGLE_REVIEWS_URL, 307)
}
