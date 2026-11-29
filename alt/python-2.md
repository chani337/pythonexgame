## py_exc_1
### 미리 확인하기 (LBYL)
예외가 날 상황을 if로 먼저 막는 방식입니다. "예외를 잡는 방식(EAFP)"과 비교해 보세요. 파이썬에서는 보통 try 쪽을 더 많이 씁니다.
```python
a, b = 10, 0
if b == 0:
    print("0으로 나눌 수 없습니다.")
else:
    print(a / b)
```

## py_exc_2
### 결과를 함수로 돌려받기
나누기를 함수로 만들고, 실패하면 None을 돌려주게 하면 호출하는 쪽에서 결과만 확인하면 됩니다.
```python
def safe_divide(a, b):
    try:
        return a / b
    except ZeroDivisionError:
        return None

result = safe_divide(10, 2)
if result is None:
    print("0으로 나눌 수 없습니다.")
else:
    print(result)
```

## py_exc_3
### 길이로 먼저 확인
인덱스가 범위 안인지 미리 보면 예외 없이 처리할 수 있습니다. 다만 "끝에 꼭 실행"은 finally가 가장 확실합니다.
```python
numbers = [1, 2, 3]
index = 5
if 0 <= index < len(numbers):
    print(numbers[index])
else:
    print("인덱스 범위를 벗어났습니다.")
print("작업을 종료합니다.")
```

## py_exc_4
### isdigit()으로 먼저 확인
숫자로만 된 문자열인지 확인한 뒤 바꿉니다. 음수("-3")나 공백이 섞이면 isdigit이 False라서, 일반적으로는 try 방식이 더 정확합니다.
```python
text = "abc"
if text.isdigit():
    number = int(text)
else:
    print("숫자로 변환할 수 없습니다.")
```

## py_exc_5
### 예외 객체의 args
잡은 예외의 메시지는 e.args[0]에도 들어 있습니다.
```python
def check_age(age):
    if age < 0:
        raise ValueError("나이는 음수일 수 없습니다.")

try:
    check_age(-5)
except ValueError as e:
    print(e.args[0])
```

## py_exc_6
### 값을 함께 담는 예외
예외 클래스에 __init__을 만들어 문제가 된 값까지 들고 다니게 할 수 있습니다. 메시지는 super().__init__으로 넘깁니다.
```python
class NegativeNumberError(Exception):
    def __init__(self, value):
        self.value = value
        super().__init__("음수는 허용되지 않습니다.")

def check_number(n):
    if n < 0:
        raise NegativeNumberError(n)

try:
    check_number(-3)
except NegativeNumberError as e:
    print(e)
```
### ValueError를 상속
"값이 잘못됐다"는 성격의 예외라면 ValueError를 상속하면, except ValueError로도 잡힙니다.
```python
class NegativeNumberError(ValueError):
    pass

def check_number(n):
    if n < 0:
        raise NegativeNumberError("음수는 허용되지 않습니다.")

try:
    check_number(-3)
except ValueError as e:
    print(e)
```

## py_cls_1
### dataclass로 짧게
@dataclass를 붙이면 __init__을 자동으로 만들어 줍니다. 데이터를 담기만 하는 클래스에 좋습니다.
```python
from dataclasses import dataclass

@dataclass
class Person:
    name: str
    age: int

p = Person("민수", 20)
print(p.name)
print(p.age)
```

## py_cls_2
### 문자열을 돌려주는 메서드
메서드가 print 대신 문자열을 return하면, 출력할지 다른 곳에 쓸지를 호출하는 쪽이 정할 수 있습니다.
```python
class Person:
    def __init__(self, name, age):
        self.name = name
        self.age = age

    def introduce(self):
        return f"안녕하세요, 저는 {self.name}입니다."

p = Person("찬희", 25)
print(p.introduce())
```

## py_cls_3
### 클래스 이름으로 꺼내기
클래스 변수는 객체(d.species)뿐 아니라 클래스(Dog.species)로도 꺼낼 수 있습니다. 모든 객체가 공유한다는 뜻이 더 잘 보입니다.
```python
class Dog:
    species = "개"

    def __init__(self, name):
        self.name = name

d = Dog("초코")
print(d.name)
print(Dog.species)
```

