# Data Sources

This project combines bundled, generated railway geometry with a runtime basemap. They have different update, availability, and licensing boundaries.

## MLIT N02-2025 railway data

- Publisher: Ministry of Land, Infrastructure, Transport and Tourism (MLIT), Japan
- Dataset: National Land Numerical Information railway data, N02-2025
- Source: https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html
- Data reference date: 2025-12-31
- Coordinate reference system: JGD2011
- License: Creative Commons Attribution 4.0 International (CC BY 4.0)
- Required attribution: 国土交通省 国土数値情報（鉄道データ N02-2025）

The repository bundles only the derived output in `src/data/n02Geometry.ts`, not the national source archive. `scripts/import-n02.mjs` filters the scoped operators/routes, preserves N02 railroad-section coordinates, calculates a length midpoint for each station geometry, and emits deterministic TypeScript arrays. Multiple station bodies with the same normalized name are combined with length weighting.

The generated file carries `SPDX-License-Identifier: CC-BY-4.0`. Its license is provided in `LICENSES/CC-BY-4.0.txt`; the repository's MIT license does not replace the data license.

See `CONTRIBUTING.md` for the update procedure. Any new N02 release requires source/version verification, route coverage review, regenerated output, updated provenance, and full tests.

## GSI pale map tiles

- Publisher: Geospatial Information Authority of Japan (GSI)
- Runtime URL: https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png
- Service information: https://maps.gsi.go.jp/development/ichiran.html
- Terms: https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html

Tiles are fetched by the browser at runtime and are not bundled in the repository. The map renders GSI attribution with a source link. If the tile service is unavailable, the controls and bundled railway geometry can load but the basemap may remain blank.

## Network metadata and labels

`src/data/networkData.json` contains the project's scoped station order, codes, multilingual labels, branches, colors, and explicit interchange complexes. It is maintained as the single structured source and is separate from the generated N02 geometry.

Map labels use fonts available locally in the user's browser and operating system. The application does not call a third-party glyph server. Exact glyph shape and fallback font therefore vary by device.

## Accuracy limits

N02 is authoritative national GIS data, not engineering survey, underground construction, accessibility, entrance-navigation, or safety-critical positioning data. This project does not provide live operations, fares, schedules, routing, or complete railway coverage outside its stated scope.
