---
id: ALGO_1_BASICS
title: 알고리즘 1. 시작하기 — 시간복잡도와 입력 받기
category: algorithm
---
# 알고리즘 1. 시작하기 — 시간복잡도와 입력 받기

## 1. 알고리즘이란?

알고리즘은 **문제를 푸는 순서**입니다. 같은 답을 내더라도 어떤 순서로 푸느냐에 따라 1초 만에 끝나기도 하고, 몇 시간이 걸리기도 합니다.

코딩테스트는 "답이 맞는가"와 함께 **"정해진 시간 안에 끝나는가"**를 같이 봅니다. 그래서 코드를 쓰기 전에 *이 방법이 얼마나 오래 걸릴지*를 어림하는 습관이 가장 중요합니다.

이 가이드의 예제는 모두 **파이썬**입니다. 「실행하기」를 눌러 바로 돌려 볼 수 있어요.

---

## 2. PyQuests 알고리즘 문제의 형식

PyQuests의 알고리즘 문제는 `solution` 함수를 작성하는 방식입니다. 입력은 **매개변수**로 들어오고, 답은 **return**으로 돌려줍니다. `print`가 아니라 `return`이라는 점을 꼭 기억하세요.

```run
def solution(nums):
    # 리스트의 합을 돌려준다
    total = 0
    for n in nums:
        total += n
    return total

# 채점기는 이렇게 함수를 불러서 결과를 비교합니다.
print(solution([1, 2, 3]))      # 6
print(solution([10, -5, 7]))    # 12
```

---

## 3. 시간복잡도 — Big-O

**입력이 n개일 때 대략 몇 번 일하는가**를 n으로 나타낸 것이 시간복잡도입니다. 상수나 작은 항은 버리고 가장 크게 자라는 부분만 씁니다. (`3n + 5` → `O(n)`)

| 표기 | 이름 | 예시 | n = 100,000일 때 연산 수 |
|---|---|---|---|
| `O(1)` | 상수 | 리스트 인덱스로 꺼내기 `a[3]` | 1 |
| `O(log n)` | 로그 | 이분탐색 | 약 17 |
| `O(n)` | 선형 | 리스트 한 바퀴 돌기 | 10만 |
| `O(n log n)` | | 정렬 `sorted()` | 약 170만 |
| `O(n²)` | 제곱 | 이중 for문 | 100억 (❌ 시간 초과) |
| `O(2ⁿ)` | 지수 | 모든 부분집합 | 셀 수 없음 |

### 파이썬 어림 규칙

파이썬은 **1초에 약 1,000만 ~ 2,000만 번**의 간단한 연산을 합니다. 그래서 입력 크기를 보면 쓸 수 있는 방법이 정해집니다.

| n의 크기 | 쓸 수 있는 시간복잡도 |
|---|---|
| n ≤ 10 | `O(n!)`, `O(2ⁿ)` — 모든 경우 다 해 보기 |
| n ≤ 1,000 | `O(n²)` — 이중 for문 |
| n ≤ 100,000 | `O(n log n)` — 정렬, 이분탐색 |
| n ≤ 10,000,000 | `O(n)` — 한 바퀴 |

> 문제를 읽으면 **입력 크기 제한부터** 보세요. "n ≤ 100,000"이라면 이중 for문은 처음부터 답이 아닙니다.

---

## 4. 직접 재 보기

같은 일을 `O(n²)`과 `O(n)`으로 했을 때 시간이 얼마나 차이 나는지 실행해 보세요. "리스트 안에 서로 같은 두 수가 있는가?"를 확인하는 코드입니다.

