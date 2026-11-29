## algo_stack_valid_parens
### 짝을 지울 때까지 지우기
"()", "[]", "{}"를 더 지울 게 없을 때까지 지워서 빈 문자열이 남는지 봅니다. 아이디어는 쉽지만 반복마다 문자열 전체를 훑어 O(n²)까지 느려질 수 있습니다. 스택이 왜 효율적인지 비교해 보세요.
```python
def solution(s):
    prev = None
    while prev != s:
        prev = s
        s = s.replace('()', '').replace('[]', '').replace('{}', '')
    return s == ''
```

## algo_stack_eval_rpn
### 연산자를 딕셔너리로
if-elif 대신 "기호 → 계산 함수" 표를 두면 연산자가 늘어나도 한 줄만 추가하면 됩니다.
```python
import operator

def solution(expr):
    ops = {
        '+': operator.add,
        '-': operator.sub,
        '*': operator.mul,
        '/': lambda a, b: int(a / b),
    }
    stack = []
    for token in expr.split():
        if token in ops:
            b, a = stack.pop(), stack.pop()
            stack.append(ops[token](a, b))
        else:
            stack.append(int(token))
    return stack[0]
```

## algo_queue_via_stacks
### 스택 두 개로 큐 만들기
들어오는 스택(in)과 나가는 스택(out)을 두고, out이 비면 in을 통째로 뒤집어 옮깁니다. 스택만으로 선입선출을 만드는 유명한 면접 문제입니다. (문제 조건은 deque입니다)
```python
def solution(nums):
    inbox, outbox = [], []
    for n in nums:
        inbox.append(n)
    result = []
    while inbox or outbox:
        if not outbox:
            while inbox:
                outbox.append(inbox.pop())
        result.append(outbox.pop())
    return result
```

## algo_stack_daily_temperatures
### 뒤에서부터 보며 건너뛰기
오른쪽부터 계산하면, 다음 날보다 따뜻하지 않을 때 그 날의 답(며칠 뒤)을 이용해 한꺼번에 건너뛸 수 있습니다. 스택 없이도 거의 O(n)입니다.
```python
def solution(temps):
    n = len(temps)
    answer = [0] * n
    for i in range(n - 2, -1, -1):
        j = i + 1
        while j < n and temps[j] <= temps[i]:
            if answer[j] == 0:
                j = n
                break
            j += answer[j]
        answer[i] = j - i if j < n else 0
    return answer
```
### 이중 for문 (O(n²))
각 날마다 뒤를 하나씩 봅니다. 가장 직관적이지만 기온이 계속 내려가는 입력에서 느립니다.
```python
def solution(temps):
    answer = [0] * len(temps)
    for i in range(len(temps)):
        for j in range(i + 1, len(temps)):
            if temps[j] > temps[i]:
                answer[i] = j - i
                break
    return answer
```

## algo_stack_min_stack_check
### 최솟값을 같이 쌓기 (min을 O(1)로)
값을 넣을 때 "지금까지의 최솟값"도 함께 쌓아 두면 min 연산마다 스택을 훑지 않아도 됩니다. 모범 풀이의 min(stack)은 O(n)이라 연산이 많으면 느립니다.
```python
def solution(ops):
    stack = []                 # (값, 그때까지의 최솟값)
    results = []
    for op in ops:
        if op[0] == 'push':
            low = op[1] if not stack else min(op[1], stack[-1][1])
            stack.append((op[1], low))
        elif op[0] == 'pop':
            stack.pop()
        else:
            results.append(stack[-1][1])
    return results
```

## algo_hash_first_unique
### Counter로 세기
세는 부분을 Counter에 맡기고, 원래 순서대로 처음 1인 글자를 찾습니다.
```python
from collections import Counter

def solution(s):
    counts = Counter(s)
    return next((ch for ch in s if counts[ch] == 1), '')
```

## algo_hash_contains_dup
### 정렬 후 이웃 비교
정렬하면 같은 값은 붙어 있으므로 이웃만 비교하면 됩니다. O(n log n)이고 set을 쓰지 않는 방법입니다.
```python
def solution(nums):
    s = sorted(nums)
    return any(s[i] == s[i + 1] for i in range(len(s) - 1))
```
### 본 값을 기억하다 바로 멈추기
set 크기를 비교하는 대신 한 바퀴 돌며 확인하면, 중복을 찾는 순간 멈출 수 있습니다.
```python
def solution(nums):
    seen = set()
    for n in nums:
        if n in seen:
            return True
        seen.add(n)
    return False
```

