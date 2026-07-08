/**
 * Format a Unix timestamp (seconds) or millisecond timestamp into a human-readable time string.
 */
export const formatTime = (timestampMs: number): string => {
  return new Date(timestampMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

/**
 * Format a timestamp into a human-readable date.
 */
export const formatDate = (timestampMs: number): string => {
  return new Date(timestampMs).toLocaleDateString([], { month: 'short', day: 'numeric' });
};

/**
 * Returns true if the timestamp was within the last N minutes.
 */
export const isWithinMinutes = (timestampMs: number, minutes: number): boolean => {
  const diff = Date.now() - timestampMs;
  return diff > 0 && diff < minutes * 60 * 1000;
};
