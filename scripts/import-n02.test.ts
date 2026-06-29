import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function runImporter(railroadFeatures: unknown[], stationFeatures: unknown[]) {
  const directory = mkdtempSync(join(tmpdir(), "tokyo-rail-n02-test-"));
  temporaryDirectories.push(directory);
  const railroadPath = join(directory, "railroad.geojson");
  const stationPath = join(directory, "station.geojson");
  const outputPath = join(directory, "output.ts");
  writeFileSync(
    railroadPath,
    JSON.stringify({ type: "FeatureCollection", features: railroadFeatures })
  );
  writeFileSync(
    stationPath,
    JSON.stringify({ type: "FeatureCollection", features: stationFeatures })
  );
  return spawnSync(
    process.execPath,
    [resolve("scripts/import-n02.mjs"), railroadPath, stationPath, outputPath],
    { cwd: resolve("."), encoding: "utf8" }
  );
}

const scopedRoutes = [
  ["東京地下鉄", "3号線銀座線"],
  ["東京地下鉄", "4号線丸ノ内線"],
  ["東京地下鉄", "4号線丸ノ内線分岐線"],
  ["東京地下鉄", "2号線日比谷線"],
  ["東京地下鉄", "5号線東西線"],
  ["東京地下鉄", "9号線千代田線"],
  ["東京地下鉄", "8号線有楽町線"],
  ["東京地下鉄", "11号線半蔵門線"],
  ["東京地下鉄", "7号線南北線"],
  ["東京地下鉄", "13号線副都心線"],
  ["東京都", "1号線浅草線"],
  ["東京都", "6号線三田線"],
  ["東京都", "10号線新宿線"],
  ["東京都", "12号線大江戸線"]
];

describe("import-n02 CLI validation", () => {
  it("fails when scoped line geometry is absent", () => {
    const result = runImporter([], []);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("Missing line geometry:");
  });

  it("fails when scoped station geometry is absent", () => {
    const railroadFeatures = scopedRoutes.map(([operator, route], index) => ({
      type: "Feature",
      properties: { N02_003: route, N02_004: operator },
      geometry: {
        type: "LineString",
        coordinates: [
          [140 + index, 36],
          [140 + index + 0.1, 36.1]
        ]
      }
    }));
    const result = runImporter(railroadFeatures, []);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("Missing station geometry:");
  });
});