## algo_hash_intersection
### 정렬 + 투 포인터
두 리스트를 정렬한 뒤 앞에서부터 비교하면 set 없이 교집합을 구할 수 있습니다. 데이터가 이미 정렬되어 있을 때 유용합니다.
```python
def solution(a, b):
    a, b = sorted(a), sorted(b)
    i = j = 0
    result = []
    while i < len(a) and j < len(b):
        if a[i] == b[j]:
            if not result or result[-1] != a[i]:
                result.append(a[i])
            i += 1
            j += 1
        elif a[i] < b[j]:
            i += 1
        else:
            j += 1
    return result
```

## algo_hash_group_anagrams_count
### 글자 개수를 키로
정렬 대신 글자별 개수를 튜플로 만들어 키로 씁니다. 단어가 길 때 정렬보다 빠릅니다.
```python
from collections import Counter

def solution(words):
    return len({tuple(sorted(Counter(w).items())) for w in words})
```

## algo_hash_two_sum_count_pairs
### 딕셔너리로 한 바퀴 (O(n))
지금까지 본 값의 개수를 세어 두면, 지금 수 x와 짝이 되는 수(target - x)가 이미 몇 번 나왔는지 바로 알 수 있습니다.
```python
def solution(nums, target):
    seen = {}
    count = 0
    for x in nums:
        count += seen.get(target - x, 0)
        seen[x] = seen.get(x, 0) + 1
    return count
```

## algo_recursion_factorial
### 꼬리 재귀 (누적값 넘기기)
곱한 결과를 매개변수로 넘기면, 돌아오면서 곱할 일이 없어집니다. (파이썬은 꼬리 재귀를 최적화하지 않아 깊이 제한은 같아요)
```python
def solution(n, acc=1):
    if n <= 1:
        return acc
    return solution(n - 1, acc * n)
```
### math.factorial (참고)
표준 라이브러리에 이미 있습니다. 재귀를 연습하는 문제라 정답으로는 직접 구현하세요.
```python
import math

def solution(n):
    return math.factorial(n)
```

## algo_recursion_fibonacci
### 메모이제이션 재귀
같은 n을 여러 번 계산하지 않도록 결과를 기억합니다. 모범 풀이는 n이 30만 넘어도 수백만 번 호출하지만, 이 방법은 n번이면 끝납니다.
```python
from functools import lru_cache

@lru_cache(maxsize=None)
def solution(n):
    if n <= 1:
        return n
    return solution(n - 1) + solution(n - 2)
```
### 반복문으로 두 값만 들고 가기
재귀 없이 직전 두 값만 기억하면 O(n), 메모리도 거의 쓰지 않습니다.
```python
def solution(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a
```

## algo_recursion_power
### 반으로 나눠 제곱하기 (빠른 거듭제곱)
x¹⁰ = (x⁵)²처럼 지수를 반으로 줄이면 곱셈 횟수가 exp번에서 log₂(exp)번으로 줄어듭니다.
```python
def solution(base, exp):
    if exp == 0:
        return 1
    half = solution(base, exp // 2)
    return half * half if exp % 2 == 0 else half * half * base
```

## algo_recursion_digit_sum
### 문자열로 바꿔 재귀
숫자를 문자열로 보면 "첫 글자 + 나머지의 합"으로 쪼갤 수 있습니다.
```python
def solution(n):
    s = str(n)
    if len(s) == 1:
        return n
    return int(s[0]) + solution(int(s[1:]))
```
### 반복문 한 줄 (참고)
재귀를 연습하는 문제지만, 실무라면 이렇게 씁니다.
```python
def solution(n):
    return sum(int(d) for d in str(n))
```

## algo_graph_bfs_reachable
### DFS (스택)로도 같은 답
도달 가능한 노드의 "개수"는 탐색 순서와 상관없어서, 큐 대신 스택(DFS)을 써도 같습니다.
```python
def solution(graph, start):
    visited = {start}
    stack = [start]
    while stack:
        node = stack.pop()
        for nxt in graph.get(node, []):
            if nxt not in visited:
                visited.add(nxt)
                stack.append(nxt)
    return len(visited)
```

