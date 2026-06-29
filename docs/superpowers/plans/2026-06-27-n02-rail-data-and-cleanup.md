# N02 Rail Data and Project Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace approximate Tokyo subway geometry with reproducible N02-2025 official GIS data, remove redundant project contents, and fix filtering, transfer, and localization behavior.

**Architecture:** Keep the browser application fully static. A development-only Node import script converts the two nationwide N02 GeoJSON files into a small checked-in TypeScript geometry module; runtime code combines that geometry with separately maintained station/line metadata. Vitest covers import math, data invariants, filtering behavior, and language-dependent map properties.

**Tech Stack:** React 18, TypeScript 5, Vite 5, MapLibre GL 4, Vitest 2, Node.js import script, GeoJSON.

**Repository note:** `/Users/shinjuu/aicode/tokyo-rail-viz` is not a Git repository. Each task therefore ends with a verification checkpoint rather than a commit.

---

## File map

- Create `scripts/n02-lib.mjs`: pure N02 filtering, line-length midpoint, and deterministic serialization helpers.
- Create `scripts/import-n02.mjs`: CLI that reads official N02 line/station GeoJSON and writes the generated module.
- Create `src/data/n02Geometry.ts`: generated, runtime-safe official geometry and provenance.
- Create `src/data/network.test.ts`: network size, station code, geometry coverage, provenance, and coordinate invariants.
- Create `src/mapData.test.ts`: active-line transfer and localized label behavior.
- Create `scripts/n02-lib.test.ts`: import algorithm tests using compact fixtures.
- Rename `src/data/tokyoMetro.ts` to `src/data/network.ts`: retain line/station metadata but remove all coordinate anchors and interpolation.
- Modify `src/types.ts`: add official line geometry types and remove unused `LocalizedTitle`.
- Modify `src/mapData.ts`: use N02 line coordinates directly and derive active transfer properties.
- Modify `src/App.tsx`: clear hidden selection and use active transfer counts.
- Modify `src/TokyoRailMap.tsx`: localized persistent labels and reliable popup removal.
- Modify `src/styles.css`: remove dead styles only; preserve responsive behavior.
- Modify `vite.config.ts`: remove the unused API proxy and enable Vitest configuration if needed.
- Modify `package.json` and `package-lock.json`: add test command and Vitest.
- Rewrite `README.md`: npm explanation, N02 source/license/precision, update workflow, and current features.
- Delete `line-station-table.html`, `public/official-maps/`, `dist/`, `.DS_Store`, and finally `node_modules/`.

### Task 1: Establish the test runner

**Files:**

- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `src/data/network.test.ts`

- [ ] **Step 1: Add a failing provenance test**

Create `src/data/network.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { N02_ATTRIBUTION, N02_DATA_DATE, N02_LICENSE } from "./n02Geometry";

describe("N02 provenance", () => {
  it("pins the official dataset version and license", () => {
    expect(N02_DATA_DATE).toBe("2025-12-31");
    expect(N02_LICENSE).toBe("CC BY 4.0");
    expect(N02_ATTRIBUTION).toContain("国土数値情報");
  });
});
```

- [ ] **Step 2: Install Vitest and add scripts**

Run:

```bash
npm install --save-dev vitest@^2.1.9
```

Add to `package.json` scripts:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 3: Verify the test fails for the intended reason**

Run: `npm test -- src/data/network.test.ts`

Expected: FAIL because `src/data/n02Geometry.ts` does not exist.

- [ ] **Step 4: Record the checkpoint**

Run: `npm ls vitest && npm test -- src/data/network.test.ts`

Expected: Vitest is installed; the only failure is the missing geometry module.

### Task 2: Implement and test N02 geometry helpers

**Files:**

- Create: `scripts/n02-lib.test.ts`
- Create: `scripts/n02-lib.mjs`

- [ ] **Step 1: Write failing tests for station midpoint and filtering**