## py_cls_4
### max와 key로 고르기
객체가 여러 개일 때는 max(목록, key=...)로 점수가 가장 높은 객체를 바로 고릅니다. 학생이 늘어나도 그대로입니다.
```python
class Student:
    def __init__(self, name, score):
        self.name = name
        self.score = score

students = [Student("민수", 90), Student("철수", 85)]
print(max(students, key=lambda s: s.score).name)
```
### 비교 연산자 정의하기
__gt__를 만들면 객체끼리 > 로 비교할 수 있습니다.
```python
class Student:
    def __init__(self, name, score):
        self.name = name
        self.score = score

    def __gt__(self, other):
        return self.score > other.score

s1, s2 = Student("민수", 90), Student("철수", 85)
print((s1 if s1 > s2 else s2).name)
```

## py_cls_5
### 체력이 0 아래로 가지 않게
max(0, …)로 체력이 음수가 되지 않게 막는 실전형 버전입니다.
```python
class Character:
    def __init__(self, hp=100):
        self.hp = hp

    def take_damage(self, amount):
        self.hp = max(0, self.hp - amount)

c = Character()
c.take_damage(20)
print(c.hp)
```

## py_cls_6
### __str__로 출력 모양 정하기
__str__을 만들어 두면 print(객체)만으로 원하는 모양이 나옵니다.
```python
class Product:
    def __init__(self, name, price):
        self.name = name
        self.price = price

    def __str__(self):
        return f"{self.name}: {self.price}"

products = [Product("사과", 1000), Product("바나나", 2000), Product("포도", 3000)]
for p in products:
    print(p)
```

## py_inh_2
### 부모 메서드를 이용해 확장
완전히 바꾸지 않고, 부모의 동작 위에 덧붙이고 싶을 때는 super()로 부모 메서드를 부릅니다. (이 문제는 완전히 바꾸는 오버라이딩이 목표예요 — 참고용)
```python
class Animal:
    def sound(self):
        return "동물이 소리를 냅니다."

    def make_sound(self):
        print(self.sound())

class Dog(Animal):
    def sound(self):
        return "멍멍!"

Dog().make_sound()
```

## py_inh_3
### 부모 이름으로 직접 호출
super() 대신 Animal.__init__(self, name)으로 부를 수도 있습니다. 다만 다중 상속에서 꼬일 수 있어 보통 super()를 씁니다.
```python
class Animal:
    def __init__(self, name):
        self.name = name

class Dog(Animal):
    def __init__(self, name, breed):
        Animal.__init__(self, name)
        self.breed = breed

d = Dog("초코", "말티즈")
print(d.name)
print(d.breed)
```

## py_inh_4
### 소리만 클래스 변수로
자식마다 다른 것이 "소리 문자열"뿐이라면 메서드는 부모에 하나만 두고, 자식은 값만 바꿉니다.
```python
class Animal:
    sound = ""

    def make_sound(self):
        print(self.sound)

class Dog(Animal):
    sound = "멍멍!"

class Cat(Animal):
    sound = "야옹!"

for a in [Dog(), Cat()]:
    a.make_sound()
```
### 추상 클래스로 강제하기
abc 모듈의 ABC와 @abstractmethod를 쓰면, 자식이 make_sound를 만들지 않았을 때 객체를 만들 수 없게 막습니다.
```python
from abc import ABC, abstractmethod

class Animal(ABC):
    @abstractmethod
    def make_sound(self):
        ...

class Dog(Animal):
    def make_sound(self):
        print("멍멍!")

class Cat(Animal):
    def make_sound(self):
        print("야옹!")

for a in [Dog(), Cat()]:
    a.make_sound()
```

## py_inh_6
### issubclass로 클래스끼리
객체가 아니라 클래스끼리의 관계는 issubclass로 확인합니다. type(d)는 객체의 정확한 클래스입니다.
```python
class Animal:
    pass

class Dog(Animal):
    pass

d = Dog()
print(issubclass(type(d), Animal))
print(type(d) is Dog)
```

## py_ds_1
### filter와 lambda
컴프리헨션 대신 filter로 조건에 맞는 것만 남길 수 있습니다. (문제는 컴프리헨션 연습이에요 — 참고용)
```python
print(list(filter(lambda x: x % 2 == 0, range(1, 11))))
```
### range의 step
처음부터 짝수만 만들면 조건이 필요 없습니다.
```python
print(list(range(2, 11, 2)))
```

## py_ds_2
### dict와 zip
키 리스트와 값 리스트를 zip으로 짝지어 dict로 만듭니다.
```python
keys = range(1, 6)
print(dict(zip(keys, [k ** 2 for k in keys])))
```

