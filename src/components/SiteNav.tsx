"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { contact } from "@/lib/content";
import "./SiteNav.css";

const links = [
  { label: "Index", href: "/" },
  { label: "Electrical", href: "/electrical" },
  { label: "Systems", href: "/services" },
  { label: "Remit", href: "/#remit" },
  { label: "Brief", href: "/#brief" },
  { label: "Contact", href: "/contact" },
];

export default function SiteNav() {
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header className={`nav${solid || pathname !== "/" ? " nav--solid" : ""}`}>
        <div className="nav__inner">
          <Link className="nav__brand" href="/">
            <span className="nav__mark" aria-hidden="true">
              <span />
              <span />
            </span>
            <span className="nav__name">
              <span className="nav__name-main">Brightlife</span>
              <span className="nav__name-sub">Engineering Works</span>
            </span>
          </Link>

          <nav className="nav__links" aria-label="Primary">
            {links.map((link) => {
              const active =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="nav__link"
                  aria-current={active ? "page" : undefined}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="nav__right">
            <a className="nav__phone" href={contact.phoneHref}>
              <span className="nav__phone-label">Chennai</span>
              {contact.phone}
            </a>
            <button
              type="button"
              className={`nav__toggle${open ? " is-open" : ""}`}
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? "Close menu" : "Open menu"}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <div
        id="site-menu"
        className={`menu${open ? " is-open" : ""}`}
        aria-hidden={!open}
        inert={open ? undefined : true}
      >
        <div className="menu__inner">
          <nav className="menu__nav" aria-label="Menu">
            {links.map((link, index) => (
              <Link
                key={link.href}
                href={link.href}
                className="menu__link"
                onClick={() => setOpen(false)}
              >
                <span className="mono menu__link-index">0{index + 1}</span>
                <span className="menu__link-label">{link.label}</span>
                <span className="menu__link-arrow" aria-hidden="true">
                  ↗
                </span>
              </Link>
            ))}
          </nav>

          <div className="menu__foot">
            <div>
              <p className="mono menu__foot-label">Direct line</p>
              <a href={contact.phoneHref}>{contact.phone}</a>
            </div>
            <div>
              <p className="mono menu__foot-label">Email</p>
              {contact.emails.map((email) => (
                <a key={email} href={`mailto:${email}`}>
                  {email}
                </a>
              ))}
            </div>
            <div>
              <p className="mono menu__foot-label">Desk</p>
              <address>
                {contact.address.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </address>
            </div>
          </div>

          <p className="mono menu__note">
            Electrical · Security · Network · Fire · Automation · MEP
          </p>
        </div>
      </div>
    </>
  );
}