Create `scripts/n02-lib.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { midpointAlongLine, selectRailFeatures } from "./n02-lib.mjs";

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
```

- [ ] **Step 2: Verify RED**

Run: `npm test -- scripts/n02-lib.test.ts`

Expected: FAIL because `n02-lib.mjs` is missing.

- [ ] **Step 3: Implement the pure helpers**

Create `scripts/n02-lib.mjs` with these exported contracts:

```js
export function distanceSquared([x1, y1], [x2, y2]) {
  const x = x2 - x1;
  const y = y2 - y1;
  return x * x + y * y;
}

export function midpointAlongLine(coordinates) {
  if (coordinates.length < 2) throw new Error("Station geometry needs at least two coordinates");
  const lengths = coordinates
    .slice(1)
    .map((point, index) => Math.sqrt(distanceSquared(coordinates[index], point)));
  const target = lengths.reduce((sum, value) => sum + value, 0) / 2;
  let traversed = 0;
  for (let index = 0; index < lengths.length; index += 1) {
    if (traversed + lengths[index] >= target) {
      const ratio = (target - traversed) / lengths[index];
      const start = coordinates[index];
      const end = coordinates[index + 1];
      return [start[0] + (end[0] - start[0]) * ratio, start[1] + (end[1] - start[1]) * ratio];
    }
    traversed += lengths[index];
  }
  return coordinates.at(-1);
}

export function selectRailFeatures(features, allowedRouteKeys) {
  return features.filter((feature) => {
    const properties = feature.properties ?? {};
    return (
      feature.geometry?.type === "LineString" &&
      allowedRouteKeys.has(`${properties.N02_004}\t${properties.N02_003}`)
    );
  });
}
```

- [ ] **Step 4: Verify GREEN**

Run: `npm test -- scripts/n02-lib.test.ts`

Expected: 2 tests PASS.

### Task 3: Generate the official geometry module

**Files:**

- Create: `scripts/import-n02.mjs`
- Create: `src/data/n02Geometry.ts`
- Modify: `src/data/network.test.ts`

- [ ] **Step 1: Expand the failing data invariants**

Append tests asserting:

```ts
import { n02LineCoordinates, n02StationCoordinates } from "./n02Geometry";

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
```

- [ ] **Step 2: Verify RED**

Run: `npm test -- src/data/network.test.ts`

Expected: FAIL because no generated geometry exists.

- [ ] **Step 3: Implement the deterministic importer**

`scripts/import-n02.mjs` must:

1. Accept exactly three arguments: railroad GeoJSON path, station GeoJSON path, output TypeScript path.
2. Map the 14 official route names to 13 app IDs; merge `4号線丸ノ内線分岐線` into `marunouchi`.
3. Add the official 8号線 shared section from 和光市 through 小竹向原 to `fukutoshin`.
4. Match stations using the existing station ID plus explicit Japanese aliases, never spatial nearest-neighbor guessing.
5. Calculate each station feature midpoint with `midpointAlongLine`, then calculate a segment-length-weighted center when multiple scoped platforms share an app station ID.
6. Throw messages containing `Missing line geometry:` or `Missing station geometry:` when coverage is incomplete.
7. Sort object keys and coordinates deterministically, then construct the module source with:

```js
const moduleSource =
  `export const N02_DATA_DATE = "2025-12-31";\n` +
  `export const N02_LICENSE = "CC BY 4.0";\n` +
  `export const N02_ATTRIBUTION = "国土交通省 国土数値情報（鉄道データ N02-2025）";\n` +
  `export const N02_SOURCE_URL = "https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html";\n` +
  `export const n02LineCoordinates: Record<string, number[][][]> = ${JSON.stringify(sortedLines)};\n` +
  `export const n02StationCoordinates: Record<string, [number, number]> = ${JSON.stringify(sortedStations)};\n`;
```

- [ ] **Step 4: Run the importer against the downloaded official files**

