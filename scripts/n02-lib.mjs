export function distanceSquared([x1, y1], [x2, y2]) {
  const x = x2 - x1;
  const y = y2 - y1;
  return x * x + y * y;
}

export function midpointAlongLine(coordinates) {
  if (coordinates.length < 2) {
    throw new Error("Station geometry needs at least two coordinates");
  }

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

export function lineLength(coordinates) {
  return coordinates
    .slice(1)
    .reduce((sum, point, index) => sum + Math.sqrt(distanceSquared(coordinates[index], point)), 0);
}

export function selectRailFeatures(features, allowedRouteKeys) {
  return features.filter((feature) => {
    const properties = feature.properties ?? {};
    const routeKey = `${properties.N02_004}\t${properties.N02_003}`;
    return feature.geometry?.type === "LineString" && allowedRouteKeys.has(routeKey);
  });
}

export function normalizeStationName(value) {
  return value.normalize("NFKC").replace(/[ヶケ]/g, "ケ");
}
