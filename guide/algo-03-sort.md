---
id: ALGO_3_SORT
title: 알고리즘 3. 정렬 — 기준을 정하는 법
category: algorithm
---
# 알고리즘 3. 정렬 — 기준을 정하는 법

정렬은 그 자체로도 자주 나오지만, **정렬해 두면 쉬워지는 문제**가 훨씬 많습니다. 파이썬의 정렬은 `O(n log n)`이고, 직접 구현할 일은 거의 없습니다. 중요한 건 **정렬 기준을 정확히 쓰는 것**입니다.

---

## 1. sorted와 sort

| | `sorted(리스트)` | `리스트.sort()` |
|---|---|---|
| 결과 | **새 리스트**를 돌려줌 | 원래 리스트를 바꿈, `None`을 돌려줌 |
| 쓸 수 있는 대상 | 문자열, 튜플, 딕셔너리 등 모두 | 리스트만 |

```run
nums = [5, 2, 9, 1]
print(sorted(nums))                 # [1, 2, 5, 9]
print(sorted(nums, reverse=True))   # [9, 5, 2, 1]
print(nums)                         # 원래 그대로 [5, 2, 9, 1]

result = nums.sort()
print(result)                       # None  ← 흔한 실수: x = nums.sort()
print(nums)                         # [1, 2, 5, 9]

print(sorted("banana"))             # 글자 리스트
print("".join(sorted("banana")))    # aaabnn
```

---

## 2. key — 무엇을 기준으로?

`key`에는 **원소 하나를 받아 비교할 값을 돌려주는 함수**를 넣습니다.

```run
words = ["banana", "kiwi", "apple", "fig"]

print(sorted(words, key=len))           # 길이순
print(sorted(words, key=lambda w: w[-1]))   # 마지막 글자순

students = [("민수", 85), ("서연", 92), ("지훈", 78)]
print(sorted(students, key=lambda s: s[1], reverse=True))  # 점수 높은 순
```

---

## 3. 기준이 여러 개일 때: 튜플로

"점수 높은 순, 점수가 같으면 이름 가나다순"처럼 기준이 여러 개면 **key가 튜플을 돌려주게** 합니다. 튜플은 앞 원소부터 차례로 비교됩니다. 숫자 기준을 반대로 하려면 **앞에 `-`**를 붙입니다.

```run
students = [("민수", 85), ("서연", 92), ("지훈", 85), ("가은", 92)]

ranked = sorted(students, key=lambda s: (-s[1], s[0]))
for name, score in ranked:
    print(score, name)
# 92 가은 / 92 서연 / 85 민수 / 85 지훈
```

> 문자열은 `-`를 붙일 수 없습니다. 문자열을 내림차순으로 해야 하면 **정렬을 두 번** 합니다: 덜 중요한 기준으로 먼저, 중요한 기준으로 나중에. 파이썬 정렬은 같은 값끼리 원래 순서를 지키기(stable) 때문에 가능합니다.

---

## 4. 딕셔너리 정렬

```run
score = {"민수": 85, "서연": 92, "지훈": 78}

# 키(이름)순
print(sorted(score))

# 값(점수) 높은 순으로 (이름, 점수) 쌍
for name, s in sorted(score.items(), key=lambda kv: kv[1], reverse=True):
    print(name, s)
```

---

## 5. 정렬하면 쉬워지는 문제들

### 가장 가까운 두 수의 차이

모든 쌍을 비교하면 `O(n²)`입니다. **정렬하면 가장 가까운 수는 바로 옆에** 있으므로 이웃끼리만 보면 됩니다. `O(n log n)`.

```run
def solution(nums):
    nums = sorted(nums)
    return min(nums[i + 1] - nums[i] for i in range(len(nums) - 1))

print(solution([40, 3, 17, 25, 14]))    # 3 (14와 17)
```

### 구간 합치기

시작점으로 정렬하면, 앞 구간과 겹치는지만 보면서 한 바퀴에 합칠 수 있습니다.

```run
def merge(intervals):
    intervals.sort(key=lambda x: x[0])
    merged = [intervals[0]]
    for start, end in intervals[1:]:
        if start <= merged[-1][1]:                 # 겹친다
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged

print(merge([[1, 3], [8, 10], [2, 6], [15, 18]]))   # [[1, 6], [8, 10], [15, 18]]
```

### 애너그램 (철자 바꾸기) 확인

두 단어를 정렬했을 때 같으면 같은 글자들로 이루어진 것입니다.

```run
print(sorted("listen") == sorted("silent"))   # True
print(sorted("apple") == sorted("paple"))     # True
print(sorted("rat") == sorted("car"))         # False
```

---

## 6. 정렬 알고리즘을 직접 짠다면

시험에서 "정렬 함수를 쓰지 말고"라는 조건이 붙을 때를 위해 가장 간단한 것 하나만 알아 둡니다. **삽입 정렬**은 `O(n²)`이지만 이해하기 쉽습니다.

```run
def insertion_sort(a):
    a = a[:]                      # 원본은 두고 복사본을 정렬
    for i in range(1, len(a)):
        x = a[i]
        j = i - 1
        while j >= 0 and a[j] > x:  # x보다 큰 것들을 한 칸씩 뒤로
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x
    return a

print(insertion_sort([5, 2, 4, 6, 1, 3]))
```

```quiz
Q: 점수 내림차순, 같으면 이름 오름차순으로 정렬하는 key는? (원소는 (이름, 점수))
- lambda s: (s[1], s[0])
* lambda s: (-s[1], s[0])
- lambda s: (s[0], -s[1])
- lambda s: -s[1]
> 튜플은 앞 원소부터 비교합니다. 점수에 -를 붙여 높은 점수가 먼저 오게 하고, 같으면 이름으로 비교합니다.

Q: nums = [3, 1, 2]일 때 result = nums.sort() 실행 후 result의 값은?
- [1, 2, 3]
- [3, 1, 2]
* None
- 에러가 난다
> list.sort()는 원본을 정렬하고 None을 돌려줍니다. 새 리스트가 필요하면 sorted(nums)를 씁니다.
```