## algo_graph_dfs_components
### Union-Find (서로소 집합)
간선마다 두 노드를 같은 그룹으로 합치고, 마지막에 대표(루트)의 개수를 셉니다. 간선이 계속 추가되는 문제에 강한 방법입니다.
```python
def solution(graph):
    parent = {node: node for node in graph}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]    # 경로 압축
            x = parent[x]
        return x

    for node, neighbors in graph.items():
        for nxt in neighbors:
            parent.setdefault(nxt, nxt)
            ra, rb = find(node), find(nxt)
            if ra != rb:
                parent[ra] = rb
    return len({find(node) for node in parent})
```
### BFS로 세기
재귀 대신 큐로 탐색합니다. 노드가 아주 많아도 재귀 깊이 제한에 걸리지 않습니다.
```python
from collections import deque

def solution(graph):
    visited = set()
    count = 0
    for node in graph:
        if node in visited:
            continue
        count += 1
        visited.add(node)
        q = deque([node])
        while q:
            cur = q.popleft()
            for nxt in graph.get(cur, []):
                if nxt not in visited:
                    visited.add(nxt)
                    q.append(nxt)
    return count
```

## algo_graph_grid_islands
### BFS로 섬 지우기
섬을 찾으면 큐로 붙은 땅을 모두 방문합니다. 큰 지도에서 재귀 깊이 걱정이 없습니다.
```python
from collections import deque

def solution(grid):
    rows, cols = len(grid), len(grid[0])
    seen = [[False] * cols for _ in range(rows)]
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != 1 or seen[r][c]:
                continue
            count += 1
            seen[r][c] = True
            q = deque([(r, c)])
            while q:
                y, x = q.popleft()
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < rows and 0 <= nx < cols and grid[ny][nx] == 1 and not seen[ny][nx]:
                        seen[ny][nx] = True
                        q.append((ny, nx))
    return count
```

## algo_graph_bfs_shortest_path
### 거리 딕셔너리 하나로
방문 표시와 거리를 딕셔너리 하나로 함께 관리합니다. 처음 도착한 순간의 거리가 최단 거리입니다.
```python
from collections import deque

def solution(graph, start, end):
    dist = {start: 0}
    q = deque([start])
    while q:
        node = q.popleft()
        if node == end:
            return dist[node]
        for nxt in graph.get(node, []):
            if nxt not in dist:
                dist[nxt] = dist[node] + 1
                q.append(nxt)
    return -1
```

## algo_dp_climbing_stairs
### 변수 두 개만 (메모리 O(1))
dp[i]는 직전 두 값만 쓰므로 리스트 전체가 필요 없습니다.
```python
def solution(n):
    a, b = 1, 1
    for _ in range(n - 1):
        a, b = b, a + b
    return b
```
### 메모이제이션 재귀 (위에서 아래로)
점화식을 그대로 재귀로 쓰고 결과를 기억합니다. 표를 아래부터 채우는 모범 풀이와 같은 계산을 거꾸로 합니다.
```python
from functools import lru_cache

@lru_cache(maxsize=None)
def solution(n):
    if n <= 2:
        return n
    return solution(n - 1) + solution(n - 2)
```

## algo_dp_fibonacci_memo
### 딕셔너리 메모 + 재귀 (탑다운)
리스트 대신 딕셔너리에 기억하며 재귀로 내려갑니다. 필요한 칸만 계산합니다.
```python
def solution(n, memo=None):
    if memo is None:
        memo = {0: 0, 1: 1}
    if n not in memo:
        memo[n] = solution(n - 1, memo) + solution(n - 2, memo)
    return memo[n]
```

