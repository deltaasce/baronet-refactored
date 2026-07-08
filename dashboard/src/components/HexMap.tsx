'use client';

import React, { useEffect, useState, useMemo } from 'react';
import DeckGL from '@deck.gl/react';
// @ts-expect-error missing types
import { H3HexagonLayer } from '@deck.gl/geo-layers';
import Map from 'react-map-gl';
import { useDashboard } from '../context/DashboardContext';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';
import DrawControl from './DrawControl';
import { polygonToCells } from 'h3-js';

interface GridAggregation {
  id: string;
  h3Index: string;
  meanDelta: number;
  count: number;
  windowStart: number;
  windowEnd: number;
}

const MAPBOX_ACCESS_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || 'pk.eyJ1IjoiZHVtbXkiLCJhIjoiY2R1bW15In0.dummy'; // Provide a dummy or actual token

export default function HexMap() {
  const [realtimeData, setRealtimeData] = useState<GridAggregation[]>([]);
  const [historyData, setHistoryData] = useState<GridAggregation[]>([]);
  const [tooltip, setTooltip] = useState<any>(null);
  const { currentTimestamp, isReplaying, replayRange, setTargetPolygon, setTargetH3Indices } = useDashboard();

  // Fetch real-time SSE
  useEffect(() => {
    if (isReplaying) return;

    const eventSource = new EventSource('/api/realtime');

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setRealtimeData(data);
      } catch (e) {
        console.error('Error parsing SSE data', e);
      }
    };

    return () => {
      eventSource.close();
    };
  }, [isReplaying]);

  // Fetch History if replaying and range is set
  useEffect(() => {
    if (isReplaying && replayRange) {
      fetch(`/api/history?start=${replayRange[0]}&end=${replayRange[1]}`)
        .then((res) => res.json())
        .then((data) => {
          if (!data.error) {
            setHistoryData(data);
          }
        })
        .catch(console.error);
    }
  }, [isReplaying, replayRange]);

  const activeData = useMemo(() => {
    if (isReplaying && currentTimestamp) {
      return historyData.filter(
        (d) => d.windowStart <= currentTimestamp && d.windowEnd > currentTimestamp
      );
    }
    return realtimeData;
  }, [realtimeData, historyData, isReplaying, currentTimestamp]);

  const hexLayer = new H3HexagonLayer({
    id: 'h3-hexagon-layer',
    data: activeData,
    pickable: true,
    wireframe: false,
    filled: true,
    extruded: true,
    elevationScale: 20,
    getHexagon: (d: GridAggregation) => d.h3Index,
    getFillColor: (d: GridAggregation) => {
      if (d.meanDelta < -3) return [239, 68, 68, 200];
      if (d.meanDelta < -1) return [245, 158, 11, 200];
      return [16, 185, 129, 100];
    },
    getElevation: (d: GridAggregation) => Math.abs(d.meanDelta) * 100,
    onHover: (info: any) => setTooltip(info.object ? info : null),
  });

  const handleDrawCreate = (e: { features: any[] }) => {
    const feature = e.features[0];
    if (feature && feature.geometry.type === 'Polygon') {
      const polygon = feature.geometry.coordinates;
      setTargetPolygon(feature.geometry);
      // Ensure winding order or basic conversion if needed, but polygonToCells takes array of rings
      const indices = polygonToCells(polygon, 9);
      setTargetH3Indices(indices);
    }
  };

  const handleDrawDelete = () => {
    setTargetPolygon(null);
    setTargetH3Indices([]);
  };

  return (
    <div className="relative w-full h-full bg-slate-950">
      <DeckGL
        initialViewState={{
          longitude: -95.3698, // default Houston or US center
          latitude: 29.7604,
          zoom: 6,
          pitch: 45,
          bearing: 0,
        }}
        controller={true}
        layers={[hexLayer]}
        getCursor={() => 'crosshair'}
      >
        <Map
          mapStyle="mapbox://styles/mapbox/dark-v11"
          mapboxAccessToken={MAPBOX_ACCESS_TOKEN}
        >
          <DrawControl 
            position="top-right"
            displayControlsDefault={false}
            controls={{
              polygon: true,
              trash: true
            }}
            onCreate={handleDrawCreate}
            onUpdate={handleDrawCreate}
            onDelete={handleDrawDelete}
          />
        </Map>
      </DeckGL>

      {tooltip && tooltip.object && (
        <div
          className="absolute z-10 p-2 bg-slate-900 border border-slate-700 rounded shadow-lg text-xs text-white pointer-events-none"
          style={{ top: tooltip.y, left: tooltip.x }}
        >
          <div><strong>H3 Index:</strong> {tooltip.object.h3Index}</div>
          <div><strong>Mean Delta:</strong> {tooltip.object.meanDelta.toFixed(2)} hPa</div>
          <div><strong>Readings:</strong> {tooltip.object.count}</div>
        </div>
      )}
    </div>
  );
}
