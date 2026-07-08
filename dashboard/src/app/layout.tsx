import React from 'react';
import './globals.css';

export const metadata = {
  title: 'BaroNet Professional Dashboard',
  description: 'Atmospheric pressure anomalies & flash flood warning console.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-100 min-h-screen font-sans">
        {children}
      </body>
    </html>
  );
}