## algo_dp_coin_change_min
### BFS로 최소 개수
"0원에서 시작해 동전 하나씩 더하는" 그래프로 보면, 처음 amount에 도착한 단계가 최소 동전 수입니다.
```python
from collections import deque

def solution(coins, amount):
    if amount == 0:
        return 0
    seen = {0}
    q = deque([(0, 0)])
    while q:
        total, used = q.popleft()
        for c in coins:
            nxt = total + c
            if nxt == amount:
                return used + 1
            if nxt < amount and nxt not in seen:
                seen.add(nxt)
                q.append((nxt, used + 1))
    return -1
```
### 탑다운 메모이제이션
"x원을 만드는 최소 개수 = min(x-c원의 최소 개수 + 1)"을 재귀로 씁니다.
```python
from functools import lru_cache

def solution(coins, amount):
    @lru_cache(maxsize=None)
    def best(x):
        if x == 0:
            return 0
        options = [best(x - c) for c in coins if c <= x]
        options = [o for o in options if o >= 0]
        return min(options) + 1 if options else -1
    return best(amount)
```

## algo_dp_house_robber
### dp 표를 그대로 쓰기
모범 풀이는 변수 두 개로 줄인 형태입니다. 표로 펼쳐 쓰면 dp[i] = max(dp[i-1], dp[i-2] + houses[i])가 그대로 보입니다.
```python
def solution(houses):
    if not houses:
        return 0
    if len(houses) == 1:
        return houses[0]
    dp = [0] * len(houses)
    dp[0] = houses[0]
    dp[1] = max(houses[0], houses[1])
    for i in range(2, len(houses)):
        dp[i] = max(dp[i - 1], dp[i - 2] + houses[i])
    return dp[-1]
```

## algo_expert_backtrack_n_queens
### 집합 세 개로 가지치기
한 행에 퀸 하나씩 놓으면서, 이미 쓴 열과 두 대각선(행-열, 행+열)을 집합에 기록합니다.
```python
def solution(n):
    cols, d1, d2 = set(), set(), set()

    def place(row):
        if row == n:
            return 1
        total = 0
        for c in range(n):
            if c in cols or row - c in d1 or row + c in d2:
                continue
            cols.add(c); d1.add(row - c); d2.add(row + c)
            total += place(row + 1)
            cols.remove(c); d1.remove(row - c); d2.remove(row + c)
        return total

    return place(0)
```
### 비트마스크로 더 빠르게
열과 대각선 사용 여부를 정수의 비트로 들고 다닙니다. 놓을 수 있는 칸을 비트 연산 한 번에 구해서 집합보다 훨씬 빠릅니다.
```python
def solution(n):
    full = (1 << n) - 1

    def place(cols, d1, d2):
        if cols == full:
            return 1
        total = 0
        free = full & ~(cols | d1 | d2)
        while free:
            bit = free & -free          # 가장 오른쪽 빈 칸
            free -= bit
            total += place(cols | bit, ((d1 | bit) << 1) & full, (d2 | bit) >> 1)
        return total

    return place(0, 0, 0)
```

## algo_expert_backtrack_combination_sum
### 백트래킹 (작은 수부터만 고르기)
고른 숫자보다 작은 숫자로는 돌아가지 않게 시작 위치를 넘겨서 같은 조합을 두 번 세지 않습니다.
```python
def solution(candidates, target):
    nums = sorted(candidates)

    def go(start, remain):
        if remain == 0:
            return 1
        total = 0
        for i in range(start, len(nums)):
            if nums[i] > remain:
                break
            total += go(i, remain - nums[i])   # 같은 수를 다시 쓸 수 있어서 i부터
        return total

    return go(0, target)
```
### DP (동전 바꾸기 방법 수)
"동전 종류로 금액을 만드는 방법의 수"와 같은 문제입니다. 동전을 바깥 반복에 두면 순서만 다른 조합이 한 번만 세어집니다.
```python
def solution(candidates, target):
    ways = [1] + [0] * target
    for c in candidates:
        for x in range(c, target + 1):
            ways[x] += ways[x - c]
    return ways[target]
```

## algo_expert_dp_lcs
### 2차원 DP 표
dp[i][j] = text1의 앞 i글자와 text2의 앞 j글자의 LCS 길이. 같은 글자면 대각선 + 1, 다르면 위·왼쪽 중 큰 값입니다.
```python
def solution(text1, text2):
    n, m = len(text1), len(text2)
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if text1[i - 1] == text2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[n][m]
```
### 한 줄짜리 표로 메모리 줄이기
dp는 바로 윗줄만 쓰므로 두 줄(이전, 지금)만 들고 다니면 됩니다.
```python
def solution(text1, text2):
    prev = [0] * (len(text2) + 1)
    for a in text1:
        cur = [0]
        for j, b in enumerate(text2, 1):
            cur.append(prev[j - 1] + 1 if a == b else max(prev[j], cur[j - 1]))
        prev = cur
    return prev[-1]
```

