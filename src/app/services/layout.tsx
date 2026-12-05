import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Systems",
  description:
    "Electrical, security, network, fire, automation and MEP — six coordinated disciplines specified, installed and maintained as one environment.",
};

export default function ServicesLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <>{children}</>;
}
