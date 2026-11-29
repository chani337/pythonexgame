---
id: PY_CONTEXT_MANAGER
title: 컨텍스트매니저(with) 정리
after: 9_________ipynb
---
# 컨텍스트매니저(with) 정리

파일을 열면 닫아야 하고, 잠금을 걸면 풀어야 합니다. **"시작하면 반드시 마무리해야 하는 일"**을 깜빡하지 않게 해 주는 것이 `with`문과 컨텍스트매니저입니다.

---

## 1. with 없이 파일을 다루면

```python
f = open("memo.txt", "w")
f.write("안녕")          # 여기서 에러가 나면?
f.close()               # 이 줄까지 오지 못해 파일이 닫히지 않는다
```

에러가 나도 닫히게 하려면 `try/finally`를 써야 합니다.

```python
f = open("memo.txt", "w")
try:
    f.write("안녕")
finally:
    f.close()           # 무슨 일이 있어도 실행
```

---

## 2. with로 쓰면

`with` 블록이 끝나면 — **정상으로 끝나든, 에러로 끝나든** — 자동으로 마무리됩니다.

```run
with open("memo.txt", "w", encoding="utf-8") as f:
    f.write("첫 줄\n")
    f.write("둘째 줄\n")
print("블록 밖에서 닫혔나?", f.closed)      # True

with open("memo.txt", encoding="utf-8") as f:
    for line in f:
        print(line.strip())
```

> 파일을 다룰 때는 **항상 `with`**를 쓰는 것이 파이썬의 기본 습관입니다. 한글이 있으면 `encoding="utf-8"`도 꼭 적어 주세요.

---

## 3. 컨텍스트매니저 직접 만들기 — 클래스

`with`에 쓸 수 있는 객체는 두 메서드를 가지고 있습니다.

| 메서드 | 언제 실행되나 | 하는 일 |
|---|---|---|
| `__enter__(self)` | `with` 블록에 들어갈 때 | 준비. 돌려준 값이 `as` 뒤의 변수가 됨 |
| `__exit__(self, 종류, 값, 추적)` | 블록을 나갈 때 (에러가 나도) | 마무리. 에러 정보가 인자로 옴 |

```run
import time

class Timer:
    def __enter__(self):
        self.start = time.time()
        print("타이머 시작")
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        self.elapsed = time.time() - self.start
        print(f"걸린 시간: {self.elapsed:.4f}초")
        return False          # False: 에러가 났다면 그대로 밖으로 전달

with Timer() as t:
    total = sum(range(1_000_000))
print("합계:", total)
```

### 에러가 나도 __exit__는 실행된다

```run
class Room:
    def __enter__(self):
        print("🔓 문 열기")
        return self
    def __exit__(self, exc_type, exc, tb):
        print("🔒 문 잠그기 (에러:", exc_type.__name__ if exc_type else "없음", ")")
        return False

try:
    with Room():
        print("방 안에서 작업 중")
        raise ValueError("작업 실패")
except ValueError as e:
    print("밖에서 잡은 에러:", e)
```

> `__exit__`가 `True`를 돌려주면 에러를 **삼켜서** 밖으로 내보내지 않습니다. 정말 의도한 경우가 아니면 `False`(또는 아무것도 안 돌려주기)가 안전합니다.

---

## 4. 더 간단하게 — @contextmanager

`contextlib.contextmanager`를 쓰면 **제너레이터 함수 하나**로 만들 수 있습니다. `yield` 앞이 `__enter__`, 뒤가 `__exit__`입니다.

```run
from contextlib import contextmanager

@contextmanager
def tag(name):
    print(f"<{name}>")
    try:
        yield                 # with 블록이 여기서 실행된다
    finally:
        print(f"</{name}>")   # 에러가 나도 닫는 태그는 찍힌다

with tag("ul"):
    with tag("li"):
        print("사과")
    with tag("li"):
        print("배")
```

### 값을 잠깐 바꿨다가 되돌리기

```run
from contextlib import contextmanager

settings = {"debug": False}

@contextmanager
def temporarily(key, value):
    old = settings[key]
    settings[key] = value
    try:
        yield settings
    finally:
        settings[key] = old       # 반드시 원래대로

with temporarily("debug", True) as s:
    print("안에서:", s)
print("밖에서:", settings)
```

---

## 5. 여러 개를 한 번에

```run
with open("a.txt", "w") as a, open("b.txt", "w") as b:
    a.write("A")
    b.write("B")
print(open("a.txt").read(), open("b.txt").read())
```

```quiz
Q: with 블록 안에서 에러가 났을 때 일어나는 일은?
- __exit__가 실행되지 않고 바로 프로그램이 끝난다
* __exit__가 실행되어 마무리한 뒤, 에러가 밖으로 전달된다
- 에러가 항상 무시된다
- __enter__가 다시 실행된다
> 컨텍스트매니저는 에러가 나도 __exit__로 마무리를 보장합니다. __exit__가 True를 돌려주지 않는 한 에러는 밖으로 나갑니다.

Q: @contextmanager로 만든 함수에서 with 블록의 코드가 실행되는 위치는?
- 함수의 맨 처음
- return 문
* yield 문
- finally 블록
> yield 앞은 들어갈 때, yield에서 with 블록이 실행되고, 뒤(finally)는 나갈 때 실행됩니다.
```
