import { describe, expect, it } from "vitest";
import {
  N02_ATTRIBUTION,
  N02_DATA_DATE,
  N02_LICENSE,
  n02LineCoordinates,
  n02StationCoordinates
} from "./n02Geometry";
import { metroLines, metroStationById, metroStations } from "./network";
import networkData from "./networkData.json";

describe("N02 provenance", () => {
  it("pins the official dataset version and license", () => {
    expect(N02_DATA_DATE).toBe("2025-12-31");
    expect(N02_LICENSE).toBe("CC BY 4.0");
    expect(N02_ATTRIBUTION).toContain("国土数値情報");
  });
});

describe("N02 coverage", () => {
  it("contains geometry for every scoped line", () => {
    expect(Object.keys(n02LineCoordinates).sort()).toEqual(
      [
        "chiyoda",
        "fukutoshin",
        "ginza",
        "hanzomon",
        "hibiya",
        "marunouchi",
        "namboku",
        "toei-asakusa",
        "toei-mita",
        "toei-oedo",
        "toei-shinjuku",
        "tozai",
        "yurakucho"
      ].sort()
    );
    expect(Object.values(n02LineCoordinates).every((segments) => segments.length > 0)).toBe(true);
  });

  it("contains all 216 station centers", () => {
    expect(Object.keys(n02StationCoordinates)).toHaveLength(216);
    expect(
      Object.values(n02StationCoordinates).every(
        ([lon, lat]) => Number.isFinite(lon) && Number.isFinite(lat)
      )
    ).toBe(true);
  });
});

describe("network invariants", () => {
  it("loads all metadata from the structured network source", () => {
    expect(networkData.lines).toHaveLength(13);
    expect(
      new Set(
        networkData.lines.flatMap((line) => [
          ...line.stations.map((station) => station.id),
          ...line.branches.flatMap((branch) => branch.map((station) => station.id))
        ])
      ).size
    ).toBe(216);
    expect(networkData.stationComplexes.length).toBeGreaterThan(0);
  });

  it("keeps the scoped network cardinality", () => {
    expect(metroLines).toHaveLength(13);
    expect(metroStations).toHaveLength(216);
    expect(metroLines.reduce((sum, line) => sum + line.stationIds.length, 0)).toBe(288);
  });

  it("has unique station codes", () => {
    const codes = metroStations.flatMap((station) => station.codes);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("uses the generated official coordinate for Meguro", () => {
    const station = metroStationById.get("meguro");
    expect([station?.lon, station?.lat]).toEqual(n02StationCoordinates.meguro);
  });

  it("keeps official Japanese spellings", () => {
    expect(metroStationById.get("yotsuya")?.nameJa).toBe("四ツ谷");
    expect(metroStationById.get("ichigaya")?.nameJa).toMatch(/^市[ヶケ]谷$/);
  });

  it.each([
    ["akasaka-mitsuke", "nagatacho"],
    ["tameike-sanno", "kokkai-gijidomae"],
    ["ueno-hirokoji", "ueno-okachimachi"],
    ["ueno-hirokoji", "naka-okachimachi"],
    ["awajicho", "shin-ochanomizu"],
    ["awajicho", "ogawamachi"],
    ["hibiya", "yurakucho"],
    ["tsukiji", "shintomicho"],
    ["toranomon", "toranomon-hills"],
    ["ginza", "ginza-itchome"],
    ["ningyocho", "suitengumae"],
    ["shinjuku", "shinjuku-nishiguchi"],
    ["higashi-nihombashi", "bakuro-yokoyama"]
  ])("represents %s and %s as connected but geographically distinct", (leftId, rightId) => {
    const left = metroStationById.get(leftId)!;
    const right = metroStationById.get(rightId)!;
    expect(left.connectedStationIds).toContain(rightId);
    expect(right.connectedStationIds).toContain(leftId);
    expect([left.lon, left.lat]).not.toEqual([right.lon, right.lat]);
    expect(left.transferLineIds.length).toBeGreaterThan(1);
    expect(right.transferLineIds.length).toBeGreaterThan(1);
  });
});
