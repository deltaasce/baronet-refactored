# API Contract Reference

## Mobile App -> Cloud Functions

### `POST /ingestPressure`
Accepts batched barometric readings from the foreground service.
- **Request Body**:
```json
{
  "v": 1,
  "deviceId": "550e8400-e29b-41d4-a716-446655440000",
  "h3": "89283082837ffff",
  "ts": 1720000000000,
  "readings": [
    {"p": 1013.2, "t": 1720000000},
    {"p": 1013.1, "t": 1720000005}
  ],
  "delta": {"d": -3.5, "dur": 900000, "class": "SEVERE"},
  "filtered": false,
  "filterReason": null
}
```

### `GET /weather?h3={h3Index}`
Returns OpenWeather conditions for the specific grid cell.
