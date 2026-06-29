import type { MetroLine, MetroStation } from "../types";
import { n02StationCoordinates } from "./n02Geometry";
import networkDataJson from "./networkData.json";

type StationSeed = {
  id: string;
  nameEn: string;
  nameJa: string;
  nameZh: string;
  code: string;
};

type LineSeed = {
  id: string;
  code: string;
  nameEn: string;
  nameJa: string;
  nameZh: string;
  color: string;
  stations: StationSeed[];
  branches: StationSeed[][];
};

type NetworkData = {
  lines: LineSeed[];
  stationComplexes: string[][];
};

const networkData = networkDataJson as NetworkData;

const connectedStationIdsById = new Map<string, string[]>();
for (const stationIds of networkData.stationComplexes) {
  for (const stationId of stationIds) {
    connectedStationIdsById.set(
      stationId,
      stationIds.filter((candidate) => candidate !== stationId)
    );
  }
}

export const metroLines: MetroLine[] = networkData.lines.map((line) => ({
  id: line.id,
  code: line.code,
  nameEn: line.nameEn,
  nameJa: line.nameJa,
  nameZh: line.nameZh,
  color: line.color,
  stationIds: line.stations.map((station) => station.id),
  segments: [
    line.stations.map((station) => station.id),
    ...line.branches.map((branch) => branch.map((station) => station.id))
  ]
}));

export const metroStations: MetroStation[] = buildStations(networkData.lines);

export const metroLineById = new Map(metroLines.map((line) => [line.id, line]));
export const metroStationById = new Map(metroStations.map((station) => [station.id, station]));

function buildStations(lines: LineSeed[]): MetroStation[] {
  const stationMap = new Map<
    string,
    Omit<MetroStation, "lat" | "lon" | "transferLineIds" | "connectedStationIds">
  >();

  for (const line of lines) {
    for (const segment of [line.stations, ...line.branches]) {
      for (const station of segment) {
        const existing = stationMap.get(station.id);
        if (existing) {
          if (!existing.codes.includes(station.code)) existing.codes.push(station.code);
          if (!existing.lineIds.includes(line.id)) existing.lineIds.push(line.id);
          continue;
        }

        stationMap.set(station.id, {
          id: station.id,
          nameEn: station.nameEn,
          nameJa: station.nameJa,
          nameZh: station.nameZh,
          codes: [station.code],
          lineIds: [line.id]
        });
      }
    }
  }

  return [...stationMap.values()]
    .map((station) => {
      const coordinates = n02StationCoordinates[station.id];
      if (!coordinates) throw new Error(`Missing official station coordinates: ${station.id}`);
      const [lon, lat] = coordinates;
      const connectedStationIds = connectedStationIdsById.get(station.id) ?? [];
      const scopedLineIds = [
        ...new Set([
          ...station.lineIds,
          ...connectedStationIds.flatMap((stationId) => stationMap.get(stationId)?.lineIds ?? [])
        ])
      ];
      return {
        ...station,
        lat,
        lon,
        codes: station.codes.sort(),
        transferLineIds: scopedLineIds.length > 1 ? scopedLineIds : [],
        connectedStationIds
      };
    })
    .sort((left, right) => left.nameEn.localeCompare(right.nameEn));
}
