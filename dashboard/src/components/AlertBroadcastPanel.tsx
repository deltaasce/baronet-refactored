'use client';
import React, { useState } from 'react';
import { useDashboard } from '../context/DashboardContext';

export default function AlertBroadcastPanel() {
  const { targetPolygon, targetH3Indices } = useDashboard();
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleBroadcast = async () => {
    if (!targetPolygon || targetH3Indices.length === 0) {
      alert('Please draw a polygon on the map first to target an area.');
      return;
    }

    setLoading(true);
    try {
      // Assuming a Next.js API proxy or directly hitting the Cloud Function endpoint
      const res = await fetch('/api/broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          polygon: targetPolygon,
          message: message,
          tier: 'CRITICAL',
          expiresInMinutes: 60
        })
      });
      
      const data = await res.json();
      if (res.ok) {
        alert('Alert broadcasted successfully! Alert ID: ' + data.alertId);
        setMessage('');
      } else {
        alert('Broadcast failed: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      console.error(err);
      alert('Error broadcasting alert');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border-t border-slate-800 pt-6">
      <h3 className="text-sm font-semibold text-slate-300 mb-3">Broadcast Alert</h3>
      <div className="text-xs text-blue-400 mb-3">
        {targetH3Indices.length > 0 ? (
          <p>Targeting {targetH3Indices.length} Hex Grids</p>
        ) : (
          <p>No area selected (Draw on map)</p>
        )}
      </div>
      <textarea 
        className="w-full bg-slate-950 border border-slate-850 rounded p-2 text-xs text-slate-200 mb-3 resize-none focus:outline-none focus:border-blue-500" 
        placeholder="Enter warning notification content..."
        rows={3}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <button 
        onClick={handleBroadcast}
        disabled={loading || targetH3Indices.length === 0}
        className={`w-full py-2 rounded text-xs font-bold transition ${loading || targetH3Indices.length === 0 ? 'bg-slate-600 text-slate-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700 text-white'}`}
      >
        {loading ? 'BROADCASTING...' : 'TRIGGER BROADCAST'}
      </button>
    </div>
  );
}
