import Link from "next/link";
import ServicesLab from "@/components/lab/ServicesLab";
import Reveal from "@/components/Reveal";
import {
  capabilities,
  componentLibrary,
  connections,
  contact,
  disciplines,
  faqs,
  serviceCatalogue,
  systems,
} from "@/lib/content";

export default function ServicesPage() {
  return (
    <main id="main" className="lab">
      <header className="lab__hero">
        <div className="wrap">
          <div className="lab__hero-grid">
            <div>
              <p className="label">
                <span className="label__index">Lab / 06</span>
                <span className="label__line" aria-hidden="true" />
                Systems laboratory
              </p>
              <h1 className="h1 lab__title-main">
                Six systems,
                <br />
                <span className="serif-em">taken apart.</span>
              </h1>
            </div>

            <div className="lab__hero-aside">
              <p className="lede">
                Each discipline is here as a specimen — the equipment, the
                routes and the parts we specify every day. Turn one over,
                separate it, and see what the work actually contains.
              </p>
              <div className="lab__hero-note">
                <span>
                  Specimens
                  <b>06</b>
                </span>
                <span>
                  Scope items
                  <b>{capabilities.length}</b>
                </span>
                <span>
                  Base
                  <b>Chennai</b>
                </span>
                <span>
                  Enquiries
                  <b>Open</b>
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <ServicesLab />

      <section className="lab__chapters" aria-labelledby="lab-chapters-title">
        <div className="wrap">
          <div className="section-head">
            <p className="label">
              <span className="label__index">Map</span>
              <span className="label__line" aria-hidden="true" />
              System map / 05 chapters
            </p>
            <p className="mono muted">Five coordinated disciplines on one drawing board</p>
          </div>

          <h2 className="h2 lab__section-title" id="lab-chapters-title">
            System architecture,
            <br />
            <span className="serif-em">enter a chapter.</span>
          </h2>
          <p className="lede lab__section-lede">
            Five coordinated disciplines on one drawing board — a live map of
            how a site is protected, connected and kept running. Select a
            chapter to open its specimen above; connection paths between
            components are traced in the building model on the home page.
          </p>

          <ol className="lab__chapter-list">
            {disciplines.map((discipline, index) => (
              <Reveal key={discipline.code} delay={index * 60} as="li" className="lab__chapter">
                <span className="mono lab__chapter-code">
                  {discipline.code} — {discipline.index}
                </span>
                <div className="lab__chapter-main">
                  <h3 className="h3 lab__chapter-name">{discipline.name}</h3>
                  <ul className="lab__chapter-services">
                    {discipline.services.map((service) => (
                      <li key={service}>{service}</li>
                    ))}
                  </ul>
                  {discipline.catalogueNote && (
                    <p className="mono lab__chapter-note">{discipline.catalogueNote}</p>
                  )}
                </div>
                <a className="link-arrow" href={`#${discipline.systemId}`}>
                  Open specimen <span aria-hidden="true">↗</span>
                </a>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="lab__catalogue" aria-labelledby="lab-catalogue-title">
        <div className="wrap">
          <div className="section-head">
            <p className="label">
              <span className="label__index">14</span>
              <span className="label__line" aria-hidden="true" />
              Complete catalogue
            </p>
            <p className="mono muted">Every service opens its specimen</p>
          </div>

          <h2 className="h2 lab__section-title" id="lab-catalogue-title">
            Fourteen services,
            <br />
            <span className="serif-em">one accountable team.</span>
          </h2>

          <ol className="lab__catalogue-list">
            {serviceCatalogue.map((service, index) => (
              <Reveal key={service.index} delay={index * 40} as="li" className="lab__catalogue-item">
                <span className="mono lab__catalogue-index">{service.index}</span>
                <div className="lab__catalogue-main">
                  <p className="mono lab__catalogue-area">
                    {service.area} · {service.discipline}
                  </p>
                  <h3 className="h3 lab__catalogue-name">{service.name}</h3>
                  <p className="lab__catalogue-copy">{service.description}</p>
                  <p className="mono lab__catalogue-meta">
                    {service.application} — {service.components.join(" · ")}
                  </p>
                </div>
                <a className="link-arrow" href={`#${service.systemId}`} aria-label={`Open the ${service.name} specimen`}>
                  Specimen <span aria-hidden="true">↗</span>
                </a>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="lab__traces" aria-labelledby="lab-traces-title">
        <div className="wrap">
          <div className="section-head">
            <p className="label">
              <span className="label__index">Trace</span>
              <span className="label__line" aria-hidden="true" />
              How systems connect
            </p>
            <p className="mono muted">Conceptual paths — illustrative, not as-built</p>
          </div>

          <h2 className="h2 lab__section-title" id="lab-traces-title">
            Follow a connection
            <br />
            <span className="serif-em">from device to outcome.</span>
          </h2>

          <div className="lab__trace-list">
            {connections.map((connection, index) => (
              <Reveal key={connection.id} delay={index * 50} className="lab__trace">
                <h3 className="lab__trace-title">{connection.title}</h3>
                <p className="lab__trace-chain mono">{connection.steps.join(" → ")}</p>
                <Link className="link-arrow" href="/">
                  See it in the building <span aria-hidden="true">↗</span>
                </Link>
              </Reveal>
            ))}
          </div>
          <p className="mono lab__trace-note">
            These are educational diagrams of logical relationships. Detailed
            designs are produced per site after survey.
          </p>
        </div>
      </section>

      <section className="lab__components" aria-labelledby="lab-components-title">
        <div className="wrap">
          <div className="section-head">
            <p className="label">
              <span className="label__index">Parts</span>
              <span className="label__line" aria-hidden="true" />
              Component library
            </p>
            <p className="mono muted">Illustrative models — not manufacturer-exact</p>
          </div>

          <h2 className="h2 lab__section-title" id="lab-components-title">
            Equipment, recognised
            <br />
            <span className="serif-em">part by part.</span>
          </h2>
          <p className="lede lab__section-lede">
            Each entry opens the specimen it belongs to. Models are
            recognisable engineering illustrations created for this site;
            exact makes and verified specifications are confirmed per project.
          </p>

          <div className="lab__component-list">
            {componentLibrary.map((component, index) => (
              <Reveal key={component.name} delay={(index % 4) * 50} className="lab__component">
                <p className="mono lab__component-cat">{component.category}</p>
                <h3 className="lab__component-name">{component.name}</h3>
                <p className="lab__component-copy">{component.purpose}</p>
                <p className="mono lab__component-meta">
                  {component.location} — connects to {component.connections.join(", ")}
                </p>
                <a className="link-arrow" href={`#${component.systemId}`}>
                  View specimen <span aria-hidden="true">↗</span>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="lab__faq" aria-labelledby="lab-faq-title">
        <div className="wrap lab__faq-grid">
          <Reveal>
            <p className="label">
              <span className="label__index">Notes</span>
              <span className="label__line" aria-hidden="true" />
              Before you specify
            </p>
            <h2 className="h2 lab__faq-title" id="lab-faq-title">
              Practical answers,
              <br />
              not a catalogue.
            </h2>
          </Reveal>

          <Reveal delay={120}>
            <div className="lab__faq-list">
              {faqs.map((faq) => (
                <details className="lab__faq-item" key={faq.question}>
                  <summary>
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

      <section className="lab__close" aria-labelledby="lab-close-title">
        <div className="wrap lab__close-grid">
          <Reveal>
            <p className="label">
              <span className="label__index">Next</span>
              <span className="label__line" aria-hidden="true" />
              Take it to site
            </p>
            <h2 className="h2 lab__close-title" id="lab-close-title">
              The model is the easy part.
              <br />
              <span className="serif-em">The building is the work.</span>
            </h2>
          </Reveal>

          <Reveal delay={120} className="lab__close-side">
            <p>
              Tell us what the site needs to do. We will survey it, specify the
              right system and install it without leaving the next trade to
              clean up after us.
            </p>
            <Link className="btn" href="/contact">
              Brief the team <span className="btn__arrow" aria-hidden="true">↗</span>
            </Link>
            <p className="mono">
              <a href={contact.phoneHref}>{contact.phone}</a>
              {" · "}
              <a href={`mailto:${contact.emails[0]}`}>{contact.emails[0]}</a>
            </p>
          </Reveal>
        </div>
      </section>

      <div className="wrap" aria-hidden="true">
        <p className="mono" style={{ paddingBlock: "1.2rem", color: "var(--ink-faint)" }}>
          {systems.map((system) => system.name).join(" / ")}
        </p>
      </div>
    </main>
  );
}