Run:

```bash
node scripts/import-n02.mjs \
  /private/tmp/N02-25_GML/UTF-8/N02-25_RailroadSection.geojson \
  /private/tmp/N02-25_GML/UTF-8/N02-25_Station.geojson \
  src/data/n02Geometry.ts
```

Expected: reports 13 lines and 216 stations; creates `n02Geometry.ts`.

- [ ] **Step 5: Verify reproducibility and GREEN**

Run importer twice and compare `shasum -a 256 src/data/n02Geometry.ts` before and after. Then run `npm test -- src/data/network.test.ts`.

Expected: hashes are identical; provenance and coverage tests PASS.

### Task 4: Separate network metadata from official geometry

**Files:**

- Rename: `src/data/tokyoMetro.ts` to `src/data/network.ts`
- Modify: `src/types.ts`
- Modify: `src/App.tsx`
- Modify: `src/mapData.ts`
- Modify: `src/data/network.test.ts`

- [ ] **Step 1: Add failing network invariants**

Add these tests:

```ts
import { metroLines, metroStations, metroStationById } from "./network";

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
```

- [ ] **Step 2: Verify RED against the future module name**

Change test imports to `./network` and run `npm test -- src/data/network.test.ts`.

Expected: FAIL because `network.ts` does not exist.

- [ ] **Step 3: Rename and remove approximation code**

Move the metadata file, then remove `Coord`, `anchors`, `interpolateSegment`, and `offsetCoord`. Import `n02StationCoordinates`; in `buildStations`, assign:

```ts
const coordinates = n02StationCoordinates[station.id];
if (!coordinates) throw new Error(`Missing official station coordinates: ${station.id}`);
const [lon, lat] = coordinates;
```

Keep station order, codes, colors, and names unchanged during this task. Update all imports from `./data/tokyoMetro` to `./data/network`.

- [ ] **Step 4: Remove obsolete types**

Delete `LocalizedTitle` from `src/types.ts`. Add:

```ts
export type LineCoordinates = Record<string, number[][][]>;
```

- [ ] **Step 5: Verify GREEN and approximation removal**

Run:

```bash
npm test -- src/data/network.test.ts
rg -n "anchors|interpolateSegment|offsetCoord|catmullRom|smoothLine" src
```

Expected: tests PASS; ripgrep returns no matches after Task 5 removes line smoothing.

### Task 5: Render official lines and active-view transfers

**Files:**

- Create: `src/mapData.test.ts`
- Modify: `src/mapData.ts`

- [ ] **Step 1: Write failing map-data tests**

Cover these behaviors with small fixture stations and active-line sets:

```ts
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

it("uses official coordinates without interpolating station points", () => {
  const features = buildLineFeatures(lines, new Set(["ginza"]));
  expect(features.features[0].geometry).toMatchObject({ type: "LineString" });
});
```

- [ ] **Step 2: Verify RED**

Run: `npm test -- src/mapData.test.ts`

Expected: transfer and `label` assertions fail; official line signature does not exist.

- [ ] **Step 3: Replace line construction**

Make `buildLineFeatures(lines, activeLineIds)` map `n02LineCoordinates[line.id]` segments directly to GeoJSON features. Remove `stationsById`, `smoothLine`, and `catmullRom`. Set `stationCount` from `line.stationIds.length`, not generated coordinate count.

- [ ] **Step 4: Make station properties active-view aware**

For each visible station, derive `visibleLineIds = station.lineIds.filter(activeLineIds.has)`. Set `isTransfer` to `visibleLineIds.length > 1`, `visibleLineCount` to that length, and `label` via `stationName(station, language)`. Format `lines` and `transferLines` from visible IDs.

- [ ] **Step 5: Verify GREEN**

Run: `npm test -- src/mapData.test.ts src/data/network.test.ts`

Expected: all tests PASS and no smoothing helper remains.

### Task 6: Fix application and map state synchronization

