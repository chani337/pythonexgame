---
id: PY_ERRORS
title: 에러 메시지 읽는 법과 디버깅
after: 7_________ipynb
---
# 에러 메시지 읽는 법과 디버깅

에러는 실패가 아니라 **파이썬이 보내는 힌트**입니다. 에러 메시지만 제대로 읽어도 대부분의 문제는 혼자 고칠 수 있습니다.

---

## 1. 에러 메시지는 아래부터 읽는다

```
Traceback (most recent call last):
  File "main.py", line 5, in <module>
    print(average([]))
  File "main.py", line 2, in average
    return sum(nums) / len(nums)
ZeroDivisionError: division by zero
```

1. **맨 아래 줄**: 에러의 종류(`ZeroDivisionError`)와 이유(`division by zero`)
2. **바로 위**: 에러가 난 줄 (`line 2`, `return sum(nums) / len(nums)`)
3. 더 위: 그 줄에 오기까지 어떤 함수들을 거쳤는지

> "빈 리스트로 평균을 구해서 0으로 나눴구나"가 이 세 줄에 다 들어 있습니다.

---

## 2. 자주 만나는 에러 10가지

| 에러 | 뜻 | 흔한 원인 |
|---|---|---|
| `SyntaxError` | 문법이 틀림 | `:` 빠짐, 괄호·따옴표 안 닫음 |
| `IndentationError` | 들여쓰기가 틀림 | `if`/`for` 다음 줄을 안 들여씀, 탭과 공백 섞음 |
| `NameError` | 없는 이름 | 오타, 변수를 만들기 전에 사용 |
| `TypeError` | 자료형이 안 맞음 | `"나이" + 20`, 인자 개수가 다름 |
| `ValueError` | 값이 이상함 | `int("abc")` |
| `IndexError` | 없는 위치 | 길이 3인 리스트의 `[3]` |
| `KeyError` | 없는 키 | 딕셔너리에 없는 키로 꺼냄 |
| `AttributeError` | 없는 메서드·속성 | 리스트에 `.upper()`, `None`에 메서드 |
| `ZeroDivisionError` | 0으로 나눔 | 빈 리스트의 평균 |
| `RecursionError` | 재귀가 너무 깊음 | 멈추는 조건이 없음 |

아래를 하나씩 실행해서 실제 메시지를 보세요.

```run
tests = [
    lambda: "나이: " + 20,
    lambda: int("abc"),
    lambda: [1, 2, 3][3],
    lambda: {"a": 1}["b"],
    lambda: [1, 2].upper(),
    lambda: 10 / 0,
]
for t in tests:
    try:
        t()
    except Exception as e:
        print(type(e).__name__, "→", e)
```

---

## 3. 에러별로 고치는 법

### TypeError: can only concatenate str (not "int") to str

문자열과 숫자를 `+`로 붙였습니다 → `str()`로 바꾸거나 f-string을 씁니다.

```run
age = 20
print("나이: " + str(age))
print(f"나이: {age}")
```

### IndexError: list index out of range

리스트 길이가 n이면 인덱스는 `0 ~ n-1`입니다. `range(len(a) + 1)`이나 `a[i + 1]`을 끝까지 돌리는 실수가 흔합니다.

```run
a = [10, 20, 30]
for i in range(len(a) - 1):        # 마지막에서 한 칸 전까지만
    print(a[i], "→", a[i + 1])
```

### KeyError

없는 키일 수 있으면 `.get(키, 기본값)`이나 `in`으로 먼저 확인합니다.

```run
stock = {"사과": 3}
print(stock.get("배", 0))
if "배" in stock:
    print(stock["배"])
else:
    print("배는 없어요")
```

### AttributeError: 'NoneType' object has no attribute ...

**`None`에 메서드를 썼다**는 뜻입니다. 대부분 결과를 돌려주지 않는 함수(`list.sort()`, `print()`, `return`을 빠뜨린 함수)의 결과를 담은 경우입니다.

```run
def double_all(nums):
    result = [n * 2 for n in nums]
    # return result  ← 빠뜨림!

x = double_all([1, 2])
print(x)            # None
try:
    x.append(5)
except AttributeError as e:
    print("에러:", e)
```

---

## 4. 에러는 없는데 답이 틀릴 때: print 디버깅

가장 쉽고 강력한 방법은 **중간값을 찍어 보는 것**입니다. 반복문 안에서 변수가 어떻게 바뀌는지 출력해 보면 어느 단계에서 틀어지는지 보입니다.

```run
def find_max(nums):
    best = 0                          # 버그: 음수만 있으면 틀린다
    for n in nums:
        print(f"n={n}, best={best}")  # 디버깅용 출력
        if n > best:
            best = n
    return best

print("결과:", find_max([-5, -2, -8]))   # -2가 나와야 하는데 0
```

출력을 보면 `best`가 한 번도 바뀌지 않는 것이 보입니다 → 시작값을 `nums[0]`으로 고치면 됩니다. 고친 뒤에는 디버깅용 `print`를 지우세요. (채점은 출력도 비교합니다!)

---

## 5. assert로 확인하기

"여기서는 이 값이어야 한다"를 코드로 적어 두면, 틀렸을 때 바로 멈춥니다.

```run
def average(nums):
    assert len(nums) > 0, "빈 리스트의 평균은 구할 수 없어요"
    return sum(nums) / len(nums)

print(average([80, 90]))
try:
    average([])
except AssertionError as e:
    print("AssertionError:", e)
```

---

## 6. 막혔을 때 순서

1. 에러 메시지 **맨 아래 줄**을 읽고, 위 표에서 종류를 찾는다.
2. 에러가 난 **줄 번호**로 가서 그 줄의 변수들을 `print`해 본다.
3. 예제 입력을 **더 작게** 줄여서 손으로 따라가 본다.
4. 그래도 모르겠으면 에러 메시지를 그대로 검색한다. 같은 에러를 겪은 사람이 반드시 있습니다.

```quiz
Q: 에러 메시지에서 가장 먼저 읽어야 하는 곳은?
- 맨 위 Traceback 줄
* 맨 아래 줄 (에러 종류와 이유)
- 중간의 File 줄
- 아무 데나
> 맨 아래 줄에 에러의 종류와 이유가 있고, 바로 위에 에러가 난 줄이 있습니다.

Q: x = nums.sort() 다음 x.append(1)에서 AttributeError가 났다. 원인은?
- nums가 비어 있어서
* sort()가 None을 돌려줘서 x가 None이라서
- append는 정렬된 리스트에 쓸 수 없어서
- 들여쓰기가 틀려서
> list.sort()는 원본을 정렬하고 None을 돌려줍니다. None에는 append가 없어서 AttributeError가 납니다.
```
