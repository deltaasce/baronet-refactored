import { gridDisk, latLngToCell } from 'h3-js';

export const getH3Neighbors = (h3Index: string, ringSize = 1): string[] => {
  return gridDisk(h3Index, ringSize);
};

export const getH3Index = (lat: number, lng: number, res = 9): string => {
  return latLngToCell(lat, lng, res);
};
