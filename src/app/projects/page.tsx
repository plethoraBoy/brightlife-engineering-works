import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import { systems, serviceCatalogue, contact } from "@/lib/content";
import "@/app/page.css";


export const metadata: Metadata = {
  title: "Projects & Capabilities",
  description:
    "Brightlife Engineering Works project capabilities across electrical, security, network, fire, automation and MEP systems in Chennai.",
};

export default function ProjectsPage() {
  return (
    <main id="main" className="page ">
      <section className="page-band">
        <div className="wrap page-band__inner">
          <Reveal>
            <p className="label">
              <span className="label__index">Projects</span>
              <span className="label__line" aria-hidden="true" />
              Capabilities / illustrative demonstrations
            </p>
            <h1 className="h1 page-band__title">
              Real systems.
              <br />
              <span className="serif-em">Documented capability.</span>
            </h1>
          </Reveal>
          <Reveal delay={120} className="page-band__aside">
            <p className="lede">
              This page presents the engineering scopes Brightlife delivers. The 3D building model on
              this website is an illustrative architectural demonstration used to explain how systems
              integrate — it is not a customer project photograph or an as-built record.
            </p>
            <p className="lede" style={{ marginTop: "1rem" }}>
              Real project photography and case studies can be added here when supplied and verified
              by the company.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="page-band">
        <div className="wrap">
          <div className="section-head">
            <p className="label"><span className="label__index">01</span><span className="label__line" aria-hidden="true" />Delivery scope</p>
            <p className="mono muted">Six integrated disciplines</p>
          </div>
          <h2 className="sr-only">Delivery scope by discipline</h2>
          <ol className="home-disciplines">
            {systems.map((system, index) => (
              <Reveal key={system.id} delay={index * 50} as="li">
                <div className="home-discipline" style={{ cursor: "default" }}>
                  <span className="mono home-discipline__index">{system.index}</span>
                  <span className="home-discipline__main">
                    <span className="h3 home-discipline__name">{system.name}</span>
                    <span className="home-discipline__tagline">{system.summary}</span>
                  </span>
                  <span className="mono home-discipline__meta">{system.deliverables.length} services</span>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="page-band page-band--deep">
        <div className="wrap">
          <div className="section-head">
            <p className="label"><span className="label__index">02</span><span className="label__line" aria-hidden="true" />Service catalogue</p>
            <p className="mono muted">Confirmed scope on enquiry</p>
          </div>
          <h2 className="sr-only">Service catalogue</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1px", background: "var(--line)", border: "1px solid var(--line)" }}>
            {serviceCatalogue.map((item) => (
              <Reveal key={item.index} className="" >
                <article style={{ background: "var(--paper)", padding: "1.25rem" }}>
                  <p className="mono muted" style={{ marginBottom: "0.5rem" }}>{item.index} / {item.area}</p>
                  <h3 className="h3" style={{ marginBottom: "0.5rem", fontSize: "1.35rem" }}>{item.name}</h3>
                  <p className="muted" style={{ lineHeight: 1.7 }}>{item.description}</p>
                  <p className="mono" style={{ marginTop: "0.75rem", color: "var(--ink-soft)" }}>Application: {item.application}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="page-band page-band--ink home-coverage">
        <div className="wrap home-coverage__grid">
          <Reveal>
            <p className="label"><span className="label__index">03</span><span className="label__line" aria-hidden="true" />Start a project</p>
            <h2 className="h2" style={{ marginTop: "1rem" }}>Have a site in mind? <span className="serif-em">Let’s scope it.</span></h2>
            <p className="lede" style={{ marginTop: "1rem" }}>
              Share your site requirements and we’ll propose the right system scope after understanding the building and constraints.
            </p>
          </Reveal>
          <Reveal delay={120} className="home-coverage__contact">
            <p className="mono home-coverage__label">Direct line</p>
            <a className="home-coverage__phone" href={contact.phoneHref}>{contact.phone}</a>
            <a className="home-coverage__mail" href={`mailto:${contact.emails[0]}`}>{contact.emails[0]}</a>
            <Link className="btn home-coverage__btn" href="/contact">Contact Brightlife <span className="btn__arrow" aria-hidden="true">→</span></Link>
          </Reveal>
        </div>
      </section>
    </main>
  );
}


