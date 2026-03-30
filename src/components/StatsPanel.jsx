import React from 'react';
import './StatsPanel.css';

export default function StatsPanel({ astar, bfs }) {
  if (!astar && !bfs) return null;

  const both = astar && bfs;
  const maxVisited = Math.max(astar?.visited ?? 0, bfs?.visited ?? 0) || 1;

  return (
    <div className="stats-panel">
      <h3 className="stats-title">⚡ Algorithm Comparison</h3>

      <div className="stats-cards">
        {astar && (
          <div className={`stat-card astar-card ${both && astar.visited < bfs.visited ? 'winner' : ''}`}>
            <div className="sc-header">
              <span className="sc-badge sc-badge-a">A*</span>
              <span className="sc-name">A* Search</span>
              {both && astar.visited < bfs.visited && <span className="sc-trophy">🏆</span>}
            </div>
            <div className="sc-formula">f(n) = g(n) + h(n)</div>
            <div className="sc-metrics">
              <Metric label="Heuristic" value="Euclidean dist." />
              <Metric label="Nodes explored" value={astar.visited} big />
              <Metric label="Path length" value={astar.found ? `${astar.pathLen} hops` : '—'} />
              <Metric label="Path cost" value={astar.found ? astar.cost.toFixed(2) : '—'} />
              {/* <Metric label="Compute time" value={`${astar.time}ms`} /> */}
            </div>
            {both && (
              <div className="sc-bar-wrap">
                <div className="sc-bar" style={{ width: `${(astar.visited / maxVisited) * 100}%`, background: '#0088ff' }} />
              </div>
            )}
            <p className="sc-note">Guided by heuristic — only expands promising nodes</p>
          </div>
        )}

        {bfs && (
          <div className={`stat-card bfs-card ${both && bfs.visited <= astar.visited ? 'winner' : ''}`}>
            <div className="sc-header">
              <span className="sc-badge sc-badge-b">BFS</span>
              <span className="sc-name">Breadth-First</span>
              {both && bfs.visited <= astar.visited && <span className="sc-trophy">🏆</span>}
            </div>
            <div className="sc-formula">Queue (FIFO) — no heuristic</div>
            <div className="sc-metrics">
              <Metric label="Heuristic" value="None (blind)" />
              <Metric label="Nodes explored" value={bfs.visited} big />
              <Metric label="Path length" value={bfs.found ? `${bfs.pathLen} hops` : '—'} />
              <Metric label="Path cost" value={bfs.found ? bfs.cost.toFixed(2) : '—'} />
              {/* <Metric label="Compute time" value={`${bfs.time}ms`} /> */}
            </div>
            {both && (
              <div className="sc-bar-wrap">
                <div className="sc-bar" style={{ width: `${(bfs.visited / maxVisited) * 100}%`, background: '#ff6600' }} />
              </div>
            )}
            <p className="sc-note">Explores everything equally — no sense of direction</p>
          </div>
        )}
      </div>

      {both && astar.found && bfs.found && (
        <div className="savings-box">
          {astar.visited < bfs.visited ? (
            <>
              🎯 A* explored <strong>{bfs.visited - astar.visited} fewer nodes</strong> ({Math.round((1 - astar.visited/bfs.visited)*100)}% reduction) thanks to the Euclidean heuristic!
            </>
          ) : (
            <>
              Both explored similar node counts on this graph. Try nodes further apart to see A*'s advantage!
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, big }) {
  return (
    <div className={`metric ${big ? 'metric-big' : ''}`}>
      <span className="metric-label">{label}</span>
      <span className="metric-value">{value}</span>
    </div>
  );
}
