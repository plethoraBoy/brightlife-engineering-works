"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { contact, social } from "@/lib/content";
import "./contact.css";

const MESSAGE_LIMIT = 600;

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const subject = `Website enquiry — ${name}`;
    const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
    window.location.href = `mailto:${contact.emails[0]}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
    setSubmitted(true);
  };

  return (
    <main id="main" className="contact">
      <header className="contact-hero">
        <div className="wrap contact-hero__grid">
          <div>
            <p className="label">
              <span className="label__index">Contact / Chennai</span>
              <span className="label__line" aria-hidden="true" />
              The desk is open
            </p>
            <h1 className="h1 contact-hero__title">
              Tell us what
              <br />
              <span className="serif-em">the building needs.</span>
            </h1>
            <p className="lede contact-hero__lede">
              A single system, a retrofit, or a whole site — describe the
              problem in plain terms and we will arrange a survey.
            </p>
            <p className="mono contact-hero__tag">{social.tagline}</p>
          </div>

          <div className="contact-dossier">
            <p className="mono contact-dossier__label">Direct line</p>
            <a className="contact-dossier__phone" href={contact.phoneHref}>
              {contact.phone}
            </a>

            <p className="mono contact-dossier__label">Correspondence</p>
            {contact.emails.map((address) => (
              <a className="contact-dossier__mail" key={address} href={`mailto:${address}`}>
                {address}
              </a>
            ))}

            <p className="mono contact-dossier__label">Workshop</p>
            <address className="contact-dossier__address">
              {contact.address.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>

            <p className="mono contact-dossier__label">Contact</p>
            <p className="contact-dossier__person">
              {contact.person} <span className="mono">/ {contact.role}</span>
            </p>
          </div>
        </div>
      </header>

      <section className="contact-body" aria-labelledby="contact-form-title">
        <div className="wrap contact-body__grid">
          <div className="contact-notes">
            <div className="contact-note">
              <p className="mono contact-note__label">01 / What to tell us</p>
              <p className="contact-note__copy">
                The site, the systems involved and what is not working. If you
                already have drawings or a specification, send them across.
              </p>
            </div>
            <div className="contact-note">
              <p className="mono contact-note__label">02 / What happens next</p>
              <ol className="contact-route">
                <li>
                  <span className="mono">A</span>
                  We read the enquiry and call to clarify the scope.
                </li>
                <li>
                  <span className="mono">B</span>
                  We walk the site and agree what needs to change.
                </li>
                <li>
                  <span className="mono">C</span>
                  You receive a scoped proposal before any work begins.
                </li>
              </ol>
            </div>
            <div className="contact-note">
              <p className="mono contact-note__label">03 / Service area</p>
              <p className="contact-note__copy">
                Chennai and the surrounding neighbourhoods — Kolathur,
                Perangalathur, New Washermenpet, Tondiarpet, Ambattur,
                Royapuram and MKB Nagar.
              </p>
            </div>
          </div>

          <div className="contact-form-wrap">
            <form className="contact-form" onSubmit={handleSubmit}>
              <div className="contact-form__head">
                <p className="mono">Enquiry / Form 01</p>
                <span className="mono contact-form__state">
                  <i aria-hidden="true" />
                  Ready
                </span>
              </div>

              <h2 className="h2 contact-form__title" id="contact-form-title">
                Write to
                <br />
                <span className="serif-em">the desk.</span>
              </h2>

              <div className="contact-field">
                <label htmlFor="contact-name">Name</label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  required
                />
              </div>

              <div className="contact-field">
                <label htmlFor="contact-email">Email</label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  required
                />
              </div>

              <div className="contact-field">
                <label htmlFor="contact-message">Message</label>
                <textarea
                  id="contact-message"
                  name="message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="What are you looking to secure, connect or automate?"
                  rows={4}
                  maxLength={MESSAGE_LIMIT}
                  required
                  aria-describedby="contact-count"
                />
                <div className="contact-field__foot">
                  <span className="mono">All fields required</span>
                  <span className="mono" id="contact-count" aria-live="polite">
                    {message.length} / {MESSAGE_LIMIT}
                  </span>
                </div>
              </div>

              <button className="btn contact-submit" type="submit">
                Send the enquiry
                <span className="btn__arrow" aria-hidden="true">?</span>
              </button>

              {submitted && (
                <p className="contact-status" role="status" aria-live="polite">
                  Your email app should open with the enquiry filled in. If it
                  does not, write to{" "}
                  <a href={`mailto:${contact.emails[0]}`}>{contact.emails[0]}</a>{" "}
                  or call <a href={contact.phoneHref}>{contact.phone}</a>.
                </p>
              )}

              <p className="mono contact-form__foot">
                Or call <a href={contact.phoneHref}>{contact.phone}</a>
              </p>
            </form>
          </div>
        </div>
      </section>

      <section className="contact-map" aria-labelledby="contact-map-title">
        <div className="wrap">
          <div className="section-head contact-map__head">
            <p className="label">
              <span className="label__index">04</span>
              <span className="label__line" aria-hidden="true" />
              Location
            </p>
            <p className="mono" id="contact-map-title">
              New Washermenpet / Tondiarpet
            </p>
          </div>

          <div className="contact-map__grid">
            <div className="contact-map__frame">
              <iframe
                title="Map showing Brightlife Engineering Works in New Washermenpet, Chennai"
                src={contact.mapSrc}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
              <span className="mono contact-map__tag">Map / Chennai 600 081</span>
            </div>

            <aside className="contact-map__aside">
              <p className="mono contact-map__label">Find the workshop</p>
              <address className="contact-map__address">
                {contact.address.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </address>
              <a
                className="link-arrow"
                href="https://www.google.com/maps/search/?api=1&query=New+Washermenpet,+Tondiarpet,+Chennai+600081"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Google Maps <span aria-hidden="true">↗</span>
              </a>

              <svg
                className="contact-map__plan"
                viewBox="0 0 420 300"
                fill="none"
                role="img"
                aria-label="Indicative orientation diagram: the workshop sits south of Corporation Colony 2nd Street, with north at the top."
              >
                <g stroke="var(--line)" strokeWidth="1">
                  <path d="M0 84h420M0 214h420M92 0v300M318 0v300" />
                  <path d="M0 150h420" strokeDasharray="4 7" />
                </g>
                <g stroke="var(--ink)" strokeWidth="1.4">
                  <rect x="132" y="108" width="152" height="76" />
                  <rect x="150" y="124" width="52" height="44" />
                  <rect x="216" y="124" width="50" height="44" />
                </g>
                <g fill="var(--oxide)">
                  <rect x="203" y="140" width="10" height="10" />
                </g>
                <g stroke="var(--oxide)" strokeWidth="1.4">
                  <path d="M208 140V92" />
                  <circle cx="208" cy="88" r="3" fill="var(--oxide)" stroke="none" />
                </g>
                <g
                  fill="var(--ink-soft)"
                  fontFamily="var(--font-mono)"
                  fontSize="9"
                  letterSpacing="1.6"
                >
                  <text x="16" y="76">CORPORATION COLONY 2ND ST</text>
                  <text x="16" y="208">NEW WASHERMENPET</text>
                  <text x="330" y="270">N ↑</text>
                  <text x="132" y="200">WORKSHOP</text>
                  <text x="300" y="150" transform="rotate(-90 300 150)">
                    TONDIARPET
                  </text>
                </g>
                <g stroke="var(--line)" strokeWidth="1">
                  <path d="M132 100V84M284 100V84M132 192v22M284 192v22" />
                </g>
              </svg>

              <Link className="link-arrow" href="/services">
                See the systems first <span aria-hidden="true">→</span>
              </Link>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