**Files:**

- Modify: `src/App.tsx`
- Modify: `src/TokyoRailMap.tsx`
- Test: `src/mapData.test.ts`

- [ ] **Step 1: Extract and test selection validity**

Add and test a pure helper:

```ts
export function visibleSelection(
  selectedStationId: string | undefined,
  visibleStationIds: Set<string>
) {
  return selectedStationId && visibleStationIds.has(selectedStationId)
    ? selectedStationId
    : undefined;
}
```

Test that a station hidden by line filtering returns `undefined`.

- [ ] **Step 2: Verify RED**

Run: `npm test -- src/mapData.test.ts`

Expected: FAIL because `visibleSelection` is not exported.

- [ ] **Step 3: Synchronize App state**

Use an effect keyed by `visibleStations` and `selectedStationId` to clear a hidden selection. Compute visible transfer count from `station.lineIds.filter(selectedLineIds.has).length > 1`. Remove the now-unneeded `stationsById` argument from `buildLineFeatures`.

- [ ] **Step 4: Synchronize MapLibre state**

Change `station-labels.text-field` from `titleEn` to `label`. In the selected-station effect, remove `popupRef.current` before returning when selection is missing or the selected feature is absent. On component cleanup, remove and clear the popup before removing the map.

- [ ] **Step 5: Verify GREEN**

Run: `npm test && npm run build`

Expected: all tests PASS; TypeScript and Vite production build PASS.

### Task 7: Audit names and explicit transfer groups

**Files:**

- Modify: `src/data/network.ts`
- Modify: `src/data/network.test.ts`
- Modify: `README.md`

- [ ] **Step 1: Add official naming and interchange assertions**

Add explicit assertions:

```ts
it("keeps official spellings", () => {
  expect(metroStationById.get("yotsuya")?.nameJa).toBe("四ツ谷");
  expect(metroStationById.get("ichigaya")?.nameJa).toMatch(/^市[ヶケ]谷$/);
});

it.each([
  ["akasaka-mitsuke", "nagatacho"],
  ["tameike-sanno", "kokkai-gijidomae"],
  ["ueno-hirokoji", "ueno-okachimachi"]
])("represents %s and %s as connected but geographically distinct", (leftId, rightId) => {
  const left = metroStationById.get(leftId)!;
  const right = metroStationById.get(rightId)!;
  expect(left.connectedStationIds).toContain(rightId);
  expect(right.connectedStationIds).toContain(leftId);
  expect([left.lon, left.lat]).not.toEqual([right.lon, right.lat]);
  expect(left.transferLineIds.length).toBeGreaterThan(1);
  expect(right.transferLineIds.length).toBeGreaterThan(1);
});
```

- [ ] **Step 2: Verify RED**

Run: `npm test -- src/data/network.test.ts`

Expected: at least the distinct-name interchange assertions fail under the current same-ID-only logic.

- [ ] **Step 3: Add explicit interchange connections**

Add `connectedStationIds: string[]` to `MetroStation` and a keyed constant for the official station complexes. Derive `transferLineIds` from the station's own lines plus connected stations' lines without merging geometry points.

- [ ] **Step 4: Audit Chinese values conservatively**

Retain confirmed simplified overrides. For values without a confirmed simplified form, keep the official Japanese value and document this fallback; do not apply automatic character conversion. Add a `nameZhLocalized` boolean if the UI needs to distinguish fallback values.

- [ ] **Step 5: Verify GREEN**

Run: `npm test -- src/data/network.test.ts`

Expected: naming, connection, station-count, and coordinate tests PASS.

### Task 8: Remove redundant files and dead configuration

**Files:**

- Delete: `line-station-table.html`
- Delete: `public/official-maps/`
- Delete: all `.DS_Store`
- Modify: `vite.config.ts`
- Modify: `src/styles.css`
- Modify: `.gitignore`

- [ ] **Step 1: Confirm runtime references are absent**

