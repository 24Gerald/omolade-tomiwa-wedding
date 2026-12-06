import './styles.css'

export const metadata = {
  title: 'Omolade & Tomiwa',
  description: 'Omolade and Tomiwa are getting married. Saturday, 27 February 2027, Funplex Resort, Magodo.',
  openGraph: { title: 'Omolade & Tomiwa', images: ['/media/entrance.jpg'] }
}

export const viewport = {
  themeColor: '#f3efe7',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover'
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,100..900,0..100,0..1;1,9..144,100..900,0..100,0..1&family=Montserrat:wght@400..800&family=JetBrains+Mono:wght@400..700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
