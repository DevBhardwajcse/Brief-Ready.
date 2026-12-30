import type { Metadata } from 'next';
import { Inter, Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Brief-Ready — Grounded Technical Scoping',
  description:
    'Zero-login grounded technical scoping workspace that separates verbatim client facts, ambiguous wording, missing kickoff decisions, and refused assumptions.',
  openGraph: {
    title: 'Brief-Ready — Grounded Technical Scoping',
    description:
      'Zero-login grounded technical scoping workspace that separates verbatim client facts, ambiguous wording, missing kickoff decisions, and refused assumptions.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Brief-Ready — Grounded Technical Scoping',
    description:
      'Zero-login grounded technical scoping workspace that separates verbatim client facts, ambiguous wording, missing kickoff decisions, and refused assumptions.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
