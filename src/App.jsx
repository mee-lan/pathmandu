import React, { useState, useCallback, useRef } from 'react';
import GraphCanvas from './components/GraphCanvas';
import StatsPanel from './components/StatsPanel';
import { NODES, EDGES, buildGraph } from './data/kathmanduGraph';
import { runAStar } from './algorithms/astar';
import { runBFS } from './algorithms/bfs';
import { sounds } from './sounds/soundEngine';
import './App.css';

const GRAPH = buildGraph();

// Compute path cost from edges
function pathCost(path) {
  let cost = 0;
  const edgeMap = {};
  EDGES.forEach(([a, b, w]) => {
    edgeMap[`${a}-${b}`] = w;
    edgeMap[`${b}-${a}`] = w;
  });
  for (let i = 0; i < path.length - 1; i++) {
    cost += edgeMap[`${path[i]}-${path[i+1]}`] || 0;
  }
  return cost;
}

export default function App() {
  const [mode, setMode] = useState('start'); // 'start' | 'end'
  const [startId, setStartId] = useState(0);   // Thamel
  const [endId, setEndId]     = useState(19);  // Boudhanath

  // Animation state
  const [visitedAstar, setVisitedAstar] = useState([]);
  const [visitedBfs,   setVisitedBfs]   = useState([]);
  const [pathAstar,    setPathAstar]     = useState([]);
  const [pathBfs,      setPathBfs]       = useState([]);
  const [phase, setPhase] = useState('idle'); // idle | running | done
  const [runStep, setRunStep] = useState('');
  const [speed, setSpeed] = useState(5);

  const [astarStats, setAstarStats] = useState(null);
  const [bfsStats,   setBfsStats]   = useState(null);

  const [algoMode, setAlgoMode] = useState('both'); // 'both' | 'astar' | 'bfs'
  const [showHelp, setShowHelp] = useState(false);

  const animRef = useRef(null);
  const mountedRef = useRef(true);

  const delay = (ms) => new Promise(res => { animRef.current = setTimeout(res, ms); });

  const handleNodeClick = useCallback((id) => {
    if (phase === 'running') return;
    sounds.select();
    if (mode === 'start') {
      if (id === endId) return;
      setStartId(id);
      setMode('end');
    } else {
      if (id === startId) return;
      setEndId(id);
      setMode('start');
    }
    // Reset results
    setVisitedAstar([]); setVisitedBfs([]);
    setPathAstar([]); setPathBfs([]);
    setAstarStats(null); setBfsStats(null);
    setPhase('idle');
  }, [mode, phase, startId, endId]);

  const animate = useCallback(async () => {
    if (phase === 'running') return;
    mountedRef.current = true;

    setVisitedAstar([]); setVisitedBfs([]);
    setPathAstar([]); setPathBfs([]);
    setAstarStats(null); setBfsStats(null);
    setPhase('running');

    const visitDelay = Math.max(30, 300 - speed * 25);
    const pathDelay  = Math.max(60, 400 - speed * 35);

    // ---- A* ----
    if (algoMode === 'both' || algoMode === 'astar') {
      setRunStep('astar');
      const t0 = performance.now();
      const result = runAStar(GRAPH, NODES, startId, endId);
      const elapsed = (performance.now() - t0).toFixed(2);

      // Animate exploration
      const vaAnim = [];
      for (let i = 0; i < result.visited.length; i++) {
        if (!mountedRef.current) return;
        vaAnim.push(result.visited[i]);
        setVisitedAstar([...vaAnim]);
        if (i % 2 === 0) sounds.visitAstar();
        await delay(visitDelay);
      }

      // Animate path
      if (result.found) {
        const paAnim = [];
        for (let i = 0; i < result.path.length; i++) {
          if (!mountedRef.current) return;
          paAnim.push(result.path[i]);
          setPathAstar([...paAnim]);
          sounds.pathStep(i);
          await delay(pathDelay);
        }
        sounds.cheese();
      } else {
        sounds.fail();
      }

      setAstarStats({
        visited: result.visited.length,
        pathLen: result.path.length,
        cost: pathCost(result.path),
        time: elapsed,
        found: result.found,
      });

      if (algoMode === 'both') await delay(800);
    }

    // ---- BFS ----
    if (algoMode === 'both' || algoMode === 'bfs') {
      setRunStep('bfs');
      // Reset BFS visuals but keep A* results visible
      const t0 = performance.now();
      const result = runBFS(GRAPH, NODES, startId, endId);
      const elapsed = (performance.now() - t0).toFixed(2);

      const vbAnim = [];
      for (let i = 0; i < result.visited.length; i++) {
        if (!mountedRef.current) return;
        vbAnim.push(result.visited[i]);
        setVisitedBfs([...vbAnim]);
        if (i % 2 === 0) sounds.visitBfs();
        await delay(visitDelay);
      }

      if (result.found) {
        const pbAnim = [];
        for (let i = 0; i < result.path.length; i++) {
          if (!mountedRef.current) return;
          pbAnim.push(result.path[i]);
          setPathBfs([...pbAnim]);
          sounds.pathStep(i);
          await delay(pathDelay);
        }
        sounds.cheese();
      } else {
        sounds.fail();
      }

      setBfsStats({
        visited: result.visited.length,
        pathLen: result.path.length,
        cost: pathCost(result.path),
        time: elapsed,
        found: result.found,
      });
    }

    setPhase('done');
    setRunStep('');
  }, [phase, startId, endId, speed, algoMode]);

  const handleReset = () => {
    mountedRef.current = false;
    clearTimeout(animRef.current);
    setVisitedAstar([]); setVisitedBfs([]);
    setPathAstar([]); setPathBfs([]);
    setAstarStats(null); setBfsStats(null);
    setPhase('idle'); setRunStep('');
  };

  const startNode = NODES.find(n => n.id === startId);
  const endNode   = NODES.find(n => n.id === endId);

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-left">
          <span className="logo">🐭</span>
          <div>
            <h1>Kathmandu Pathfinder</h1>
            <p className="subtitle">A* vs BFS on Real City Locations</p>
          </div>
        </div>
        <button className="help-btn" onClick={() => setShowHelp(v => !v)}>
          {showHelp ? '✕' : '?'} HELP
        </button>
      </header>

      {/* Help Panel */}
      {showHelp && (
        <div className="help-panel">
          <div className="help-grid">
            <HelpCard title="How to use" icon="🖱️">
              <p>1. Click <strong>"Set Start"</strong> then click any node — that's where 🐭 starts.</p>
              <p>2. Click <strong>"Set End"</strong> then click any node — that's where 🧀 is placed.</p>
              <p>3. Choose algorithm mode and press <strong>▶ Run</strong>.</p>
              <p>4. Watch how A* focuses toward the goal while BFS fans out blindly!</p>
            </HelpCard>
            <HelpCard title="A* Algorithm" icon="⭐">
              <p><code>f(n) = g(n) + h(n)</code></p>
              <p><strong>g(n)</strong> — actual cost from start to n</p>
              <p><strong>h(n)</strong> — Euclidean distance estimate to goal</p>
              <p>Uses a Min-Heap priority queue to always expand the most promising node first.</p>
            </HelpCard>
            <HelpCard title="BFS Algorithm" icon="🔵">
              <p>FIFO queue, no heuristic whatsoever.</p>
              <p>Explores all neighbors at each "hop" level before going deeper.</p>
              <p>Guaranteed shortest path in <em>unweighted</em> graphs, but visits far more nodes.</p>
            </HelpCard>
            <HelpCard title="Color Legend" icon="🎨">
              <div className="legend">
                <LegendRow color="#0088ff" label="A* explored nodes" />
                <LegendRow color="#003880" label="A* path" />
                <LegendRow color="#ff6600" label="BFS explored nodes" />
                <LegendRow color="#662200" label="BFS path" />
                <LegendRow color="#00cc44" label="Start node 🐭" />
                <LegendRow color="#ffd700" label="End node 🧀" />
              </div>
            </HelpCard>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="controls">
        {/* Node selection */}
        <div className="ctrl-group">
          <label>SELECT NODES</label>
          <div className="btn-row">
            <button
              className={`ctrl-btn ${mode === 'start' ? 'active-green' : ''}`}
              onClick={() => { setMode('start'); sounds.click(); }}
              disabled={phase === 'running'}
            >
              🐭 Set Start
            </button>
            <button
              className={`ctrl-btn ${mode === 'end' ? 'active-gold' : ''}`}
              onClick={() => { setMode('end'); sounds.click(); }}
              disabled={phase === 'running'}
            >
              🧀 Set End
            </button>
          </div>
          <div className="selection-info">
            <span className="sel-start">🐭 {startNode?.name}</span>
            <span className="sel-arrow">→</span>
            <span className="sel-end">🧀 {endNode?.name}</span>
          </div>
        </div>

        {/* Algorithm */}
        <div className="ctrl-group">
          <label>ALGORITHM</label>
          <div className="btn-row">
            {[['astar','A* Only'],['both','Both'],['bfs','BFS Only']].map(([v,l]) => (
              <button
                key={v}
                className={`ctrl-btn ${algoMode === v ? 'active-gold' : ''}`}
                onClick={() => { setAlgoMode(v); sounds.click(); }}
                disabled={phase === 'running'}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Speed */}
        <div className="ctrl-group">
          <label>SPEED {speed}/10</label>
          <input
            type="range" min="1" max="10" value={speed}
            onChange={e => setSpeed(Number(e.target.value))}
            className="slider"
            disabled={phase === 'running'}
          />
        </div>

        {/* Run / Reset */}
        <div className="ctrl-group run-group">
          <button
            className={`run-btn ${phase === 'running' ? 'running' : ''}`}
            onClick={animate}
            disabled={phase === 'running' || startId === endId}
          >
            {phase === 'running'
              ? `⟳ ${runStep === 'astar' ? 'A* Running...' : 'BFS Running...'}`
              : '▶ Run'}
          </button>
          {phase !== 'idle' && (
            <button className="reset-btn" onClick={handleReset}>
              ↺ Reset
            </button>
          )}
        </div>
      </div>

      {/* Status bar */}
      {phase === 'running' && (
        <div className="status-bar">
          <span className={`status-dot ${runStep === 'astar' ? 'dot-a' : 'dot-b'}`} />
          {runStep === 'astar' ? 'A* is exploring Kathmandu...' : 'BFS is exploring Kathmandu...'}
          <span className="status-info">
            Visited: A* {visitedAstar.length} nodes &nbsp;|&nbsp; BFS {visitedBfs.length} nodes
          </span>
        </div>
      )}

      {/* Canvas */}
      <div className="canvas-wrap">
        <GraphCanvas
          startId={startId}
          endId={endId}
          onNodeClick={handleNodeClick}
          visitedAstar={visitedAstar}
          visitedBfs={visitedBfs}
          pathAstar={pathAstar}
          pathBfs={pathBfs}
          phase={phase}
        />
        {/* Click hint */}
        {phase === 'idle' && !astarStats && !bfsStats && (
          <div className="canvas-hint">
            👆 Click any node to set {mode === 'start' ? '🐭 start' : '🧀 destination'}
          </div>
        )}
      </div>

      {/* Stats */}
      <StatsPanel astar={astarStats} bfs={bfsStats} />

      <footer className="footer">
        <p>50 real Kathmandu locations · 80+ road connections · A* uses Euclidean heuristic · BFS is blind</p>
        <p>All algorithms hand-implemented — no pathfinding libraries used</p>
      </footer>
    </div>
  );
}

function HelpCard({ title, icon, children }) {
  return (
    <div className="help-card">
      <h4>{icon} {title}</h4>
      {children}
    </div>
  );
}

function LegendRow({ color, label }) {
  return (
    <div className="legend-row">
      <span className="legend-dot" style={{ background: color }} />
      <span>{label}</span>
    </div>
  );
}
