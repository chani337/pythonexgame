---
id: PY_STRING_METHODS
title: 문자열 메서드 정리
after: 0_________ipynb
---
# 문자열 메서드 정리

문자열은 파이썬 문제에서 가장 많이 나오는 자료형입니다. 이 장에서는 **자르고, 나누고, 합치고, 바꾸고, 찾는** 메서드를 한곳에 모았습니다.

> 문자열은 **바꿀 수 없는(immutable)** 값입니다. 메서드는 원래 문자열을 바꾸지 않고 **새 문자열을 돌려줍니다**. 그래서 결과를 변수에 다시 담아야 합니다.

```run
s = "hello"
s.upper()        # 결과를 버렸다
print(s)         # hello  ← 그대로

s = s.upper()    # 다시 담아야 바뀐다
print(s)         # HELLO
```

---

## 1. 인덱싱과 슬라이싱

| 코드 | 결과 (`s = "PYTHON"`) | 뜻 |
|---|---|---|
| `s[0]` | `P` | 첫 글자 |
| `s[-1]` | `N` | 마지막 글자 |
| `s[1:4]` | `YTH` | 1번부터 4번 **전까지** |
| `s[:2]` | `PY` | 처음부터 2번 전까지 |
| `s[3:]` | `HON` | 3번부터 끝까지 |
| `s[::2]` | `PTO` | 두 칸씩 건너뛰며 |
| `s[::-1]` | `NOHTYP` | 거꾸로 |

```run
s = "PYTHON"
print(s[0], s[-1], s[1:4], s[:2], s[3:], s[::2], s[::-1])
print(len(s))
```

---

## 2. 대소문자와 공백

```run
s = "  Hello, World!  "
print(s.upper())          # 모두 대문자
print(s.lower())          # 모두 소문자
print(s.strip())          # 양쪽 공백 제거
print(s.lstrip() + "|")   # 왼쪽만
print("|" + s.rstrip())   # 오른쪽만

name = "kim minsu"
print(name.title())       # Kim Minsu (단어 첫 글자만 대문자)
print(name.capitalize())  # Kim minsu (문장 첫 글자만)
print("Hello".swapcase()) # hELLO
```

---

## 3. 나누기 split과 합치기 join

`split`은 문자열을 **리스트로** 나누고, `join`은 리스트를 **문자열로** 합칩니다. 둘은 짝꿍입니다.

```run
line = "사과,배,포도,귤"
fruits = line.split(",")
print(fruits)                 # ['사과', '배', '포도', '귤']

words = "  공백이   여러   개  ".split()   # 인자 없이 쓰면 공백 여러 개를 하나로 취급
print(words)

print(", ".join(fruits))      # 사과, 배, 포도, 귤
print("-".join(["2026", "12", "25"]))

# join은 문자열 리스트만 됩니다. 숫자는 str로 바꿔서
nums = [1, 2, 3]
print(" + ".join(str(n) for n in nums), "=", sum(nums))
```

---

## 4. 찾기와 세기

| 메서드 | 돌려주는 값 | 없을 때 |
|---|---|---|
| `s.find(x)` | 처음 나오는 위치 | `-1` |
| `s.index(x)` | 처음 나오는 위치 | **에러** (`ValueError`) |
| `s.count(x)` | 나오는 횟수 | `0` |
| `x in s` | 들어 있는지 `True`/`False` | `False` |
| `s.startswith(x)` / `s.endswith(x)` | 시작·끝 확인 | `False` |

```run
s = "banana"
print(s.find("an"), s.find("z"))     # 1 -1
print(s.count("a"))                   # 3
print("nan" in s)                     # True
print(s.startswith("ba"), s.endswith("na"))

filename = "report.pdf"
if filename.endswith((".pdf", ".hwp")):   # 튜플로 여러 개 확인
    print("문서 파일")
```

---

## 5. 바꾸기 replace

```run
s = "I like cats. cats are cute."
print(s.replace("cats", "dogs"))        # 모두 바꾸기
print(s.replace("cats", "dogs", 1))     # 처음 1개만

phone = "010-1234-5678"
print(phone.replace("-", ""))           # 하이픈 없애기
```

---

## 6. 글자 종류 확인

```run
for ch in ["a", "Z", "7", " ", "가", "!"]:
    print(repr(ch), ch.isalpha(), ch.isdigit(), ch.isalnum(), ch.isspace(), ch.isupper())
```

| 메서드 | True인 경우 |
|---|---|
| `isalpha()` | 글자 (한글 포함) |
| `isdigit()` | 숫자 |
| `isalnum()` | 글자 또는 숫자 |
| `isspace()` | 공백 |
| `isupper()` / `islower()` | 대문자 / 소문자 |

---

## 7. f-string으로 깔끔하게 출력

```run
name, score, avg = "민수", 92, 87.456

print(f"{name}의 점수는 {score}점")
print(f"평균: {avg:.1f}")            # 소수점 한 자리
print(f"[{name:>5}]")               # 오른쪽 정렬, 폭 5
print(f"[{name:<5}]")               # 왼쪽 정렬
print(f"{score:05d}")               # 앞을 0으로 채워 5자리
print(f"{1234567:,}")               # 천 단위 쉼표
print(f"{0.875:.1%}")               # 퍼센트
```

---

## 8. 자주 하는 실수

```run
# 1) 문자열은 고칠 수 없다
s = "cat"
try:
    s[0] = "b"
except TypeError as e:
    print("에러:", e)
s = "b" + s[1:]       # 새로 만든다
print(s)

# 2) 숫자 + 문자열은 안 된다
age = 20
print("나이: " + str(age))   # str()로 바꾸거나
print(f"나이: {age}")         # f-string을 쓴다
```

```quiz
Q: s = "  Python  "일 때 s.strip()을 실행한 뒤 print(s)의 결과는?
* "  Python  " (원래 그대로)
- "Python"
- "  Python"
- 에러가 난다
> 문자열 메서드는 새 문자열을 돌려줄 뿐 원래 문자열을 바꾸지 않습니다. s = s.strip()처럼 다시 담아야 합니다.

Q: "-".join(["2026", "12", "25"])의 결과는?
- ['2026', '12', '25']
* "2026-12-25"
- "2026 12 25"
- "-2026-12-25-"
> join은 리스트의 문자열들 사이에 앞의 문자열("-")을 넣어 하나로 합칩니다.
```
