import tkinter as tk
import time
import threading
import heapq
from collections import deque

ROWS = 10
COLS = 10
CELL_SIZE = 50


class PathfindingGrid:
    def __init__(self, root):
        self.root = root
        self.canvas = tk.Canvas(root, width=COLS * CELL_SIZE, height=ROWS * CELL_SIZE)
        self.canvas.pack()

        self.grid = [[0 for _ in range(COLS)] for _ in range(ROWS)]

        self.start = None
        self.end = None

        self.mode = "wall"
        self.algorithm = "astar"

        self.draw_grid()

        self.canvas.bind("<Button-1>", self.handle_click)

        # modes
        self.root.bind("w", lambda e: self.set_mode("wall"))
        self.root.bind("s", lambda e: self.set_mode("start"))
        self.root.bind("e", lambda e: self.set_mode("end"))

        # algorithm switch
        self.root.bind("1", lambda e: self.set_algo("bfs"))
        self.root.bind("2", lambda e: self.set_algo("dijkstra"))
        self.root.bind("3", lambda e: self.set_algo("astar"))

        self.root.bind("<space>", lambda e: self.start_search())

        self.root.after(100, self.root.focus_force)

    # ---------------- MODE ----------------

    def set_mode(self, mode):
        self.mode = mode
        self.root.title(f"Mode: {mode.upper()} | Algo: {self.algorithm.upper()}")

    def set_algo(self, algo):
        self.algorithm = algo
        self.root.title(f"Mode: {self.mode.upper()} | Algo: {algo.upper()}")

    # ---------------- GRID ----------------

    def draw_grid(self, visited=set(), path=set()):
        self.canvas.delete("all")

        for r in range(ROWS):
            for c in range(COLS):

                x1 = c * CELL_SIZE
                y1 = r * CELL_SIZE
                x2 = x1 + CELL_SIZE
                y2 = y1 + CELL_SIZE

                color = "white"

                if self.grid[r][c] == 1:
                    color = "black"

                if (r, c) in visited:
                    color = "light blue"

                if (r, c) in path:
                    color = "yellow"

                if self.start == (r, c):
                    color = "green"

                if self.end == (r, c):
                    color = "red"

                self.canvas.create_rectangle(x1, y1, x2, y2, fill=color, outline="gray")

        self.root.update()

    # ---------------- CLICK ----------------

    def handle_click(self, event):
        col = event.x // CELL_SIZE
        row = event.y // CELL_SIZE

        if not (0 <= row < ROWS and 0 <= col < COLS):
            return

        cell = (row, col)

        if self.mode == "wall":
            if cell == self.start or cell == self.end:
                return
            self.grid[row][col] = 1 - self.grid[row][col]

        elif self.mode == "start":
            self.start = cell

        elif self.mode == "end":
            self.end = cell

        self.draw_grid()

    # ---------------- RUN ----------------

    def start_search(self):
        if not self.start or not self.end:
            return

        threading.Thread(target=self.run_algo, daemon=True).start()

    # ---------------- BFS ----------------

    def bfs(self):
        q = deque([self.start])
        visited = set([self.start])
        parent = {}

        while q:
            cur = q.popleft()

            if cur == self.end:
                break

            for dr, dc in [(1,0), (-1,0), (0,1), (0,-1)]:
                nr, nc = cur[0] + dr, cur[1] + dc

                if 0 <= nr < ROWS and 0 <= nc < COLS:
                    if self.grid[nr][nc] == 0 and (nr, nc) not in visited:
                        visited.add((nr, nc))
                        parent[(nr, nc)] = cur
                        q.append((nr, nc))

            self.draw_grid(visited)
            time.sleep(0.03)

        return visited, parent

    # ---------------- DIJKSTRA ----------------

    def dijkstra(self):
        pq = [(0, self.start)]
        dist = {self.start: 0}
        parent = {}
        visited = set()

        while pq:
            d, cur = heapq.heappop(pq)

            if cur in visited:
                continue

            visited.add(cur)

            if cur == self.end:
                break

            for dr, dc in [(1,0), (-1,0), (0,1), (0,-1)]:
                nr, nc = cur[0] + dr, cur[1] + dc

                if 0 <= nr < ROWS and 0 <= nc < COLS:
                    if self.grid[nr][nc] == 1:
                        continue

                    nxt = (nr, nc)
                    new_d = d + 1

                    if nxt not in dist or new_d < dist[nxt]:
                        dist[nxt] = new_d
                        parent[nxt] = cur
                        heapq.heappush(pq, (new_d, nxt))

            self.draw_grid(visited)
            time.sleep(0.03)

        return visited, parent

    # ---------------- A* ----------------

    def heuristic(self, a, b):
        return abs(a[0] - b[0]) + abs(a[1] - b[1])

    def astar(self):
        pq = [(0, self.start)]
        g = {self.start: 0}
        parent = {}
        visited = set()

        while pq:
            _, cur = heapq.heappop(pq)

            if cur in visited:
                continue

            visited.add(cur)

            if cur == self.end:
                break

            for dr, dc in [(1,0), (-1,0), (0,1), (0,-1)]:
                nr, nc = cur[0] + dr, cur[1] + dc

                if 0 <= nr < ROWS and 0 <= nc < COLS:
                    if self.grid[nr][nc] == 1:
                        continue

                    nxt = (nr, nc)
                    new_g = g[cur] + 1

                    if nxt not in g or new_g < g[nxt]:
                        g[nxt] = new_g
                        f = new_g + self.heuristic(nxt, self.end)
                        parent[nxt] = cur
                        heapq.heappush(pq, (f, nxt))

            self.draw_grid(visited)
            time.sleep(0.03)

        return visited, parent

    # ---------------- RUN SELECTED ----------------

    def run_algo(self):
        if self.algorithm == "bfs":
            visited, parent = self.bfs()
        elif self.algorithm == "dijkstra":
            visited, parent = self.dijkstra()
        else:
            visited, parent = self.astar()

        # reconstruct path
        path = set()
        node = self.end

        while node in parent:
            path.add(node)
            node = parent[node]

        self.draw_grid(visited, path)


# ---------------- MAIN ----------------

def main():
    root = tk.Tk()
    root.title("Pathfinding Visualizer (BFS / Dijkstra / A*)")

    PathfindingGrid(root)

    root.mainloop()


if __name__ == "__main__":
    main()