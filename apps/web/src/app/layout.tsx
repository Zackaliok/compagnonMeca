import type { Metadata } from 'next';
import { JetBrains_Mono, Manrope, Space_Grotesk } from 'next/font/google';

import { AppShell } from '@/components/AppShell';
import { THEME_BOOTSTRAP_SCRIPT } from '@/theme/theme-preference';

import './globals.css';
import { Providers } from './providers';

/** Titles, figures, buttons — anything meant to feel stamped rather than written. */
const spaceGrotesk = Space_Grotesk({
  variable: '--font-space-grotesk',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
});

/** Prose: labels, descriptions, the sentences the app says to the user. */
const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin'],
});

/** Every number: compteurs, échéances, dates, coûts. */
const jetBrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'compagnonMeca',
  description: 'Gestion de flotte de véhicules et historique mécanique',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: the script below adds a `dark` class to
    // this element before React ever sees it, which would otherwise read
    // as a server/client mismatch.
    <html
      lang="fr"
      className={`${spaceGrotesk.variable} ${manrope.variable} ${jetBrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="min-h-full bg-background text-foreground">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
