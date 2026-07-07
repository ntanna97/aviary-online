import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Aviary — play online",
  description: "A distraction-free bird engine-builder you can play with friends across phones.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
