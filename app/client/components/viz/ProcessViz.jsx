import React, { useEffect, useMemo, useRef, useState } from 'react';
import { select, scaleTime, axisLeft, timeFormat, zoom, zoomIdentity } from 'd3';
import { activityIconPath } from '../../../imports/activityIconPath.js';
import { layoutProcess } from '../../../imports/timelineLayout.js';
import {
  PARTICIPATION_VALUE,
  FLOW_COLOR,
  CONTRADICTION_COLOR,
  ELEMENT_OFFSETS,
  ELEMENT_LABELS,
} from '../../../imports/vizConstants.js';

const MARGIN = { top: 15, left: 100 };
const HEIGHT = 1200;
const LABEL_HEIGHT = 20;
const X_PADDING = 25;
const ICON_W = 60;
const ICON_H = 85;
const RADIUS = 10;
const ELEMENTS = ['subject', 'object', 'outcome', 'tools', 'rules', 'roles', 'community'];

// Deterministic "random" number from a string, so curves do not jump on every render
function hashOffset(text) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 9973;
  return 40 + (h % 70);
}

function participationColor(level) {
  const value = PARTICIPATION_VALUE[level] ?? 0;
  const c = ((100 - value) * 255) / 100;
  return `rgb(${c},${c},${c})`;
}

// Computes where everything is drawn. Pure function of the project data.
function computeGeometry(project) {
  const activities = project.processes.flatMap((p) => p.activities || []);
  let start;
  let end;
  if (activities.length > 0) {
    start = new Date(Math.min(...activities.map((a) => new Date(a.time.start).getTime())));
    end = new Date(Math.max(...activities.map((a) => new Date(a.time.end).getTime())));
    if (end.getTime() - start.getTime() < 24 * 3600 * 1000) {
      end = new Date(start.getTime() + 30 * 24 * 3600 * 1000);
    }
  } else {
    start = new Date();
    end = new Date(start.getTime() + 365 * 24 * 3600 * 1000);
  }

  const innerHeight = HEIGHT - LABEL_HEIGHT;
  let x = 0;
  const columns = project.processes.map((process, index) => {
    x += X_PADDING;
    const { bands, laneCount, laneSize } = layoutProcess(process.activities || [], {
      height: innerHeight,
      extent: [start, end],
    });
    const column = { process, index, x, bands, laneCount };
    // Position of the seven elements of every activity (absolute coordinates)
    bands.forEach((band) => {
      band.centers = {};
      ELEMENTS.forEach((slot) => {
        const o = ELEMENT_OFFSETS[slot];
        band.centers[slot] = {
          x: x + band.x + o.dx,
          y: LABEL_HEIGHT + band.start + o.dy,
        };
      });
    });
    const columnWidth = Math.max(240, (laneCount > 0 ? (laneCount - 1) * laneSize : 0) + 80);
    x += columnWidth + X_PADDING * 2;
    return column;
  });

  const byActivity = {};
  const byElement = {};
  columns.forEach((c) => c.bands.forEach((b) => {
    byActivity[b.id] = b;
    ELEMENTS.forEach((slot) => { byElement[b[slot].id] = { band: b, slot }; });
  }));

  return { columns, start, end, byActivity, byElement, width: x };
}

// A curve between two points, with the control point below them
function curvePath(p1, p2, control) {
  return `M ${p1.x} ${p1.y} Q ${control.x} ${control.y} ${p2.x} ${p2.y}`;
}

function curveMid(p1, p2, c) {
  return { x: 0.25 * p1.x + 0.5 * c.x + 0.25 * p2.x, y: 0.25 * p1.y + 0.5 * c.y + 0.25 * p2.y };
}