## algo_expert_dp_edit_distance
### 2차원 DP 표
dp[i][j] = word1의 앞 i글자를 word2의 앞 j글자로 바꾸는 최소 연산. 글자가 같으면 대각선 그대로, 다르면 (삭제, 삽입, 교체) 중 최소 + 1입니다.
```python
def solution(word1, word2):
    n, m = len(word1), len(word2)
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        dp[i][0] = i
    for j in range(m + 1):
        dp[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if word1[i - 1] == word2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    return dp[n][m]
```
### 메모이제이션 재귀
"두 문자열의 끝을 어떻게 맞출까"를 재귀로 그대로 씁니다. 표와 같은 계산을 위에서부터 합니다.
```python
from functools import lru_cache

def solution(word1, word2):
    @lru_cache(maxsize=None)
    def go(i, j):
        if i == len(word1):
            return len(word2) - j
        if j == len(word2):
            return len(word1) - i
        if word1[i] == word2[j]:
            return go(i + 1, j + 1)
        return 1 + min(go(i + 1, j), go(i, j + 1), go(i + 1, j + 1))
    return go(0, 0)
```

## algo_expert_dp_knapsack
### 2차원 DP 표
dp[i][w] = 앞의 i개 물건으로 무게 w 이하일 때 최대 가치. i번째 물건을 안 넣거나(dp[i-1][w]), 넣거나(dp[i-1][w-무게] + 가치).
```python
def solution(weights, values, capacity):
    n = len(weights)
    dp = [[0] * (capacity + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        wt, val = weights[i - 1], values[i - 1]
        for w in range(capacity + 1):
            dp[i][w] = dp[i - 1][w]
            if wt <= w:
                dp[i][w] = max(dp[i][w], dp[i - 1][w - wt] + val)
    return dp[n][capacity]
```
### 1차원 DP (뒤에서부터)
같은 물건을 두 번 넣지 않도록 무게를 큰 쪽부터 줄여 가며 갱신하면 한 줄 표로 충분합니다.
```python
def solution(weights, values, capacity):
    dp = [0] * (capacity + 1)
    for wt, val in zip(weights, values):
        for w in range(capacity, wt - 1, -1):
            dp[w] = max(dp[w], dp[w - wt] + val)
    return dp[capacity]
```

## algo_expert_dp_lis
### O(n²) DP
dp[i] = i번째 원소로 끝나는 가장 긴 증가 수열의 길이. 앞의 더 작은 값 뒤에 이어 붙입니다.
```python
def solution(nums):
    if not nums:
        return 0
    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)
```
### 이분탐색으로 O(n log n)
tails[k] = 길이 k+1인 증가 수열의 끝값 중 가장 작은 값. 새 값이 들어갈 자리를 bisect로 찾아 바꿉니다. tails의 길이가 답입니다.
```python
from bisect import bisect_left

def solution(nums):
    tails = []
    for x in nums:
        i = bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)
```

## algo_expert_graph_dijkstra
### heapq 다익스트라
가장 가까운 노드부터 확정합니다. 힙에서 꺼낸 거리가 이미 알려진 거리보다 크면 오래된 항목이라 건너뜁니다.
```python
import heapq

def solution(n, edges, start, end):
    graph = [[] for _ in range(n)]
    for u, v, w in edges:
        graph[u].append((v, w))
        graph[v].append((u, w))
    dist = [float('inf')] * n
    dist[start] = 0
    heap = [(0, start)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in graph[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return dist[end] if dist[end] != float('inf') else -1
```
### 벨만-포드 (느리지만 단순)
모든 간선을 n-1번 반복해서 거리를 줄여 갑니다. O(n·E)로 느리지만 힙이 필요 없고, 음수 가중치도 다룰 수 있는 방법입니다.
```python
def solution(n, edges, start, end):
    dist = [float('inf')] * n
    dist[start] = 0
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            for a, b in ((u, v), (v, u)):
                if dist[a] + w < dist[b]:
                    dist[b] = dist[a] + w
                    changed = True
        if not changed:
            break
    return dist[end] if dist[end] != float('inf') else -1
```