## py_ds_3
### 행을 먼저 꺼낸 뒤
두 단계로 나눠 쓰면 matrix[1][2]가 "두 번째 행의 세 번째 값"이라는 뜻이 더 잘 보입니다.
```python
matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
row = matrix[1]
print(row[2])
```

## py_ds_4
### statistics.mean
평균 전용 함수가 표준 라이브러리에 있습니다. 결과가 정수로 떨어지면 정수로 나오니 출력 모양을 확인하세요.
```python
from statistics import mean

scores = {"민수": [90, 85], "철수": [70, 80]}
print(float(mean(scores["민수"])))
```

## py_ds_5
### operator.itemgetter
lambda x: x[1] 대신 itemgetter(1)을 쓰면 조금 더 빠르고, 의도("1번 칸 기준")가 이름으로 드러납니다.
```python
from operator import itemgetter

students = [("민수", 90), ("철수", 70), ("영희", 85)]
print(sorted(students, key=itemgetter(1), reverse=True))
```
### 점수에 - 붙이기
reverse 대신 key에서 -를 붙여도 내림차순이 됩니다. 기준이 여러 개일 때 특히 쓸모 있습니다.
```python
students = [("민수", 90), ("철수", 70), ("영희", 85)]
print(sorted(students, key=lambda x: -x[1]))
```

## py_ds_6
### intersection 메서드
& 기호 대신 메서드로 씁니다. 메서드는 리스트도 받을 수 있습니다.
```python
a = {1, 2, 3, 4}
b = {3, 4, 5, 6}
print(sorted(a.intersection(b)))
```

## py_str_1
### round와 format
round(pi, 2)는 숫자를, format(pi, ".2f")는 문자열을 돌려줍니다. 3.10처럼 끝의 0까지 보여야 할 때는 format/f-string이 맞습니다.
```python
pi = 3.14159265
print(format(pi, ".2f"))
```

## py_str_2
### f-string 서식
`{num:03d}`는 "정수를 3칸, 빈자리는 0으로"라는 뜻입니다.
```python
num = 7
print(f"{num:03d}")
```
### rjust로 왼쪽 채우기
오른쪽 정렬하면서 왼쪽 빈칸을 원하는 글자로 채웁니다.
```python
num = 7
print(str(num).rjust(3, "0"))
```

## py_str_3
### 언패킹과 sep
print에 리스트를 풀어서 넣고 구분자를 ", "로 주면 화면에는 같은 결과가 나옵니다. 문자열 값이 필요하면 join을 쓰세요.
```python
fruits = ["사과", "바나나", "포도"]
print(*fruits, sep=", ")
```

## py_algo_1
### 반복문으로
재귀 없이 곱해 나가면 깊이 제한 걱정이 없습니다. (문제는 재귀 연습이에요 — 참고용)
```python
def factorial(n):
    result = 1
    for i in range(2, n + 1):
        result *= i
    return result

print(factorial(5))
```
### reduce로 접기
1부터 n까지를 앞에서부터 차례로 곱해 하나로 줄입니다.
```python
from functools import reduce

def factorial(n):
    return reduce(lambda a, b: a * b, range(1, n + 1), 1)

print(factorial(5))
```

## py_algo_2
### 재귀로 이분탐색
범위를 반씩 줄이는 과정을 재귀 호출로 표현합니다.
```python
def binary_search(arr, target, low=0, high=None):
    if high is None:
        high = len(arr) - 1
    if low > high:
        return -1
    mid = (low + high) // 2
    if arr[mid] == target:
        return mid
    if arr[mid] < target:
        return binary_search(arr, target, mid + 1, high)
    return binary_search(arr, target, low, mid - 1)

print(binary_search([1, 3, 5, 7, 9, 11, 13], 9))
```
### bisect 모듈
표준 라이브러리의 이분탐색입니다.
```python
from bisect import bisect_left

numbers = [1, 3, 5, 7, 9, 11, 13]
i = bisect_left(numbers, 9)
print(i if i < len(numbers) and numbers[i] == 9 else -1)
```

