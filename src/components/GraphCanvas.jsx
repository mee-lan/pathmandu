import React, { useRef, useEffect, useCallback, useState } from 'react';
import { NODES, EDGES, CANVAS_W, CANVAS_H } from '../data/kathmanduGraph';

const NODE_R  = 26;
const FONT_PX = 15;

const C = {
  bg:           '#07070f',
  grid:         'rgba(255,255,255,0.022)',
  edge:         '#1c2245',
  edgePathA:    '#0088ff',
  edgePathB:    '#ff6600',
  edgePathBoth: '#cc44ff',
  nodeFill:     '#111128',
  nodeBorder:   '#252550',
  visitedAFill: '#071c38',
  visitedBFill: '#280c00',
  visitedABord: '#1a5090',
  visitedBBord: '#904020',
  pathAFill:    '#00264d',
  pathBFill:    '#331400',
  pathABord:    '#0088ff',
  pathBBord:    '#ff6600',
  startFill:    '#002210',
  startBord:    '#00dd55',
  endFill:      '#221a00',
  endBord:      '#ffd700',
  textNode:     'rgba(170,170,210,0.9)',
  textHover:    '#ffffff',
  textStart:    '#00ff77',
  textEnd:      '#ffd700',
  textPath:     '#ffffff',
  glowA:        'rgba(0,136,255,0.55)',
  glowB:        'rgba(255,102,0,0.55)',
  glowStart:    'rgba(0,221,85,0.65)',
  glowEnd:      'rgba(255,215,0,0.65)',
};

