import { describe, expect, it } from "vitest";
import { metroLineById } from "./data/network";
import { n02LineCoordinates } from "./data/n02Geometry";
import { buildLineFeatures, buildStationFeatures, visibleSelection } from "./mapData";
import type { MetroStation } from "./types";

const stationOnGAndM: MetroStation = {
  id: "ginza",
  nameEn: "Ginza",
  nameJa: "銀座",
  nameZh: "银座",
  lat: 35.672,
  lon: 139.764,
  codes: ["G-09", "M-16"],
  lineIds: ["ginza", "marunouchi"],
  transferLineIds: ["ginza", "marunouchi"],
  connectedStationIds: []
};

const stationConnectedToH: MetroStation = {
  ...stationOnGAndM,
  id: "toranomon",
  codes: ["G-07"],
  lineIds: ["ginza"],
  transferLineIds: ["ginza", "hibiya"],
  connectedStationIds: ["toranomon-hills"]
};

describe("buildStationFeatures", () => {
  it("does not mark a station as a transfer when only one owned line is visible", () => {
    const feature = buildStationFeatures([stationOnGAndM], new Set(["ginza"]), "zh").features[0];
    expect(feature.properties?.isTransfer).toBe(false);
    expect(feature.properties?.visibleLineCount).toBe(1);
  });

  it("uses the requested language for persistent labels", () => {
    const feature = buildStationFeatures([stationOnGAndM], new Set(["ginza", "marunouchi"]), "ja")
      .features[0];
    expect(feature.properties?.label).toBe(stationOnGAndM.nameJa);
  });

  it("marks an official distinct-name connection when both lines are visible", () => {
    const feature = buildStationFeatures([stationConnectedToH], new Set(["ginza", "hibiya"]), "en")
      .features[0];
    expect(feature.properties?.isTransfer).toBe(true);
    expect(feature.properties?.visibleLineCount).toBe(2);
    expect(feature.properties?.transferLines).toContain("H Hibiya Line");
  });
});

describe("buildLineFeatures", () => {
  it("uses the official N02 line geometry without station interpolation", () => {
    const ginza = metroLineById.get("ginza")!;
    const features = buildLineFeatures([ginza], new Set(["ginza"]));
    expect(features.features[0].geometry).toEqual({
      type: "LineString",
      coordinates: n02LineCoordinates.ginza[0]
    });
  });
});

describe("visibleSelection", () => {
  it("clears a station hidden by line filtering", () => {
    expect(visibleSelection("ginza", new Set(["asakusa"]))).toBeUndefined();
  });

  it("keeps a station that remains visible", () => {
    expect(visibleSelection("ginza", new Set(["ginza"]))).toBe("ginza");
  });
});