## algo_expert_graph_course_schedule
### DFS 세 가지 색 (사이클 탐지)
방문 상태를 0(안 봄) · 1(지금 경로 위) · 2(끝남)로 표시합니다. 경로 위(1)의 노드를 다시 만나면 사이클입니다.
```python
def solution(numCourses, prerequisites):
    graph = [[] for _ in range(numCourses)]
    for a, b in prerequisites:
        graph[b].append(a)
    state = [0] * numCourses

    def has_cycle(u):
        state[u] = 1
        for v in graph[u]:
            if state[v] == 1 or (state[v] == 0 and has_cycle(v)):
                return True
        state[u] = 2
        return False

    return not any(state[u] == 0 and has_cycle(u) for u in range(numCourses))
```
### 위상 정렬 (진입 차수, 칸 알고리즘)
선수과목이 없는(진입 차수 0) 과목부터 듣고, 들은 과목을 지우며 진행합니다. 끝까지 들은 과목 수가 전체와 같으면 사이클이 없습니다.
```python
from collections import deque

def solution(numCourses, prerequisites):
    graph = [[] for _ in range(numCourses)]
    indegree = [0] * numCourses
    for a, b in prerequisites:
        graph[b].append(a)
        indegree[a] += 1
    q = deque(i for i in range(numCourses) if indegree[i] == 0)
    taken = 0
    while q:
        u = q.popleft()
        taken += 1
        for v in graph[u]:
            indegree[v] -= 1
            if indegree[v] == 0:
                q.append(v)
    return taken == numCourses
```

## algo_expert_graph_provinces
### DFS로 연결 요소 세기
아직 방문 안 한 도시에서 DFS를 시작할 때마다 그룹이 하나 늘어납니다.
```python
def solution(isConnected):
    n = len(isConnected)
    seen = [False] * n

    def dfs(i):
        seen[i] = True
        for j in range(n):
            if isConnected[i][j] == 1 and not seen[j]:
                dfs(j)

    count = 0
    for i in range(n):
        if not seen[i]:
            dfs(i)
            count += 1
    return count
```
### Union-Find
연결된 두 도시를 합치고, 대표가 몇 개 남는지 셉니다.
```python
def solution(isConnected):
    n = len(isConnected)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    groups = n
    for i in range(n):
        for j in range(i + 1, n):
            if isConnected[i][j] == 1:
                ri, rj = find(i), find(j)
                if ri != rj:
                    parent[ri] = rj
                    groups -= 1
    return groups
```

## algo_expert_graph_mst_kruskal
### 크루스칼 + Union-Find
가벼운 간선부터 보며, 사이클을 만들지 않는 간선만 고릅니다. 고른 간선이 n-1개면 모두 연결된 것입니다.
```python
def solution(n, edges):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = used = 0
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        ru, rv = find(u), find(v)
        if ru != rv:
            parent[ru] = rv
            total += w
            used += 1
    return total if used == n - 1 else -1
```
### 프림 (힙으로 한 덩어리씩 키우기)
한 노드에서 시작해, 지금 덩어리에서 밖으로 나가는 가장 가벼운 간선을 계속 붙입니다.
```python
import heapq

def solution(n, edges):
    graph = [[] for _ in range(n)]
    for u, v, w in edges:
        graph[u].append((w, v))
        graph[v].append((w, u))
    seen = [False] * n
    heap = [(0, 0)]
    total = count = 0
    while heap and count < n:
        w, u = heapq.heappop(heap)
        if seen[u]:
            continue
        seen[u] = True
        total += w
        count += 1
        for item in graph[u]:
            if not seen[item[1]]:
                heapq.heappush(heap, item)
    return total if count == n else -1
```

