import React, { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { formatIstShortDate, formatMonthLabel } from '../utils/analytics';

const METRIC_OPTIONS = [
  { key: 'views', label: 'Views' },
  { key: 'uniqueVisitors', label: 'Unique Visitors' },
  { key: 'returningVisits', label: 'Returning' },
];

export default function AnalyticsCharts({ dailySeries = [], monthlySeries = [] }) {
  const [granularity, setGranularity] = useState('daily');
  const [metric, setMetric] = useState('views');
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const items = useMemo(() => {
    if (granularity === 'monthly') {
      return monthlySeries.map((row) => ({
        key: row.month,
        label: formatMonthLabel(row.month),
        shortLabel: formatMonthLabel(row.month),
        views: Number(row.views ?? 0),
        uniqueVisitors: Number(row.uniqueVisitors ?? 0),
        returningVisits: Number(row.returningVisits ?? 0),
      }));
    }
    return dailySeries.map((row) => ({
      key: row.date,
      label: `${formatIstShortDate(row.date)} (IST)`,
      shortLabel: formatIstShortDate(row.date),
      views: Number(row.views ?? 0),
      uniqueVisitors: Number(row.uniqueVisitors ?? 0),
      returningVisits: Number(row.returningVisits ?? 0),
    }));
  }, [dailySeries, granularity, monthlySeries]);

  const maxValue = useMemo(() => {
    const rawMax = items.reduce((max, item) => Math.max(max, item[metric] || 0), 0);
    return Math.max(rawMax, 1);
  }, [items, metric]);

  const activeItem =
    hoveredIndex !== null && items[hoveredIndex]
      ? items[hoveredIndex]
      : items[items.length - 1] ?? null;

  const chartHeight = 220;
  const padTop = 18;
  const padBottom = 34;
  const padX = 20;
  const innerHeight = chartHeight - padTop - padBottom;
  const barSlotWidth = items.length > 0 ? Math.max(26, Math.min(54, 720 / items.length)) : 40;
  const chartWidth = Math.max(640, padX * 2 + items.length * barSlotWidth);
  const labelStride = items.length > 18 ? 4 : items.length > 10 ? 2 : 1;

  return (
    <section className="adm-card adm-chart-card" aria-label="Traffic timeline chart">
      <div className="adm-card-head adm-chart-head">
        <div>
          <h3>
            <BarChart3 size={18} aria-hidden="true" />
            {granularity === 'daily' ? 'Daily Portfolio Traffic (IST)' : 'Monthly Historical Traffic'}
          </h3>
          <p className="adm-sub">
            {granularity === 'daily'
              ? 'Day-by-day views & visitors aligned to Indian Standard Time'
              : 'Permanent monthly aggregates preserved beyond the 30-day session log'}
          </p>
        </div>
        <div className="adm-chart-controls">
          <div className="adm-segmented" role="group" aria-label="Chart granularity">
            <button
              type="button"
              className={granularity === 'daily' ? 'is-active' : undefined}
              onClick={() => {
                setGranularity('daily');
                setHoveredIndex(null);
              }}
            >
              Daily
            </button>
            <button
              type="button"
              className={granularity === 'monthly' ? 'is-active' : undefined}
              onClick={() => {
                setGranularity('monthly');
                setHoveredIndex(null);
              }}
            >
              Monthly
            </button>
          </div>
          <div className="adm-segmented" role="group" aria-label="Chart metric">
            {METRIC_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={metric === opt.key ? 'is-active' : undefined}
                onClick={() => setMetric(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeItem ? (
        <div className="adm-chart-readout" aria-live="polite">
          <strong>{activeItem.label}</strong>
          <span>Views: {activeItem.views.toLocaleString('en-IN')}</span>
          <span>Unique: {activeItem.uniqueVisitors.toLocaleString('en-IN')}</span>
          <span>Returning: {activeItem.returningVisits.toLocaleString('en-IN')}</span>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="adm-empty">No chart data recorded for the selected date range yet.</div>
      ) : (
        <div className="adm-chart-scroll">
          <svg
            className="adm-svg-chart"
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            role="img"
            aria-label={`${granularity} ${metric} bar chart`}
          >
            <defs>
              <linearGradient id="hrsBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00f2f4" />
                <stop offset="45%" stopColor="#164fd9" />
                <stop offset="100%" stopColor="#0c2b59" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
              const y = padTop + innerHeight * (1 - tick);
              return (
                <line
                  key={tick}
                  x1={padX}
                  x2={chartWidth - padX}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                  strokeWidth="1"
                />
              );
            })}

            {items.map((item, idx) => {
              const val = item[metric] || 0;
              const barWidth = Math.max(10, Math.min(28, barSlotWidth * 0.6));
              const cx = padX + idx * barSlotWidth + barSlotWidth / 2;
              const rawBarHeight = (val / maxValue) * innerHeight;
              const barHeight = val > 0 ? Math.max(4, rawBarHeight) : 2;
              const y = padTop + innerHeight - barHeight;
              const isSelected = hoveredIndex === idx;

              return (
                <g
                  key={item.key}
                  className="adm-bar-group"
                  tabIndex={0}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onFocus={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <rect
                    x={padX + idx * barSlotWidth}
                    y={padTop}
                    width={barSlotWidth}
                    height={innerHeight + padBottom}
                    fill={isSelected ? 'rgba(22, 79, 217, 0.06)' : 'transparent'}
                    rx="6"
                  />
                  <rect
                    x={cx - barWidth / 2}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    rx="5"
                    fill={val > 0 ? 'url(#hrsBarGrad)' : '#dce6f4'}
                    opacity={hoveredIndex === null || isSelected ? 1 : 0.7}
                  />
                  {idx % labelStride === 0 || idx === items.length - 1 ? (
                    <text
                      x={cx}
                      y={chartHeight - 10}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#475569"
                    >
                      {item.shortLabel}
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
