---
id: PY_CLOSURE_DECORATOR
title: 클로저와 데코레이터 정리
after: 9_________ipynb
---
# 클로저와 데코레이터 정리

챌린지 문제에 나오는 파이썬 심화 문법입니다. 둘 다 **"함수도 값이다"** — 함수를 변수에 담고, 돌려주고, 넘길 수 있다 — 에서 출발합니다.

---

## 1. 함수 안의 함수

```run
def outer():
    def inner():
        return "안쪽 함수"
    return inner          # 호출하지 않고 함수 자체를 돌려준다 (괄호 없음!)

f = outer()
print(f)                  # <function outer.<locals>.inner ...>
print(f())                # 안쪽 함수
```

---

## 2. 클로저 — 바깥 변수를 기억하는 함수

안쪽 함수가 **바깥 함수의 변수를 쓰면**, 바깥 함수가 끝난 뒤에도 그 값을 기억합니다. 이 함수를 **클로저**라고 부릅니다.

```run
def make_multiplier(n):
    def multiply(x):
        return x * n          # 바깥의 n을 기억한다
    return multiply

double = make_multiplier(2)
triple = make_multiplier(3)
print(double(10), triple(10))    # 20 30
```

`double`과 `triple`은 같은 코드지만 **각자 다른 n을 기억**합니다.

### 바깥 변수를 바꾸려면 nonlocal

읽기만 할 때는 그냥 쓰면 되지만, **값을 바꾸려면** `nonlocal`을 선언해야 합니다.

```run
def make_counter():
    count = 0
    def counter():
        nonlocal count        # 이게 없으면 UnboundLocalError
        count += 1
        return count
    return counter

c1 = make_counter()
c2 = make_counter()
print(c1(), c1(), c1())       # 1 2 3
print(c2())                   # 1 — c2는 따로 센다
```

> 클로저는 전역 변수 없이 **상태를 숨겨 두는** 방법입니다. 위 `count`는 밖에서 직접 건드릴 수 없습니다.

---

## 3. 클로저의 함정: 반복문 변수

반복문 안에서 람다/함수를 만들면, 모두 **반복이 끝난 뒤의 마지막 값**을 봅니다.

```run
funcs = [lambda: i for i in range(3)]
print([f() for f in funcs])           # [2, 2, 2] — 예상과 다름!

funcs = [lambda i=i: i for i in range(3)]   # 기본값으로 지금 값을 고정
print([f() for f in funcs])           # [0, 1, 2]
```

---

## 4. 데코레이터 — 함수를 감싸서 기능 더하기

**함수를 받아서, 기능을 더한 새 함수를 돌려주는 함수**가 데코레이터입니다. 원래 함수 코드를 고치지 않고 로그, 시간 측정, 권한 검사 같은 기능을 덧붙입니다.

```run
def shout(func):
    def wrapper(*args, **kwargs):
        result = func(*args, **kwargs)     # 원래 함수 실행
        return result.upper() + "!"        # 결과를 바꿔서 돌려줌
    return wrapper

def greet(name):
    return f"hello, {name}"

loud_greet = shout(greet)      # 직접 감싸기
print(loud_greet("민수"))
```

### @ 문법

`@데코레이터`를 함수 위에 쓰면 `greet = shout(greet)`와 같습니다.

```run
def shout(func):
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs).upper() + "!"
    return wrapper

@shout
def greet(name):
    return f"hello, {name}"

print(greet("서연"))           # HELLO, 서연!
```

> `*args, **kwargs`는 "인자가 몇 개든 그대로 받아서 그대로 넘긴다"는 뜻입니다. 데코레이터가 어떤 함수에도 붙을 수 있게 해 줍니다.

---

## 5. 실용 데코레이터 예

### 호출 횟수 세기 (클로저 + 데코레이터)

```run
import functools

def count_calls(func):
    @functools.wraps(func)          # 원래 함수의 이름·설명을 유지
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)
    wrapper.calls = 0
    return wrapper

@count_calls
def add(a, b):
    return a + b

add(1, 2); add(3, 4); add(5, 6)
print(add.__name__, "호출 횟수:", add.calls)
```

### 결과 기억하기 (메모이제이션)

```run
def memoize(func):
    cache = {}
    def wrapper(n):
        if n not in cache:
            cache[n] = func(n)
        return cache[n]
    return wrapper

@memoize
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(80))       # 기억 없이는 끝나지 않을 계산이 바로 끝난다
```

> 파이썬에는 같은 일을 하는 `functools.lru_cache`가 이미 있습니다. 알고리즘 8장에서 썼어요.

### 인자를 받는 데코레이터

`@repeat(3)`처럼 데코레이터에 값을 주려면 **한 겹 더** 감쌉니다.

```run
def repeat(times):
    def decorator(func):
        def wrapper(*args, **kwargs):
            return [func(*args, **kwargs) for _ in range(times)]
        return wrapper
    return decorator

@repeat(3)
def hi(name):
    return f"hi {name}"

print(hi("지훈"))      # ['hi 지훈', 'hi 지훈', 'hi 지훈']
```

```quiz
Q: 클로저 안에서 바깥 함수의 변수 count를 1 늘리려면 필요한 선언은?
- global count
* nonlocal count
- static count
- 아무것도 필요 없다
> 바깥(감싸는) 함수의 변수를 바꾸려면 nonlocal이 필요합니다. 없으면 지역 변수로 취급돼 UnboundLocalError가 납니다.

Q: @shout를 def greet 위에 붙인 것과 같은 코드는?
- shout = greet(shout)
* greet = shout(greet)
- greet = shout
- shout(greet())
> 데코레이터 문법은 함수를 정의한 뒤 greet = shout(greet)로 바꿔 끼우는 것과 같습니다.
```