```run
import time

def has_duplicate_slow(nums):          # O(n²): 모든 쌍을 비교
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j]:
                return True
    return False

def has_duplicate_fast(nums):          # O(n): 본 숫자를 set에 기억
    seen = set()
    for n in nums:
        if n in seen:
            return True
        seen.add(n)
    return False

nums = list(range(3000))               # 중복이 없는 3000개

start = time.time()
has_duplicate_slow(nums)
print("O(n²):", round(time.time() - start, 3), "초")

start = time.time()
has_duplicate_fast(nums)
print("O(n): ", round(time.time() - start, 4), "초")
```

n이 3,000일 때도 차이가 크고, 10만이 되면 느린 쪽은 끝나지 않습니다.

---

## 5. 자주 쓰는 연산의 비용

| 연산 | 리스트 `list` | 집합 `set` · 딕셔너리 `dict` |
|---|---|---|
| 인덱스로 꺼내기 `a[i]` | `O(1)` | — |
| 맨 뒤에 넣기/빼기 `append`, `pop()` | `O(1)` | — |
| 맨 앞에 넣기/빼기 `insert(0, x)`, `pop(0)` | `O(n)` ⚠️ | — |
| 들어 있는지 확인 `x in ...` | `O(n)` ⚠️ | `O(1)` |
| 정렬 `sorted()` | `O(n log n)` | — |

⚠️ 표시가 시간 초과의 단골 원인입니다. `x in 리스트`를 for문 안에서 쓰면 `O(n²)`이 됩니다 → `set`으로 바꾸세요. 맨 앞에서 빼야 하면 `collections.deque`를 씁니다(5장).

---

## 6. 다른 사이트에서 문제를 풀 때: 입력 받기

백준처럼 **표준 입력**으로 데이터를 주는 사이트도 많습니다. 형식만 익혀 두세요. (아래 코드는 입력이 필요해서 여기서는 실행되지 않아요.)

```python
# 한 줄에 숫자 하나
n = int(input())

# 한 줄에 숫자 여러 개: "3 5 7"
a, b, c = map(int, input().split())

# 한 줄의 숫자들을 리스트로
nums = list(map(int, input().split()))

# n줄 입력
rows = [input() for _ in range(n)]
```

입력이 수십만 줄이면 `input()`이 느립니다. 이때는 `sys.stdin.readline`을 씁니다.

```python
import sys
input = sys.stdin.readline        # 이 한 줄로 input()이 빨라진다

n = int(input())
nums = [int(input()) for _ in range(n)]
```

> `sys.stdin.readline()`은 줄 끝의 `\n`까지 읽습니다. 문자열로 쓸 때는 `.strip()`을 붙이세요. 숫자로 바꾸는 `int()`는 알아서 무시합니다.

---

## 7. 문제를 푸는 순서

1. **입력 크기**를 보고 쓸 수 있는 시간복잡도를 정한다.
2. 손으로 작은 예제를 풀어 보며 **규칙**을 찾는다.
3. 이 가이드의 어떤 유형(정렬? 해시? 그래프?)인지 떠올린다.
4. 코드를 쓰고, **빈 입력·하나뿐인 입력·아주 큰 수** 같은 극단적인 경우를 넣어 본다.

```quiz
Q: 입력 크기가 n ≤ 100,000일 때 파이썬으로 시간 안에 풀기 어려운 방법은?
- 정렬 후 한 바퀴 돌기 O(n log n)
- 딕셔너리로 한 바퀴 돌기 O(n)
* 모든 쌍을 비교하는 이중 for문 O(n²)
- 이분탐색 O(log n)을 n번 O(n log n)
> n²이면 100억 번이라 1초에 1,000만~2,000만 번 정도 하는 파이썬으로는 시간 초과입니다.

Q: for문 안에서 `x in nums`를 반복해 느려졌다. 가장 좋은 고침은?
- nums를 튜플로 바꾼다
* nums를 set으로 바꿔서 확인한다
- for문을 while문으로 바꾼다
- nums를 정렬한다
> 리스트의 in은 O(n)이지만 set의 in은 O(1)이라 전체가 O(n²)에서 O(n)이 됩니다.
```
