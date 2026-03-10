import type { Metadata } from "next";
import { JetBrains_Mono, Inter } from "next/font/google";
import "./globals.css";
import { GaiiaConnectionProvider } from "@/contexts/GaiiaConnectionContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "gaiia Pulse — ISP Operator Dashboard",
  description:
    "Real-time operational dashboard for ISP operators powered by the gaiia API",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}
      >
        <GaiiaConnectionProvider>
          {children}
        </GaiiaConnectionProvider>
      </body>
    </html>
  );
}
