---
id: PY_GENERATOR
title: 이터레이터와 제너레이터 정리
after: 9_________ipynb
---
# 이터레이터와 제너레이터 정리

`for x in 무엇:`의 "무엇"이 어떻게 하나씩 값을 내주는지, 그리고 **필요할 때 하나씩 만들어 내는** 제너레이터를 알아봅니다.

---

## 1. 이터러블과 이터레이터

| 용어 | 뜻 | 예 |
|---|---|---|
| **이터러블** (iterable) | for문으로 돌 수 있는 것 | 리스트, 문자열, 딕셔너리, range |
| **이터레이터** (iterator) | 값을 **하나씩 꺼내 주는** 객체. `next()`로 다음 값 | `iter(리스트)`, 제너레이터 |

for문은 속에서 이렇게 동작합니다.

```run
nums = [10, 20, 30]
it = iter(nums)          # 이터레이터를 얻는다
print(next(it))          # 10
print(next(it))          # 20
print(next(it))          # 30
try:
    next(it)             # 더 없으면 StopIteration
except StopIteration:
    print("끝! for문은 이 신호를 받고 멈춥니다")
```

> 이터레이터는 **한 번 다 꺼내면 끝**입니다. 다시 돌려면 새로 만들어야 합니다.

---

## 2. 제너레이터 함수 — yield

함수 안에 `return` 대신 **`yield`**를 쓰면 제너레이터가 됩니다. `yield`에서 값을 하나 내주고 **멈춰 있다가**, 다음 값을 달라고 하면 **멈춘 자리부터** 이어서 실행합니다.

```run
def count_up(n):
    print("시작")
    i = 1
    while i <= n:
        yield i            # 값을 내주고 여기서 멈춤
        i += 1
    print("끝")

g = count_up(3)
print(g)                   # <generator object ...> — 아직 아무것도 실행 안 됨
print(next(g))             # 시작 / 1
print(next(g))             # 2
for x in g:                # 남은 것 이어서
    print(x)
```

---

## 3. 왜 쓰나? — 메모리를 거의 안 쓴다

리스트는 모든 값을 **한꺼번에** 만들어 메모리에 둡니다. 제너레이터는 **필요한 순간에 하나씩** 만듭니다. 값이 수백만 개거나 끝이 없을 때 특히 유용합니다.

```run
import sys

as_list = [x * x for x in range(1_000_000)]
as_gen = (x * x for x in range(1_000_000))   # 괄호 () 로 쓰면 제너레이터 표현식

print(sys.getsizeof(as_list), "바이트")
print(sys.getsizeof(as_gen), "바이트")
print(sum(as_gen))                           # 합계도 하나씩 꺼내며 계산
```

### 끝이 없는 수열

```run
def fibonacci():
    a, b = 0, 1
    while True:            # 무한히 — 하지만 필요한 만큼만 계산된다
        yield a
        a, b = b, a + b

from itertools import islice
print(list(islice(fibonacci(), 12)))    # 앞의 12개만
```

---

## 4. 제너레이터로 처리 단계를 잇기

여러 제너레이터를 이어 붙이면, 데이터가 **한 개씩 파이프라인을 통과**합니다.

```run
lines = ["3", "  ", "15", "x", "8", "42"]

def clean(rows):
    for r in rows:
        r = r.strip()
        if r:
            yield r

def to_int(rows):
    for r in rows:
        if r.isdigit():
            yield int(r)

def big(nums, limit):
    for n in nums:
        if n >= limit:
            yield n

print(list(big(to_int(clean(lines)), 10)))   # [15, 42]
```

---

## 5. yield from

다른 이터러블의 값을 **그대로 모두 내보낼** 때 씁니다. 중첩 리스트 펼치기에 편합니다.

```run
def flatten(items):
    for x in items:
        if isinstance(x, list):
            yield from flatten(x)      # 안쪽 리스트를 재귀로 펼쳐서 그대로 내보냄
        else:
            yield x

print(list(flatten([1, [2, [3, 4]], 5, [[6]]])))   # [1, 2, 3, 4, 5, 6]
```

---

## 6. 직접 이터레이터 클래스 만들기

`__iter__`와 `__next__`를 구현하면 내 클래스도 for문으로 돌 수 있습니다. (제너레이터가 이걸 대신 해 주는 셈입니다.)

```run
class Countdown:
    def __init__(self, start):
        self.current = start

    def __iter__(self):
        return self

    def __next__(self):
        if self.current <= 0:
            raise StopIteration
        self.current -= 1
        return self.current + 1

for n in Countdown(5):
    print(n, end=" ")
print("발사!")
```

```quiz
Q: 제너레이터 함수를 만드는 키워드는?
- return
* yield
- async
- lambda
> 함수 안에 yield가 있으면 호출했을 때 바로 실행되지 않고 제너레이터 객체를 돌려줍니다.

Q: g = (x for x in range(3))로 list(g)를 한 번 한 뒤 다시 list(g)를 하면?
- [0, 1, 2]
* []
- 에러가 난다
- [0, 1, 2, 0, 1, 2]
> 제너레이터(이터레이터)는 한 번 다 꺼내면 끝이라 두 번째에는 빈 리스트가 나옵니다.
```
