---
id: ALGO_4_HASH
title: 알고리즘 4. 해시맵 — 딕셔너리와 셋으로 빠르게 찾기
category: algorithm
---
# 알고리즘 4. 해시맵 — 딕셔너리와 셋으로 빠르게 찾기

**"이 값이 있었나?", "몇 번 나왔나?"**를 빠르게 답하는 자료구조가 해시맵입니다. 파이썬에서는 `dict`와 `set`이 해시맵이고, 찾기·넣기·지우기가 모두 평균 `O(1)`입니다. 이중 for문을 한 바퀴로 줄이는 가장 흔한 방법입니다.

---

## 1. set — 있는지 없는지

```run
seen = set()
for x in [3, 1, 3, 2, 1]:
    if x in seen:
        print(x, "→ 이미 나왔어요")
    seen.add(x)

print(seen)                       # 중복이 사라진 집합
print(len(set([1, 1, 2, 3, 3])))  # 서로 다른 값의 개수: 3

a, b = {1, 2, 3}, {2, 3, 4}
print(a & b, a | b, a - b)        # 교집합, 합집합, 차집합
```

---

## 2. dict — 세기

`dict.get(키, 기본값)`을 쓰면 처음 나온 키도 에러 없이 셀 수 있습니다.

```run
words = ["apple", "kiwi", "apple", "fig", "kiwi", "apple"]

count = {}
for w in words:
    count[w] = count.get(w, 0) + 1
print(count)

# 가장 많이 나온 단어
best = max(count, key=count.get)
print(best, count[best])
```

### Counter — 세기 전용 도구

`collections.Counter`는 세는 일을 한 줄로 해 줍니다.

```run
from collections import Counter

c = Counter("mississippi")
print(c)                        # 글자별 개수
print(c["s"], c["z"])           # 없는 글자는 0 (에러 없음)
print(c.most_common(2))         # 가장 많은 2개

# 두 단어가 같은 글자들로 이루어졌나 (애너그램)
print(Counter("listen") == Counter("silent"))
```

---

## 3. 대표 문제: 두 수의 합 (Two Sum)

"더해서 target이 되는 두 수의 위치"를 찾습니다. 모든 쌍을 보면 `O(n²)`이지만, **지금 수와 짝이 될 수(`target - x`)를 전에 봤는지** 딕셔너리로 확인하면 `O(n)`입니다.

```run
def solution(nums, target):
    pos = {}                         # 값 -> 그 값이 있던 위치
    for i, x in enumerate(nums):
        need = target - x
        if need in pos:              # 짝을 이미 봤다!
            return [pos[need], i]
        pos[x] = i
    return []

print(solution([2, 7, 11, 15], 9))   # [0, 1]
print(solution([3, 2, 4], 6))        # [1, 2]
print(solution([3, 3], 6))           # [0, 1]
```

> `pos[x] = i`를 **확인한 다음에** 넣는 순서가 중요합니다. 먼저 넣으면 `[3, 3]`처럼 자기 자신과 짝을 지어 버릴 수 있습니다.

---

## 4. 그룹으로 묶기 — defaultdict

"같은 특징끼리 묶기"는 `defaultdict(list)`가 편합니다. 없는 키를 처음 쓰면 빈 리스트를 알아서 만들어 줍니다.

```run
from collections import defaultdict

words = ["eat", "tea", "tan", "ate", "nat", "bat"]

groups = defaultdict(list)
for w in words:
    key = "".join(sorted(w))         # 애너그램끼리는 정렬한 결과가 같다
    groups[key].append(w)

for g in groups.values():
    print(g)
```

---

## 5. 대표 문제: 처음으로 한 번만 나온 글자

```run
from collections import Counter

def solution(s):
    c = Counter(s)
    for i, ch in enumerate(s):       # 순서는 원래 문자열을 따라
        if c[ch] == 1:
            return i
    return -1

print(solution("leetcode"))      # 0 ('l')
print(solution("loveleetcode"))  # 2 ('v')
print(solution("aabb"))          # -1
```

---

## 6. 키로 쓸 수 있는 것

딕셔너리의 키와 셋의 원소는 **바뀌지 않는 값**이어야 합니다. 숫자·문자열·튜플은 되고, **리스트는 안 됩니다**. 좌표처럼 여러 값을 키로 쓰려면 튜플로 바꾸세요.

```run
visited = set()
visited.add((1, 2))              # 좌표는 튜플로
print((1, 2) in visited)         # True

try:
    visited.add([3, 4])          # 리스트는 안 된다
except TypeError as e:
    print("에러:", e)
```

```quiz
Q: Two Sum을 딕셔너리로 풀 때 시간복잡도는?
- O(n²)
- O(n log n)
* O(n)
- O(1)
> 리스트를 한 바퀴 돌면서 딕셔너리 찾기(O(1))를 하므로 전체 O(n)입니다.

Q: 다음 중 set에 넣을 수 없는 것은?
- (1, 2)
- "abc"
- 3.14
* [1, 2]
> 해시맵의 키는 바뀌지 않는(해시 가능한) 값이어야 합니다. 리스트는 바뀔 수 있어서 안 되고, 튜플로 바꿔서 넣습니다.
```
