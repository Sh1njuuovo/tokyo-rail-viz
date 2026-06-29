import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("open-source legal boundary", () => {
  it("publishes code under MIT", () => {
    expect(read("LICENSE")).toContain("MIT License");
    expect(JSON.parse(read("package.json")).license).toBe("MIT");
  });

  it("keeps N02-derived geometry under CC BY 4.0", () => {
    expect(read("LICENSES/CC-BY-4.0.txt")).toContain(
      "Creative Commons Attribution 4.0 International"
    );
    expect(read("src/data/n02Geometry.ts")).toContain("SPDX-License-Identifier: CC-BY-4.0");
    expect(read("THIRD_PARTY_NOTICES.md")).toContain("N02-2025");
  });
});

describe("maintainable data pipeline", () => {
  it("does not parse TypeScript metadata with a station-call regex", () => {
    const importer = read("scripts/import-n02.mjs");
    expect(importer).toContain("networkData.json");
    expect(importer).not.toContain("stationPattern");
    expect(importer).not.toContain("network.ts");
  });
});

describe("production infrastructure", () => {
  it("does not depend on MapLibre demo glyphs", () => {
    const mapSource = read("src/TokyoRailMap.tsx");
    expect(mapSource).not.toContain("demotiles.maplibre.org");
    expect(mapSource).not.toMatch(/glyphs\s*:/);
  });

  it("defines reproducible CI and Pages workflows", () => {
    const packageJson = JSON.parse(read("package.json"));
    const ci = read(".github/workflows/ci.yml");
    const pages = read(".github/workflows/pages.yml");
    expect(ci).toContain("npm ci");
    expect(pages).toContain("npm ci");
    for (const script of ["format:check", "lint", "typecheck", "test", "build"]) {
      expect(packageJson.scripts).toHaveProperty(script);
      expect(ci).toContain(`npm run ${script}`);
    }
    expect(pages).toContain("actions/upload-pages-artifact");
    expect(pages).toContain("actions/deploy-pages");
    expect(read("vite.config.ts")).toContain('base: "./"');
  });

  it("keeps responsive line filters accessible when labels are visually hidden", () => {
    expect(read("src/App.tsx")).toContain(
      "aria-label={`${line.code} ${lineName(line, language)}`}"
    );
  });
});

describe("public project documentation", () => {
  it("publishes community and data-source policies", () => {
    for (const path of [
      "CONTRIBUTING.md",
      "SECURITY.md",
      "CODE_OF_CONDUCT.md",
      "CHANGELOG.md",
      "DATA_SOURCES.md"
    ]) {
      expect(read(path).length).toBeGreaterThan(100);
    }

    const sources = read("DATA_SOURCES.md");
    expect(sources).toContain("https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html");
    expect(sources).toContain("2025-12-31");
    expect(sources).toContain("CC BY 4.0");
    expect(sources).toContain("https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png");
    expect(sources).toContain("国土交通省 国土数値情報（鉄道データ N02-2025）");
  });

  it("links release information from the README", () => {
    const readme = read("README.md");
    for (const link of [
      "LICENSE",
      "THIRD_PARTY_NOTICES.md",
      "CONTRIBUTING.md",
      "SECURITY.md",
      "DATA_SOURCES.md",
      "docs/tokyo-rail-viz.png"
    ]) {
      expect(readme).toContain(link);
    }
    expect(readme).toContain("npm run check");
  });
});
