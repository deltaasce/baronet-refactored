import React, { useState, useEffect, useRef, useMemo } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { usePressureStore } from '../../store/usePressureStore';
import { latLngToCell, cellToBoundary, gridDisk } from 'h3-js';
import { useWeatherStore } from '../../store/useWeatherStore';

/**
 * StormMap — renders a Leaflet map inside a WebView.
 * Displays the user's location and H3 hex grid aggregation data from the pressure store.
 * Falls back to the user's location-centered map when no aggregation data exists.
 */
const buildMapHtml = () => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    body { margin: 0; padding: 0; }
    #map { width: 100%; height: 100vh; }
    .info-box {
      background: rgba(15,23,42,0.9);
      color: #F8FAFC;
      padding: 8px 12px;
      border-radius: 8px;
      font-family: sans-serif;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map').setView([20.5937, 78.9629], 5);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);

    var userMarker = null;
    var hexLayers = [];

    function clearHexLayers() {
      hexLayers.forEach(function(l) { map.removeLayer(l); });
      hexLayers = [];
    }

    var weatherHexLayers = [];
    function clearWeatherHexLayers() {
      weatherHexLayers.forEach(function(l) { map.removeLayer(l); });
      weatherHexLayers = [];
    }

    function getTierColor(meanDelta) {
      if (meanDelta <= -3.0) return { color: '#EF4444', fill: 'rgba(239,68,68,0.4)' };
      if (meanDelta <= -1.0) return { color: '#F97316', fill: 'rgba(249,115,22,0.4)' };
      if (meanDelta < 0) return { color: '#F59E0B', fill: 'rgba(245,158,11,0.4)' };
      return { color: '#3B82F6', fill: 'rgba(59,130,246,0.25)' };
    }

    function getWeatherColor(conditions) {
      var c = (conditions || '').toLowerCase();
      if (c.includes('rain') || c.includes('storm') || c.includes('thunder') || c.includes('drizzle') || c.includes('monsoon')) {
        return { color: '#3B82F6', fill: 'rgba(59,130,246,0.3)' };
      }
      if (c.includes('cloud') || c.includes('overcast') || c.includes('fog') || c.includes('mist')) {
        return { color: '#64748B', fill: 'rgba(148,163,184,0.3)' };
      }
      if (c.includes('clear') || c.includes('sunny')) {
        return { color: '#F97316', fill: 'rgba(249,115,22,0.3)' };
      }
      if (c.includes('haze') || c.includes('smoke') || c.includes('dust')) {
        return { color: '#EAB308', fill: 'rgba(250,204,21,0.3)' };
      }
      return { color: '#14B8A6', fill: 'rgba(20,184,166,0.3)' };
    }

    document.addEventListener("message", function(event) {
      try {
        var data = JSON.parse(event.data);
        if (data.type === 'location') {
          var lat = data.lat;
          var lng = data.lng;
          var popupContent = '<b>You are here</b>';
          if (data.pressure) {
            popupContent += '<br>Pressure: ' + Number(data.pressure).toFixed(2) + ' hPa';
          }
          if (userMarker) {
            userMarker.setLatLng([lat, lng]);
            if (userMarker.getPopup()) {
              userMarker.getPopup().setContent(popupContent);
            } else {
              userMarker.bindPopup(popupContent);
            }
          } else {
            userMarker = L.circleMarker([lat, lng], {
              radius: 8,
              fillColor: "#3B82F6",
              color: "#fff",
              weight: 2,
              opacity: 1,
              fillOpacity: 1
            }).addTo(map);
            userMarker.bindPopup(popupContent);
            map.setView([lat, lng], 14);
          }
        }

        if (data.type === 'aggregations') {
          clearHexLayers();
          if (data.hexes && data.hexes.length > 0) {
            data.hexes.forEach(function(hex) {
              var tierStyle = getTierColor(hex.meanDelta || 0);
              var poly = L.polygon(hex.boundary, {
                color: tierStyle.color,
                fillColor: tierStyle.fill,
                fillOpacity: 0.5,
                weight: 2
              }).addTo(map);
              poly.bindPopup(
                '<div class="info-box">' +
                '<b>Zone ' + (hex.h3Index ? hex.h3Index.slice(-4) : '?') + '</b><br>' +
                'Δ Pressure: ' + (hex.meanDelta || 0).toFixed(2) + ' hPa<br>' +
                'Reports: ' + (hex.count || 0) +
                '</div>'
              );
              hexLayers.push(poly);
            });
          }
        }

        if (data.type === 'weatherHexes') {
          clearWeatherHexLayers();
          if (data.hexes && data.hexes.length > 0) {
            var wColors = getWeatherColor(data.weather.conditions);
            data.hexes.forEach(function(hex) {
              var poly = L.polygon(hex.boundary, {
                color: wColors.color,
                fillColor: wColors.fill,
                fillOpacity: 0.5,
                weight: 2
              }).addTo(map);
              poly.bindPopup(
                '<div class="info-box">' +
                '<b>\uD83D\uDCCD Your Area</b><br>' +
                '\uD83C\uDF21\uFE0F ' + data.weather.temp + '\u00B0C<br>' +
                '\uD83D\uDCA7 ' + data.weather.humidity + '% Humidity<br>' +
                '\u2600\uFE0F ' + data.weather.conditions + '<br>' +
                '\uD83D\uDCA8 ' + (data.weather.windSpeed || 0) + ' km/h' +
                '</div>'
              );
              weatherHexLayers.push(poly);
            });
          }
        }
      } catch (e) {}
    });
  </script>
</body>
</html>
`;

export const StormMap = () => {
  const webviewRef = useRef<any>(null);
  const aggregations = usePressureStore((state: any) => state.aggregations) || [];
  const currentPressure = usePressureStore((state: any) => state.currentPressure);
  const currentWeather = useWeatherStore((state: any) => state.currentWeather);
  const mapHtml = useMemo(() => buildMapHtml(), []);
  const [userLoc, setUserLoc] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const location = await Location.getCurrentPositionAsync({});
      setUserLoc({ lat: location.coords.latitude, lng: location.coords.longitude });
    })();
  }, []);

  useEffect(() => {
    if (webviewRef.current && userLoc) {
      const payload = JSON.stringify({ 
        type: 'location', 
        lat: userLoc.lat, 
        lng: userLoc.lng,
        pressure: currentPressure
      });
      const injectScript = `
        document.dispatchEvent(new MessageEvent('message', {
          data: '${payload}'
        }));
        true;
      `;
      webviewRef.current.injectJavaScript(injectScript);
    }
  }, [userLoc, currentPressure]);

  // Push aggregation data to the map when it changes
  useEffect(() => {
    if (!webviewRef.current || !aggregations || aggregations.length === 0) return;

    // We need to convert h3 indices to boundary coordinates
    // This is done JS-side to avoid loading h3-js in the WebView
    try {
      const { cellToBoundary } = require('h3-js');
      const hexes = aggregations.map((agg: any) => {
        const boundary = cellToBoundary(agg.h3Index);
        return {
          h3Index: agg.h3Index,
          boundary: boundary.map(([lat, lng]: [number, number]) => [lat, lng]),
          meanDelta: agg.meanDelta || 0,
          count: agg.count || 0,
        };
      });

      const payload = JSON.stringify({ type: 'aggregations', hexes });
      const injectScript = `
        document.dispatchEvent(new MessageEvent('message', {
          data: ${JSON.stringify(payload)}
        }));
        true;
      `;
      webviewRef.current.injectJavaScript(injectScript);
    } catch (e) {
      // h3-js not available or invalid index, silently skip
    }
  }, [aggregations]);

  useEffect(() => {
    if (!webviewRef.current || !userLoc) return;

    try {
      const centerCell = latLngToCell(userLoc.lat, userLoc.lng, 9);
      const neighbors = gridDisk(centerCell, 1);
      const weatherData = currentWeather || {
        temp: 32,
        humidity: 80,
        conditions: 'Monsoon Rain',
        windSpeed: 15,
      };
      const weatherHexes = neighbors.map((cell: string) => ({
        h3Index: cell,
        boundary: cellToBoundary(cell).map(([lat, lng]: [number, number]) => [lat, lng]),
      }));

      const payload = JSON.stringify({
        type: 'weatherHexes',
        hexes: weatherHexes,
        weather: weatherData,
      });

      const injectScript = `
        document.dispatchEvent(new MessageEvent('message', {
          data: ${JSON.stringify(payload)}
        }));
        true;
      `;
      webviewRef.current.injectJavaScript(injectScript);
    } catch (e) {
      // h3-js error in weather hex computation
    }
  }, [userLoc, currentWeather]);

  return (
    <View style={styles.container}>
      <WebView
        ref={webviewRef}
        source={{ html: mapHtml }}
        style={styles.map}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        originWhitelist={['*']}
        scrollEnabled={false}
      />
      {aggregations.length === 0 && (
        <View style={styles.noDataBanner}>
          <Text style={styles.noDataText}>📡 No network data yet — your readings will appear once aggregated</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  noDataBanner: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(15,23,42,0.85)',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  noDataText: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
  },
});
