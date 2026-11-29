---
id: PY_MODULES
title: 모듈과 import 정리
after: 6________ipynb
---
# 모듈과 import 정리

## 1. 모듈이란?

**모듈**은 함수·변수를 모아 둔 파이썬 파일입니다. 파이썬에는 미리 만들어진 모듈(**표준 라이브러리**)이 아주 많아서, `import`만 하면 바로 쓸 수 있습니다.

```run
import math

print(math.sqrt(16))      # 제곱근: 4.0
print(math.pi)            # 원주율
print(math.ceil(3.2), math.floor(3.8))   # 올림 4, 내림 3
```

---

## 2. import 하는 네 가지 방법

| 코드 | 쓰는 법 | 언제 |
|---|---|---|
| `import math` | `math.sqrt(2)` | 기본. 어디서 온 함수인지 분명함 |
| `import numpy as np` | `np.array(...)` | 이름이 길 때 별명 |
| `from math import sqrt, pi` | `sqrt(2)` | 몇 개만 자주 쓸 때 |
| `from math import *` | `sqrt(2)` | ❌ 비추천 — 어디서 왔는지 헷갈림 |

```run
from math import sqrt, pi
import random as rd

print(sqrt(2))
print(round(pi, 2))
rd.seed(1)                 # 씨앗을 정하면 매번 같은 난수
print(rd.randint(1, 6))    # 주사위
```

---

## 3. 자주 쓰는 표준 모듈

### random — 무작위

```run
import random

random.seed(42)
print(random.random())               # 0 이상 1 미만 실수
print(random.randint(1, 10))         # 1~10 정수 (10 포함)
print(random.choice(["가위", "바위", "보"]))
cards = [1, 2, 3, 4, 5]
random.shuffle(cards)                # 원본을 섞는다
print(cards)
print(random.sample(range(1, 46), 6))   # 겹치지 않게 6개 (로또)
```

### datetime — 날짜와 시간

```run
from datetime import date, datetime, timedelta

d = date(2026, 12, 25)
print(d, d.year, d.month, d.day)
print(d.strftime("%Y년 %m월 %d일"))
print(["월", "화", "수", "목", "금", "토", "일"][d.weekday()])   # 요일

print(d - date(2026, 12, 1))          # 날짜끼리 빼면 기간
print(d + timedelta(days=7))          # 일주일 뒤

t = datetime(2026, 12, 25, 9, 30)
print(t.strftime("%H시 %M분"))
```

### collections — 편리한 자료구조

```run
from collections import Counter, defaultdict, deque

print(Counter("hello world").most_common(3))

groups = defaultdict(list)
for name, cls in [("민수", 1), ("서연", 2), ("지훈", 1)]:
    groups[cls].append(name)
print(dict(groups))

q = deque([1, 2, 3])
q.appendleft(0)
print(q.popleft(), list(q))
```

### itertools — 조합과 순열

```run
from itertools import combinations, permutations, product

print(list(combinations("ABC", 2)))         # 순서 없이 2개
print(list(permutations("ABC", 2)))         # 순서 있게 2개
print(list(product([0, 1], repeat=2)))      # 모든 조합 (중복 허용)
```

---

## 4. 내 모듈 만들기

같은 폴더에 `mytools.py`를 만들고 함수를 넣으면, 다른 파일에서 `import mytools`로 불러 쓸 수 있습니다.

```python
# mytools.py
def greet(name):
    return f"안녕하세요, {name}님!"

TAX = 0.1
```

```python
# main.py
import mytools

print(mytools.greet("민수"))
print(mytools.TAX)
```

### `if __name__ == "__main__":`

모듈 파일 안에 테스트 코드를 넣어 두고 싶을 때 씁니다. 이 안의 코드는 **그 파일을 직접 실행할 때만** 돌고, 다른 파일이 import할 때는 돌지 않습니다.

```python
# mytools.py
def greet(name):
    return f"안녕하세요, {name}님!"

if __name__ == "__main__":
    print(greet("테스트"))     # python mytools.py 로 실행할 때만 출력
```

---

## 5. 외부 패키지

표준 라이브러리에 없는 것(NumPy, Pandas 등)은 설치해야 씁니다. 내 컴퓨터에서는 터미널에서 `pip install 패키지이름`, Colab·주피터에서는 셀에서 `!pip install 패키지이름`입니다. (PyQuests 브라우저 실행에는 NumPy·Pandas·Matplotlib이 이미 들어 있어요.)

```run
import sys
print(sys.version.split()[0])      # 지금 파이썬 버전
```

```quiz
Q: from math import sqrt 를 한 뒤 제곱근을 구하는 올바른 코드는?
- math.sqrt(9)
* sqrt(9)
- math(sqrt(9))
- import.sqrt(9)
> from ... import로 가져온 이름은 모듈 이름 없이 바로 씁니다.

Q: if __name__ == "__main__": 안의 코드가 실행되는 경우는?
- 다른 파일에서 import할 때만
* 그 파일을 직접 실행할 때만
- 항상
- 절대 실행되지 않는다
> 파일을 직접 실행하면 __name__이 "__main__"이 되고, import될 때는 모듈 이름이 됩니다.
```
