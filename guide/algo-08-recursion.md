---
id: ALGO_8_RECURSION
title: 알고리즘 8. 재귀와 백트래킹
category: algorithm
---
# 알고리즘 8. 재귀와 백트래킹

**재귀**는 함수가 자기 자신을 부르는 것입니다. 큰 문제를 **같은 모양의 작은 문제**로 나눌 수 있을 때 씁니다. **백트래킹**은 재귀로 가능한 경우를 하나씩 만들어 보다가, 안 되는 길이면 **되돌아가는(back-track)** 방법입니다.

---

## 1. 재귀의 두 가지 규칙

1. **멈추는 조건(기저 사례)**이 반드시 있어야 합니다. 없으면 끝없이 불러서 에러(`RecursionError`)가 납니다.
2. 자기 자신을 부를 때는 **문제가 작아져야** 합니다.

```run
def factorial(n):
    if n <= 1:               # 1. 멈추는 조건
        return 1
    return n * factorial(n - 1)   # 2. 더 작은 문제

print(factorial(5))          # 120

def digit_sum(n):            # 각 자리 숫자의 합
    if n < 10:
        return n
    return n % 10 + digit_sum(n // 10)

print(digit_sum(9875))       # 29
```

### 호출이 쌓이는 모습

`factorial(3)` → `3 * factorial(2)` → `3 * 2 * factorial(1)` → `3 * 2 * 1`. 부른 함수들은 답이 나올 때까지 **스택**에 쌓여 기다립니다.

> 파이썬은 기본으로 1,000단계 정도까지만 재귀를 허용합니다. 깊이가 수만이 되는 문제는 `sys.setrecursionlimit(10**6)`을 쓰거나 반복문으로 바꿉니다.

---

## 2. 같은 계산을 반복하면 느리다

피보나치를 재귀로 그대로 쓰면 같은 값을 수없이 다시 계산합니다(`O(2ⁿ)`). **한 번 계산한 값을 기억**하면(메모이제이션) `O(n)`이 됩니다. 이 생각이 10장의 DP로 이어집니다.

```run
from functools import lru_cache

calls = 0
def fib_slow(n):
    global calls
    calls += 1
    if n < 2:
        return n
    return fib_slow(n - 1) + fib_slow(n - 2)

print(fib_slow(25), "호출 횟수:", calls)

@lru_cache(maxsize=None)          # 결과를 기억해 두는 장식
def fib_fast(n):
    if n < 2:
        return n
    return fib_fast(n - 1) + fib_fast(n - 2)

print(fib_fast(90))               # 바로 나온다
```

---

## 3. 백트래킹: 모든 경우 만들기

**고르기 → 다음 단계로 → 되돌리기**의 세 줄이 핵심입니다.

### 부분집합 (각 원소를 넣거나 빼거나)

```run
def subsets(nums):
    result = []
    picked = []

    def go(i):
        if i == len(nums):               # 끝까지 결정했다
            result.append(picked[:])     # 복사해서 저장! (그냥 넣으면 나중에 바뀐다)
            return
        picked.append(nums[i])           # i번째를 넣는 경우
        go(i + 1)
        picked.pop()                     # 되돌리기
        go(i + 1)                        # i번째를 빼는 경우

    go(0)
    return result

print(subsets([1, 2, 3]))
```

### 순열 (순서를 다르게 늘어놓기)

```run
def permutations(nums):
    result = []
    picked = []
    used = [False] * len(nums)

    def go():
        if len(picked) == len(nums):
            result.append(picked[:])
            return
        for i in range(len(nums)):
            if used[i]:
                continue
            used[i] = True
            picked.append(nums[i])
            go()
            picked.pop()               # 되돌리기
            used[i] = False

    go()
    return result

print(permutations([1, 2, 3]))
```

> 직접 구현을 연습한 뒤에는 `itertools.permutations`, `itertools.combinations`를 써도 됩니다.

```run
from itertools import combinations, permutations

print(list(combinations([1, 2, 3, 4], 2)))   # 순서 상관없이 2개 고르기
print(len(list(permutations("abcd", 2))))    # 순서 있게 2개: 12
```

---

## 4. 가지치기: 안 될 길은 일찍 포기

**합이 target이 되는 조합의 개수**를 구합니다. 이미 합이 target을 넘었으면 더 볼 필요가 없습니다(양수일 때).

```run
def count_combinations(nums, target):
    nums = sorted(nums)
    count = 0

    def go(start, total):
        nonlocal count
        if total == target:
            count += 1
            return
        for i in range(start, len(nums)):
            if total + nums[i] > target:   # 가지치기: 정렬했으니 뒤는 더 크다
                break
            go(i + 1, total + nums[i])

    go(0, 0)
    return count

print(count_combinations([10, 1, 2, 7, 6, 5], 8))   # 1+2+5, 1+7, 2+6 → 3
```

---

## 5. 대표 문제: N-Queen

N×N 체스판에 퀸 N개를 서로 공격하지 않게 놓는 방법의 수입니다. **한 줄에 하나씩** 놓으면서, 같은 열이나 대각선에 이미 퀸이 있으면 그 칸은 건너뜁니다.

```run
def n_queens(n):
    cols, diag1, diag2 = set(), set(), set()
    count = 0

    def place(row):
        nonlocal count
        if row == n:
            count += 1
            return
        for c in range(n):
            if c in cols or (row - c) in diag1 or (row + c) in diag2:
                continue                    # 공격받는 칸
            cols.add(c); diag1.add(row - c); diag2.add(row + c)
            place(row + 1)
            cols.remove(c); diag1.remove(row - c); diag2.remove(row + c)

    place(0)
    return count

print([n_queens(n) for n in range(1, 9)])   # [1, 0, 0, 2, 10, 4, 40, 92]
```

> 같은 대각선 위의 칸은 `행 - 열`(↘ 방향) 또는 `행 + 열`(↙ 방향)이 같습니다.

```quiz
Q: 재귀 함수에 멈추는 조건이 없으면 어떻게 되나요?
- 자동으로 0을 돌려준다
- 한 번만 실행된다
* 끝없이 자신을 불러 RecursionError가 난다
- 문법 에러로 실행되지 않는다
> 기저 사례가 없으면 호출이 계속 쌓여 최대 깊이를 넘어 RecursionError가 납니다.

Q: 백트래킹에서 picked.append(x); go(); 다음에 picked.pop()을 하는 이유는?
- 메모리를 아끼려고
* 다음 경우를 시도하기 전에 방금 고른 것을 되돌리려고
- 정렬을 유지하려고
- 재귀 깊이를 줄이려고
> 하나의 picked 리스트를 모든 경우가 같이 쓰므로, 한 갈래를 다 본 뒤 원래 상태로 되돌려야 다른 갈래를 볼 수 있습니다.
```