export default function GraphCanvas({
  startId, endId, onNodeClick,
  visitedAstar, visitedBfs,
  pathAstar, pathBfs,
}) {
  const canvasRef = useRef(null);
  const wrapRef   = useRef(null);
  const rafRef    = useRef(null);
  const drawRef   = useRef(null);

  const [dpr] = useState(() => Math.min(window.devicePixelRatio || 1, 3));
  const [size, setSize] = useState({ w: 1200, h: 700 });
  const [vp,   setVp]   = useState({ x: 0, y: 0, scale: 1 });
  const [hov,  setHov]  = useState(null);

  const vpRef  = useRef(vp);
  const hovRef = useRef(hov);
  useEffect(() => { vpRef.current  = vp;  }, [vp]);
  useEffect(() => { hovRef.current = hov; }, [hov]);

  const panRef   = useRef(null);
  const touchRef = useRef(null);

  // ── Resize & initial fit ────────────────────────────────────
  useEffect(() => {
    function measure() {
      if (!wrapRef.current) return;
      const w = wrapRef.current.clientWidth;
      const h = Math.max(600, Math.round(window.innerHeight * 0.72));
      setSize({ w, h });
      const s = Math.min(w / CANVAS_W, h / CANVAS_H) * 0.97;
      setVp({ x: (w - CANVAS_W * s) / 2, y: (h - CANVAS_H * s) / 2, scale: s });
    }
    measure();
    const ro = new ResizeObserver(measure);
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  // ── Coordinate helpers ──────────────────────────────────────
  const nodeAt = useCallback((cx, cy) => {
    const { x, y, scale } = vpRef.current;
    const lx = (cx - x) / scale;
    const ly = (cy - y) / scale;
    const hit = NODE_R / scale * 1.4;
    for (const n of NODES) {
      if ((lx - n.x) ** 2 + (ly - n.y) ** 2 < hit * hit) return n.id;
    }
    return null;
  }, []);

  // ── Draw ────────────────────────────────────────────────────
  const draw = useCallback((t) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { w, h } = size;
    const d = dpr;

    // Reset to identity × DPR
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle grid in screen space
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= w; gx += 60) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (let gy = 0; gy <= h; gy += 60) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Apply viewport transform
    const { x: vx, y: vy, scale } = vpRef.current;
    ctx.setTransform(d * scale, 0, 0, d * scale, d * vx, d * vy);

    const pulse = 0.5 + 0.5 * Math.sin(t / 500);

    // Scale-aware helpers — effects shrink proportionally when zoomed out
    // so they never look disproportionately huge / blurry at low zoom
    const sb  = (v) => Math.max(0, v * Math.min(scale, 1));        // shadowBlur
    const slw = (v) => Math.max(0.5, v * (0.4 + Math.min(scale, 1) * 0.6)); // lineWidth

    const vaSet = new Set(visitedAstar || []);
    const vbSet = new Set(visitedBfs   || []);
    const paSet = new Set(pathAstar    || []);
    const pbSet = new Set(pathBfs      || []);

    const paEdges = new Set();
    (pathAstar || []).forEach((id, i) => {
      if (i > 0) {
        const a = Math.min(id, pathAstar[i - 1]), b = Math.max(id, pathAstar[i - 1]);
        paEdges.add(`${a}-${b}`);
      }
    });
    const pbEdges = new Set();
    (pathBfs || []).forEach((id, i) => {
      if (i > 0) {
        const a = Math.min(id, pathBfs[i - 1]), b = Math.max(id, pathBfs[i - 1]);
        pbEdges.add(`${a}-${b}`);
      }
    });

    const nodeMap = Object.fromEntries(NODES.map(n => [n.id, n]));

    // ── Draw edges ──────────────────────────────────────────
    for (const [a, b, w] of EDGES) {
      const na = nodeMap[a], nb = nodeMap[b];
      if (!na || !nb) continue;
      const key  = `${Math.min(a, b)}-${Math.max(a, b)}`;
      const isPA = paEdges.has(key), isPB = pbEdges.has(key);
      const isVA = vaSet.has(a) && vaSet.has(b);
      const isVB = vbSet.has(a) && vbSet.has(b);

      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(na.x, na.y);
      ctx.lineTo(nb.x, nb.y);

      if (isPA && isPB) {
        ctx.strokeStyle = C.edgePathBoth;
        ctx.lineWidth   = slw(5.5);
        ctx.shadowColor = 'rgba(200,80,255,0.6)';
        ctx.shadowBlur  = sb(14);
      } else if (isPA) {
        ctx.strokeStyle = C.edgePathA;
        ctx.lineWidth   = slw(5);
        ctx.shadowColor = C.glowA;
        ctx.shadowBlur  = sb(14);
      } else if (isPB) {
        ctx.strokeStyle = C.edgePathB;
        ctx.lineWidth   = slw(5);
        ctx.shadowColor = C.glowB;
        ctx.shadowBlur  = sb(14);
      } else if (isVA && isVB) {
        ctx.strokeStyle = 'rgba(80,80,200,0.55)';
        ctx.lineWidth   = slw(3);
        ctx.shadowColor = 'rgba(80,80,255,0.3)';
        ctx.shadowBlur  = sb(6);
      } else if (isVA) {
        ctx.strokeStyle = 'rgba(0,140,255,0.5)';
        ctx.lineWidth   = slw(3);
        ctx.shadowColor = C.glowA;
        ctx.shadowBlur  = sb(6);
      } else if (isVB) {
        ctx.strokeStyle = 'rgba(255,100,0,0.45)';
        ctx.lineWidth   = slw(3);
        ctx.shadowColor = C.glowB;
        ctx.shadowBlur  = sb(6);
      } else {
        ctx.strokeStyle = C.edge;
        ctx.lineWidth   = slw(1.5);
        ctx.shadowBlur  = 0;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Edge weight label — only draw when large enough to read
      if (!isPA && !isPB && FONT_PX * 0.85 * scale * d >= 7) {
        const mx = (na.x + nb.x) / 2;
        const my = (na.y + nb.y) / 2;
        ctx.font         = '11px system-ui,sans-serif';
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle    = 'rgba(70,70,120,0.75)';
        ctx.fillText(w.toFixed(1), mx, my);
      }
    }

    // ── Draw nodes ──────────────────────────────────────────
    for (const n of NODES) {
      const { x, y, id, emoji, name } = n;
      const isStart = id === startId, isEnd = id === endId;
      const isHov   = id === hovRef.current;
      const inPA = paSet.has(id), inPB = pbSet.has(id);
      const inVA = vaSet.has(id), inVB = vbSet.has(id);

      // Glow — all values scaled so zoom-out doesn't produce giant blur halos
      ctx.shadowBlur = 0;
      if (isStart)           { ctx.shadowColor = C.glowStart;             ctx.shadowBlur = sb(18 + pulse * 10); }
      else if (isEnd)        { ctx.shadowColor = C.glowEnd;               ctx.shadowBlur = sb(18 + pulse * 10); }
      else if (inPA && inPB) { ctx.shadowColor = 'rgba(180,60,255,0.6)';  ctx.shadowBlur = sb(16); }
      else if (inPA)         { ctx.shadowColor = C.glowA;                 ctx.shadowBlur = sb(16); }
      else if (inPB)         { ctx.shadowColor = C.glowB;                 ctx.shadowBlur = sb(16); }
      else if (inVA && !inPA){ ctx.shadowColor = 'rgba(0,100,255,0.35)';  ctx.shadowBlur = sb(10); }
      else if (inVB && !inPB){ ctx.shadowColor = 'rgba(255,80,0,0.30)';   ctx.shadowBlur = sb(10); }
      else if (isHov)        { ctx.shadowColor = 'rgba(140,140,255,0.4)'; ctx.shadowBlur = sb(10); }

      // Fill + border
      let fill = C.nodeFill, border = C.nodeBorder, lw = 1.5;
      if (isStart)           { fill = C.startFill;    border = C.startBord;    lw = 3;   }
      else if (isEnd)        { fill = C.endFill;      border = C.endBord;      lw = 3;   }
      else if (inPA && inPB) { fill = '#1a0030';      border = C.edgePathBoth; lw = 2.5; }
      else if (inPA)         { fill = C.pathAFill;    border = C.pathABord;    lw = 2.5; }
      else if (inPB)         { fill = C.pathBFill;    border = C.pathBBord;    lw = 2.5; }
      else if (inVA && inVB) { fill = '#0e0e28';      border = '#4040a0';      lw = 2;   }
      else if (inVA)         { fill = C.visitedAFill; border = C.visitedABord; lw = 2;   }
      else if (inVB)         { fill = C.visitedBFill; border = C.visitedBBord; lw = 2;   }
      else if (isHov)        { fill = '#1e1e3a';      border = '#6666cc';      lw = 2;   }

      ctx.beginPath();
      ctx.arc(x, y, NODE_R, 0, Math.PI * 2);
      ctx.fillStyle   = fill;
      ctx.fill();
      ctx.lineWidth   = lw;
      ctx.strokeStyle = border;
      ctx.stroke();
      ctx.shadowBlur  = 0;

      // Emoji inside node
      ctx.font         = `${NODE_R * 1.05}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(emoji, x, y + 1);

      // Name label — skip when it would be smaller than 7 physical pixels tall
      if (FONT_PX * scale * d >= 7) {
        let textCol = C.textNode;
        if (isStart)          textCol = C.textStart;
        else if (isEnd)       textCol = C.textEnd;
        else if (inPA || inPB) textCol = C.textPath;
        else if (isHov)       textCol = C.textHover;

        ctx.font         = `600 ${FONT_PX}px system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif`;
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'top';
        ctx.shadowColor  = 'rgba(0,0,0,0.95)';
        ctx.shadowBlur   = sb(5);
        ctx.fillStyle    = textCol;
        ctx.fillText(name, x, y + NODE_R + 6);
        ctx.shadowBlur   = 0;
      }

      // Mouse / cheese badge above node
      if (isStart || isEnd) {
        ctx.font         = `${NODE_R}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        ctx.textBaseline = 'bottom';
        ctx.fillText(isStart ? '🐭' : '🧀', x, y - NODE_R - 2);
      }
    }

    rafRef.current = requestAnimationFrame(ts => drawRef.current?.(ts));
  }, [size, dpr, visitedAstar, visitedBfs, pathAstar, pathBfs, startId, endId]);

  useEffect(() => { drawRef.current = draw; }, [draw]);
  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(ts => drawRef.current?.(ts));
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw]);

  // ── Mouse handlers ──────────────────────────────────────────
  const getXY = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  const onMove = useCallback((e) => {
    if (panRef.current) {
      const { sx, sy, vx, vy } = panRef.current;
      setVp(p => ({ ...p, x: vx + (e.clientX - sx), y: vy + (e.clientY - sy) }));
      return;
    }
    const [cx, cy] = getXY(e);
    const id = nodeAt(cx, cy);
    setHov(id);
    canvasRef.current.style.cursor = id !== null ? 'pointer' : 'grab';
  }, [nodeAt]);

  const onDown = useCallback((e) => {
    const [cx, cy] = getXY(e);
    if (nodeAt(cx, cy) !== null) return;
    panRef.current = { sx: e.clientX, sy: e.clientY, vx: vpRef.current.x, vy: vpRef.current.y };
    canvasRef.current.style.cursor = 'grabbing';
  }, [nodeAt]);

  const onUp    = useCallback(() => { panRef.current = null; canvasRef.current.style.cursor = 'grab'; }, []);
  const onLeave = useCallback(() => { setHov(null); panRef.current = null; }, []);

  const onClick = useCallback((e) => {
    if (panRef.current) return;
    const [cx, cy] = getXY(e);
    const id = nodeAt(cx, cy);
    if (id !== null) onNodeClick(id);
  }, [nodeAt, onNodeClick]);

  const onWheel = useCallback((e) => {
    e.preventDefault();
    const r   = canvasRef.current.getBoundingClientRect();
    const mx  = e.clientX - r.left;
    const my  = e.clientY - r.top;
    const fac = e.deltaY < 0 ? 1.13 : 1 / 1.13;
    setVp(p => {
      const ns = Math.min(Math.max(p.scale * fac, 0.15), 5);
      return { x: mx - (mx - p.x) * ns / p.scale, y: my - (my - p.y) * ns / p.scale, scale: ns };
    });
  }, []);

  // Touch
  const onTouchStart = useCallback((e) => {
    if (e.touches.length === 1) {
      touchRef.current = { type: 'pan', sx: e.touches[0].clientX, sy: e.touches[0].clientY, vx: vpRef.current.x, vy: vpRef.current.y };
    } else if (e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      touchRef.current = { type: 'pinch', d0: d, s0: vpRef.current.scale };
    }
  }, []);
  const onTouchMove = useCallback((e) => {
    e.preventDefault();
    if (!touchRef.current) return;
    if (touchRef.current.type === 'pan' && e.touches.length === 1) {
      const { sx, sy, vx, vy } = touchRef.current;
      setVp(p => ({ ...p, x: vx + e.touches[0].clientX - sx, y: vy + e.touches[0].clientY - sy }));
    } else if (touchRef.current.type === 'pinch' && e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      const ns = Math.min(Math.max(touchRef.current.s0 * d / touchRef.current.d0, 0.15), 5);
      setVp(p => ({ ...p, scale: ns }));
    }
  }, []);
  const onTouchEnd = useCallback(() => { touchRef.current = null; }, []);

  // Zoom buttons
  const zoomBy = (fac) => {
    const { w, h } = size;
    setVp(p => {
      const ns = Math.min(Math.max(p.scale * fac, 0.15), 5);
      return { x: w / 2 - (w / 2 - p.x) * ns / p.scale, y: h / 2 - (h / 2 - p.y) * ns / p.scale, scale: ns };
    });
  };
  const fitAll = () => {
    const { w, h } = size;
    const s = Math.min(w / CANVAS_W, h / CANVAS_H) * 0.97;
    setVp({ x: (w - CANVAS_W * s) / 2, y: (h - CANVAS_H * s) / 2, scale: s });
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative', width: '100%', userSelect: 'none' }}>
      <canvas
        ref={canvasRef}
        width={size.w * dpr}
        height={size.h * dpr}
        style={{
          display: 'block',
          width: size.w,
          height: size.h,
          borderRadius: 12,
          border: '1.5px solid #1e2240',
          cursor: 'grab',
        }}
        onMouseMove={onMove}
        onMouseDown={onDown}
        onMouseUp={onUp}
        onClick={onClick}
        onMouseLeave={onLeave}
        onWheel={onWheel}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      />

      {/* Zoom buttons */}
      <div style={{ position: 'absolute', bottom: 14, right: 14, display: 'flex', flexDirection: 'column', gap: 5 }}>
        {[['+', () => zoomBy(1.25)], ['⊡', fitAll], ['−', () => zoomBy(1 / 1.25)]].map(([lbl, fn]) => (
          <button key={lbl} onClick={fn} style={{
            width: 36, height: 36,
            background: 'rgba(12,12,24,0.92)',
            border: '1.5px solid #2a2a50',
            borderRadius: 6, color: '#aaaacc',
            fontSize: 18, fontFamily: 'monospace',
            cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#f0c040'; e.currentTarget.style.color = '#f0c040'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#2a2a50'; e.currentTarget.style.color = '#aaaacc'; }}
          >{lbl}</button>
        ))}
      </div>

      {/* Scale badge */}
      <div style={{
        position: 'absolute', bottom: 14, left: 14,
        background: 'rgba(12,12,24,0.85)', border: '1px solid #1e2240',
        borderRadius: 6, padding: '6px 12px',
        fontFamily: '"Inter","Segoe UI",Arial,sans-serif', fontSize: 11, fontWeight: 600, color: '#666688',
        pointerEvents: 'none',
      }}>
        {Math.round(vp.scale * 100)}% &nbsp;·&nbsp; scroll to zoom &nbsp;·&nbsp; drag to pan
      </div>
    </div>
  );
}