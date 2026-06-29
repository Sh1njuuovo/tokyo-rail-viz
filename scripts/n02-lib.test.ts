import { describe, expect, it } from "vitest";
import { midpointAlongLine, normalizeStationName, selectRailFeatures } from "./n02-lib.mjs";

describe("midpointAlongLine", () => {
  it("uses cumulative segment length instead of averaging vertices", () => {
    expect(
      midpointAlongLine([
        [0, 0],
        [9, 0],
        [10, 0]
      ])
    ).toEqual([5, 0]);
  });
});

describe("selectRailFeatures", () => {
  it("keeps the configured operator and route only", () => {
    const features = [
      {
        type: "Feature",
        properties: { N02_003: "3号線銀座線", N02_004: "東京地下鉄" },
        geometry: {
          type: "LineString",
          coordinates: [
            [0, 0],
            [1, 1]
          ]
        }
      },
      {
        type: "Feature",
        properties: { N02_003: "荒川線", N02_004: "東京都" },
        geometry: {
          type: "LineString",
          coordinates: [
            [2, 2],
            [3, 3]
          ]
        }
      }
    ];

    expect(selectRailFeatures(features, new Set(["東京地下鉄\t3号線銀座線"]))).toHaveLength(1);
  });
});

describe("normalizeStationName", () => {
  it("treats official kana-size spelling variants as the same station", () => {
    expect(normalizeStationName("市ケ谷")).toBe(normalizeStationName("市ヶ谷"));
  });
});
