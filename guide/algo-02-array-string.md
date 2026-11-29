---
id: ALGO_2_ARRAY_STRING
title: 알고리즘 2. 배열과 문자열 다루기 — 누적합까지
category: algorithm
---
# 알고리즘 2. 배열과 문자열 다루기 — 누적합까지

코딩테스트 문제의 절반은 결국 **리스트(배열)와 문자열을 한 바퀴 돌며 무언가를 세거나 고르는 일**입니다. 이 장의 도구들은 이후 모든 장의 기본기입니다.

---

## 1. 한 바퀴 돌면서 기억하기

최댓값, 합계, 개수처럼 **답이 하나의 값**이면, 변수 하나를 두고 한 바퀴 돌며 갱신합니다. `O(n)`입니다.

```run
def solution(nums):
    best = nums[0]            # 첫 값으로 시작 (0으로 시작하면 음수만 있을 때 틀림!)
    for n in nums[1:]:
        if n > best:
            best = n
    return best

print(solution([3, 9, 2, 7]))     # 9
print(solution([-5, -2, -8]))     # -2
```

> 최댓값의 시작값을 `0`으로 두는 실수가 정말 흔합니다. **첫 원소**나 `float('-inf')`로 시작하세요.

---

## 2. 인덱스가 필요할 때: enumerate

값과 위치가 둘 다 필요하면 `range(len(...))` 대신 `enumerate`가 깔끔합니다.

```run
nums = [4, 8, 15, 16, 23, 42]

# 짝수가 처음 나오는 위치
for i, n in enumerate(nums):
    if n % 2 == 0:
        print("첫 짝수:", n, "위치:", i)
        break

# 인접한 두 값의 차이 (i와 i+1을 같이 볼 때는 range를 씁니다)
diffs = [nums[i + 1] - nums[i] for i in range(len(nums) - 1)]
print(diffs)
```

---

## 3. 문자열 뒤집기와 회문

파이썬 문자열은 슬라이싱 `[::-1]`로 뒤집습니다. 앞뒤가 같은 **회문(palindrome)** 문제가 자주 나옵니다.

```run
def is_palindrome(s):
    # 알파벳과 숫자만 남기고 소문자로 (문제에 따라 다름)
    cleaned = "".join(ch.lower() for ch in s if ch.isalnum())
    return cleaned == cleaned[::-1]

print(is_palindrome("level"))                          # True
print(is_palindrome("A man, a plan, a canal: Panama"))  # True
print(is_palindrome("hello"))                          # False
```

### 문자열은 바꿀 수 없다

`s[0] = "A"`는 에러입니다. 여러 글자를 고쳐야 하면 **리스트로 바꿔 고친 뒤 `join`**으로 다시 합칩니다. 반복문 안에서 `s += ...`를 수만 번 하는 것도 느리니, 리스트에 모아 마지막에 `"".join(...)` 하세요.

```run
s = "hello world"
chars = list(s)
chars[0] = "H"
chars[6] = "W"
print("".join(chars))          # Hello World

words = s.split()              # 공백으로 나누기
print(" ".join(w[::-1] for w in words))   # 단어마다 뒤집기: olleh dlrow
```

---

## 4. 글자 세기

알파벳 소문자만 나온다면 길이 26짜리 리스트로 셀 수 있습니다. (일반적인 경우는 4장의 `Counter`)

```run
def count_letters(s):
    count = [0] * 26
    for ch in s:
        count[ord(ch) - ord("a")] += 1       # 'a'→0, 'b'→1, ...
    return count

c = count_letters("banana")
for i, n in enumerate(c):
    if n:
        print(chr(ord("a") + i), n)
```

---

## 5. 누적합 (Prefix Sum)

"i번째부터 j번째까지의 합"을 **여러 번** 물어보는 문제가 있습니다. 매번 더하면 질문마다 `O(n)`이지만, **미리 앞에서부터의 합을 만들어 두면** 질문마다 `O(1)`입니다.

```
nums   =    [3, 1, 4, 1, 5]
prefix = [0, 3, 4, 8, 9, 14]      prefix[k] = 앞의 k개의 합

i~j 구간의 합 = prefix[j + 1] - prefix[i]
```

```run
def build_prefix(nums):
    prefix = [0]
    for n in nums:
        prefix.append(prefix[-1] + n)
    return prefix

nums = [3, 1, 4, 1, 5, 9, 2, 6]
prefix = build_prefix(nums)

def range_sum(i, j):            # nums[i] + ... + nums[j]
    return prefix[j + 1] - prefix[i]

print(range_sum(0, 2))   # 3+1+4 = 8
print(range_sum(2, 5))   # 4+1+5+9 = 19
print(range_sum(7, 7))   # 6
```

> 누적합은 "구간의 합", "연속된 k개의 합 중 최대" 같은 문제에서 이중 for문을 한 바퀴로 줄여 줍니다.

---

## 6. 2차원 배열

격자(지도) 문제는 리스트 안의 리스트로 표현합니다. **만들 때 `[[0] * m] * n`을 쓰면 안 됩니다** — 모든 줄이 같은 리스트를 가리킵니다.

```run
n, m = 3, 4
wrong = [[0] * m] * n
wrong[0][0] = 1
print(wrong)        # 세 줄이 다 바뀐다!

grid = [[0] * m for _ in range(n)]   # 올바른 방법
grid[0][0] = 1
print(grid)

# 상하좌우 이웃 돌기 (그래프 장에서 계속 씁니다)
r, c = 1, 1
for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
    nr, nc = r + dr, c + dc
    if 0 <= nr < n and 0 <= nc < m:
        print("이웃:", nr, nc)
```

```quiz
Q: nums = [2, 5, 1, 3]의 누적합 prefix = [0, 2, 7, 8, 11]일 때, nums[1]부터 nums[3]까지의 합은?
- prefix[3] - prefix[1]
* prefix[4] - prefix[1]
- prefix[4] - prefix[0]
- prefix[3] - prefix[0]
> i~j 구간의 합은 prefix[j+1] - prefix[i]입니다. 11 - 2 = 9 (5+1+3).

Q: 3×3 격자를 만드는 올바른 코드는?
- [[0] * 3] * 3
* [[0] * 3 for _ in range(3)]
- [0] * 9
- [[0, 0, 0]] * 3
> [[0]*3]*3과 [[0,0,0]]*3은 같은 줄 하나를 세 번 가리켜서 한 칸을 바꾸면 세 줄이 다 바뀝니다.
```
