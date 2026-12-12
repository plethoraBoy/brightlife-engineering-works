import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { IBM_Plex_Mono, Instrument_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-instrument-serif",
});

const sans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-instrument-sans",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-plex-mono",
});

const siteUrl = "https://brightlife-engineering-works.vercel.app";
const title = "BrightLife Engineering Works — Systems, live on site | Chennai";

const localBusinessJsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: "Brightlife Engineering Works",
  url: siteUrl,
  foundingDate: "2018",
  telephone: "+91 78454 16478",
  email: "brightlifeengineering@gmail.com",
  slogan: "Systems, live on site.",
  address: {
    "@type": "PostalAddress",
    streetAddress: "5/3 Market Farm, Corporation Colony 2nd St, New Washermenpet, Tondiarpet",
    addressLocality: "Chennai",
    addressRegion: "Tamil Nadu",
    postalCode: "600081",
    addressCountry: "IN",
  },
  areaServed: [
    "Kolathur",
    "Perangalathur",
    "New Washermenpet",
    "Tondiarpet",
    "Ambattur",
    "Royapuram",
    "MKB Nagar",
  ],
  sameAs: ["https://www.instagram.com/brightlife_engineering_works/"],
};
const description =
  "BrightLife Engineering Works designs, installs and maintains electrical, CCTV, access control, networking, automation, fire safety and MEP systems across Chennai.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: "%s / BrightLife Engineering Works",
  },
  description,
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
  keywords: [
    "BrightLife Engineering Works",
    "electrical works Chennai",
    "CCTV Chennai",
    "access control Chennai",
    "structured cabling",
    "home automation",
    "hotel automation",
    "fire alarm systems",
    "MEP engineering",
    "Chennai",
  ],
  openGraph: {
    title,
    description,
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "BrightLife Engineering Works",
    images: [
      {
        url: "/og-hero.svg",
        width: 1200,
        height: 630,
        alt: "BrightLife Engineering Works — a cutaway architectural model of a building with its engineering systems exposed",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og-hero.svg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#f2efe8",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
        />
        <SiteNav />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
