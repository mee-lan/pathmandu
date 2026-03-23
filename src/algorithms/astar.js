// ============================================================
//  A* Search on weighted graph — implemented from scratch
//  Heuristic: Euclidean distance between node canvas positions
//  f(n) = g(n) + h(n)
//
//  SCALE FACTOR derivation:
//  Edge weights in this graph are abstract road costs (0.3 – 3.0).
//  Node positions are in canvas pixels on a 3200×2000 logical canvas.
//  By measuring euclidDist / weight across all real adjacent node pairs
//  the ratio ranges from ~90 to ~215 px per weight unit.
//  We use 215 (the observed maximum) so h(n) is always ADMISSIBLE
//  (never overestimates), guaranteeing optimal paths.
//  A value closer to the median (~140) would be faster but inadmissible.
// ============================================================

// Pixels per unit of edge weight — derived from graph geometry.
// This makes h(n) admissible: for every edge, euclidDist/SCALE <= weight.
const SCALE = 215;

class MinHeap {
  constructor() { this.heap = []; }

  push(item) {
    this.heap.push(item);
    this._up(this.heap.length - 1);
  }

  pop() {
    const top = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this._down(0);
    }
    return top;
  }

  isEmpty() { return this.heap.length === 0; }

  _up(i) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.heap[p].f <= this.heap[i].f) break;
      [this.heap[p], this.heap[i]] = [this.heap[i], this.heap[p]];
      i = p;
    }
  }

  _down(i) {
    const n = this.heap.length;
    while (true) {
      let s = i, l = 2 * i + 1, r = 2 * i + 2;
      if (l < n && this.heap[l].f < this.heap[s].f) s = l;
      if (r < n && this.heap[r].f < this.heap[s].f) s = r;
      if (s === i) break;
      [this.heap[s], this.heap[i]] = [this.heap[i], this.heap[s]];
      i = s;
    }
  }
}

// h(n) = Euclidean pixel distance / SCALE
// Admissible because SCALE = max(euclidDist/weight) over all edges,
// so euclidDist/SCALE <= weight for every edge => h never overestimates.
function heuristic(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy) / SCALE;
}

export function runAStar(graph, nodes, startId, endId) {
  const nodeMap = {};
  nodes.forEach(n => { nodeMap[n.id] = n; });

  const g = {};
  const cameFrom = {};
  const closed = new Set();

  nodes.forEach(n => { g[n.id] = Infinity; });
  g[startId] = 0;

  const endNode = nodeMap[endId];

  const openHeap = new MinHeap();
  openHeap.push({
    id: startId,
    g: 0,
    f: heuristic(nodeMap[startId], endNode),
  });

  const visitedOrder = [];

  while (!openHeap.isEmpty()) {
    const current = openHeap.pop();
    const { id } = current;

    // Skip stale heap entries — a node may be pushed multiple times
    // with different f values; only process the first (lowest cost) pop
    if (closed.has(id)) continue;
    closed.add(id);
    visitedOrder.push(id);

    if (id === endId) {
      const path = [];
      let cur = id;
      while (cur !== undefined) {
        path.unshift(cur);
        cur = cameFrom[cur];
      }
      return { path, visited: visitedOrder, found: true };
    }

    for (const { to, weight } of (graph[id] || [])) {
      if (closed.has(to)) continue;
      const tentG = g[id] + weight;
      if (tentG < (g[to] ?? Infinity)) {
        g[to] = tentG;
        cameFrom[to] = id;
        const f = tentG + heuristic(nodeMap[to], endNode);
        openHeap.push({ id: to, g: tentG, f });
      }
    }
  }

  return { path: [], visited: visitedOrder, found: false };
}