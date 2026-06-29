export type LineCoordinates = Record<string, number[][][]>;

export type MetroLine = {
  id: string;
  code: string;
  nameEn: string;
  nameJa: string;
  nameZh: string;
  color: string;
  stationIds: string[];
  segments?: string[][];
};

export type MetroStation = {
  id: string;
  nameEn: string;
  nameJa: string;
  nameZh: string;
  lat: number;
  lon: number;
  codes: string[];
  lineIds: string[];
  transferLineIds: string[];
  connectedStationIds: string[];
};
