---
id: ALGO_9_GREEDY
title: 알고리즘 9. 그리디 — 지금 가장 좋은 선택
category: algorithm
---
# 알고리즘 9. 그리디 — 지금 가장 좋은 선택

그리디(탐욕법)는 **매 순간 가장 좋아 보이는 것을 고르는** 방법입니다. 코드는 짧지만, **그 선택이 정말 전체 최선인지**를 확인해야 합니다. 대부분 "정렬한 뒤 앞에서부터 고르기" 모양입니다.

---

## 1. 거스름돈: 큰 동전부터

동전이 500, 100, 50, 10원처럼 **큰 단위가 작은 단위의 배수**이면, 큰 동전부터 최대한 쓰는 것이 항상 최소 개수입니다.

```run
def change(money):
    count = 0
    for coin in [500, 100, 50, 10]:
        count += money // coin
        money %= coin
    return count

print(change(1260))    # 500×2 + 100×2 + 50×1 + 10×1 = 6개
```

### 그리디가 틀리는 경우

동전이 `[1, 3, 4]`이고 6원을 만들면, 그리디는 4+1+1(3개)를 고르지만 정답은 3+3(2개)입니다. 이런 경우는 10장의 **DP**로 풉니다.

```run
def greedy(money, coins):
    count = 0
    for coin in sorted(coins, reverse=True):
        count += money // coin
        money %= coin
    return count

print(greedy(6, [1, 3, 4]))   # 3 ← 틀린 답 (정답 2)
```

> 그리디를 쓰기 전에 **반례가 없는지** 작은 예로 꼭 손으로 확인하세요.

---

## 2. 회의실 배정: 일찍 끝나는 것부터

한 회의실에서 겹치지 않게 **가장 많은 회의**를 하려면, **끝나는 시간이 빠른 회의부터** 고릅니다. 일찍 끝날수록 뒤에 남는 시간이 많기 때문입니다.

```run
def max_meetings(meetings):
    meetings.sort(key=lambda m: (m[1], m[0]))   # 끝나는 시간, 같으면 시작 시간
    count = 0
    end = 0
    for s, e in meetings:
        if s >= end:            # 앞 회의가 끝난 뒤 시작
            count += 1
            end = e
    return count

print(max_meetings([(1, 4), (3, 5), (0, 6), (5, 7), (3, 8), (5, 9),
                    (6, 10), (8, 11), (8, 12), (2, 13), (12, 14)]))   # 4
```

> "시작이 빠른 것부터"나 "짧은 것부터"는 반례가 있습니다. 끝나는 시간 기준이 맞습니다.

---

## 3. 줄 서기: 짧은 사람부터

ATM 앞에 선 사람들이 걸리는 시간이 주어질 때 **모두가 기다리는 시간의 합**을 최소로 하려면, 빨리 끝나는 사람이 앞에 서면 됩니다.

```run
def min_total_wait(times):
    total = 0
    elapsed = 0
    for t in sorted(times):
        elapsed += t          # 이 사람이 끝나는 시각 = 기다린 시간
        total += elapsed
    return total

print(min_total_wait([3, 1, 4, 3, 2]))   # 1, 3, 6, 9, 13 → 32
```

---

## 4. 큰 수 만들기: 앞자리가 클수록

숫자 문자열에서 k개를 지워 **가장 큰 수**를 만듭니다. 앞에서부터 보면서, 지금 숫자보다 **작은 숫자가 바로 앞에 있으면 지웁니다**(앞자리가 클수록 큰 수). 5장의 스택을 같이 씁니다.

```run
def biggest(number, k):
    stack = []
    for d in number:
        while k and stack and stack[-1] < d:
            stack.pop()
            k -= 1
        stack.append(d)
    if k:                      # 아직 덜 지웠으면 뒤에서 지운다
        stack = stack[:-k]
    return "".join(stack)

print(biggest("1924", 2))         # 94
print(biggest("1231234", 3))      # 3234
print(biggest("4177252841", 4))   # 775841
```

---

## 5. 구명보트: 가장 무거운 사람과 가장 가벼운 사람

보트에 최대 2명, 무게 제한 limit. **가장 무거운 사람은 가장 가벼운 사람과 같이 탈 수 있으면 태우고, 안 되면 혼자** 태웁니다. 정렬 + 6장의 투포인터입니다.

```run
def boats(people, limit):
    people.sort()
    left, right = 0, len(people) - 1
    count = 0
    while left <= right:
        if people[left] + people[right] <= limit:
            left += 1             # 가벼운 사람도 같이 탄다
        right -= 1                # 무거운 사람은 반드시 탄다
        count += 1
    return count

print(boats([70, 50, 80, 50], 100))   # 3
print(boats([70, 80, 50], 100))       # 3
```

---

## 6. 그리디를 떠올리는 신호

- "최소 개수", "최대 개수"를 묻는데 입력이 커서 모든 경우를 볼 수 없다
- **정렬하고 보니** 앞에서부터 고르면 될 것 같다
- 지금의 선택이 **나중 선택을 방해하지 않는다**

```quiz
Q: 겹치지 않게 회의를 최대한 많이 고르는 그리디 기준은?
- 시작 시간이 빠른 회의부터
- 회의 시간이 짧은 회의부터
* 끝나는 시간이 빠른 회의부터
- 회의 시간이 긴 회의부터
> 일찍 끝나는 회의를 고를수록 남은 시간이 가장 많이 남아 더 많은 회의를 넣을 수 있습니다.

Q: 동전 [1, 3, 4]로 6원을 만드는 최소 개수를 큰 동전부터 고르는 그리디로 구하면?
- 정답 2를 구한다
* 3이 나와 틀린다
- 1이 나온다
- 만들 수 없다고 나온다
> 4+1+1로 3개가 나오지만 정답은 3+3의 2개입니다. 큰 단위가 작은 단위의 배수가 아니면 DP로 풉니다.
```
