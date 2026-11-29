---
id: PY_SET_COMPREHENSION
title: 집합과 컴프리헨션 정리
after: 5__________ipynb
---
# 집합과 컴프리헨션 정리

## 1. 집합(set)이란?

집합은 **중복 없이, 순서 없이** 값을 모아 두는 자료형입니다. 중괄호 `{}`로 만듭니다.

```run
s = {3, 1, 2, 3, 1}
print(s)                 # {1, 2, 3} — 중복이 사라진다

nums = [5, 3, 5, 1, 3]
print(set(nums))         # 리스트의 중복 제거
print(len(set(nums)))    # 서로 다른 값의 개수: 3

empty = set()            # 빈 집합 ({}는 빈 딕셔너리!)
print(type(empty), type({}))
```

> 집합은 순서가 없어서 `s[0]`처럼 인덱스로 꺼낼 수 없습니다.

---

## 2. 넣고 빼기

```run
fruits = {"사과", "배"}
fruits.add("귤")             # 하나 넣기
fruits.update(["포도", "배"])  # 여러 개 넣기 (중복은 무시)
print(fruits)

fruits.remove("배")          # 없으면 에러
fruits.discard("수박")       # 없어도 에러 없음
print(fruits)
print("사과" in fruits)       # 들어 있나? — 리스트보다 훨씬 빠르다
```

---

## 3. 집합 연산

| 연산 | 기호 | 메서드 | 뜻 |
|---|---|---|---|
| 교집합 | `a & b` | `a.intersection(b)` | 둘 다 있는 것 |
| 합집합 | `a \| b` | `a.union(b)` | 하나라도 있는 것 |
| 차집합 | `a - b` | `a.difference(b)` | a에만 있는 것 |
| 대칭 차집합 | `a ^ b` | `a.symmetric_difference(b)` | 한쪽에만 있는 것 |

```run
python_club = {"민수", "서연", "지훈", "가은"}
math_club = {"서연", "가은", "도윤"}

print("둘 다:", python_club & math_club)
print("한 곳이라도:", python_club | math_club)
print("파이썬만:", python_club - math_club)
print("한 곳에만:", python_club ^ math_club)
```

---

## 4. 리스트 컴프리헨션

`for`문으로 리스트를 만드는 코드를 **한 줄로** 줄인 문법입니다.

```
[ 결과식  for 변수 in 반복할것  if 조건 ]
```

```run
# for문으로
squares = []
for x in range(1, 6):
    squares.append(x * x)
print(squares)

# 컴프리헨션으로 — 같은 결과
print([x * x for x in range(1, 6)])

# 조건 붙이기: 짝수만
print([x for x in range(1, 11) if x % 2 == 0])

# 값을 바꾸며: 이름을 대문자로
names = ["kim", "lee", "park"]
print([n.upper() for n in names])
```

### if-else를 쓸 때는 위치가 다르다

**고르기**(`if`만)는 뒤에, **값 바꾸기**(`if-else`)는 앞에 씁니다.

```run
nums = [3, -1, 4, -5, 9]
print([n for n in nums if n > 0])              # 양수만 고르기
print([n if n > 0 else 0 for n in nums])       # 음수를 0으로 바꾸기
print(["짝" if n % 2 == 0 else "홀" for n in nums])
```

### 중첩: 2차원 리스트

```run
grid = [[r * 3 + c for c in range(3)] for r in range(3)]
print(grid)                       # [[0, 1, 2], [3, 4, 5], [6, 7, 8]]

flat = [x for row in grid for x in row]   # 펼치기 (바깥 for가 먼저)
print(flat)
```

---

## 5. 딕셔너리·집합 컴프리헨션

```run
words = ["apple", "kiwi", "banana"]

# 딕셔너리: {키: 값 for ...}
lengths = {w: len(w) for w in words}
print(lengths)

# 키와 값 뒤집기
swapped = {v: k for k, v in lengths.items()}
print(swapped)

# 점수 60 이상만 남기기
scores = {"민수": 85, "서연": 52, "지훈": 71}
print({k: v for k, v in scores.items() if v >= 60})

# 집합: {식 for ...}
print({len(w) for w in words})    # 서로 다른 길이들
```

---

## 6. 언제 쓰고 언제 안 쓸까

- 짧고 한눈에 읽히면 → 컴프리헨션
- 조건이 복잡하거나 한 줄이 길어지면 → 그냥 `for`문이 더 읽기 쉽습니다.

```quiz
Q: [n if n > 0 else 0 for n in [3, -1, 4]]의 결과는?
- [3, 4]
* [3, 0, 4]
- [0, -1, 0]
- 에러가 난다
> 앞의 n if n > 0 else 0은 값을 바꾸는 식이라 원소 수는 그대로이고 음수만 0이 됩니다.

Q: 빈 집합을 만드는 올바른 코드는?
- {}
* set()
- []
- {None}
> {}는 빈 딕셔너리입니다. 빈 집합은 set()으로 만듭니다.
```
