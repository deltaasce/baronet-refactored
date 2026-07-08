import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';

const mapHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    body { margin: 0; padding: 0; }
    #map { width: 100%; height: 100vh; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map').setView([37.78825, -122.4324], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);

    var userMarker = null;

    document.addEventListener("message", function(event) {
      try {
        var data = JSON.parse(event.data);
        if (data.type === 'location') {
          var lat = data.lat;
          var lng = data.lng;
          
          if (userMarker) {
            userMarker.setLatLng([lat, lng]);
          } else {
            userMarker = L.circleMarker([lat, lng], {
              radius: 8,
              fillColor: "#ef4444",
              color: "#fff",
              weight: 2,
              opacity: 1,
              fillOpacity: 1
            }).addTo(map);
            userMarker.bindPopup('<b>You are here</b>');
          }
          map.setView([lat, lng], 14);
        }
      } catch (e) {}
    });

    // H3 hex zone placeholder polygons
    var hex1 = L.polygon([
      [37.8025, -122.4424], [37.7950, -122.4524],
      [37.7850, -122.4474], [37.7825, -122.4324],
      [37.7900, -122.4224], [37.7975, -122.4274]
    ], { color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.3, weight: 2 }).addTo(map);
    hex1.bindPopup('<b>Zone A-7</b><br>Pressure: 1013.2 hPa');

    var hex2 = L.polygon([
      [37.7975, -122.4274], [37.7900, -122.4224],
      [37.7825, -122.4124], [37.7850, -122.3974],
      [37.7950, -122.4024], [37.8025, -122.4124]
    ], { color: '#8b5cf6', fillColor: '#8b5cf6', fillOpacity: 0.3, weight: 2 }).addTo(map);
    hex2.bindPopup('<b>Zone B-3</b><br>Pressure: 1012.8 hPa');

    var hex3 = L.polygon([
      [37.7825, -122.4324], [37.7750, -122.4424],
      [37.7650, -122.4374], [37.7625, -122.4224],
      [37.7700, -122.4124], [37.7775, -122.4174]
    ], { color: '#06b6d4', fillColor: '#06b6d4', fillOpacity: 0.3, weight: 2 }).addTo(map);
    hex3.bindPopup('<b>Zone C-1</b><br>Pressure: 1013.5 hPa');
  </script>
</body>
</html>
`;

export const StormMap = () => {
  const webviewRef = useRef<any>(null);

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      let location = await Location.getCurrentPositionAsync({});
      if (webviewRef.current) {
        const payload = JSON.stringify({ 
          type: 'location', 
          lat: location.coords.latitude, 
          lng: location.coords.longitude 
        });
        const injectScript = `
          document.dispatchEvent(new MessageEvent('message', {
            data: '${payload}'
          }));
          true;
        `;
        webviewRef.current.injectJavaScript(injectScript);
      }
    })();
  }, []);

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
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
});
