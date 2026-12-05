import Link from "next/link";
import HomeExperience from "@/components/home/HomeExperience";
import Reveal from "@/components/Reveal";
import ServiceAreas from "@/components/home/ServiceAreas";
import {
  contact,
  faqs,
  principles,
  process,
  social,
  socialStats,
  systems,
} from "@/lib/content";
import "./page.css";

export default function HomePage() {
  return (
    <main id="main">
      <HomeExperience />

      <div className="page home-page">
        <section className="page-band home-manifesto" id="work">
          <div className="wrap home-manifesto__grid">
            <Reveal>
              <p className="label">
                <span className="label__index">02</span>
                <span className="label__line" aria-hidden="true" />
                One coordinated environment
              </p>
              <h2 className="h2 home-manifesto__title">
                Systems fail at the seams.
                <br />
                <span className="serif-em">We work on the seams.</span>
              </h2>
            </Reveal>
            <Reveal delay={120} className="home-manifesto__aside">
              <p className="lede">
                A camera is only useful if the network carries it. A fire alarm
                is only useful if the power holds. We plan electrical, security,
                network, fire, automation and MEP together — one survey, one
                installation programme, one handover.
              </p>
              <div className="home-facts">
                <div className="home-fact">
                  <span className="mono">Disciplines</span>
                  <span className="home-fact__value">06</span>
                </div>
                <div className="home-fact">
                  <span className="mono">Catalogue services</span>
                  <span className="home-fact__value">14</span>
                </div>
                <div className="home-fact">
                  <span className="mono">Base</span>
                  <span className="home-fact__value">Chennai</span>
                </div>
              </div>
              <Link className="link-arrow" href="/services">
                Walk the laboratory <span aria-hidden="true">↗</span>
              </Link>
            </Reveal>
          </div>
        </section>

        <section className="page-band page-band--deep">
          <div className="wrap">
            <div className="section-head">
              <p className="label">
                <span className="label__index">03</span>
                <span className="label__line" aria-hidden="true" />
                The disciplines
              </p>
              <p className="mono muted">Six specimens / one building</p>
            </div>

            <ol className="home-disciplines">
              {systems.map((system, index) => (
                <Reveal key={system.id} delay={index * 60} as="li">
                  <Link className="home-discipline" href={`/services#${system.id}`}>
                    <span className="mono home-discipline__index">{system.index}</span>
                    <span className="home-discipline__main">
                      <span className="h3 home-discipline__name">{system.name}</span>
                      <span className="home-discipline__tagline">{system.tagline}</span>
                    </span>
                    <span className="mono home-discipline__meta">{system.deliverables.length} services</span>
                    <span className="home-discipline__arrow" aria-hidden="true">↗</span>
                  </Link>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        <section className="page-band" id="remit">
          <div className="wrap">
            <div className="section-head">
              <p className="label">
                <span className="label__index">Remit</span>
                <span className="label__line" aria-hidden="true" />
                Built to outlast the brief
              </p>
              <p className="mono muted">No subcontractors · One team</p>
            </div>

            <Reveal>
              <h2 className="h2 home-remit__title">
                Technology is only as good as
                <br />
                <span className="serif-em">the people behind it.</span>
              </h2>
              <p className="lede home-remit__lede">
                We plan, install and stay with the system — so there is one
                number to call and one team that knows the site.
              </p>
            </Reveal>

            <ol className="home-principles">
              {principles.map((principle, index) => (
                <Reveal key={principle.index} delay={index * 80} as="li" className="home-principle">
                  <span className="mono home-principle__index">Principle {principle.index}</span>
                  <h3 className="home-principle__title">{principle.title}</h3>
                  <p className="home-principle__copy">{principle.copy}</p>
                </Reveal>
              ))}
            </ol>

            <Reveal>
              <blockquote className="home-remit__quote">
                “We don’t install boxes. We hand over systems that still work
                in five years.”
              </blockquote>
              <Link className="link-arrow" href="/services">
                See the systems <span aria-hidden="true">↗</span>
              </Link>
            </Reveal>
          </div>
        </section>

        <section className="page-band" id="brief">
          <div className="wrap home-process">
            <Reveal className="home-process__head">
              <p className="label">
                <span className="label__index">04</span>
                <span className="label__line" aria-hidden="true" />
                How the work runs
              </p>
              <h2 className="h2 home-process__title">
                From first walk-through
                <br />
                to the number you call later.
              </h2>
            </Reveal>

            <ol className="home-steps">
              {process.map((step, index) => (
                <Reveal key={step.number} delay={index * 80} as="li" className="home-step">
                  <span className="mono home-step__number">{step.number}</span>
                  <h3 className="home-step__title">{step.title}</h3>
                  <p className="home-step__copy">{step.copy}</p>
                </Reveal>
              ))}
            </ol>

            <Reveal className="home-faq">
              <p className="label">
                <span className="label__index">FAQ</span>
                <span className="label__line" aria-hidden="true" />
                Straight answers — transmission log, 05 entries
              </p>
              <h3 className="h3 home-faq__title">Still wondering about something?</h3>
              <p className="home-faq__copy">
                We would rather talk it through than guess.{" "}
                <Link className="link-arrow" href="/contact">
                  Ask us directly <span aria-hidden="true">↗</span>
                </Link>
              </p>
              <div className="home-faq__list">
                {faqs.map((faq, index) => (
                  <details className="home-faq__item" key={faq.question}>
                    <summary>
                      <span className="mono home-faq__num">{String(index + 1).padStart(2, "0")}</span>
                      {faq.question}
                      <span aria-hidden="true">+</span>
                    </summary>
                    <p>
                      {faq.answer}
                      {faq.needsApproval && (
                        <span className="mono home-faq__draft">
                          {" "}Draft answer — pending business approval before publishing as confirmed.
                        </span>
                      )}
                    </p>
                  </details>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        <section className="page-band page-band--ink home-coverage">
          <div className="wrap">
            <div className="section-head home-coverage__head">
              <p className="label">
                <span className="label__index">05</span>
                <span className="label__line" aria-hidden="true" />
                Coverage
              </p>
              <p className="mono">Chennai / Tamil Nadu</p>
            </div>

            <div className="home-coverage__grid">
              <Reveal>
                <h2 className="h2 home-coverage__title">
                  Local enough to be
                  <br />
                  <span className="serif-em">on site when it matters.</span>
                </h2>
                <ServiceAreas />
              </Reveal>

              <Reveal delay={120} className="home-coverage__contact">
                <p className="mono home-coverage__label">Start a conversation</p>
                <a className="home-coverage__phone" href={contact.phoneHref}>
                  {contact.phone}
                </a>
                <a className="home-coverage__mail" href={`mailto:${contact.emails[0]}`}>
                  {contact.emails[0]}
                </a>
                <p className="home-coverage__person mono">
                  {contact.person} / {contact.role}
                </p>
                <Link className="btn home-coverage__btn" href="/contact">
                  Write to the desk <span className="btn__arrow" aria-hidden="true">↗</span>
                </Link>
              </Reveal>
            </div>
          </div>
        </section>

        <section className="page-band page-band--deep" id="field">
          <div className="wrap">
            <div className="section-head">
              <p className="label">
                <span className="label__index">Field</span>
                <span className="label__line" aria-hidden="true" />
                From the field / Instagram
              </p>
              <p className="mono muted">Make your home bright</p>
            </div>

            <div className="home-field__grid">
              <Reveal>
                <h2 className="h2 home-field__title">
                  Real sites, real installations —
                  <br />
                  <span className="serif-em">follow the work as it happens.</span>
                </h2>
                <p className="home-field__copy">
                  Installation photography will appear here when supplied by
                  the company. Until then, the 3D scenes on this site are
                  clearly labelled illustrative models — not customer
                  projects and not product photographs.
                </p>
                <div className="home-field__stats">
                  <div className="home-stat">
                    <span className="home-stat__value">{socialStats.followers}</span>
                    <span className="mono home-stat__label">Instagram followers</span>
                  </div>
                  <div className="home-stat">
                    <span className="home-stat__value">{socialStats.rating}★</span>
                    <span className="mono home-stat__label">Rating</span>
                  </div>
                  <div className="home-stat">
                    <span className="home-stat__value">{socialStats.reviews}</span>
                    <span className="mono home-stat__label">Reviews</span>
                  </div>
                  <div className="home-stat">
                    <span className="home-stat__value">{socialStats.areas}</span>
                    <span className="mono home-stat__label">Service areas</span>
                  </div>
                </div>
                <p className="mono home-field__note">
                  Supplied figures — shown as given by the company and easy to
                  update when they change.
                </p>
              </Reveal>

              <Reveal delay={120} className="home-field__side">
                <a className="btn" href={social.url} target="_blank" rel="noopener noreferrer">
                  Follow {social.handle} <span className="btn__arrow" aria-hidden="true">↗</span>
                </a>
                <Link className="link-arrow" href="/contact">
                  Or open a channel <span aria-hidden="true">↗</span>
                </Link>
                <p className="home-field__tagline">{social.tagline}</p>
              </Reveal>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
