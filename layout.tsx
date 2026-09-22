import "./globals.css";
import type { Metadata, Viewport } from "next";

const APP_NAME = "Aviary";
const APP_TITLE = "Aviary — play online";
const APP_DESCRIPTION =
  "A distraction-free bird engine-builder you can play with friends across phones.";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: APP_TITLE,
  description: APP_DESCRIPTION,
  manifest: "/manifest.webmanifest",
  // iOS ignores the manifest for these — they only come from meta/link tags.
  appleWebApp: {
    capable: true,
    // Shown under the icon on the home screen, so keep it short.
    title: APP_NAME,
    // "default" keeps dark status-bar text, which is readable on the light
    // theme. Switching to "black-translucent" would put the page under the
    // notch — the safe-area padding in globals.css already allows for that.
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    // Opaque, square-cornered PNG — iOS applies its own rounding and would
    // render transparency as black.
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the page paint into the notch / home-indicator area; the safe-area
  // insets in globals.css keep content out of it.
  viewportFit: "cover",
  // Overwritten at runtime by useTheme() when a darker theme is picked.
  themeColor: "#FBFAF7",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
