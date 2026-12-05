import Link from "next/link";
import ServicesLab from "@/components/lab/ServicesLab";
import Reveal from "@/components/Reveal";
import { capabilities, contact, faqs, systems } from "@/lib/content";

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
                  <p>{faq.answer}</p>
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
