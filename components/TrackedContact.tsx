'use client'

import { trackContactClick } from '@/lib/track'

/**
 * A tel:/mailto: link that records the click before handing off to the dialer
 * or mail client.
 *
 * Exists as its own client component so the footer around it can stay a server
 * component — the footer renders the copyright year, and a client-rendered year
 * is a hydration mismatch waiting for New Year's Eve.
 *
 * The onClick handler gives gtag up to 250 ms to flush the conversion beacon
 * before navigating. Without this the browser hands off to the dialer
 * immediately and the XHR/beacon is cancelled — which is why Google Ads showed
 * "Misconfigured" for the phone-tap conversion.
 */
export default function TrackedContact({
  method,
  location,
  value,
  display,
  className,
}: {
  method: 'phone' | 'email'
  location: string
  value: string
  display: string
  className?: string
}) {
  const href = method === 'phone' ? `tel:${value}` : `mailto:${value}`

  function handleClick(e: React.MouseEvent<HTMLAnchorElement>) {
    trackContactClick(method, location)
    // Give the beacon time to flush before navigating to the dialer/mail client.
    e.preventDefault()
    setTimeout(() => {
      window.location.href = href
    }, 250)
  }

  return (
    <a href={href} className={className} onClick={handleClick}>
      {display}
    </a>
  )
}