## algo_expert_trie_prefix_count
### 트라이에 지나간 단어 수 기록
단어를 넣을 때 지나가는 모든 칸에 "여기를 지나간 단어 수"를 1씩 더해 두면, 접두사 끝 칸의 숫자가 곧 답입니다.
```python
def solution(words, prefix):
    root = {}
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {'#': 0})
            node['#'] += 1
    node = root
    for ch in prefix:
        if ch not in node:
            return 0
        node = node[ch]
    return node['#'] if prefix else len(words)
```
### startswith 한 줄
단어 수가 많지 않으면 그냥 훑는 것이 가장 간단합니다. 접두사 질문이 수만 번 반복될 때 트라이가 진가를 발휘합니다.
```python
def solution(words, prefix):
    return sum(w.startswith(prefix) for w in words)
```

## algo_expert_string_longest_palindrome
### 가운데에서 펼치기
모든 위치(글자 사이 포함)를 가운데로 두고, 양쪽이 같은 동안 넓힙니다. O(n²)이지만 메모리를 거의 쓰지 않습니다.
```python
def solution(s):
    best = ''
    for center in range(2 * len(s) - 1):
        left = center // 2
        right = left + center % 2
        while left >= 0 and right < len(s) and s[left] == s[right]:
            left -= 1
            right += 1
        if right - left - 1 > len(best):
            best = s[left + 1:right]
    return best
```
### DP 표
dp[i][j] = s[i..j]가 회문인가. 양 끝이 같고 안쪽이 회문이면 회문입니다. 짧은 구간부터 채웁니다.
```python
def solution(s):
    n = len(s)
    if n == 0:
        return ''
    dp = [[False] * n for _ in range(n)]
    start, length = 0, 1
    for i in range(n):
        dp[i][i] = True
    for size in range(2, n + 1):
        for i in range(n - size + 1):
            j = i + size - 1
            if s[i] == s[j] and (size == 2 or dp[i + 1][j - 1]):
                dp[i][j] = True
                if size > length:
                    start, length = i, size
    return s[start:start + length]
```

## algo_expert_greedy_interval_scheduling
### 끝나는 시각 기준 그리디
일찍 끝나는 구간을 고를수록 뒤에 남는 시간이 많습니다. 정렬 후 앞의 구간이 끝난 뒤 시작하는 것만 고릅니다.
```python
def solution(intervals):
    count, end = 0, float('-inf')
    for s, e in sorted(intervals, key=lambda x: x[1]):
        if s >= end:
            count += 1
            end = e
    return count
```
### 뺄 구간 수를 세서 거꾸로
시작 시각으로 정렬하고, 겹치면 더 늦게 끝나는 쪽을 버립니다. 버린 개수를 전체에서 빼면 남길 수 있는 최대 개수입니다.
```python
def solution(intervals):
    if not intervals:
        return 0
    removed = 0
    items = sorted(intervals)
    end = items[0][1]
    for s, e in items[1:]:
        if s < end:
            removed += 1
            end = min(end, e)
        else:
            end = e
    return len(intervals) - removed
```

## algo_expert_prefix_sum_range_queries
### 누적합 배열
prefix[i] = 앞의 i개 합으로 두면 l~r 구간 합은 prefix[r+1] - prefix[l]입니다.
```python
def solution(nums, queries):
    prefix = [0]
    for n in nums:
        prefix.append(prefix[-1] + n)
    return [prefix[r + 1] - prefix[l] for l, r in queries]
```
### itertools.accumulate
누적합을 만드는 표준 도구입니다. initial=0으로 맨 앞에 0을 넣습니다.
```python
from itertools import accumulate

def solution(nums, queries):
    prefix = list(accumulate(nums, initial=0))
    return [prefix[r + 1] - prefix[l] for l, r in queries]
```

## algo_expert_bit_single_number
### 비트 자리마다 개수 세기
32개 비트 자리마다 1인 수의 개수를 셉니다. 세 번 나온 수들은 3의 배수가 되므로, 3으로 나눈 나머지가 1인 자리가 답의 비트입니다. 음수는 마지막에 부호를 되돌립니다.
```python
def solution(nums):
    result = 0
    for bit in range(32):
        total = sum((n >> bit) & 1 for n in nums)
        if total % 3:
            result |= 1 << bit
    return result - (1 << 32) if result >= 1 << 31 else result
```
### ones / twos 상태 기계
각 비트가 몇 번 나왔는지(0·1·2번)를 두 변수로 기억해, 세 번째가 되면 지웁니다. 추가 메모리 없이 한 바퀴입니다.
```python
def solution(nums):
    ones = twos = 0
    for n in nums:
        ones = (ones ^ n) & ~twos
        twos = (twos ^ n) & ~ones
    return ones
```
### 수학으로 (딕셔너리 없이, 참고)
(서로 다른 값의 합 × 3 - 전체 합) / 2 가 한 번 나온 수입니다. 비트 연산은 아니지만 재미있는 다른 시각입니다.
```python
def solution(nums):
    return (3 * sum(set(nums)) - sum(nums)) // 2
```

