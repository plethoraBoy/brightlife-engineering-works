import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import { contact, principles, process, serviceAreas, systems } from "@/lib/content";
import "@/app/page.css";


export const metadata: Metadata = {
  title: "About",
  description:
    "About Brightlife Engineering Works — a Chennai-based engineering team delivering coordinated electrical, security, network, fire, automation and MEP systems.",
};

export default function AboutPage() {
  return (
    <main id="main" className="page ">
      <section className="page-band">
        <div className="wrap page-band__inner">
          <Reveal>
            <p className="label">
              <span className="label__index">About</span>
              <span className="label__line" aria-hidden="true" />
              Brightlife Engineering Works / Chennai
            </p>
            <h1 className="h1 page-band__title">
              One team.
              <br />
              <span className="serif-em">Six engineering disciplines.</span>
            </h1>
          </Reveal>
          <Reveal delay={120} className="page-band__aside">
            <p className="lede">
              Brightlife Engineering Works plans, installs and maintains building systems across
              Chennai. We handle electrical, security, networking, fire safety, automation and MEP
              as one coordinated scope — so the building works as a single environment, not a set of
              disconnected contracts.
            </p>
            <div className="page-band__facts">
              <div className="">
                <span className="mono">Established</span>
                <span className="h3">2018</span>
              </div>
              <div className="">
                <span className="mono">Base</span>
                <span className="h3">Chennai</span>
              </div>
              <div className="">
                <span className="mono">Disciplines</span>
                <span className="h3">{systems.length.toString().padStart(2, "0")}</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="page-band">
        <div className="wrap" style={{ display: "grid", gap: "2rem", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
          <Reveal>
            <p className="label"><span className="label__index">01</span><span className="label__line" aria-hidden="true" />What we do</p>
            <h2 className="h2" style={{ marginTop: "1rem" }}>Built to work <span className="serif-em">in the real world.</span></h2>
            <p className="lede" style={{ marginTop: "1rem" }}>
              From survey to handover, we take responsibility for the full system: design intent,
              routing, installation, commissioning and ongoing support. The goal is simple — systems
              that are safe, serviceable and dependable long after installation.
            </p>
          </Reveal>
          <Reveal delay={120}>
            <p className="label"><span className="label__index">02</span><span className="label__line" aria-hidden="true" />How we work</p>
            <ol className="home-steps" style={{ marginTop: "1.25rem" }}>
              {process.map((step) => (
                <li key={step.number} className="home-step" style={{ paddingBlock: "1rem" }}>
                  <span className="mono home-step__number">{step.number}</span>
                  <h3 className="home-step__title">{step.title}</h3>
                  <p className="home-step__copy">{step.copy}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      <section className="page-band page-band--deep">
        <div className="wrap">
          <div className="section-head">
            <p className="label"><span className="label__index">03</span><span className="label__line" aria-hidden="true" />Principles</p>
            <p className="mono muted">Practical engineering, clear handover</p>
          </div>
          <ol className="home-principles">
            {principles.map((principle, index) => (
              <Reveal key={principle.index} delay={index * 80} as="li" className="home-principle">
                <span className="mono home-principle__index">Principle {principle.index}</span>
                <h3 className="home-principle__title">{principle.title}</h3>
                <p className="home-principle__copy">{principle.copy}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="page-band page-band--ink home-coverage">
        <div className="wrap home-coverage__grid">
          <Reveal>
            <p className="label"><span className="label__index">04</span><span className="label__line" aria-hidden="true" />Coverage</p>
            <h2 className="h2" style={{ marginTop: "1rem" }}>Based in Chennai. <span className="serif-em">On site when needed.</span></h2>
            <p className="lede" style={{ marginTop: "1rem" }}>We serve projects across Chennai, including:</p>
            <ul style={{ marginTop: "1rem", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.5rem 1rem", listStyle: "none", padding: 0 }}>
              {serviceAreas.map((area) => (
                <li key={area} className="mono muted" style={{ padding: "0.5rem 0", borderBottom: "1px solid var(--line)" }}>{area}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120} className="home-coverage__contact">
            <p className="mono home-coverage__label">Talk to the team</p>
            <a className="home-coverage__phone" href={contact.phoneHref}>{contact.phone}</a>
            <a className="home-coverage__mail" href={`mailto:${contact.emails[0]}`}>{contact.emails[0]}</a>
            <p className="home-coverage__person mono">{contact.person} / {contact.role}</p>
            <Link className="btn home-coverage__btn" href="/contact">Start an enquiry <span className="btn__arrow" aria-hidden="true">→</span></Link>
          </Reveal>
        </div>
      </section>
    </main>
  );
}


