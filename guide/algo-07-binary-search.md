---
id: ALGO_7_BINARY_SEARCH
title: 알고리즘 7. 이분탐색 — 반씩 버리며 찾기
category: algorithm
---
# 알고리즘 7. 이분탐색 — 반씩 버리며 찾기

**정렬된** 배열에서 가운데를 보고, 찾는 값이 어느 쪽에 있는지 판단해 **절반을 버리는** 방법입니다. 100만 개에서도 20번이면 찾습니다. `O(log n)`.

> 업다운 게임과 같습니다. 1~100 중 숫자를 맞힐 때 50부터 부르는 이유가 이분탐색입니다.

---

## 1. 기본 이분탐색

```run
def binary_search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1        # 왼쪽 절반(mid 포함)은 버린다
        else:
            hi = mid - 1        # 오른쪽 절반을 버린다
    return -1

nums = [1, 3, 5, 7, 9, 11, 13]
print(binary_search(nums, 9))    # 4
print(binary_search(nums, 4))    # -1
```

### 실수하기 쉬운 곳

- `while lo <= hi` — `<`로 쓰면 원소가 하나 남았을 때 확인하지 못합니다.
- `lo = mid + 1`, `hi = mid - 1` — `mid`로 두면 끝나지 않을 수 있습니다(무한 루프).
- **정렬되어 있어야** 합니다. 정렬이 안 되어 있으면 먼저 `sorted()`.

---

## 2. bisect — 파이썬 내장 이분탐색

`bisect` 모듈은 "어디에 끼워 넣어야 정렬이 유지되는가"를 알려 줍니다.

| 함수 | 돌려주는 값 |
|---|---|
| `bisect_left(a, x)` | x **이상**이 처음 나오는 위치 |
| `bisect_right(a, x)` | x **초과**가 처음 나오는 위치 |

```run
from bisect import bisect_left, bisect_right

a = [1, 2, 4, 4, 4, 7, 9]
print(bisect_left(a, 4))     # 2
print(bisect_right(a, 4))    # 5
print(bisect_right(a, 4) - bisect_left(a, 4))   # 4의 개수: 3

# 값 x가 있는지
x = 5
i = bisect_left(a, x)
print(i < len(a) and a[i] == x)   # False

# 범위 [3, 8] 안의 개수
print(bisect_right(a, 8) - bisect_left(a, 3))    # 4, 4, 4, 7 → 4
```

---

## 3. 대표 문제: 점수로 등급 매기기

경계값 목록이 정렬되어 있으면 `bisect`로 바로 구간을 찾습니다.

```run
from bisect import bisect_right

def grade(score):
    bounds = [60, 70, 80, 90]          # 이 점수 이상이면 다음 등급
    return "FDCBA"[bisect_right(bounds, score)]

print([grade(s) for s in [33, 60, 75, 89, 90, 100]])   # ['F', 'D', 'C', 'B', 'A', 'A']
```

---

## 4. 답을 이분탐색하기 (매개변수 탐색)

이분탐색의 진짜 힘은 **답 자체를 찾을 때** 나옵니다. "x로 가능한가?"를 판단할 수 있고, **x가 커질수록 가능 → 불가능(또는 반대)으로 한 번만 바뀌면** x를 이분탐색할 수 있습니다.

### 예: 나무 자르기

나무들을 높이 H로 자를 때 잘린 윗부분의 합이 M 이상이 되는 **가장 높은 H**는?

H가 높을수록 얻는 나무가 줄어듭니다 → "M 이상 얻을 수 있다"는 어느 H부터 거짓이 됩니다.

```run
def max_cut_height(trees, m):
    def enough(h):                      # 높이 h로 자르면 m 이상 얻나?
        return sum(t - h for t in trees if t > h) >= m

    lo, hi = 0, max(trees)
    answer = 0
    while lo <= hi:
        mid = (lo + hi) // 2
        if enough(mid):
            answer = mid                # 가능하다 → 더 높여 본다
            lo = mid + 1
        else:
            hi = mid - 1
    return answer

print(max_cut_height([20, 15, 10, 17], 7))   # 15
print(max_cut_height([4, 42, 40, 26, 46], 20))   # 36
```

H의 범위가 10억이어도 `enough`를 30번만 부르면 됩니다.

---

## 5. 언제 이분탐색을 떠올릴까

- "정렬된 배열에서 찾아라"
- "**최솟값의 최댓값**" / "**최댓값의 최솟값**"을 구하라
- 답의 범위가 엄청 큰데(10⁹ 이상) 입력 개수는 적당할 때
- "x 이상인 것 중 가장 작은 것" → `bisect_left`

```quiz
Q: 정렬된 a = [1, 3, 3, 3, 8]에서 bisect_left(a, 3)과 bisect_right(a, 3)의 값은?
- 1, 3
* 1, 4
- 2, 4
- 0, 4
> bisect_left는 3 이상이 처음 나오는 1, bisect_right는 3을 넘는 값이 처음 나오는 4입니다. 차이 3이 3의 개수입니다.

Q: 1,000,000개의 정렬된 수에서 이분탐색으로 값을 찾을 때 최대 비교 횟수에 가장 가까운 것은?
- 1,000
- 1,000,000
* 20
- 500,000
> 매번 절반씩 버리므로 log₂(1,000,000) ≈ 20번입니다.
```
