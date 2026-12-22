import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://sentry365.ai"),
  title: "Sentry365.ai | Enterprise AI Video Intelligence Platform",
  description:
    "Beyond Surveillance. Into Intelligence. Sentry365.ai transforms your existing IP camera infrastructure into an intelligent, cyber-resilient operational platform — AI video intelligence, natural-language search, and enterprise cybersecurity. A 365 Security Management Group platform.",
  keywords: [
    "AI video intelligence",
    "AI surveillance software",
    "enterprise video management",
    "video analytics platform",
    "AI security camera software",
    "cybersecurity surveillance",
    "Sentry365",
    "365 Security Management Group",
  ],
  openGraph: {
    title: "Sentry365.ai — Beyond Surveillance. Into Intelligence.",
    description:
      "Enterprise AI Video Intelligence & Cybersecurity Platform. Modernize your existing cameras into an intelligent operational ecosystem.",
    type: "website",
    locale: "en_US",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
