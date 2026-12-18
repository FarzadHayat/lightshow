import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "lightshow",
  description: "Synchronised crowd light shows on phone screens",
  applicationName: "lightshow",
  // iOS ignores the manifest's display mode: these make "Add to Home Screen"
  // open full screen like an installed app.
  appleWebApp: {
    capable: true,
    title: "lightshow",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
