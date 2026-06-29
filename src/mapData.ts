import type { FeatureCollection, GeoJsonProperties, Geometry } from "geojson";
import type { MetroLine, MetroStation } from "./types";
import { metroLineById } from "./data/network";
import { n02LineCoordinates } from "./data/n02Geometry";
import type { Language } from "./language";
import { lineName, stationName } from "./language";

export function buildStationFeatures(
  stations: MetroStation[],
  activeLineIds: Set<string>,
  language: Language
): FeatureCollection<Geometry, GeoJsonProperties> {
  return {
    type: "FeatureCollection",
    features: stations
      .filter((station) => station.lineIds.some((lineId) => activeLineIds.has(lineId)))
      .map((station) => {
        const visibleOwnedLineIds = station.lineIds.filter((lineId) => activeLineIds.has(lineId));
        const scopedTransferLineIds =
          station.transferLineIds.length > 0 ? station.transferLineIds : station.lineIds;
        const visibleTransferLineIds = scopedTransferLineIds.filter((lineId) =>
          activeLineIds.has(lineId)
        );
        const isTransfer = visibleTransferLineIds.length > 1;
        return {
          type: "Feature",
          id: station.id,
          properties: {
            id: station.id,
            title: station.nameEn,
            titleJa: station.nameJa,
            titleEn: station.nameEn,
            titleZh: station.nameZh,
            label: stationName(station, language),
            codes: station.codes.join(", "),
            lines: visibleOwnedLineIds.map((lineId) => formatLine(lineId, language)).join(", "),
            transferLines: isTransfer
              ? visibleTransferLineIds.map((lineId) => formatLine(lineId, language)).join(", ")
              : "",
            visibleLineCount: visibleTransferLineIds.length,
            transferCount: isTransfer ? visibleTransferLineIds.length : 0,
            isTransfer
          },
          geometry: {
            type: "Point",
            coordinates: [station.lon, station.lat]
          }
        };
      })
  };
}

function formatLine(lineId: string, language: Language): string {
  const line = metroLineById.get(lineId);
  return line ? `${line.code} ${lineName(line, language)}` : lineId;
}

export function visibleSelection(
  selectedStationId: string | undefined,
  visibleStationIds: Set<string>
): string | undefined {
  return selectedStationId && visibleStationIds.has(selectedStationId)
    ? selectedStationId
    : undefined;
}

export function buildLineFeatures(
  lines: MetroLine[],
  activeLineIds: Set<string>
): FeatureCollection<Geometry, GeoJsonProperties> {
  return {
    type: "FeatureCollection",
    features: lines
      .filter((line) => activeLineIds.has(line.id))
      .flatMap((line) => {
        const segments = n02LineCoordinates[line.id] ?? [];
        return segments.map((coordinates, segmentIndex) => {
          return {
            type: "Feature" as const,
            id: `${line.id}-${segmentIndex}`,
            properties: {
              id: line.id,
              title: line.nameEn,
              titleJa: line.nameJa,
              titleZh: line.nameZh,
              code: line.code,
              color: line.color,
              stationCount: line.stationIds.length
            },
            geometry: {
              type: "LineString" as const,
              coordinates
            }
          };
        });
      })
  };
}
