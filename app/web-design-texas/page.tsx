import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { pageMetadata } from '@/lib/seo'

import JsonLd from '@/components/JsonLd'
import LeadForm from '@/components/LeadForm'
import PageCta from '@/components/PageCta'
import PageHero from '@/components/PageHero'
import PlanCards from '@/components/PlanCards'
import ProofStrip from '@/components/ProofStrip'
import { breadcrumbSchema, faqSchema, graph, serviceSchema, webPageSchema } from '@/lib/schema'
import { RANKING_CHECK_FIELDS } from '@/lib/formFields'
import type { Faq } from '@/lib/content/pricing'
import { PHONE_DISPLAY } from '@/lib/site'

/**
 * Texas location page (growth plan, Dec 9, 2026).
 *
 * The same rule as the Utah pages: no list of towns, only work that exists. The
 * Texas work is two Abilene shops, both retail. So the page says Abilene, says
 * retail, and says plainly that we're in Utah and work remotely. No Dallas,
 * Houston or Austin page until there is a client there, and no claim of Texas
 * contractor work: the Rubio numbers are labelled as a Utah job.
 *
 * Both addresses were checked against the clients' own sites (Dec 9, 2026).
 */
const TITLE = 'Web Design for Texas Small Businesses'
const DESCRIPTION =
  'Websites for Texas small businesses, with two Abilene shops you can look at. From $250 a month, no long contract, and you own your site.'
const PATH = '/web-design-texas'

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH })

const TEXAS_WORK = [
  {
    name: 'Adophies',
    detail: 'Boutique, Pine Street, Abilene',
    body: 'A Shopify store for a boutique whose catalog had outgrown its old theme. Dresses, hats and jewelry each have their own aisle, and shoppers can turn charms around in 3D before they buy.',
    url: 'https://adophies.com/',
    image: '/work/adophies.webp',
  },
  {
    name: 'Run it Back Classics',
    detail: 'Sneakers, streetwear and cards, South 27th Street, Abilene',
    body: 'A Shopify store for a vintage shop whose stock is different every week. Sneakers, streetwear and trading cards are sorted so a regular can go straight to what they collect.',
    url: 'https://run-it-back-classics.myshopify.com/',
    image: '/work/run-it-back-classics.webp',
  },
]

const REMOTE_STEPS = [
  {
    name: 'We check where you stand',
    body: 'Before we talk price, we look at where you show up on Google Maps in your town, and who the top 3 are. You keep the results either way.',
  },
  {
    name: 'We talk it through by phone',
    body: 'One call about what you sell, who buys it, and what your current site is missing. You talk to one of the two people who run Bould.',
  },
  {
    name: 'We build it, and you watch',
    body: 'You get a private link and see the site as it comes together. Most local sites are live three to four weeks after the go-ahead.',
  },
  {
    name: 'We keep it working',
    body: 'Hosting, updates and changes are part of the plan, and a report each month shows your calls, form requests and where they came from.',
  },
]

const TEXAS_FAQS: Faq[] = [
  {
    q: 'Are you based in Texas?',
    a: 'No. We are based in Utah, and we do our Texas work remotely: calls, screen shares, and a private link to your site as we build it. If sitting down in person matters to you, a local studio is the better choice.',
  },
  {
    q: 'Which Texas businesses have you worked with?',
    a: 'Two Abilene shops: Adophies, a boutique on Pine Street, and Run it Back Classics, which sells sneakers, streetwear and trading cards. Both stores are online, so you can judge the work yourself.',
  },
  {
    q: 'Do you only build online stores in Texas?',
    a: 'No. Our Texas clients so far are shops, but contractors and home services are the other half of what we do. Our contractor work to date is in Utah, and the same plans and prices apply in Texas.',
  },
  {
    q: 'Can you help us show up on Google Maps in our town?',
    a: 'Yes. Start with the free ranking check, which compares you to the top 3 businesses near you. We cannot promise a ranking, but we can tell you what the top 3 have that you do not.',
  },
  {
    q: 'Do we own the website?',
    a: 'Yes, the site and the domain, from day one. There is no long-term contract, and if you leave we help you move it.',
  },
  {
    q: 'Can I just call?',
    a: `Yes. Call ${PHONE_DISPLAY}. We are on Mountain Time, an hour behind most of Texas.`,
  },
]

