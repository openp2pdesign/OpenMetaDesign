// Port of the original d3.timeline.js layout, simplified to what the app uses:
// every process is a flat list of activities. Each activity becomes a band with
// a start and end position (on the time axis) and a lane (position across).
import { scaleTime } from 'd3';

export const ICON_BOX_HEIGHT = 85;
export const LANE_SIZE = 80;

export function layoutProcess(activities, { height, extent }) {
  const scale = scaleTime().domain(extent).range([0, height]);
  const bands = activities.map((a) => ({
    ...a,
    start: scale(new Date(a.time.start)),
    end: scale(new Date(a.time.end)),
  }));
  bands.sort((a, b) => a.start - b.start || (a.number || 0) - (b.number || 0));

  const lanes = [];
  bands.forEach((band) => {
    // The icon box is taller than short activities: reserve its space too,
    // so that two boxes never overlap in the same lane
    const reservedEnd = Math.max(band.end, band.start + ICON_BOX_HEIGHT);
    band.reservedEnd = reservedEnd;
    let placed = false;
    for (let i = 0; i < lanes.length; i += 1) {
      const overlaps = lanes[i].some((o) => o.start <= reservedEnd && o.reservedEnd >= band.start);
      if (!overlaps) {
        lanes[i].push(band);
        band.lane = i;
        placed = true;
        break;
      }
    }
    if (!placed) {
      lanes.push([band]);
      band.lane = lanes.length - 1;
    }
  });

  const laneSize = Math.min(height / Math.max(lanes.length, 1), LANE_SIZE);
  bands.forEach((band) => {
    band.x = band.lane * laneSize;
  });
  return { bands, laneCount: lanes.length, laneSize };
}
