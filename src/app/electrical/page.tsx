import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import { contact, electricalWorks } from "@/lib/content";
import "./electrical.css";

export const metadata: Metadata = {
  title: "Electrical Works",
  description:
    "Power, properly done. Total wiring, CCTV security, AC installation, inverter and backup, distribution boards and maintenance by Brightlife Engineering Works, Chennai.",
};

export default function ElectricalPage() {
  return (
    <main id="main" className="elec">
      <header className="elec__hero">
        <div className="wrap elec__hero-grid">
          <div>
            <p className="label">
              <span className="label__index">Field work / Electrical</span>
              <span className="label__line" aria-hidden="true" />
              Established 2018 · Chennai
            </p>
            <h1 className="h1 elec__title">
              Power,
              <br />
              properly
              <br />
              <span className="serif-em">done.</span>
            </h1>
          </div>

          <div className="elec__aside">
            <p className="lede">
              Residential and commercial electrical work handled end to end —
              wiring, distribution, CCTV, cooling and backup power, with the
              maintenance to keep it all working.
            </p>
            <p className="elec__tagline">Safe Power. Brighter Tomorrow.</p>
            <p className="hero__promise">
              One accountable team, from first fix to final handover.
            </p>
            <div className="elec__ctas">
              <Link className="btn" href="/contact">
                Start a project <span className="btn__arrow" aria-hidden="true">↗</span>
              </Link>
              <Link className="link-arrow" href="/services#electrical">
                Open the distribution specimen <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <section className="elec__works" aria-labelledby="elec-works-title">
        <div className="wrap">
          <div className="section-head">
            <p className="label">
              <span className="label__index">01–06</span>
              <span className="label__line" aria-hidden="true" />
              Six electrical service experiences
            </p>
            <p className="mono muted">Each opens its specimen in the laboratory</p>
          </div>

          <h2 className="sr-only" id="elec-works-title">
            Electrical services
          </h2>

          <ol className="elec__list">
            {electricalWorks.map((work, index) => (
              <Reveal key={work.index} delay={index * 60} as="li" className="elec__item">
                <span className="mono elec__item-index">{work.index}</span>
                <div className="elec__item-main">
                  <h3 className="h3 elec__item-title">{work.title}</h3>
                  <p className="elec__item-copy">{work.copy}</p>
                </div>
                <Link
                  className="link-arrow elec__item-link"
                  href={`/services#${work.systemId}`}
                  aria-label={`Open the ${work.title} specimen`}
                >
                  Specimen <span aria-hidden="true">↗</span>
                </Link>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="elec__close" aria-labelledby="elec-close-title">
        <div className="wrap elec__close-grid">
          <Reveal>
            <p className="label">
              <span className="label__index">Next</span>
              <span className="label__line" aria-hidden="true" />
              Take it to site
            </p>
            <h2 className="h2" id="elec-close-title">
              Tell us what the
              <br />
              <span className="serif-em">building needs.</span>
            </h2>
          </Reveal>
          <Reveal delay={120} className="elec__close-side">
            <p>
              A home, a hotel, a floor of servers — tell us what you are
              protecting and we will put the right system around it.
            </p>
            <div className="elec__close-actions">
              <a className="btn" href={contact.phoneHref}>
                Call {contact.phone} <span className="btn__arrow" aria-hidden="true">↗</span>
              </a>
              <a className="link-arrow" href={`mailto:${contact.emails[0]}`}>
                {contact.emails[0]} <span aria-hidden="true">↗</span>
              </a>
            </div>
            <Link className="link-arrow" href="/#brief">
              See how the work runs <span aria-hidden="true">↗</span>
            </Link>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
