import type { Metadata } from "next";
import {NextIntlClientProvider} from 'next-intl';
import {getLocale, getMessages} from 'next-intl/server';
import "./globals.css";
import LenisProvider from "@/components/providers/LenisProvider";

export const metadata: Metadata = {
  title: "ScamShield — AI-Powered Scam Detection",
  description: "Analyze call transcripts and SMS in real-time to detect digital arrest scams, UPI fraud, and phishing attacks. Built for India's digital safety.",
  keywords: ["scam detection", "digital arrest", "UPI fraud", "cyber crime India", "AI safety"],
  authors: [{ name: "ScamShield" }],
  openGraph: {
    title: "ScamShield — AI-Powered Scam Detection",
    description: "Real-time analysis of call transcripts for digital arrest scams and UPI fraud",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=Inter:ital,opsz,wght@0,14..32,300;0,14..32,400;0,14..32,500;0,14..32,600;0,14..32,700;1,14..32,400&family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;1,400&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={`antialiased bg-bg-base text-text-primary ${locale === 'hi' ? 'font-devanagari' : ''}`}>
        <NextIntlClientProvider messages={messages}>
          <LenisProvider>
            {children}
          </LenisProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
