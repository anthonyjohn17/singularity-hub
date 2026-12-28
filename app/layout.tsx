import './hub.css';
import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Singularity Hub',
  description: 'Trace the ideas, interviews, research, releases and forecasts shaping AI.',
  robots: { index: false, follow: false },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="/design/editorial.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
