export interface PressureReading {
  pressure: number;
  timestamp: number;
}

export interface PressureBatch {
  readings: PressureReading[];
  deviceId: string;
  h3Index: string;
  delta?: PressureDelta;
}

export type DeltaClassification = 'STABLE' | 'NOTABLE' | 'SEVERE' | 'EXTREME';
export type Trend = 'falling' | 'rising' | 'stable';

export interface PressureDelta {
  deltaHPa: number;
  durationMs: number;
  startPressure: number;
  endPressure: number;
  trend: Trend;
  classification?: DeltaClassification;
}

export interface UploadPayload {
  v: number;
  deviceId: string;
  h3: string;
  ts: number;
  readings: { p: number; t: number }[];
  delta?: PressureDelta | null;
  filtered: boolean;
  filterReason: string | null;
}
