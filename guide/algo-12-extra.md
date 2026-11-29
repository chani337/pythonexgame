---
id: ALGO_12_EXTRA
title: 알고리즘 12. 트라이·비트조작과 실전 문제 푸는 순서
category: algorithm
---
# 알고리즘 12. 트라이·비트조작과 실전 문제 푸는 순서

마지막 장에서는 가끔 나오는 두 가지 도구(트라이, 비트 조작)와, 처음 보는 문제를 만났을 때 **어떤 유형인지 알아보는 법**을 정리합니다.

---

## 1. 트라이 (Trie) — 접두사 검색

단어들을 **글자 하나씩 나무 모양으로** 저장합니다. "이 글자로 시작하는 단어가 있나?", "자동완성" 같은 문제에 씁니다. 딕셔너리 안의 딕셔너리로 간단히 만들 수 있습니다.

```run
class Trie:
    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})   # 없으면 만들고 내려간다
        node["$"] = True                     # 여기서 끝나는 단어가 있다

    def search(self, word):
        node = self._walk(word)
        return node is not None and "$" in node

    def starts_with(self, prefix):
        return self._walk(prefix) is not None

    def _walk(self, s):
        node = self.root
        for ch in s:
            if ch not in node:
                return None
            node = node[ch]
        return node

t = Trie()
for w in ["apple", "app", "apply", "banana"]:
    t.insert(w)

print(t.search("app"), t.search("appl"))       # True False
print(t.starts_with("appl"), t.starts_with("c"))   # True False
```

> 단어 n개의 길이 합이 L이면 만드는 데 `O(L)`, 검색은 단어 길이만큼입니다.

---

## 2. 비트 조작

정수를 **2진수 비트**로 다루는 연산입니다. 집합을 숫자 하나로 표현하거나, 홀짝·2의 거듭제곱 판별에 씁니다.

| 연산 | 뜻 | 예 (a = 6 = 110₂, b = 3 = 011₂) |
|---|---|---|
| `a & b` | 둘 다 1 | `010` = 2 |
| `a \| b` | 하나라도 1 | `111` = 7 |
| `a ^ b` | 서로 다르면 1 | `101` = 5 |
| `a << 1` | 왼쪽으로 밀기 (×2) | `1100` = 12 |
| `a >> 1` | 오른쪽으로 밀기 (//2) | `11` = 3 |

```run
a, b = 6, 3
print(bin(a), bin(b))                # 0b110 0b11
print(a & b, a | b, a ^ b, a << 1, a >> 1)

n = 13
print("홀수?", n & 1 == 1)           # 마지막 비트가 1이면 홀수
print("1의 개수:", bin(n).count("1"))  # 13 = 1101 → 3

def is_power_of_two(x):
    return x > 0 and x & (x - 1) == 0   # 2의 거듭제곱은 1이 하나뿐
print([x for x in range(1, 40) if is_power_of_two(x)])
```

### XOR로 짝 없는 수 찾기

같은 수를 두 번 XOR하면 0이 됩니다. 모두 두 번씩 나오고 하나만 한 번 나오면, 전부 XOR한 결과가 그 수입니다.

```run
def single(nums):
    x = 0
    for n in nums:
        x ^= n
    return x

print(single([4, 1, 2, 1, 2]))   # 4
```

### 비트마스크로 부분집합 돌기

원소가 n개면 0부터 `2ⁿ - 1`까지의 수가 모든 부분집합에 하나씩 대응합니다. i번 비트가 1이면 i번 원소를 고른 것입니다.

```run
items = ["A", "B", "C"]
n = len(items)
for mask in range(1 << n):
    picked = [items[i] for i in range(n) if mask & (1 << i)]
    print(format(mask, "03b"), picked)
```

---

## 3. 처음 보는 문제를 만났을 때

문제에서 아래 **신호**를 찾으면 쓸 도구가 보입니다.

| 문제에 이런 말이 있으면 | 먼저 떠올릴 것 | 장 |
|---|---|---|
| "있는지", "몇 번", "짝", "중복" | 딕셔너리·셋 | 4 |
| "괄호", "되돌리기", "가장 가까운 큰" | 스택 | 5 |
| "순서대로 처리", "대기열" | 큐 | 5 |
| "연속된 구간", "부분 배열의 합" | 슬라이딩 윈도우·누적합 | 6, 2 |
| "정렬된", "최솟값의 최댓값", 답의 범위가 10⁹ | 이분탐색 | 7 |
| "모든 경우", "조합", n ≤ 20 | 백트래킹·비트마스크 | 8, 12 |
| "최대 개수 / 최소 개수", 정렬하면 보이는 규칙 | 그리디 | 9 |
| "방법의 수", "최대 / 최소 합", 작은 문제로 쪼개짐 | DP | 10 |
| "연결", "최소 이동 횟수", 지도·미로 | BFS / DFS | 11 |
| 간선마다 다른 비용의 최단 거리 | 다익스트라 | 11 |

### 실전 체크리스트

1. **입력 크기**로 허용되는 시간복잡도부터 정한다 (1장).
2. 예제를 **손으로** 풀고, 규칙을 말로 적는다.
3. 위 표에서 유형을 고르고, 그 장의 기본 코드를 떠올린다.
4. 코드를 쓴 뒤 **극단적인 입력**을 넣어 본다: 원소 1개, 모두 같은 값, 음수, 아주 큰 값.
5. 시간 초과가 나면: `list`의 `in`/`pop(0)` → `set`/`deque`, 이중 for문 → 정렬·해시·투포인터.

```run
# 극단적인 입력 넣어 보기 예: 2장의 최댓값 함수
def solution(nums):
    best = nums[0]
    for n in nums:
        best = max(best, n)
    return best

tests = [[5], [-3, -1, -7], [2, 2, 2], [10**9, -10**9]]
for t in tests:
    print(t, "→", solution(t))
```

```quiz
Q: 문제에 "연속된 부분 배열의 합"과 "n ≤ 100,000"이 있을 때 먼저 떠올릴 도구는?
- 백트래킹
* 누적합이나 슬라이딩 윈도우
- 다익스트라
- 비트마스크
> 연속 구간의 합은 누적합(O(1) 구간 합)이나 윈도우(O(n))로 이중 for문 없이 구할 수 있습니다.

Q: 13 & 1의 결과와 그 의미로 옳은 것은?
- 0, 짝수다
* 1, 홀수다
- 13, 그대로다
- 2, 2의 거듭제곱이다
> 마지막 비트가 1이면 홀수입니다. 13은 1101이므로 13 & 1 = 1입니다.
```