export default function ProcessViz({
  project, canEdit, onEditActivity, onAddActivity, onEditFlow, onEditContradiction,
}) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const gRef = useRef(null);
  const axisRef = useRef(null);
  const [width, setWidth] = useState(1000);
  const [needsPan, setNeedsPan] = useState(false);

  const geometry = useMemo(() => computeGeometry(project), [project]);

  // Track the width of the container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    setWidth(el.clientWidth);
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Time axis
  useEffect(() => {
    const yScale = scaleTime().domain([geometry.start, geometry.end]).range([0, HEIGHT - LABEL_HEIGHT]);
    const axis = axisLeft(yScale)
      .tickFormat(timeFormat('%b %d %Y %H:%M'))
      .ticks(20)
      .tickSize(20, 40);
    select(axisRef.current).call(axis);
  }, [geometry.start, geometry.end]);

  // Zoom and pan: drag to pan, Ctrl/Cmd + wheel to zoom
  useEffect(() => {
    const svg = select(svgRef.current);
    const g = gRef.current;
    const behavior = zoom()
      .scaleExtent([1, 13])
      .filter((event) => (event.type === 'wheel' ? event.ctrlKey || event.metaKey : !event.button))
      .translateExtent([[-MARGIN.left, -MARGIN.top], [Math.max(geometry.width, width), HEIGHT + 100]])
      .on('zoom', (event) => g.setAttribute('transform', event.transform.toString()));
    svg.call(behavior).on('dblclick.zoom', null);
    svg.call(behavior.transform, zoomIdentity.translate(MARGIN.left, MARGIN.top));
    setNeedsPan(geometry.width + MARGIN.left > width);
    return () => svg.on('.zoom', null);
  }, [geometry.width, width]);

  const { columns, byActivity, byElement } = geometry;

  const renderBand = (column, band) => {
    const lx = band.x;
    const participation = PARTICIPATION_VALUE[band.participation] ?? 0;
    const numberLength = String(band.number).length;
    const buttonWidth = numberLength === 1 ? 20 : numberLength === 2 ? 22 : 23;
    const fullButtonWidth = buttonWidth + RADIUS * 2;
    return (
      <g key={band.id}>
        {/* Time guide lines: start and end of the activity */}
        <line x1={-column.x} y1={band.start} x2={lx} y2={band.start} className="viz-guide viz-guide-start" />
        <line x1={-column.x} y1={band.end} x2={lx} y2={band.end} className="viz-guide viz-guide-end" />

        {/* Participation bar */}
        <rect
          className="activity-hover participation-bar"
          x={lx}
          y={band.start}
          width={20}
          height={Math.max(band.end - band.start, 1)}
          style={{ fill: participationColor(band.participation) }}
        >
          <title>{`Participation level: ${band.participation} (${participation}%)`}</title>
        </rect>
        <text className="participation-level" x={lx + 10} y={band.start + 10}>{`${participation}%`}</text>

        {/* Icon box */}
        <rect
          className="activity-hover activity-box"
          x={lx + 20}
          y={band.start}
          width={ICON_W}
          height={ICON_H}
          onClick={() => onEditActivity(band.id)}
        >
          <title>{`#${band.number} ${band.title}`}</title>
        </rect>
        <path
          d={activityIconPath}
          className="activity-icon"
          transform={`translate(${lx + 25},${band.start + 5})`}
          pointerEvents="none"
        />

        {/* The seven elements of the activity */}
        {ELEMENTS.map((slot) => (
          <circle
            key={slot}
            className="activity-tooltip"
            cx={band.centers[slot].x - column.x}
            cy={band.centers[slot].y - LABEL_HEIGHT}
            r={6.5}
            fill="rgba(0,0,0,0)"
          >
            <title>{`${ELEMENT_LABELS[slot]}: ${band[slot].description || '(empty)'}`}</title>
          </circle>
        ))}

        {/* Number and edit button */}
        <g
          className="svg-button"
          transform={`translate(${lx + 20 + (ICON_W - fullButtonWidth)},${band.start + ICON_H - RADIUS * 1.5 - RADIUS})`}
          onClick={() => onEditActivity(band.id)}
        >
          <rect x={0} y={0} width={fullButtonWidth} height={RADIUS * 2} rx={RADIUS} />
          <text x={RADIUS * 0.8} y={RADIUS} textAnchor="start" dominantBaseline="central" className="svg-button-text">
            {`#${band.number}`}
          </text>
          <text
            x={fullButtonWidth - RADIUS * 0.9}
            y={RADIUS}
            textAnchor="middle"
            dominantBaseline="central"
            className="svg-button-text fa-glyph"
          >
            {canEdit ? '\uf044' : '\uf06e'}
          </text>
          <title>{canEdit ? 'Edit this activity' : 'View this activity'}</title>
        </g>
      </g>
    );
  };

  const renderFlow = (flow) => {
    const a = byActivity[flow.firstNode];
    const b = byActivity[flow.secondNode];
    if (!a || !b) return null;
    const p1 = a.centers.outcome;
    const p2 = b.centers.outcome;
    const control = { x: (p1.x + p2.x) / 2, y: Math.max(p1.y, p2.y) + hashOffset(flow.id || flow.title) * 2 };
    const mid = curveMid(p1, p2, control);
    return (
      <g key={flow.id} className="activity-hover" onClick={() => onEditFlow(flow.id)}>
        <circle cx={p1.x} cy={p1.y} r={3} fill={FLOW_COLOR} />
        <circle cx={p2.x} cy={p2.y} r={3} fill={FLOW_COLOR} />
        <path d={curvePath(p1, p2, control)} stroke={FLOW_COLOR} strokeWidth={2} fill="none" />
        <circle cx={mid.x} cy={mid.y} r={8} fill={FLOW_COLOR}>
          <title>{flow.title}</title>
        </circle>
        <text x={mid.x} y={mid.y} textAnchor="middle" dominantBaseline="central" className="fa-glyph" fill="#fff" fontSize={8}>
          {'\uf074'}
        </text>
      </g>
    );
  };

  const renderContradiction = (c) => {
    const first = byElement[c.firstNode];
    const second = byElement[c.secondNode];
    if (!first || !second) return null;
    const p1 = first.band.centers[first.slot];
    const p2 = second.band.centers[second.slot];
    let d;
    let mid;
    if (c.firstNode === c.secondNode) {
      // Same element: a small loop to the right
      d = `M ${p1.x} ${p1.y} C ${p1.x + 40} ${p1.y - 30} ${p1.x + 40} ${p1.y + 30} ${p1.x} ${p1.y}`;
      mid = { x: p1.x + 30, y: p1.y };
    } else {
      let control;
      if (c.level === 'secondary') control = { x: p2.x, y: p1.y };
      else control = { x: (p1.x + p2.x) / 2, y: Math.max(p1.y, p2.y) + hashOffset(c.id || c.title) * 2 };
      d = curvePath(p1, p2, control);
      mid = curveMid(p1, p2, control);
    }
    return (
      <g key={c.id} className="activity-hover" onClick={() => onEditContradiction(c.id)}>
        <circle cx={p1.x} cy={p1.y} r={3} fill={CONTRADICTION_COLOR} />
        <circle cx={p2.x} cy={p2.y} r={3} fill={CONTRADICTION_COLOR} />
        <path d={d} stroke={CONTRADICTION_COLOR} strokeWidth={2} fill="none" />
        <circle cx={mid.x} cy={mid.y} r={8} fill={CONTRADICTION_COLOR}>
          <title>{`${c.title} (${c.level})`}</title>
        </circle>
        <text x={mid.x} y={mid.y} textAnchor="middle" dominantBaseline="central" className="fa-glyph" fill="#fff" fontSize={8}>
          {'\uf071'}
        </text>
      </g>
    );
  };

  return (
    <div className="viz-wrapper">
      {needsPan && (
        <p className="blinking">
          <i className="fa-solid fa-magnifying-glass-plus" /> <i className="fa-solid fa-arrows-up-down-left-right" />{' '}
          Drag to pan. Ctrl/Cmd + mouse wheel to zoom.
        </p>
      )}
      <div id="d3-container" ref={containerRef}>
        <svg ref={svgRef} width="100%" height="100%">
          <defs>
            <filter id="glow">
              <feGaussianBlur stdDeviation="1.5" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <g ref={gRef}>
            <g id="yAxisG" ref={axisRef} transform={`translate(0,${LABEL_HEIGHT})`} />
            <text className="svg-label" x={0} y={0}>Time</text>

            {columns.map((column) => (
              <g key={column.process.id} transform={`translate(${column.x},${LABEL_HEIGHT})`}>
                <text className="svg-label" x={0} y={-LABEL_HEIGHT}>{column.process.title}</text>

                {canEdit && (
                  <g
                    className="svg-button"
                    transform="translate(0,-8)"
                    onClick={() => onAddActivity(column.process.id)}
                  >
                    <circle cx={RADIUS} cy={0} r={RADIUS} />
                    <text x={RADIUS} y={0} textAnchor="middle" dominantBaseline="central" className="svg-button-text fa-glyph">
                      {'\u002b'}
                    </text>
                    <title>{`Add an activity to "${column.process.title}"`}</title>
                  </g>
                )}

                {column.index > 0 && project.separators[column.index - 1] && (
                  <g>
                    <line x1={-X_PADDING} y1={0} x2={-X_PADDING} y2={HEIGHT} className="svg-lines-line" />
                    <text x={-X_PADDING + 4} y={4} className="svg-lines-text">
                      {project.separators[column.index - 1].text}
                    </text>
                  </g>
                )}

                {column.bands.length === 0 && (
                  <text className="viz-empty" x={0} y={30}>No activities in this process yet.</text>
                )}
                {column.bands.map((band) => renderBand(column, band))}
              </g>
            ))}

            <g>{(project.flows || []).map(renderFlow)}</g>
            <g>{(project.contradictions || []).map(renderContradiction)}</g>
          </g>
        </svg>
      </div>
    </div>
  );
}
