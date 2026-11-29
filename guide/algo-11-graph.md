---
id: ALGO_11_GRAPH
title: 알고리즘 11. 그래프 탐색 — BFS, DFS, 최단 거리
category: algorithm
---
# 알고리즘 11. 그래프 탐색 — BFS, DFS, 최단 거리

**그래프**는 점(정점)과 점을 잇는 선(간선)입니다. 지하철 노선, 친구 관계, 미로(격자)가 모두 그래프입니다. "연결되어 있나?", "몇 덩어리인가?", "최소 몇 번 만에 가나?"를 묻는 문제가 그래프 문제입니다.

---

## 1. 그래프를 코드로: 인접 리스트

각 점마다 **이어진 점들의 리스트**를 둡니다.

```run
edges = [(1, 2), (1, 3), (2, 4), (3, 4), (4, 5)]
n = 5

graph = [[] for _ in range(n + 1)]   # 0번은 안 씀
for a, b in edges:
    graph[a].append(b)
    graph[b].append(a)               # 양방향이면 둘 다

for v in range(1, n + 1):
    print(v, "→", graph[v])
```

---

## 2. DFS — 깊이 우선 탐색

한 방향으로 **끝까지 가 본 뒤** 돌아와 다른 길을 갑니다. 재귀(또는 스택)로 구현합니다. "연결된 것 모두 방문", "덩어리 개수 세기"에 씁니다.

```run
graph = {1: [2, 3], 2: [1, 4], 3: [1, 4], 4: [2, 3, 5], 5: [4]}

visited = set()
order = []

def dfs(v):
    visited.add(v)
    order.append(v)
    for nxt in graph[v]:
        if nxt not in visited:
            dfs(nxt)

dfs(1)
print("DFS 방문 순서:", order)    # [1, 2, 4, 3, 5]
```

> **방문 표시는 꼭** 해야 합니다. 없으면 1→2→1→2…를 끝없이 돕니다.

---

## 3. BFS — 너비 우선 탐색

가까운 점부터 **한 겹씩 넓혀 가며** 방문합니다. 큐(deque)로 구현합니다. **간선마다 비용이 같을 때 최단 거리**는 BFS로 구합니다.

```run
from collections import deque

graph = {1: [2, 3], 2: [1, 4], 3: [1, 4], 4: [2, 3, 5], 5: [4]}

def bfs(start):
    dist = {start: 0}
    q = deque([start])
    while q:
        v = q.popleft()
        for nxt in graph[v]:
            if nxt not in dist:          # 처음 도착했을 때가 가장 가까운 거리
                dist[nxt] = dist[v] + 1
                q.append(nxt)
    return dist

print(bfs(1))    # {1: 0, 2: 1, 3: 1, 4: 2, 5: 3}
```

| | DFS | BFS |
|---|---|---|
| 도구 | 재귀 / 스택 | 큐 (deque) |
| 순서 | 한 길을 끝까지 | 가까운 곳부터 |
| 최단 거리(같은 비용) | ❌ | ✅ |
| 잘 맞는 문제 | 덩어리 세기, 모든 경로, 백트래킹 | 최소 이동 횟수, 미로 |

---

## 4. 격자(미로)도 그래프다

각 칸이 점이고 상하좌우가 간선입니다. **미로의 최단 거리**는 BFS입니다.

```run
from collections import deque

def maze(grid):                       # 1은 길, 0은 벽. (0,0)에서 오른쪽 아래까지
    n, m = len(grid), len(grid[0])
    dist = [[-1] * m for _ in range(n)]
    dist[0][0] = 1                    # 시작 칸도 센다
    q = deque([(0, 0)])
    while q:
        r, c = q.popleft()
        for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < m and grid[nr][nc] == 1 and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    return dist[n - 1][m - 1]

grid = [
    [1, 0, 1, 1, 1, 1],
    [1, 0, 1, 0, 1, 0],
    [1, 0, 1, 0, 1, 1],
    [1, 1, 1, 0, 1, 1],
]
print(maze(grid))    # 15
```

### 덩어리(섬) 개수 세기

아직 방문하지 않은 땅을 만날 때마다 거기서 탐색을 한 번 하고 개수를 1 늘립니다.

```run
def islands(grid):
    n, m = len(grid), len(grid[0])
    seen = [[False] * m for _ in range(n)]

    def sink(r, c):                   # (r, c)와 붙은 땅을 모두 방문
        stack = [(r, c)]
        seen[r][c] = True
        while stack:
            r, c = stack.pop()
            for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                nr, nc = r + dr, c + dc
                if 0 <= nr < n and 0 <= nc < m and grid[nr][nc] == 1 and not seen[nr][nc]:
                    seen[nr][nc] = True
                    stack.append((nr, nc))

    count = 0
    for r in range(n):
        for c in range(m):
            if grid[r][c] == 1 and not seen[r][c]:
                sink(r, c)
                count += 1
    return count

print(islands([
    [1, 1, 0, 0, 0],
    [1, 1, 0, 0, 1],
    [0, 0, 1, 0, 1],
    [0, 0, 0, 0, 0],
    [1, 0, 1, 1, 0],
]))   # 5
```

---

## 5. 비용이 다르면: 다익스트라

간선마다 걸리는 시간이 다르면 BFS로는 안 됩니다. **지금까지 가장 가까운 점부터 확정**하는 다익스트라를 씁니다. 가장 가까운 점을 빨리 꺼내려고 `heapq`(우선순위 큐)를 씁니다. `O(E log V)`.

```run
import heapq

def dijkstra(graph, start):
    dist = {v: float("inf") for v in graph}
    dist[start] = 0
    heap = [(0, start)]
    while heap:
        d, v = heapq.heappop(heap)
        if d > dist[v]:
            continue                       # 이미 더 짧은 길로 처리됨
        for nxt, w in graph[v]:
            nd = d + w
            if nd < dist[nxt]:
                dist[nxt] = nd
                heapq.heappush(heap, (nd, nxt))
    return dist

graph = {
    "A": [("B", 4), ("C", 1)],
    "B": [("D", 1)],
    "C": [("B", 2), ("D", 5)],
    "D": [],
}
print(dijkstra(graph, "A"))   # {'A': 0, 'B': 3, 'C': 1, 'D': 4}
```

> 음수 비용이 있으면 다익스트라는 틀릴 수 있습니다(벨만-포드). 코딩테스트에서는 대부분 양수입니다.

```quiz
Q: 모든 간선의 비용이 같을 때 시작점에서 각 점까지의 최소 이동 횟수를 구하는 방법은?
- DFS
* BFS
- 정렬
- 그리디
> BFS는 가까운 점부터 한 겹씩 방문하므로 처음 도착한 순간의 거리가 최단 거리입니다.

Q: DFS/BFS에서 방문 표시를 하지 않으면 생기는 문제는?
- 결과가 정렬되지 않는다
- 시작점을 방문하지 못한다
* 같은 점을 계속 다시 방문해 끝나지 않을 수 있다
- 메모리를 덜 쓴다
> 양방향 간선이 있으면 1→2→1→2처럼 되돌아가기를 반복합니다. visited로 한 번만 방문하게 합니다.
```
