import './hub.css';
import type { Metadata } from 'next';
const indexable = process.env.VERCEL_ENV === 'production' && !process.env.NEXT_PUBLIC_HUB_APP_URL;
export const metadata: Metadata = {
  title: 'Singularity Hub',
  description: 'Trace the ideas, interviews, research, releases and forecasts shaping AI.',
  robots: { index: indexable, follow: indexable },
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
