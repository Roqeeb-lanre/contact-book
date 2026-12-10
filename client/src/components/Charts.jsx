import { useState } from 'react';

// Simple, accessible charts drawn with HTML (no chart library).
// Single colour per chart: the bars show amounts, not categories.

const niceMax = (max) => {
  if (max <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(max));
  const n = Math.ceil(max / step);
  return (n <= 2 ? 2 : n <= 5 ? 5 : 10) * step;
};

// Vertical bars over time or months, with a hover / focus tooltip
export function BarChart({ data, unit = ['item', 'items'], label }) {
  const [active, setActive] = useState(null);
  const max = niceMax(Math.max(...data.map((d) => d.count), 0));
  const ticks = [max, max / 2, 0];
  const total = data.reduce((s, d) => s + d.count, 0);
  const word = (n) => (n === 1 ? unit[0] : unit[1]);

  return (
    <figure className="chart" aria-label={label}>
      <div className="chart-plot">
        <div className="chart-axis" aria-hidden="true">
          {ticks.map((t) => <span key={t}>{Number.isInteger(t) ? t : t.toFixed(1)}</span>)}
        </div>
        <div className="chart-area">
          {ticks.map((t) => <span key={t} className="chart-grid" style={{ bottom: `${(t / max) * 100}%` }} aria-hidden="true" />)}
          <div className="chart-bars">
            {data.map((d, i) => (
              <div
                key={d.key || d.label}
                className={`chart-col ${active === i ? 'on' : ''}`}
                tabIndex={0}
                role="img"
                aria-label={`${d.full || d.label}: ${d.count} ${word(d.count)}`}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              >
                <span className="chart-bar" style={{ height: d.count ? `max(3px, ${(d.count / max) * 100}%)` : 0 }} />
                {active === i && (
                  <span className={`chart-tip ${i > data.length * 0.66 ? 'tip-left' : ''}`} role="presentation">
                    <span className="tip-main"><strong>{d.count}</strong> {word(d.count)}</span>
                    <span>{d.full || d.label}</span>
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="chart-labels" aria-hidden="true">
        {data.map((d, i) => <span key={d.key || d.label} className={i % 2 ? 'odd' : ''}>{d.label}</span>)}
      </div>
      {total === 0 && <p className="chart-empty">No data yet</p>}
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>{data.map((d) => <tr key={d.key || d.label}><th scope="row">{d.full || d.label}</th><td>{d.count}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}

// Horizontal bars for ranked lists (groups, cities, networks)
export function BarList({ data, total, empty = 'No data yet', unit = ['contact', 'contacts'], onPick }) {
  if (!data.length) return <p className="cell-muted small">{empty}</p>;
  const max = Math.max(...data.map((d) => d.count));
  return (
    <ul className="barlist">
      {data.map((d) => {
        const pct = total ? Math.round((d.count / total) * 100) : null;
        const inner = (
          <>
            <span className="barlist-label">{d.name}</span>
            <span className="barlist-track" aria-hidden="true"><span className="barlist-fill" style={{ width: `${(d.count / max) * 100}%` }} /></span>
            <span className="barlist-value">{d.count}{pct !== null && <span className="cell-muted"> · {pct}%</span>}</span>
          </>
        );
        return (
          <li key={d.name} title={`${d.name}: ${d.count} ${d.count === 1 ? unit[0] : unit[1]}`}>
            {onPick ? <button type="button" className="barlist-row" onClick={() => onPick(d)}>{inner}</button> : <div className="barlist-row">{inner}</div>}
          </li>
        );
      })}
    </ul>
  );
}
