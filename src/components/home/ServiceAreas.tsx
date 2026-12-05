"use client";

import { useState } from "react";
import Link from "next/link";
import { contact, serviceAreas } from "@/lib/content";

export default function ServiceAreas() {
  const [selected, setSelected] = useState(serviceAreas[0]);

  return (
    <div className="home-areas-explorer">
      <div className="home-areas__buttons" role="group" aria-label="Choose a service location">
        {serviceAreas.map((area) => (
          <button
            key={area}
            type="button"
            className={`home-area-btn${selected === area ? " is-active" : ""}`}
            aria-pressed={selected === area}
            onClick={() => setSelected(area)}
          >
            {area}
          </button>
        ))}
      </div>

      <div className="home-areas__detail" aria-live="polite">
        <p className="mono home-areas__detail-label">Listed service location</p>
        <h3 className="h3 home-areas__detail-title">{selected}</h3>
        <p className="home-areas__detail-copy">
          Tell us the site and the system you need — electrical, CCTV, network,
          automation, fire or MEP. We confirm the scope and visit plan on
          enquiry; no coverage radius or response time is promised here.
        </p>
        <p className="mono home-areas__detail-note">
          {selected === "New Washermenpet" || selected === "Tondiarpet"
            ? "Our workshop is in this part of Chennai — 5/3 Market Farm, Corporation Colony 2nd St, Chennai 600 081."
            : "Service location shown as listed by the company. Office address is in New Washermenpet, Tondiarpet."}
        </p>
        <div className="home-areas__detail-actions">
          <a className="link-arrow" href={contact.phoneHref}>
            Call {contact.phone} <span aria-hidden="true">↗</span>
          </a>
          <Link className="link-arrow" href="/contact">
            Open an enquiry <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
