---
id: PY_LAMBDA
title: 람다·map·filter 정리
after: 6________ipynb
---
# 람다·map·filter 정리

## 1. 람다(lambda) — 이름 없는 한 줄 함수

```
lambda 매개변수: 돌려줄 값
```

`def`로 만드는 함수 중 **한 줄로 값을 돌려주기만 하는** 함수를 짧게 쓰는 방법입니다.

```run
def add(a, b):
    return a + b

add2 = lambda a, b: a + b      # 같은 함수

print(add(3, 4), add2(3, 4))
print((lambda x: x * x)(5))    # 만들자마자 바로 호출
```

> 람다를 변수에 담아 쓸 바에는 `def`가 더 읽기 좋습니다. 람다는 **다른 함수에 잠깐 넘겨줄 때** 진가가 나옵니다.

---

## 2. sorted, max, min의 key

"무엇을 기준으로 비교할지"를 함수로 넘깁니다. 가장 많이 쓰는 람다 자리입니다.

```run
students = [("민수", 85), ("서연", 92), ("지훈", 78)]

print(sorted(students, key=lambda s: s[1]))                # 점수 오름차순
print(sorted(students, key=lambda s: s[1], reverse=True))  # 점수 내림차순
print(max(students, key=lambda s: s[1]))                   # 최고점 학생
print(min(["banana", "fig", "apple"], key=len))            # 가장 짧은 단어 (함수 이름도 OK)
```

---

## 3. map — 모두에게 같은 함수를

```
map(함수, 반복할것)  →  각 원소에 함수를 적용한 결과
```

`map`은 결과를 바로 리스트로 주지 않고 **꺼낼 때 계산하는 객체**를 줍니다. 리스트가 필요하면 `list()`로 감쌉니다.

```run
nums = ["1", "2", "3"]
print(map(int, nums))                 # <map object ...>
print(list(map(int, nums)))           # [1, 2, 3]

print(list(map(lambda x: x * 10, [1, 2, 3])))

# 입력 받을 때 가장 흔한 모양 (코딩테스트)
line = "3 5 7"
a, b, c = map(int, line.split())
print(a + b + c)
```

---

## 4. filter — 조건에 맞는 것만

```
filter(조건함수, 반복할것)  →  조건함수가 True인 원소만
```

```run
nums = [5, 12, 7, 20, 3, 18]
print(list(filter(lambda x: x >= 10, nums)))     # [12, 20, 18]

words = ["", "hi", "", "python"]
print(list(filter(None, words)))                  # None이면 '참인 값'만: ['hi', 'python']
```

---

## 5. 컴프리헨션과 비교

같은 일을 컴프리헨션으로도 할 수 있고, 파이썬에서는 컴프리헨션이 더 흔합니다.

| 하고 싶은 일 | map / filter | 컴프리헨션 |
|---|---|---|
| 모두 제곱 | `list(map(lambda x: x*x, nums))` | `[x*x for x in nums]` |
| 짝수만 | `list(filter(lambda x: x%2==0, nums))` | `[x for x in nums if x%2==0]` |
| 문자열을 숫자로 | `list(map(int, strs))` | `[int(s) for s in strs]` |

> `map(int, ...)`처럼 **이미 있는 함수를 그대로 넘길 때**는 map이 짧고, 람다를 새로 써야 하면 컴프리헨션이 읽기 쉽습니다.

---

## 6. 함수도 값이다

파이썬에서는 함수를 변수에 담고, 리스트에 넣고, 다른 함수에 넘길 수 있습니다. 람다·map·filter가 가능한 이유입니다.

```run
def apply_all(funcs, x):
    return [f(x) for f in funcs]

ops = [abs, str, lambda v: v * 2, lambda v: v ** 2]
print(apply_all(ops, -3))        # [3, '-3', -6, 9]

calc = {
    "+": lambda a, b: a + b,
    "-": lambda a, b: a - b,
    "*": lambda a, b: a * b,
}
print(calc["*"](6, 7))           # 42
```

```quiz
Q: list(map(int, ["4", "5"]))의 결과는?
- ["4", "5"]
* [4, 5]
- 9
- <map object>
> map은 각 원소에 int를 적용하고, list()로 감싸면 [4, 5]가 됩니다.

Q: sorted(words, key=len)이 하는 일은?
* 단어를 길이가 짧은 순서로 정렬한다
- 단어의 길이들을 정렬한 리스트를 돌려준다
- 가장 긴 단어 하나를 돌려준다
- 단어를 사전순으로 정렬한다
> key에 넘긴 함수(len)의 결과로 비교하지만, 돌려주는 것은 원래 단어들입니다.
```
