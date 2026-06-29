# Third-Party Notices

The project source code is licensed under the MIT License. That license does not replace the separate terms that apply to third-party software, map tiles, or data listed below.

## MLIT National Land Numerical Information — N02-2025

The geometry in `src/data/n02Geometry.ts` is derived from Japan's Ministry of Land, Infrastructure, Transport and Tourism (MLIT) National Land Numerical Information railway data, N02-2025.

- Source: https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html
- Attribution: 国土交通省 国土数値情報（鉄道データ N02-2025）
- License: Creative Commons Attribution 4.0 International (CC BY 4.0)
- Full terms: `LICENSES/CC-BY-4.0.txt`

Changes made by this project include filtering Tokyo Metro and Toei Subway records, mapping them to project identifiers, simplifying them into TypeScript coordinate arrays, and calculating station representative points.

## Geospatial Information Authority of Japan tiles

The application displays GSI pale map tiles (`pale`) supplied by the Geospatial Information Authority of Japan. Tile use is governed by the GSI content terms. The application shows the required source attribution and link on the map.

- Tile service: https://maps.gsi.go.jp/development/ichiran.html
- Terms: https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html

## MapLibre GL JS

MapLibre GL JS is distributed under the BSD 3-Clause License. See its package and repository for the applicable copyright notice and license.

## Lucide

Lucide icons are distributed under the ISC License. See the `lucide-react` package and Lucide repository for the applicable notice and license.

## npm dependencies

Additional runtime and development packages are installed from npm and retain their respective licenses. Their license metadata and texts are included in installed package distributions and the corresponding upstream repositories.
