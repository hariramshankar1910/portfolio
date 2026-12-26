import React, { useMemo, useState } from 'react';
import { PieChart, TrendingUp } from 'lucide-react';
import { PLATFORMS, formatIstShortDate } from '../utils/analytics';
import { PlatformGlyph } from './PlatformIcon';

const PLATFORM_COLOR_MAP = Object.fromEntries(PLATFORMS.map((p) => [p.id, p.color]));

function DailyViewsLineGraph({ dailySeries = [] }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const items = useMemo(
    () =>
      dailySeries.map((row) => ({
        key: row.date,
        label: `${formatIstShortDate(row.date)} (IST)`,
        shortLabel: formatIstShortDate(row.date),
        views: Math.max(0, Number(row.views ?? 0)),
      })),
    [dailySeries]
  );

  const maxValue = useMemo(() => {
    const rawMax = items.reduce((max, item) => Math.max(max, item.views), 0);
    return Math.max(rawMax, 1);
  }, [items]);

  const activeItem =
    hoveredIndex !== null && items[hoveredIndex]
      ? items[hoveredIndex]
      : items[items.length - 1] ?? null;

  const chartHeight = 230;
  const padTop = 22;
  const padBottom = 34;
  const padLeft = 36;
  const padRight = 22;
  const innerHeight = chartHeight - padTop - padBottom;
  const slotWidth = items.length > 1 ? Math.max(24, Math.min(48, 560 / (items.length - 1))) : 80;
  const chartWidth = Math.max(540, padLeft + padRight + Math.max(1, items.length - 1) * slotWidth);
  const innerWidth = chartWidth - padLeft - padRight;
  const labelStride = items.length > 18 ? 4 : items.length > 10 ? 2 : 1;

  const points = useMemo(() => {
    if (items.length === 0) return [];
    return items.map((item, idx) => {
      const x =
        items.length === 1
          ? padLeft + innerWidth / 2
          : padLeft + (idx / (items.length - 1)) * innerWidth;
      const y = padTop + innerHeight * (1 - item.views / maxValue);
      return { ...item, x, y, idx };
    });
  }, [innerHeight, innerWidth, items, maxValue]);

  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const baselineY = padTop + innerHeight;
  const areaPath =
    points.length > 0
      ? `M ${points[0].x.toFixed(1)} ${baselineY.toFixed(1)} L ${points
          .map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' L ')} L ${points[points.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
      : '';

  return (
    <section className="adm-card adm-chart-card" aria-label="Daily portfolio views chart">
      <div className="adm-card-head">
        <div>
          <h3>
            <TrendingUp size={18} aria-hidden="true" />
            Daily Portfolio Views
          </h3>
          <p className="adm-sub">Daily view trend aligned to Indian Standard Time</p>
        </div>
        {activeItem ? (
          <div className="adm-line-pill" aria-live="polite">
            <strong>{activeItem.label}</strong>
            <span>{activeItem.views.toLocaleString('en-IN')} views</span>
          </div>
        ) : null}
      </div>

      {points.length === 0 ? (
        <div className="adm-empty">No daily view history recorded for this range yet.</div>
      ) : (
        <div className="adm-chart-scroll">
          <svg
            className="adm-svg-chart adm-line-svg"
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            role="img"
            aria-label="Daily portfolio views line graph"
          >
            <defs>
              <linearGradient id="hrsLineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#164fd9" stopOpacity="0.24" />
                <stop offset="65%" stopColor="#00f2f4" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#00f2f4" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="hrsLineStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#164fd9" />
                <stop offset="100%" stopColor="#00b4d8" />
              </linearGradient>
            </defs>

            {[0, 0.5, 1].map((tick) => {
              const y = padTop + innerHeight * (1 - tick);
              const val = Math.round(maxValue * tick);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    x2={chartWidth - padRight}
                    y1={y}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray={tick === 0 ? undefined : '4 4'}
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#64748b"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {areaPath ? <path d={areaPath} fill="url(#hrsLineAreaGrad)" /> : null}

            {points.length > 1 ? (
              <polyline
                fill="none"
                stroke="url(#hrsLineStrokeGrad)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
            ) : null}

            {points.map((pt) => {
              const active = hoveredIndex === pt.idx;
              return (
                <g
                  key={pt.key}
                  className="adm-point-group"
                  tabIndex={0}
                  onMouseEnter={() => setHoveredIndex(pt.idx)}
                  onFocus={() => setHoveredIndex(pt.idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={active ? 6 : 4}
                    fill={active ? '#00f2f4' : '#164fd9'}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  {pt.idx % labelStride === 0 || pt.idx === points.length - 1 ? (
                    <text
                      x={pt.x}
                      y={chartHeight - 10}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#475569"
                    >
                      {pt.shortLabel}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}

function SourceDoughnutChart({ platformStats = [], activePlatform = 'ALL', onSelectPlatform }) {
  const [hoveredSource, setHoveredSource] = useState(null);

  const slices = useMemo(() => {
    const normalized = platformStats
      .map((entry) => ({
        platform: String(entry.platform || 'Direct'),
        count: Number(entry.visitorCount ?? entry.uniqueVisitors ?? entry.views ?? 0),
        views: Number(entry.views ?? 0),
      }))
      .filter((entry) => entry.count > 0 || entry.views > 0);

    const total = normalized.reduce((sum, item) => sum + (item.count || item.views), 0);
    if (total === 0) return { total: 0, items: [] };

    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    const items = normalized.map((entry) => {
      const value = entry.count || entry.views;
      const ratio = value / total;
      const dashLength = ratio * circumference;
      const dashOffset = -cumulative * circumference;
      cumulative += ratio;

      return {
        ...entry,
        value,
        percent: Math.round(ratio * 100),
        color: PLATFORM_COLOR_MAP[entry.platform] || '#64748b',
        radius,
        circumference,
        dashArray: `${Math.max(0, dashLength - 2)} ${circumference}`,
        dashOffset,
      };
    });

    return { total, items };
  }, [platformStats]);

  const highlighted =
    slices.items.find((item) => item.platform === hoveredSource) ||
    slices.items.find((item) => item.platform === activePlatform) ||
    null;

  return (
    <section className="adm-card adm-chart-card" aria-label="Source-wise visitor doughnut chart">
      <div className="adm-card-head">
        <div>
          <h3>
            <PieChart size={18} aria-hidden="true" />
            Visitors by Source
          </h3>
          <p className="adm-sub">Detected automatically via referrer &amp; UTM parameters</p>
        </div>
      </div>

      {slices.items.length === 0 ? (
        <div className="adm-empty">No referral source activity recorded in this period.</div>
      ) : (
        <div className="adm-doughnut-layout">
          <div className="adm-doughnut-wrap">
            <svg
              className="adm-doughnut-svg"
              viewBox="0 0 180 180"
              role="img"
              aria-label="Source-wise visitor counts doughnut chart"
            >
              <circle
                cx="90"
                cy="90"
                r="64"
                fill="none"
                stroke="#e8eff9"
                strokeWidth="24"
              />
              {slices.items.map((slice) => {
                const isSelected =
                  hoveredSource === slice.platform || activePlatform === slice.platform;
                return (
                  <circle
                    key={slice.platform}
                    cx="90"
                    cy="90"
                    r={slice.radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={isSelected ? 28 : 24}
                    strokeDasharray={slice.dashArray}
                    strokeDashoffset={slice.dashOffset}
                    transform="rotate(-90 90 90)"
                    opacity={hoveredSource && !isSelected ? 0.45 : 1}
                    className="adm-doughnut-slice"
                    tabIndex={0}
                    onMouseEnter={() => setHoveredSource(slice.platform)}
                    onFocus={() => setHoveredSource(slice.platform)}
                    onMouseLeave={() => setHoveredSource(null)}
                    onClick={() => onSelectPlatform?.(slice.platform)}
                  />
                );
              })}
            </svg>
            <div className="adm-doughnut-center">
              <strong>
                {(highlighted ? highlighted.value : slices.total).toLocaleString('en-IN')}
              </strong>
              <span>{highlighted ? highlighted.platform : 'Total Visitors'}</span>
            </div>
          </div>

          <ul className="adm-doughnut-legend">
            {slices.items.map((slice) => {
              const active = activePlatform === slice.platform;
              return (
                <li key={slice.platform}>
                  <button
                    type="button"
                    className={active ? 'adm-legend-btn is-active' : 'adm-legend-btn'}
                    onMouseEnter={() => setHoveredSource(slice.platform)}
                    onMouseLeave={() => setHoveredSource(null)}
                    onClick={() => onSelectPlatform?.(slice.platform)}
                  >
                    <span className="adm-legend-left">
                      <span
                        className="adm-legend-dot"
                        style={{ backgroundColor: slice.color }}
                        aria-hidden="true"
                      />
                      <PlatformGlyph platform={slice.platform} />
                      <span>{slice.platform}</span>
                    </span>
                    <span className="adm-legend-nums">
                      <strong>{slice.value.toLocaleString('en-IN')}</strong> ({slice.percent}%)
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function AnalyticsCharts({
  dailySeries = [],
  platformStats = [],
  activePlatform = 'ALL',
  onSelectPlatform,
}) {
  return (
    <div className="adm-charts-grid">
      <DailyViewsLineGraph dailySeries={dailySeries} />
      <SourceDoughnutChart
        platformStats={platformStats}
        activePlatform={activePlatform}
        onSelectPlatform={onSelectPlatform}
      />
    </div>
  );
}
