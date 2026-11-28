import React, { useEffect, useRef } from 'react';
import { select, scaleTime, scaleLinear, extent, max, line, axisBottom, axisLeft, curveMonotoneX } from 'd3';

const COLORS = { Edits: '#6aedc7', Comments: '#39c2c9' };

// Edits and comments of the project over time
export default function ProjectActivityChart({ stats }) {
  const ref = useRef(null);

  useEffect(() => {
    const svg = select(ref.current);
    svg.selectAll('*').remove();
    if (!stats) return;
    const width = ref.current.clientWidth || 600;
    const height = 200;
    const margin = { top: 10, right: 20, bottom: 30, left: 35 };

    const topics = stats.dataByTopic.map((t) => ({
      name: t.topicName,
      points: t.dates.map((d) => ({ date: new Date(d.date), value: d.value })),
    }));
    const all = topics.flatMap((t) => t.points);
    if (all.length === 0) return;

    let [d0, d1] = extent(all, (d) => d.date);
    if (d0.getTime() === d1.getTime()) {
      d0 = new Date(d0.getTime() - 3600 * 1000);
      d1 = new Date(d1.getTime() + 3600 * 1000);
    }
    const x = scaleTime().domain([d0, d1]).range([margin.left, width - margin.right]);
    const y = scaleLinear().domain([0, max(all, (d) => d.value) || 1]).nice().range([height - margin.bottom, margin.top]);

    svg.attr('viewBox', `0 0 ${width} ${height}`);
    svg.append('g').attr('transform', `translate(0,${height - margin.bottom})`).call(axisBottom(x).ticks(6));
    svg.append('g').attr('transform', `translate(${margin.left},0)`).call(axisLeft(y).ticks(4));

    const path = line().x((d) => x(d.date)).y((d) => y(d.value)).curve(curveMonotoneX);
    topics.forEach((t) => {
      if (t.points.length === 0) return;
      svg.append('path').datum(t.points).attr('fill', 'none').attr('stroke', COLORS[t.name]).attr('stroke-width', 2).attr('d', path);
      svg.selectAll(null).data(t.points).enter().append('circle')
        .attr('cx', (d) => x(d.date)).attr('cy', (d) => y(d.value)).attr('r', 3).attr('fill', COLORS[t.name]);
    });
  }, [stats]);

  return (
    <div>
      <p>
        <i className="fa-solid fa-square icon-legend-edits" /> Edits{' '}
        <i className="fa-solid fa-square icon-legend-comments ms-2" /> Comments
      </p>
      <svg ref={ref} width="100%" height="200" />
    </div>
  );
}
