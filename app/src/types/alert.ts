export interface AlertPayload {
  alertId: string;
  h3Indices: string[];
  tier: 'YELLOW' | 'ORANGE' | 'RED';
  message: string;
  score: number;
  delta?: number;
}
