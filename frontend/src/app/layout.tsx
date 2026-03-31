import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'TaskForge',
  description: 'Production-ready task management SaaS built with Next.js, Express, PostgreSQL, and Prisma.',
};

export const viewport: Viewport = {
  themeColor: '#fff7ed',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
