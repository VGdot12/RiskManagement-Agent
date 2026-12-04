import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TraceFlow ALM · Change Impact Agent (prototype)",
  description: "Prototype of an agentic requirement change impact analysis on an ALM-style dashboard.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
