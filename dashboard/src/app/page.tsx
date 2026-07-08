import React from 'react';
import Link from 'next/link';

export default function LandingPage() {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-4 text-center">
      <div className="max-w-xl">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-blue-500 mb-6">BaroNet Command Center</h1>
        <p className="text-lg text-slate-400 mb-8">
          Welcome to the professional forecasting and alert console. Access localized, real-time pressure drops and nowcast storm events with GIS precision.
        </p>
        <Link href="/dashboard" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-lg transition duration-200">
          Enter Dashboard
        </Link>
      </div>
    </main>
  );
}
