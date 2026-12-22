import Link from "next/link";
import { contact, social } from "@/lib/content";
import "./SiteFooter.css";

const nav = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Electrical", href: "/electrical" },
  { label: "Projects", href: "/projects" },
  { label: "Contact", href: "/contact" },
];

export default function SiteFooter() {
  return (
    <footer className="foot">
      <div className="foot__inner">
        <div className="foot__top">
          <div className="foot__brand">
            <p className="mono foot__eyebrow">Brightlife Engineering Works / Chennai · Est. 2018</p>
            <p className="foot__statement">
              Electrical works, security, networks and automation — designed,
              installed and held to account by one team.
              <br />
              <span className="serif-em">Available for projects.</span>
            </p>
          </div>

          <div className="foot__cols">
            <div className="foot__col">
              <p className="mono foot__label">Navigate</p>
              {nav.map((item) => (
                <Link key={item.href} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="foot__col">
              <p className="mono foot__label">Direct</p>
              <a href={contact.phoneHref}>{contact.phone}</a>
              {contact.emails.map((email) => (
                <a key={email} href={`mailto:${email}`}>
                  {email}
                </a>
              ))}
              <a href={social.url} target="_blank" rel="noopener noreferrer">
                Instagram ↗
              </a>
            </div>

            <div className="foot__col foot__col--address">
              <p className="mono foot__label">Workshop</p>
              <address>
                {contact.address.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </address>
            </div>
          </div>
        </div>

        <p className="foot__wordmark" aria-hidden="true">
          Brightlife
        </p>

        <div className="foot__base">
          <span className="mono">© {new Date().getFullYear()} Brightlife Engineering Works</span>
          <span className="mono">{contact.person} / {contact.role}</span>
          <span className="mono foot__base-quote">{social.tagline}</span>
        </div>
      </div>
    </footer>
  );
}