## prac_1
### dict.fromkeys (순서 유지 중복 제거)
딕셔너리는 넣은 순서를 지키고 키가 겹치지 않으므로, 키로만 쓰면 순서 유지 중복 제거가 한 줄입니다.
```python
def solution(names):
    return list(dict.fromkeys(names))
```

## prac_2
### Counter + min 기준
(주문 수 내림차순, 이름 오름차순)으로 가장 앞서는 것을 고릅니다.
```python
from collections import Counter

def solution(orders):
    count = Counter(orders)
    return min(count, key=lambda m: (-count[m], m))
```

## prac_3
### 누적합으로 구간 합
누적합을 만들어 두고 모든 k일 구간의 합을 O(1)씩 구합니다.
```python
def solution(visitors, k):
    prefix = [0]
    for v in visitors:
        prefix.append(prefix[-1] + v)
    return max(prefix[i + k] - prefix[i] for i in range(len(visitors) - k + 1))
```

## prac_4
### 짝 지우기 반복 (느린 방법)
"()", "[]", "{}"를 지울 수 없을 때까지 지웁니다. 짧은 입력에서는 맞지만 길이 20만이면 시간 초과가 날 수 있어요. 이 문제의 효율성 테스트가 왜 스택을 요구하는지 보여 주는 예입니다.
```python
def solution(s):
    prev = None
    while prev != s:
        prev = s
        s = s.replace('()', '').replace('[]', '').replace('{}', '')
    return s == ''
```

## prac_5
### 시작 시각 정렬 + 늦게 끝나는 쪽 버리기
시작 순으로 보면서 겹치면 더 늦게 끝나는 회의를 버립니다. 남은 수가 답입니다.
```python
def solution(meetings):
    count = 0
    end = -1
    for s, e in sorted(meetings):
        if s >= end:
            count += 1
            end = e
        elif e < end:
            end = e          # 겹치면 일찍 끝나는 쪽으로 바꿔 끼운다
    return count
```

## prac_6
### 방문 집합과 단계별 BFS
거리 표 대신 "이번 단계의 칸들"을 한 겹씩 넓히며 단계 수를 셉니다.
```python
def solution(maze):
    rows, cols = len(maze), len(maze[0])
    target = (rows - 1, cols - 1)
    frontier = [(0, 0)]
    seen = {(0, 0)}
    steps = 0
    while frontier:
        if target in seen:
            return steps
        nxt = []
        for r, c in frontier:
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and maze[nr][nc] == '.' and (nr, nc) not in seen:
                    seen.add((nr, nc))
                    nxt.append((nr, nc))
        frontier = nxt
        steps += 1
    return -1
```

## prac_7
### 뒤에서부터 건너뛰기
오른쪽부터 답을 채우며, 이미 구한 "며칠 뒤"를 이용해 비교할 날을 건너뜁니다.
```python
def solution(temps):
    n = len(temps)
    answer = [0] * n
    for i in range(n - 2, -1, -1):
        j = i + 1
        while j < n and temps[j] <= temps[i]:
            if answer[j] == 0:
                j = n
                break
            j += answer[j]
        answer[i] = j - i if j < n else 0
    return answer
```

## prac_8
### dp 리스트로 펼쳐 쓰기
변수 두 개로 줄이기 전의 모양입니다. dp[i] = dp[i-1] + dp[i-2]가 그대로 보입니다.
```python
def solution(n):
    MOD = 1_000_000_007
    dp = [1, 1] + [0] * (n - 1)
    for i in range(2, n + 1):
        dp[i] = (dp[i - 1] + dp[i - 2]) % MOD
    return dp[n]
```
