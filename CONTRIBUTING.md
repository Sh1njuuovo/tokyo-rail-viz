# Contributing

Thank you for improving Tokyo Rail Viz. Changes should remain reproducible, reviewable, and legally compatible with the repository's data sources.

## Development setup

Use Node.js 20.19+, 22.12+, or a newer supported LTS release and npm. Install exactly the locked dependencies:

```bash
npm ci
npm run dev
```

Before opening a pull request, run the complete local gate:

```bash
npm run check
```

This checks formatting, lint rules, TypeScript, tests, and the production build. Add or update tests for behavior changes. Include desktop and mobile screenshots when the interface changes.

## Network metadata

`src/data/networkData.json` is the single editable source for line metadata, station order, station codes, translated names, branches, and explicit station complexes. Keep IDs stable because geometry and UI state refer to them.

## N02 geometry updates

Do not hand-edit `src/data/n02Geometry.ts`; it is generated. To update it:

1. Download an official MLIT N02 release and record its version, source URL, date, coordinate reference system, and license evidence.
2. Review whether route/operator names or the expected 13-line scope changed.
3. Run:

```bash
node scripts/import-n02.mjs \
  /path/to/N02_RailroadSection.geojson \
  /path/to/N02_Station.geojson \
  src/data/n02Geometry.ts
```

4. Update `DATA_SOURCES.md`, `THIRD_PARTY_NOTICES.md`, tests, and the generated provenance constants when the source release changes.
5. Run the importer twice or compare hashes to demonstrate deterministic output, then run `npm run check`.

Never submit data without a source, license, attribution requirements, and a reproducible transformation procedure.

## Pull requests

Keep each pull request focused. Explain the user-visible outcome, implementation tradeoffs, test evidence, data/licensing impact, and current limitations. Do not include `node_modules/`, `dist/`, credentials, machine-specific paths, or unrelated generated files.

Participation is governed by the [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues through the private process in [SECURITY.md](SECURITY.md), not a public issue.
