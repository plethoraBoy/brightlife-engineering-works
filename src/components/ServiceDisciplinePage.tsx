import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import { contact, type SystemDef } from "@/lib/content";
import "@/app/page.css";

export function buildDisciplineMetadata(system: SystemDef): Metadata {
  return {
    title: system.name,
    description: system.summary,
  };
}

export default function ServiceDisciplinePage({ system }: { system: SystemDef }) {
  return (
    <main id="main" className="page">
      <section className="page-band" style={{ paddingTop: "calc(var(--nav-h, 88px) + 3rem)" }}>
        <div className="wrap" style={{ display: "grid", gap: "2rem", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", alignItems: "end" }}>
          <Reveal>
            <p className="label">
              <span className="label__index">{system.index}</span>
              <span className="label__line" aria-hidden="true" />
              {system.name} / Brightlife Engineering Works
            </p>
            <h1 className="h1" style={{ marginTop: "1rem" }}>
              {system.name.split("&")[0].trim()}.
              <br />
              <span className="serif-em">{system.tagline}</span>
            </h1>
          </Reveal>
          <Reveal delay={120}>
            <p className="lede">{system.summary}</p>
            <div style={{ display: "flex", gap: "2rem", marginTop: "1.5rem", flexWrap: "wrap" }}>
              <div>
                <span className="mono muted" style={{ display: "block" }}>Services</span>
                <span className="h3">{system.deliverables.length.toString().padStart(2, "0")}</span>
              </div>
              <div>
                <span className="mono muted" style={{ display: "block" }}>Typical location</span>
                <span style={{ display: "block", marginTop: "0.35rem" }}>{system.floor}</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="page-band page-band--deep">
        <div className="wrap" style={{ display: "grid", gap: "2rem", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
          <Reveal>
            <p className="label"><span className="label__index">A</span><span className="label__line" aria-hidden="true" />What we deliver</p>
            <ul style={{ marginTop: "1rem", listStyle: "none", padding: 0 }}>
              {system.deliverables.map((item) => (
                <li key={item} style={{ padding: "0.9rem 0", borderBottom: "1px solid var(--line)", display: "flex", gap: "0.75rem" }}>
                  <span style={{ color: "var(--oxide)" }} aria-hidden="true">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <p className="label"><span className="label__index">B</span><span className="label__line" aria-hidden="true" />Typical components</p>
            <ul style={{ marginTop: "1rem", listStyle: "none", padding: 0 }}>
              {system.components.map((item) => (
                <li key={item} style={{ padding: "0.9rem 0", borderBottom: "1px solid var(--line)", display: "flex", gap: "0.75rem" }}>
                  <span className="mono muted" aria-hidden="true">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="page-band page-band--ink home-coverage">
        <div className="wrap home-coverage__grid">
          <Reveal>
            <p className="label"><span className="label__index">C</span><span className="label__line" aria-hidden="true" />Plan this system</p>
            <h2 className="h2" style={{ marginTop: "1rem" }}>Need {system.name.toLowerCase()} support? <span className="serif-em">We can help.</span></h2>
            <p className="lede" style={{ marginTop: "1rem" }}>
              We survey the site, confirm the right scope, install cleanly, and hand over a system your team can operate and maintain.
            </p>
            <p className="mono muted" style={{ marginTop: "1rem" }}>Illustrative 3D visualization: component placement is conceptual, not an as-built drawing.</p>
          </Reveal>
          <Reveal delay={120} className="home-coverage__contact">
            <p className="mono home-coverage__label">Enquiry</p>
            <a className="home-coverage__phone" href={contact.phoneHref}>{contact.phone}</a>
            <a className="home-coverage__mail" href={`mailto:${contact.emails[0]}`}>{contact.emails[0]}</a>
            <Link className="btn home-coverage__btn" href="/contact">Request a site visit <span className="btn__arrow" aria-hidden="true">→</span></Link>
          </Reveal>
        </div>
      </section>
    </main>
  );
}

