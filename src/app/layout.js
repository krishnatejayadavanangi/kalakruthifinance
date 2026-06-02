import './globals.css';

export const metadata = {
  title: 'Kalakruthi CMR — Premium Studio',
  description: 'Premium Wedding Photography & Videography Management',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}