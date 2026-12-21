import './globals.css';
import Providers from './providers';

export const metadata = {
  title: 'ZEBRAKRIBB',
  description: 'Zebrafish Room · Zebrafish Lab',
  appleWebApp: { capable: true, title: 'ZEBRAKRIBB', statusBarStyle: 'default' },
  icons: { apple: '/icons/apple-touch-icon.png' }
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#F5EFE6' };

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=swap" />
      </head>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
