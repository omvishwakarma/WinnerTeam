import type { Metadata, Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Winner's Team", template: "%s · Winner's Team" },
  description: "Winner's Team calling desk for admins, team leaders, and executives.",
  applicationName: "Winner's Team",
  appleWebApp: {
    capable: true,
    title: "Winner's Team",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#1b3d30",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${fraunces.variable} h-full`}>
      <body className="min-h-full bg-paper font-sans text-ink antialiased">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
