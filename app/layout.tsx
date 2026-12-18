import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LIVE AI DJ // Autonomous Broadcast',
  description: 'An autonomous AI DJ that searches, beatmatches and mixes real tracks live on stage.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="antialiased flex flex-col justify-between min-h-screen">{children}</body>
    </html>
  );
}
