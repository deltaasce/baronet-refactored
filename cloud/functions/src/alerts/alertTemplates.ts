export const getAlertTemplate = (tier: string) => {
  if (tier === 'RED') {
    return 'IMMEDIATE FLOOD RISK. Extreme pressure drop detected in your block.';
  } else if (tier === 'ORANGE') {
    return 'Storm likely in 1 hour. Elevated pressure drops detected.';
  }
  return 'Subtle atmospheric anomalies detected.';
};
