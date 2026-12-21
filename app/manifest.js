export default function manifest() {
  return {
    name: 'ZEBRAKRIBB',
    short_name: 'ZEBRAKRIBB',
    description: 'Zebrafish Room · Zebrafish Lab',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F5EFE6',
    theme_color: '#F5EFE6',
    lang: 'ko',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  };
}
