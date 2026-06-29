import { Check, MapPin, Search, TrainFront } from "lucide-react";
import { useMemo, useState } from "react";
import { metroLineById, metroLines, metroStations } from "./data/network";
import { languageOptions, lineName, stationName, uiText } from "./language";
import { buildLineFeatures, buildStationFeatures, visibleSelection } from "./mapData";
import { TokyoRailMap } from "./TokyoRailMap";
import type { Language } from "./language";

export function App() {
  const [selectedLineIds, setSelectedLineIds] = useState(
    () => new Set(metroLines.map((item) => item.id))
  );
  const [selectedStationId, setSelectedStationId] = useState<string>();
  const [language, setLanguage] = useState<Language>("zh");
  const [query, setQuery] = useState("");
  const text = uiText[language];

  const stationsById = useMemo(
    () => new Map(metroStations.map((station) => [station.id, station])),
    []
  );
  const stationFeatures = useMemo(
    () => buildStationFeatures(metroStations, selectedLineIds, language),
    [language, selectedLineIds]
  );
  const lineFeatures = useMemo(
    () => buildLineFeatures(metroLines, selectedLineIds),
    [selectedLineIds]
  );

  const visibleStations = useMemo(
    () =>
      metroStations.filter((station) =>
        station.lineIds.some((lineId) => selectedLineIds.has(lineId))
      ),
    [selectedLineIds]
  );
  const searchResults = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) {
      return visibleStations.slice(0, 9);
    }

    return visibleStations
      .filter((station) => {
        const values = [station.nameEn, station.nameJa, station.nameZh, ...station.codes];
        return values.some((value) => value?.toLowerCase().includes(text));
      })
      .slice(0, 12);
  }, [query, visibleStations]);

  const selectedStation = selectedStationId ? stationsById.get(selectedStationId) : undefined;
  const visibleLineCount = metroLines.filter((line) => selectedLineIds.has(line.id)).length;
  const visibleTransferCount = visibleStations.filter(
    (station) =>
      (station.transferLineIds.length > 0 ? station.transferLineIds : station.lineIds).filter(
        (lineId) => selectedLineIds.has(lineId)
      ).length > 1
  ).length;

  function toggleLine(lineId: string) {
    const next = new Set(selectedLineIds);
    if (next.has(lineId)) {
      next.delete(lineId);
    } else {
      next.add(lineId);
    }
    if (next.size === 0) return;

    const nextVisibleStationIds = new Set(
      metroStations
        .filter((station) => station.lineIds.some((stationLineId) => next.has(stationLineId)))
        .map((station) => station.id)
    );
    setSelectedLineIds(next);
    setSelectedStationId((current) => visibleSelection(current, nextVisibleStationIds));
  }

  return (
    <main className="appShell">
      <TokyoRailMap
        stationFeatures={stationFeatures}
        lineFeatures={lineFeatures}
        selectedStationId={selectedStationId}
        language={language}
        onStationSelect={setSelectedStationId}
      />

      <section className="panel" aria-label="Tokyo rail controls">
        <header className="panelHeader">
          <div>
            <p className="eyebrow">{text.eyebrow}</p>
            <h1>{text.title}</h1>
          </div>
          <div className="languageSwitch" aria-label="Language">
            {languageOptions.map((option) => (
              <button
                className={language === option.id ? "active" : ""}
                key={option.id}
                type="button"
                onClick={() => setLanguage(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </header>

        <div className="statusRow">
          <span className="status good">
            <Check size={15} /> {visibleLineCount} {text.lines} / {visibleStations.length}{" "}
            {text.stations} / {visibleTransferCount} {text.transfers}
          </span>
        </div>

        <div className="operatorGrid" aria-label="Line filters">
          {metroLines.map((line) => {
            const active = selectedLineIds.has(line.id);
            return (
              <button
                aria-label={`${line.code} ${lineName(line, language)}`}
                className={`operatorButton ${active ? "active" : ""}`}
                key={line.id}
                type="button"
                onClick={() => toggleLine(line.id)}
              >
                <span className="swatch" style={{ background: line.color }} />
                <span>
                  {line.code} {lineName(line, language)}
                </span>
              </button>
            );
          })}
        </div>

        <label className="searchBox">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={text.searchPlaceholder}
          />
        </label>

        <div className="resultsList" aria-label="Station search results">
          {searchResults.map((station) => (
            <button
              className={`stationResult ${station.id === selectedStationId ? "selected" : ""}`}
              key={station.id}
              type="button"
              onClick={() => setSelectedStationId(station.id)}
            >
              <MapPin size={16} />
              <span>
                <strong>{stationName(station, language)}</strong>
                <small>
                  {secondaryStationName(station, language)} · {station.codes.join(", ")}
                </small>
              </span>
            </button>
          ))}
        </div>

        <aside className="detailsPanel">
          <div className="detailsTitle">
            <TrainFront size={18} />
            <span>
              {selectedStation ? stationName(selectedStation, language) : text.selectStation}
            </span>
          </div>
          {selectedStation ? (
            <dl>
              <dt>{text.japanese}</dt>
              <dd>{selectedStation.nameJa}</dd>
              <dt>{text.chinese}</dt>
              <dd>{selectedStation.nameZh}</dd>
              <dt>{text.english}</dt>
              <dd>{selectedStation.nameEn}</dd>
              <dt>{text.codes}</dt>
              <dd>{selectedStation.codes.join(", ")}</dd>
              <dt>{text.lineList}</dt>
              <dd>
                {selectedStation.lineIds.map((lineId) => formatLine(lineId, language)).join(", ")}
              </dd>
              <dt>{text.transferList}</dt>
              <dd>
                {selectedStation.transferLineIds.length > 0
                  ? selectedStation.transferLineIds
                      .map((lineId) => formatLine(lineId, language))
                      .join(", ")
                  : text.singleLine}
              </dd>
            </dl>
          ) : (
            <p className="muted">{text.clickHint}</p>
          )}
        </aside>
      </section>
    </main>
  );
}

function formatLine(lineId: string, language: Language): string {
  const line = metroLineById.get(lineId);
  return line ? `${line.code} ${lineName(line, language)}` : lineId;
}

function secondaryStationName(
  station: { nameEn: string; nameJa: string; nameZh: string },
  language: Language
): string {
  if (language === "en") {
    return station.nameJa;
  }
  return station.nameEn;
}
