import { useEffect, useMemo, useRef } from "react";
import maplibregl, { Map, Popup } from "maplibre-gl";
import type { FeatureCollection, GeoJsonProperties, Geometry } from "geojson";
import type { Language } from "./language";
import { uiText } from "./language";
import { N02_ATTRIBUTION, N02_SOURCE_URL } from "./data/n02Geometry";

type TokyoRailMapProps = {
  stationFeatures: FeatureCollection<Geometry, GeoJsonProperties>;
  lineFeatures: FeatureCollection<Geometry, GeoJsonProperties>;
  selectedStationId?: string;
  language: Language;
  onStationSelect: (stationId: string) => void;
};

const emptyCollection: FeatureCollection<Geometry, GeoJsonProperties> = {
  type: "FeatureCollection",
  features: []
};

export function TokyoRailMap({
  stationFeatures,
  lineFeatures,
  selectedStationId,
  language,
  onStationSelect
}: TokyoRailMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const popupRef = useRef<Popup | null>(null);

  const style = useMemo(
    () => ({
      version: 8,
      sources: {
        gsi: {
          type: "raster",
          tiles: ["https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png"],
          tileSize: 256,
          attribution:
            '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">GSI Tiles</a>'
        },
        railLines: {
          type: "geojson",
          data: emptyCollection,
          attribution: `<a href="${N02_SOURCE_URL}" target="_blank">${N02_ATTRIBUTION}</a>`
        },
        stations: {
          type: "geojson",
          data: emptyCollection
        }
      },
      layers: [
        {
          id: "gsi",
          type: "raster",
          source: "gsi"
        },
        {
          id: "rail-line-glow",
          type: "line",
          source: "railLines",
          paint: {
            "line-color": ["get", "color"],
            "line-width": ["interpolate", ["linear"], ["zoom"], 8, 6, 11, 12, 14, 22],
            "line-opacity": 0.28,
            "line-blur": 3.5
          }
        },
        {
          id: "rail-line-casing",
          type: "line",
          source: "railLines",
          paint: {
            "line-color": "#ffffff",
            "line-width": ["interpolate", ["linear"], ["zoom"], 8, 4.2, 11, 7.6, 14, 13],
            "line-opacity": 0.92
          }
        },
        {
          id: "rail-lines",
          type: "line",
          source: "railLines",
          paint: {
            "line-color": ["get", "color"],
            "line-width": ["interpolate", ["linear"], ["zoom"], 8, 2.8, 11, 5.2, 14, 9],
            "line-opacity": 0.98
          }
        },
        {
          id: "station-dots",
          type: "circle",
          source: "stations",
          paint: {
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              8,
              ["case", ["get", "isTransfer"], 5.6, 3.8],
              13,
              ["case", ["get", "isTransfer"], 8.5, 5.8]
            ],
            "circle-color": ["case", ["get", "isTransfer"], "#ffffff", "#1f2937"],
            "circle-stroke-color": ["case", ["get", "isTransfer"], "#111827", "#ffffff"],
            "circle-stroke-width": ["case", ["get", "isTransfer"], 2.8, 1.7],
            "circle-opacity": 0.96
          }
        },
        {
          id: "station-labels",
          type: "symbol",
          source: "stations",
          minzoom: 12,
          layout: {
            "text-field": ["get", "label"],
            "text-size": 11,
            "text-offset": [0, 1.1],
            "text-anchor": "top",
            "text-allow-overlap": false
          },
          paint: {
            "text-color": "#172033",
            "text-halo-color": "#ffffff",
            "text-halo-width": 1.2
          }
        }
      ]
    }),
    []
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: style as maplibregl.StyleSpecification,
      center: [139.767, 35.681],
      zoom: 10.4,
      maxZoom: 18,
      minZoom: 8
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
    mapRef.current = map;

    map.on("click", "station-dots", (event) => {
      const feature = event.features?.[0];
      const stationId = feature?.properties?.id;
      if (typeof stationId === "string") {
        onStationSelect(stationId);
      }
    });

    map.on("mouseenter", "station-dots", () => {
      map.getCanvas().style.cursor = "pointer";
    });

    map.on("mouseleave", "station-dots", () => {
      map.getCanvas().style.cursor = "";
    });

    return () => {
      popupRef.current?.remove();
      popupRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [onStationSelect, style]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    const updateSources = () => {
      const railSource = map.getSource("railLines") as maplibregl.GeoJSONSource | undefined;
      const stationSource = map.getSource("stations") as maplibregl.GeoJSONSource | undefined;
      railSource?.setData(lineFeatures);
      stationSource?.setData(stationFeatures);
    };

    if (map.isStyleLoaded()) {
      updateSources();
    } else {
      map.once("load", updateSources);
    }
  }, [lineFeatures, stationFeatures]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }
    if (!selectedStationId) {
      popupRef.current?.remove();
      popupRef.current = null;
      return;
    }

    const feature = stationFeatures.features.find(
      (item) => item.properties?.id === selectedStationId
    );
    if (!feature || feature.geometry.type !== "Point") {
      popupRef.current?.remove();
      popupRef.current = null;
      return;
    }

    const coordinates = feature.geometry.coordinates as [number, number];
    map.easeTo({ center: coordinates, zoom: Math.max(map.getZoom(), 13), duration: 650 });
    popupRef.current?.remove();
    popupRef.current = new maplibregl.Popup({ closeButton: false, offset: 16 })
      .setLngLat(coordinates)
      .setHTML(renderPopup(feature.properties ?? {}, language))
      .addTo(map);
  }, [language, selectedStationId, stationFeatures]);

  return <div ref={containerRef} className="mapCanvas" aria-label="Tokyo railway geographic map" />;
}

function renderPopup(properties: GeoJsonProperties, language: Language): string {
  const text = uiText[language];
  const titleKey = language === "zh" ? "titleZh" : language === "ja" ? "titleJa" : "titleEn";
  const title = escapeHtml(
    String(properties?.[titleKey] ?? properties?.titleEn ?? properties?.title ?? "Station")
  );
  const en = escapeHtml(String(properties?.titleEn ?? ""));
  const ja = escapeHtml(String(properties?.titleJa ?? ""));
  const zh = escapeHtml(String(properties?.titleZh ?? ""));
  const codes = escapeHtml(String(properties?.codes ?? ""));
  const lines = escapeHtml(String(properties?.lines ?? ""));
  const transferLines = escapeHtml(String(properties?.transferLines ?? ""));
  const transferCount = Number(properties?.transferCount ?? 0);

  return `
    <div class="stationPopup">
      <strong>${title}</strong>
      <span>${en} / ${ja} / ${zh}</span>
      ${codes ? `<span>${escapeHtml(text.codes)}: ${codes}</span>` : ""}
      ${lines ? `<span>${escapeHtml(text.lineList)}: ${lines}</span>` : ""}
      <span>${transferCount > 0 ? `${escapeHtml(text.transferList)}: ${transferLines}` : escapeHtml(text.singleLine)}</span>
    </div>
  `;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