## py_algo_3
### 교환이 없으면 멈추기
한 바퀴 동안 교환이 없으면 이미 정렬된 것이라 일찍 끝냅니다.
```python
numbers = [5, 2, 4, 1, 3]
n = len(numbers)
for i in range(n):
    swapped = False
    for j in range(n - i - 1):
        if numbers[j] > numbers[j + 1]:
            numbers[j], numbers[j + 1] = numbers[j + 1], numbers[j]
            swapped = True
    if not swapped:
        break
print(numbers)
```
### 삽입 정렬
앞쪽을 정렬된 상태로 유지하며, 새 값을 알맞은 자리에 끼워 넣습니다. 거의 정렬된 데이터에서 빠릅니다.
```python
numbers = [5, 2, 4, 1, 3]
for i in range(1, len(numbers)):
    x = numbers[i]
    j = i - 1
    while j >= 0 and numbers[j] > x:
        numbers[j + 1] = numbers[j]
        j -= 1
    numbers[j + 1] = x
print(numbers)
```

## py_algo_4
### 정렬 후 마지막
정렬하면 가장 큰 값이 맨 뒤에 옵니다. 한 바퀴(O(n))보다 느린 O(n log n)이라 참고용입니다.
```python
numbers = [4, 8, 2, 9, 5]
print(sorted(numbers)[-1])
```

## py_algo_5
### 재귀 유클리드 호제법
gcd(a, b) = gcd(b, a % b)를 그대로 재귀로 씁니다.
```python
def gcd(a, b):
    return a if b == 0 else gcd(b, a % b)

print(gcd(24, 36))
```
### math.gcd
표준 라이브러리에 이미 있습니다.
```python
import math

print(math.gcd(24, 36))
```

## py_algo_6
### 제곱근까지만 나눠 보기
n이 a × b라면 둘 중 하나는 √n 이하입니다. 그래서 √n까지만 나눠 보면 충분하고, 큰 수에서 훨씬 빠릅니다.
```python
def is_prime(n):
    if n < 2:
        return False
    i = 2
    while i * i <= n:
        if n % i == 0:
            return False
        i += 1
    return True

for i in range(1, 21):
    if is_prime(i):
        print(i)
```
### 에라토스테네스의 체
범위 안의 소수를 한꺼번에 구할 때는 배수를 지워 나가는 체가 가장 빠릅니다.
```python
n = 20
sieve = [True] * (n + 1)
sieve[0] = sieve[1] = False
for i in range(2, int(n ** 0.5) + 1):
    if sieve[i]:
        for j in range(i * i, n + 1, i):
            sieve[j] = False
for i in range(1, n + 1):
    if sieve[i]:
        print(i)
```

## py_expert_decorator_uppercase
### functools.wraps를 붙인 데코레이터
감싼 함수가 원래 이름(__name__)과 설명을 유지하게 해 주는 것이 좋은 습관입니다.
```python
import functools

def upper_decorator(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs).upper()
    return wrapper

@upper_decorator
def solution(word):
    return word
```
### 클래스로 만든 데코레이터
__call__을 가진 클래스도 데코레이터가 될 수 있습니다. 상태(예: 호출 횟수)를 들고 다니기 좋습니다.
```python
class upper_decorator:
    def __init__(self, func):
        self.func = func

    def __call__(self, *args, **kwargs):
        return self.func(*args, **kwargs).upper()

@upper_decorator
def solution(word):
    return word
```

## py_expert_closure_counter
### nonlocal 클로저
바깥 함수의 변수 count를 nonlocal로 바꿔 가며 기억합니다.
```python
def make_counter():
    count = 0
    def counter():
        nonlocal count
        count += 1
        return count
    return counter

def solution():
    counter = make_counter()
    return [counter(), counter(), counter()]
```
### itertools.count
1부터 하나씩 늘어나는 이터레이터의 next를 그대로 카운터로 씁니다.
```python
import itertools

def make_counter():
    return itertools.count(1).__next__

def solution():
    counter = make_counter()
    return [counter(), counter(), counter()]
```

## py_expert_args_kwargs
### sum 두 번
args는 튜플, kwargs는 딕셔너리라서 각각의 합을 더합니다.
```python
def solution(*args, **kwargs):
    return sum(args) + sum(kwargs.values())
```
### 하나로 이어서 더하기
itertools.chain으로 두 묶음을 이어 붙인 뒤 한 번에 더합니다.
```python
from itertools import chain

def solution(*args, **kwargs):
    return sum(chain(args, kwargs.values()))
```

