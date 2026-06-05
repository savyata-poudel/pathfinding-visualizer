import { useEffect, useRef, useState } from "react";
import "./App.css";

const ROWS = 15;
const COLS = 25;

const START_INIT = { r: 7, c: 5 };
const END_INIT = { r: 7, c: 20 };

export default function App() {
  const canvasRef = useRef(null);

  const [grid, setGrid] = useState(
    Array.from({ length: ROWS }, () =>
      Array.from({ length: COLS }, () => 0)
    )
  );

  const [start, setStart] = useState(START_INIT);
  const [end, setEnd] = useState(END_INIT);

  const [mode, setMode] = useState("wall");
  const [algo, setAlgo] = useState("astar");
  const [speed, setSpeed] = useState(20);

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------------- DRAW ----------------
  const draw = (visited = new Set(), path = new Set()) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const w = canvas.width / COLS;
    const h = canvas.height / ROWS;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        let color = "white";

        if (grid[r][c] === 1) color = "black";
        if (visited.has(`${r},${c}`)) color = "lightblue";
        if (path.has(`${r},${c}`)) color = "yellow";
        if (r === start.r && c === start.c) color = "green";
        if (r === end.r && c === end.c) color = "red";

        ctx.fillStyle = color;
        ctx.fillRect(c * w, r * h, w, h);
        ctx.strokeRect(c * w, r * h, w, h);
      }
    }
  };

  useEffect(() => {
    draw();
  }, [grid, start, end]);

  // ---------------- CLICK ----------------
  const handleClick = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    const c = Math.floor(((e.clientX - rect.left) / canvas.width) * COLS);
    const r = Math.floor(((e.clientY - rect.top) / canvas.height) * ROWS);

    if (mode === "wall") {
      const newGrid = grid.map((row) => [...row]);
      newGrid[r][c] = newGrid[r][c] === 1 ? 0 : 1;
      setGrid(newGrid);
    }

    if (mode === "start") setStart({ r, c });
    if (mode === "end") setEnd({ r, c });
  };

  // ---------------- NEIGHBORS ----------------
  const neighbors = (node) => {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    const res = [];

    for (let [dr, dc] of dirs) {
      const nr = node.r + dr;
      const nc = node.c + dc;

      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
        if (grid[nr][nc] === 0) res.push({ r: nr, c: nc });
      }
    }

    return res;
  };

  // ---------------- HEURISTIC (A*) ----------------
  const h = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c);

  // ---------------- BFS ----------------
  const bfs = async () => {
    const q = [start];
    const visited = new Set([`${start.r},${start.c}`]);
    const parent = {};

    while (q.length) {
      const cur = q.shift();

      if (cur.r === end.r && cur.c === end.c) break;

      for (let n of neighbors(cur)) {
        const key = `${n.r},${n.c}`;

        if (!visited.has(key)) {
          visited.add(key);
          parent[key] = cur;
          q.push(n);
        }
      }

      draw(visited);
      await sleep(speed);
    }

    return { visited, parent };
  };

  // ---------------- DIJKSTRA ----------------
  const dijkstra = async () => {
    const pq = [{ node: start, dist: 0 }];
    const dist = { [`${start.r},${start.c}`]: 0 };
    const parent = {};
    const visited = new Set();

    while (pq.length) {
      pq.sort((a, b) => a.dist - b.dist);
      const { node } = pq.shift();

      const key = `${node.r},${node.c}`;
      if (visited.has(key)) continue;

      visited.add(key);

      if (node.r === end.r && node.c === end.c) break;

      for (let n of neighbors(node)) {
        const nKey = `${n.r},${n.c}`;
        const newDist = dist[key] + 1;

        if (dist[nKey] === undefined || newDist < dist[nKey]) {
          dist[nKey] = newDist;
          parent[nKey] = node;
          pq.push({ node: n, dist: newDist });
        }
      }

      draw(visited);
      await sleep(speed);
    }

    return { visited, parent };
  };

  // ---------------- A* ----------------
  const astar = async () => {
    const open = [{ node: start, f: 0 }];
    const g = { [`${start.r},${start.c}`]: 0 };
    const parent = {};
    const visited = new Set();

    while (open.length) {
      open.sort((a, b) => a.f - b.f);
      const { node } = open.shift();

      const key = `${node.r},${node.c}`;
      if (visited.has(key)) continue;

      visited.add(key);

      if (node.r === end.r && node.c === end.c) break;

      for (let n of neighbors(node)) {
        const nKey = `${n.r},${n.c}`;
        const newG = g[key] + 1;

        if (g[nKey] === undefined || newG < g[nKey]) {
          g[nKey] = newG;
          parent[nKey] = node;

          open.push({
            node: n,
            f: newG + h(n, end),
          });
        }
      }

      draw(visited);
      await sleep(speed);
    }

    return { visited, parent };
  };

  // ---------------- RUN ----------------
  const run = async () => {
    let res;

    if (algo === "astar") res = await astar();
    if (algo === "bfs") res = await bfs();
    if (algo === "dijkstra") res = await dijkstra();

    const path = new Set();
    let cur = end;

    while (cur) {
      const key = `${cur.r},${cur.c}`;
      path.add(key);
      cur = res.parent[key];
    }

    draw(res.visited, path);
  };

  // ---------------- MAZE ----------------
  const generateMaze = () => {
    const newGrid = grid.map((row) =>
      row.map(() => (Math.random() < 0.3 ? 1 : 0))
    );

    setGrid(newGrid);
  };

  return (
    <div style={{ textAlign: "center" }}>
      <h2>🔥 Pathfinding Visualizer</h2>

      {/* Algorithm buttons */}
      <div>
        <button onClick={() => setAlgo("astar")}>A*</button>
        <button onClick={() => setAlgo("dijkstra")}>Dijkstra</button>
        <button onClick={() => setAlgo("bfs")}>BFS</button>
        <button onClick={run}>Run</button>
        <button onClick={generateMaze}>Maze</button>
      </div>

      {/* Mode */}
      <div>
        <button onClick={() => setMode("wall")}>Wall</button>
        <button onClick={() => setMode("start")}>Start</button>
        <button onClick={() => setMode("end")}>End</button>
      </div>

      {/* Speed */}
      <div>
        Speed:
        <input
          type="range"
          min="5"
          max="100"
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
        />
      </div>

      <canvas
        ref={canvasRef}
        width={900}
        height={500}
        onClick={handleClick}
        style={{ border: "2px solid black" }}
      />
    </div>
  );
}