Run:

```bash
rg -n "line-station-table|official-maps|/api|iconButton|status\.error|errorBox|spin" src index.html README.md vite.config.ts
```

Expected: no runtime reference to the static table or official snapshots; only removable configuration/styles appear.

- [ ] **Step 2: Delete the redundant assets**

Remove the standalone table, official snapshots, and `.DS_Store` files. These are explicitly approved deletions under the design specification.

- [ ] **Step 3: Remove dead configuration and styles**

Delete `server.proxy` from `vite.config.ts`. Remove only CSS selectors with no matching class in `src` or MapLibre markup: `.iconButton`, `.status.error`, `.spin`, `@keyframes spin`, and `.errorBox`.

- [ ] **Step 4: Strengthen ignore rules**

Ensure `.gitignore` contains:

```gitignore
node_modules/
dist/
.DS_Store
```

- [ ] **Step 5: Verify the cleanup checkpoint**

Run: `npm test && npm run build && rg -n "line-station-table|official-maps|/api" . -g '!node_modules/**' -g '!dist/**'`

Expected: tests and build PASS; no stale project references remain.

### Task 9: Rewrite project documentation

**Files:**

- Modify: `README.md`

- [ ] **Step 1: Replace obsolete architecture claims**

Document:

- npm development server versus production static hosting.
- N02-2025 source URL, data date, JGD2011, CC BY 4.0 attribution, and non-survey-grade limitation.
- Generated `n02Geometry.ts` and exact importer command.
- 13-line/216-station scope and explicit transfer connection behavior.
- `npm ci`, `npm run dev`, `npm test`, and `npm run build` commands.
- Removal of the standalone table, historical snapshots, interpolation, and unused API proxy.

- [ ] **Step 2: Check documentation against source**

Run:

```bash
rg -n "Catmull|插值|line-station-table|official-maps|/api" README.md
rg -n "N02-2025|CC BY 4.0|2025-12-31|npm run dev|npm run build|npm test" README.md
```

Expected: obsolete implementation claims are absent except in a migration note; all required current facts are present.

### Task 10: Complete verification and remove generated directories

**Files:**

- Delete: `dist/`
- Delete: `node_modules/`

- [ ] **Step 1: Run the complete automated verification**

Run:

```bash
npm test
npm run build
```

Expected: all tests PASS; TypeScript and Vite build exit 0.

- [ ] **Step 2: Run the source audit**

Run:

```bash
rg -n "anchors|interpolateSegment|offsetCoord|catmullRom|smoothLine|/api|line-station-table|official-maps" . -g '!node_modules/**' -g '!dist/**'
```

Expected: no stale implementation or resource references.

- [ ] **Step 3: Perform browser verification**

Start `npm run dev -- --host 127.0.0.1`. At 1280×720 and 390×844 verify:

- 13 lines, 216 stations, and current-view transfer count render.
- Searches `G-09`, `A-18`, `银座`, and `浅草` return the expected station.
- Hiding all but one station-owned line removes transfer styling/count semantics.
- Hiding the selected station clears details and popup.
- Chinese, Japanese, and English switches update persistent map labels.
- Body width equals viewport width and browser console has no errors or warnings.

- [ ] **Step 4: Inspect representative official geometry**

Compare 目黒, 巣鴨, 銀座, 浅草, 新宿 and the丸ノ内支线 against the N02 source features. Expected: app coordinates match generated station centers and lines follow N02 sections.

- [ ] **Step 5: Remove reproducible output and installed dependencies**

After all evidence is captured, delete `dist/` and `node_modules/`. Confirm `package-lock.json` remains and `npm ci` is the documented restoration command.

- [ ] **Step 6: Final inventory**

Run: `du -sh . && find . -maxdepth 3 -type f | sort`

Expected: no generated dependency/build directories, no duplicate station table, no unused official snapshots, and all source/test/import/documentation files present.