export default function TexasPage() {
  return (
    <div className="bould-page-wrap">
      <JsonLd
        data={graph(
          webPageSchema({ path: PATH, name: TITLE, description: DESCRIPTION }),
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Texas', path: PATH },
          ]),
          serviceSchema({
            name: 'Web design for Texas small businesses',
            description: DESCRIPTION,
            path: PATH,
            serviceType: 'Website design',
          }),
          faqSchema(TEXAS_FAQS)
        )}
      />

      <PageHero
        eyebrow="Websites for Texas businesses"
        title="Web design for Texas small businesses."
        sub="Two shops in Abilene already run on sites we built. We work from Utah, you deal with the owners, and you own everything we make."
      />

      <section className="bould-section" aria-labelledby="tx-work-heading">
        <div className="bould-section__inner">
          <p className="bould-section-label">Texas clients</p>
          <h2 className="bould-section-title" id="tx-work-heading">
            Our work in Abilene.
          </h2>
          <ul className="bould-mn-work bould-tx-work">
            {TEXAS_WORK.map((work) => (
              <li key={work.name} className="bould-reveal">
                <a
                  href={work.url}
                  className="bould-mn-work__card"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Image
                    src={work.image}
                    alt={`Screenshot of the ${work.name} website`}
                    width={800}
                    height={500}
                    sizes="(max-width: 800px) 90vw, 45vw"
                    className="bould-mn-work__shot"
                  />
                  <span className="bould-mn-work__body">
                    <span className="bould-mn-work__name">{work.name}</span>
                    <span className="bould-mn-work__detail">{work.detail}</span>
                    <span className="bould-tx-work__text">{work.body}</span>
                    <span className="bould-mn-work__visit">Visit the site</span>
                  </span>
                  <span className="bould-sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bould-section bould-section--alt" aria-labelledby="tx-remote-heading">
        <div className="bould-section__inner bould-section__inner--narrow">
          <p className="bould-section-label">Working together</p>
          <h2 className="bould-section-title" id="tx-remote-heading">
            How it works from another state.
          </h2>
          <ol className="bould-steps">
            {REMOTE_STEPS.map((step, i) => (
              <li key={step.name} className="bould-steps__item bould-reveal">
                <span className="bould-steps__num" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="bould-steps__name">{step.name}</h3>
                  <p className="bould-steps__body">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bould-section" aria-labelledby="tx-check-heading">
        <div className="bould-section__inner bould-section__inner--narrow">
          <p className="bould-section-label">Free ranking check</p>
          <h2 className="bould-section-title" id="tx-check-heading">
            See who is ahead of you in your town.
          </h2>
          <p className="bould-section-body">
            Tell us your city and what you do. We check where you show up on Google Maps,
            compare you to the top 3, and call you with what we find.
          </p>
          <LeadForm
            source="ranking-check"
            formId="texas-check"
            fields={RANKING_CHECK_FIELDS}
            submitLabel="Get my free ranking check"
            successTitle="Got it."
            successBody="We'll run your check and call you within one business day."
            note="We use your details to run your check and call you about it. Nothing else."
          />
        </div>
      </section>

      {/* Rubio is a Utah job, so the section says so before the numbers do. */}
      <section className="bould-section bould-section--alt" aria-labelledby="tx-proof-heading">
        <div className="bould-section__inner bould-section__inner--narrow">
          <p className="bould-section-label">If you&rsquo;re a contractor</p>
          <h2 className="bould-section-title" id="tx-proof-heading">
            What a rebuild did for a Utah concrete crew.
          </h2>
          <p className="bould-section-body">
            We don&rsquo;t have a Texas contractor to show you yet, so here is one from home:{' '}
            <Link href="/work/rubio-brothers-concrete" className="bould-inline-link">
              Rubio Brothers Concrete
            </Link>{' '}
            in Pleasant Grove, Utah. Every business is different; this is what happened for them.
          </p>
        </div>
      </section>
      <ProofStrip />

      <section className="bould-section" aria-labelledby="tx-plans-heading">
        <div className="bould-section__inner">
          <p className="bould-section-label">Pricing</p>
          <h2 className="bould-section-title" id="tx-plans-heading">
            The same prices in Texas.
          </h2>
          <PlanCards compact />
          <p className="bould-section-body">
            Online stores are quoted per project.{' '}
            <Link href="/pricing" className="bould-inline-link">
              See all the pricing
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="bould-section bould-section--alt" aria-labelledby="tx-faq-heading">
        <div className="bould-section__inner">
          <p className="bould-section-label">Straight answers</p>
          <h2 className="bould-section-title" id="tx-faq-heading">
            What Texas owners should know first.
          </h2>
          <dl className="bould-faq">
            {TEXAS_FAQS.map((f) => (
              <div key={f.q} className="bould-faq__item bould-reveal">
                <dt className="bould-faq__q">{f.q}</dt>
                <dd className="bould-faq__a">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <PageCta label="Tell us what your site isn't doing" href="/contact" cta="Get in touch" />
    </div>
  )
}
