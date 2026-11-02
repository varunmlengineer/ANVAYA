import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'ANVAYA | Federated Trust Evaluation',
  description:
    'Privacy-preserving federated learning trust evaluation platform for multi-hospital clinical risk models.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-obsidian font-sans text-paper antialiased">{children}</body>
    </html>
  );
}