## py_expert_nested_comprehension
### 중첩 컴프리헨션 한 줄
바깥 for(행)를 먼저, 안쪽 for(원소)를 다음에 씁니다.
```python
def solution(matrix):
    return [x * x for row in matrix for x in row if x % 2 == 0]
```
### chain + 컴프리헨션
itertools.chain.from_iterable로 먼저 펼치면 for가 하나만 남습니다.
```python
from itertools import chain

def solution(matrix):
    return [x * x for x in chain.from_iterable(matrix) if x % 2 == 0]
```

## py_expert_generator_primes
### while True + yield
2부터 하나씩 올라가며 소수일 때만 yield 합니다.
```python
def solution(n):
    def is_prime(x):
        if x < 2:
            return False
        for d in range(2, int(x ** 0.5) + 1):
            if x % d == 0:
                return False
        return True

    def prime_gen():
        x = 2
        while True:
            if is_prime(x):
                yield x
            x += 1

    gen = prime_gen()
    return [next(gen) for _ in range(n)]
```
### 지금까지의 소수로만 나눠 보기
새 수를 이미 찾은 소수들로만 나눠 보면 is_prime 없이도 됩니다.
```python
def solution(n):
    def prime_gen():
        found = []
        x = 2
        while True:
            if all(x % p for p in found if p * p <= x):
                found.append(x)
                yield x
            x += 1

    gen = prime_gen()
    return [next(gen) for _ in range(n)]
```

## py_expert_memo_fib
### 딕셔너리 메모
계산한 값은 memo에 넣고, 다시 필요하면 꺼내 씁니다.
```python
def solution(n):
    memo = {}
    def fib(k):
        if k < 2:
            return k
        if k not in memo:
            memo[k] = fib(k - 1) + fib(k - 2)
        return memo[k]
    return fib(n)
```
### lru_cache
메모이제이션을 데코레이터 한 줄로 맡깁니다.
```python
from functools import lru_cache

def solution(n):
    @lru_cache(maxsize=None)
    def fib(k):
        return k if k < 2 else fib(k - 1) + fib(k - 2)
    return fib(n)
```

## py_expert_context_manager
### __enter__ / __exit__ 구현
들어갈 때와 나올 때 log에 기록합니다. __exit__이 False(또는 None)를 돌려주면 예외는 밖으로 그대로 나갑니다.
```python
def solution():
    log = []

    class Resource:
        def __enter__(self):
            log.append("enter")
            return self

        def __exit__(self, exc_type, exc_val, exc_tb):
            log.append("exit")
            return False

    with Resource():
        log.append("using")
    return log
```
### contextlib.contextmanager
클래스 대신 제너레이터 함수 하나로 만듭니다. yield 앞이 enter, 뒤가 exit입니다.
```python
from contextlib import contextmanager

def solution():
    log = []

    @contextmanager
    def Resource():
        log.append("enter")
        try:
            yield
        finally:
            log.append("exit")

    with Resource():
        log.append("using")
    return log
```

## py_expert_custom_iterator
### __iter__와 __next__
__iter__는 자기 자신을, __next__는 다음 짝수를 돌려주고 끝나면 StopIteration을 일으킵니다.
```python
def solution(start, end):
    class EvenRange:
        def __init__(self, start, end):
            self.current = start if start % 2 == 0 else start + 1
            self.end = end

        def __iter__(self):
            return self

        def __next__(self):
            if self.current >= self.end:
                raise StopIteration
            value = self.current
            self.current += 2
            return value

    return list(EvenRange(start, end))
```
### __iter__를 제너레이터로
__iter__ 안에서 yield를 쓰면 __next__를 직접 만들지 않아도 됩니다. 여러 번 돌 수 있다는 장점도 있습니다.
```python
def solution(start, end):
    class EvenRange:
        def __init__(self, start, end):
            self.start = start if start % 2 == 0 else start + 1
            self.end = end

        def __iter__(self):
            x = self.start
            while x < self.end:
                yield x
                x += 2

    return list(EvenRange(start, end))
```

## xmas_2026_gift1
### 번호를 직접 세기
enumerate 대신 번호 변수를 하나 두고 늘려도 됩니다.
```python
gifts = ["양말", "장갑", "목도리"]
number = 1
for gift in gifts:
    print(f"{number}. {gift}")
    number += 1
```

## xmas_2026_gift2
### 남은 날로 한 번 더 판단
남은 날을 먼저 계산하고, 0이면 크리스마스라고 판단합니다.
```python
day = 20
left = 25 - day
if left == 0:
    print("메리 크리스마스!")
else:
    print(f"크리스마스까지 {left}일 남았어요!")
```
