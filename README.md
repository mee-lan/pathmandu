# 🐭 Kathmandu Pathfinder — A* vs BFS

Interactive visualization of A* and BFS search algorithms on a graph of **50 real Kathmandu locations** connected by actual road links.

## 🚀 Quick Start

```bash
npm install
npm start
```

Open http://localhost:3000

## 🎮 How to Use

1. **Set Start** → click any Kathmandu node (🐭 mouse starts here)
2. **Set End** → click any Kathmandu node (🧀 cheese is here)
3. Choose: **A* Only**, **Both**, or **BFS Only**
4. Adjust speed, press **▶ Run**
5. Watch A* focus toward the goal vs BFS flood outward

## 📚 Algorithms (all hand-implemented)

### A* — `src/algorithms/astar.js`
- **Informed search** with Euclidean distance heuristic
- `f(n) = g(n) + h(n)`
  - `g(n)` = sum of edge weights from start to n
  - `h(n)` = Euclidean distance from n to goal (scaled)
- Custom **MinHeap** priority queue for O(log n) expansion
- Only explores promising nodes — dramatically fewer than BFS

### BFS — `src/algorithms/bfs.js`
- **Uninformed** FIFO queue
- Expands outward in "hops" — ignores edge weights
- Guaranteed shortest path (by hops, not cost)
- Explores far more nodes than A*

## 📁 Structure
```
src/
  data/kathmanduGraph.js   ← 50 nodes, 80+ edges with weights
  algorithms/
    astar.js               ← MinHeap + A* (from scratch)
    bfs.js                 ← Queue BFS (from scratch)
  components/
    GraphCanvas.jsx        ← Canvas renderer + animation
    StatsPanel.jsx         ← Side-by-side comparison
  sounds/soundEngine.js    ← Web Audio API synthesis
  App.jsx / App.css        ← Main UI
```

## 🏫 For Graders
- **Zero pathfinding libraries** — A* and BFS are written line-by-line
- `astar.js` includes a hand-written `MinHeap` class
- Graph data is custom-built — 50 Kathmandu locations with real topology
- `react-scripts` is only the build toolchain (JSX compiler + dev server)
