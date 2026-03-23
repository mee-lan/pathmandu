// ============================================================
//  BFS on weighted graph — implemented from scratch
//  Uninformed — ignores edge weights, explores blindly
// ============================================================

export function runBFS(graph, nodes, startId, endId) {
  const visited = new Set();
  const cameFrom = {};
  const queue = [startId];
  const visitedOrder = [];

  visited.add(startId);

  while (queue.length > 0) {
    const id = queue.shift(); // FIFO dequeue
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

    for (const { to } of (graph[id] || [])) {
      if (!visited.has(to)) {
        visited.add(to);
        cameFrom[to] = id;
        queue.push(to);
      }
    }
  }

  return { path: [], visited: visitedOrder, found: false };
}
