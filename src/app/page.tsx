import Link from "next/link";
import HomeExperience from "@/components/home/HomeExperience";
import Reveal from "@/components/Reveal";
import { contact, process, serviceAreas, systems } from "@/lib/content";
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
                  <span className="mono">Services</span>
                  <span className="home-fact__value">18</span>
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

        <section className="page-band">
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
                <div className="home-areas">
                  {serviceAreas.map((area) => (
                    <span key={area} className="home-area">{area}</span>
                  ))}
                </div>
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
      </div>
    </main>
  );
}
