---
id: ALGO_10_DP
title: 알고리즘 10. 동적 계획법 (DP)
category: algorithm
---
# 알고리즘 10. 동적 계획법 (DP)

DP(Dynamic Programming)는 **작은 문제의 답을 표에 적어 두고, 그걸 이용해 큰 문제의 답을 만드는** 방법입니다. 8장의 메모이제이션을 반복문으로 정리한 것이라고 생각하면 됩니다.

DP 문제를 푸는 순서는 항상 같습니다.

1. **`dp[i]`가 무엇을 뜻하는지** 한 문장으로 정한다. (가장 중요!)
2. `dp[i]`를 **더 작은 칸들로 만드는 식**(점화식)을 찾는다.
3. **처음 몇 칸**(초기값)을 채운다.
4. 작은 칸부터 큰 칸으로 채운다.

---

## 1. 계단 오르기

한 번에 1칸 또는 2칸 오를 수 있을 때 n칸을 오르는 방법의 수.

1. `dp[i]` = i번째 칸에 도착하는 방법의 수
2. i칸에는 i-1칸에서 1칸 오르거나, i-2칸에서 2칸 올라 도착 → `dp[i] = dp[i-1] + dp[i-2]`
3. `dp[1] = 1`, `dp[2] = 2`

```run
def stairs(n):
    if n <= 2:
        return n
    dp = [0] * (n + 1)
    dp[1], dp[2] = 1, 2
    for i in range(3, n + 1):
        dp[i] = dp[i - 1] + dp[i - 2]
    return dp[n]

print([stairs(n) for n in range(1, 11)])   # [1, 2, 3, 5, 8, 13, 21, 34, 55, 89]
```

---

## 2. 동전 문제 (그리디가 틀렸던 것)

동전 `[1, 3, 4]`로 금액 m을 만드는 **최소 동전 수**.

1. `dp[x]` = x원을 만드는 최소 동전 수
2. 마지막에 동전 c를 썼다면 나머지는 `x - c`원 → `dp[x] = min(dp[x - c] + 1)` (모든 c에 대해)
3. `dp[0] = 0`, 나머지는 "아직 못 만듦" = 무한대

```run
def min_coins(coins, m):
    INF = float("inf")
    dp = [0] + [INF] * m
    for x in range(1, m + 1):
        for c in coins:
            if c <= x and dp[x - c] + 1 < dp[x]:
                dp[x] = dp[x - c] + 1
    return dp[m] if dp[m] != INF else -1

print(min_coins([1, 3, 4], 6))    # 2 (3+3)
print(min_coins([2], 3))          # -1 (만들 수 없음)
print(min_coins([1, 5, 10, 25], 63))   # 6
```

---

## 3. 이웃한 집은 털 수 없는 도둑

일렬로 놓인 집의 돈 중, **이웃한 두 집을 같이 고를 수 없을 때** 최대 합.

1. `dp[i]` = 0~i번째 집까지 봤을 때 최대 금액
2. i번째 집을 털면 i-1은 못 턴다 → `dp[i-2] + money[i]`, 안 털면 `dp[i-1]` → 둘 중 큰 것
3. `dp[0] = money[0]`, `dp[1] = max(money[0], money[1])`

```run
def rob(money):
    if len(money) == 1:
        return money[0]
    dp = [0] * len(money)
    dp[0] = money[0]
    dp[1] = max(money[0], money[1])
    for i in range(2, len(money)):
        dp[i] = max(dp[i - 1], dp[i - 2] + money[i])
    return dp[-1]

print(rob([2, 7, 9, 3, 1]))   # 12 (2+9+1)
print(rob([5, 1, 1, 5]))      # 10 (5+5)
```

---

## 4. 가장 긴 증가하는 부분 수열 (LIS)

`[10, 9, 2, 5, 3, 7, 101, 18]`에서 순서를 지키며 고른 증가 수열 중 가장 긴 것의 길이.

1. `dp[i]` = **i번째 원소로 끝나는** 가장 긴 증가 수열의 길이
2. 앞의 j 중 `nums[j] < nums[i]`인 것 뒤에 붙일 수 있다 → `dp[i] = max(dp[j]) + 1`
3. 모두 1로 시작 (자기 혼자)

```run
def lis(nums):
    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)

print(lis([10, 9, 2, 5, 3, 7, 101, 18]))   # 4 (2, 3, 7, 18)
```

> 답이 `dp[-1]`이 아니라 `max(dp)`인 점에 주의하세요. `dp`의 뜻을 "i로 끝나는"으로 정했기 때문입니다.

---

## 5. 2차원 DP: 격자 길 찾기와 LCS

### 격자에서 오른쪽·아래로만 가는 경로의 수

`dp[r][c] = dp[r-1][c] + dp[r][c-1]` (위에서 오거나 왼쪽에서 오거나)

```run
def paths(n, m, blocked=()):
    dp = [[0] * m for _ in range(n)]
    dp[0][0] = 1
    for r in range(n):
        for c in range(m):
            if (r, c) in blocked:
                dp[r][c] = 0
                continue
            if r > 0:
                dp[r][c] += dp[r - 1][c]
            if c > 0:
                dp[r][c] += dp[r][c - 1]
    return dp[n - 1][m - 1]

print(paths(3, 3))                  # 6
print(paths(3, 3, blocked={(1, 1)}))   # 2
```

### 최장 공통 부분 수열 (LCS)

두 문자열에서 순서를 지키며 공통으로 고를 수 있는 가장 긴 길이. `dp[i][j]` = a의 앞 i글자와 b의 앞 j글자의 LCS.

```run
def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1          # 같은 글자: 대각선 + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])  # 한쪽 글자를 버린다
    return dp[len(a)][len(b)]

print(lcs("ACAYKP", "CAPCAK"))   # 4 (ACAK)
```

---

## 6. 0/1 배낭 문제

무게 제한 W인 가방에 물건(무게, 가치)을 **하나씩만** 넣을 때 가치의 최대 합. `dp[w]` = 무게 w까지 넣었을 때 최대 가치. 같은 물건을 두 번 쓰지 않도록 **w를 큰 쪽부터** 줄여 가며 갱신합니다.

```run
def knapsack(items, W):
    dp = [0] * (W + 1)
    for weight, value in items:
        for w in range(W, weight - 1, -1):     # 뒤에서부터!
            dp[w] = max(dp[w], dp[w - weight] + value)
    return dp[W]

print(knapsack([(6, 13), (4, 8), (3, 6), (5, 12)], 7))   # 14 (4+3)
```

```quiz
Q: DP 문제를 풀 때 가장 먼저 정해야 하는 것은?
- 반복문의 개수
* dp[i]가 무엇을 뜻하는지
- 재귀를 쓸지 말지
- 입력을 받는 방법
> dp[i]의 뜻이 정해져야 점화식과 초기값, 최종 답(dp[n]인지 max(dp)인지)이 정해집니다.

Q: 계단을 1칸 또는 2칸씩 오를 때의 점화식은?
- dp[i] = dp[i-1] + 1
* dp[i] = dp[i-1] + dp[i-2]
- dp[i] = dp[i-1] * 2
- dp[i] = max(dp[i-1], dp[i-2])
> i칸에는 i-1칸에서 1칸, 또는 i-2칸에서 2칸 올라 도착하므로 두 경우의 수를 더합니다.
```
