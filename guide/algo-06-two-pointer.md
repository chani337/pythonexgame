---
id: ALGO_6_TWO_POINTER
title: 알고리즘 6. 투포인터와 슬라이딩윈도우
category: algorithm
---
# 알고리즘 6. 투포인터와 슬라이딩윈도우

배열에서 **두 위치(포인터)를 움직이며** 답을 찾는 방법입니다. 이중 for문 `O(n²)`을 `O(n)`으로 줄여 줍니다.

| 방법 | 포인터 움직임 | 언제 |
|---|---|---|
| 양 끝 투포인터 | 왼쪽은 오른쪽으로, 오른쪽은 왼쪽으로 | **정렬된** 배열에서 두 수 찾기, 회문 |
| 슬라이딩 윈도우 | 둘 다 오른쪽으로 | **연속된 구간**의 합·길이·개수 |

---

## 1. 양 끝 투포인터: 정렬된 배열에서 두 수의 합

정렬되어 있으면, 합이 작을 때는 왼쪽을 키우고 클 때는 오른쪽을 줄이면 됩니다.

```run
def two_sum_sorted(nums, target):
    left, right = 0, len(nums) - 1
    while left < right:
        s = nums[left] + nums[right]
        if s == target:
            return [left, right]
        if s < target:
            left += 1          # 합을 키운다
        else:
            right -= 1         # 합을 줄인다
    return []

print(two_sum_sorted([1, 3, 4, 6, 8, 11], 10))   # [2, 3] (4+6)
```

> 왜 놓치지 않을까요? 합이 target보다 작으면 `nums[left]`는 **가장 큰 짝(nums[right])과 더해도** 모자라므로 더 볼 필요가 없습니다. 그래서 left를 버려도 안전합니다.

---

## 2. 양 끝 투포인터: 물을 가장 많이 담는 통

두 막대 사이에 담기는 물은 `(거리) × (낮은 막대 높이)`입니다. **낮은 쪽을 안으로 옮겨야** 더 커질 가능성이 있습니다.

```run
def max_area(height):
    left, right = 0, len(height) - 1
    best = 0
    while left < right:
        area = (right - left) * min(height[left], height[right])
        best = max(best, area)
        if height[left] < height[right]:
            left += 1
        else:
            right -= 1
    return best

print(max_area([1, 8, 6, 2, 5, 4, 8, 3, 7]))   # 49
```

---

## 3. 고정 길이 슬라이딩 윈도우: 연속 k개의 최대 합

창문을 한 칸 밀 때마다 **들어오는 값을 더하고 나가는 값을 빼면** 매번 다시 더할 필요가 없습니다.

```run
def max_sum_k(nums, k):
    window = sum(nums[:k])
    best = window
    for i in range(k, len(nums)):
        window += nums[i] - nums[i - k]    # 들어오는 값 - 나가는 값
        best = max(best, window)
    return best

print(max_sum_k([2, 1, 5, 1, 3, 2], 3))   # 9 (5+1+3)
```

---

## 4. 길이가 변하는 윈도우: 합이 target 이상인 가장 짧은 구간

오른쪽을 늘리다가 조건을 만족하면, **만족하는 동안 왼쪽을 줄여** 가장 짧게 만듭니다. 양수만 있을 때 쓸 수 있습니다.

```run
def min_len_subarray(nums, target):
    left = 0
    total = 0
    best = float("inf")
    for right, x in enumerate(nums):
        total += x
        while total >= target:            # 조건을 만족하는 동안 줄여 본다
            best = min(best, right - left + 1)
            total -= nums[left]
            left += 1
    return 0 if best == float("inf") else best

print(min_len_subarray([2, 3, 1, 2, 4, 3], 7))   # 2 ([4, 3])
print(min_len_subarray([1, 1, 1], 5))            # 0 (없음)
```

---

## 5. 윈도우 + 해시: 중복 없는 가장 긴 부분 문자열

윈도우 안 글자의 개수를 세다가 중복이 생기면 왼쪽을 줄입니다.

```run
def longest_unique(s):
    count = {}
    left = 0
    best = 0
    for right, ch in enumerate(s):
        count[ch] = count.get(ch, 0) + 1
        while count[ch] > 1:              # 중복이 사라질 때까지
            count[s[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best

print(longest_unique("abcabcbb"))   # 3 ("abc")
print(longest_unique("bbbbb"))      # 1
print(longest_unique("pwwkew"))     # 3 ("wke")
```

---

## 6. 시간복잡도가 O(n)인 이유

while문이 for문 안에 있어서 `O(n²)` 같아 보이지만, **left와 right는 각각 끝까지 한 번씩만** 움직입니다. 두 포인터가 움직이는 총 횟수가 2n이라 `O(n)`입니다.

```quiz
Q: 정렬된 배열에서 양 끝 투포인터로 두 수의 합을 찾을 때, 합이 target보다 작으면?
* 왼쪽 포인터를 오른쪽으로 옮긴다
- 오른쪽 포인터를 왼쪽으로 옮긴다
- 두 포인터를 모두 옮긴다
- 처음부터 다시 시작한다
> 합을 키워야 하므로 더 큰 값 쪽으로 왼쪽 포인터를 옮깁니다.

Q: 슬라이딩 윈도우로 연속 k개의 합을 갱신할 때 한 칸 밀며 하는 일은?
- 윈도우 안의 k개를 다시 모두 더한다
* 새로 들어온 값을 더하고 빠져나간 값을 뺀다
- 윈도우를 정렬한다
- 최댓값만 더한다
> 매번 다시 더하면 O(nk)이지만, 들어온 값 - 나간 값만 반영하면 O(n)입니다.
```
