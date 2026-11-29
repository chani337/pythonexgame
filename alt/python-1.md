## basic_part1_q3
### print 하나로 여러 줄
print에 값을 여러 개 주고 sep="\n"(줄바꿈)을 구분자로 쓰면 한 번에 한 줄씩 출력됩니다.
```python
name = "김철수"
age = 20
food = "치킨"
print(name, age, food, sep="\n")
```

## basic_part1_q8
### 한 줄에 같은 값 넣기
`first = second = 100`처럼 연결해서 쓰면 두 변수에 같은 값이 한 번에 들어갑니다. 숫자·문자열처럼 바뀌지 않는 값에서는 안전하지만, 리스트에 이렇게 쓰면 두 변수가 같은 리스트를 가리키니 주의하세요.
```python
first = second = 100
print(first)
print(second)
```

## basic_part1_q10
### 튜플로 한 번에 담고 풀기
여러 변수를 한 줄에 만들 수 있습니다. 오른쪽 값들이 차례로 왼쪽 변수에 들어갑니다.
```python
name, age, region, hobby = "민수", 25, "광주", "게임"
for value in (name, age, region, hobby):
    print(value)
```

## basic_part2_q2
### f-string으로 끼워 넣기
문자열 안에 {변수}를 바로 넣는 방식입니다. 숫자와 섞을 때 str()로 바꿀 필요가 없어 실수가 줄어듭니다. (문제는 + 연결을 연습하는 것이에요)
```python
name = "민수"
print(f"안녕하세요 {name}")
```

## basic_part2_q3
### 반복문으로 이어 붙이기
* 연산자가 하는 일을 반복문으로 풀어 쓰면 이렇습니다.
```python
result = ""
for _ in range(3):
    result += "파이썬!"
print(result)
```

## basic_part2_q4
### 직접 세어 보기
len()이 하는 일을 반복문으로 풀어 보면 이렇습니다. (문제 조건은 len() 사용이에요 — 참고용)
```python
text = "Python"
count = 0
for _ in text:
    count += 1
print(count)
```

## basic_part2_q7
### 시작을 생략한 슬라이싱
처음부터 자를 때는 시작 위치 0을 생략할 수 있습니다.
```python
text = "Python"
print(text[:3])
```

## basic_part2_q9
### split과 join으로 바꾸기
"Java"를 기준으로 나눈 뒤 "Python"으로 이어 붙이면 replace와 같은 결과입니다. replace가 속에서 하는 일을 볼 수 있어요. (문제 조건은 replace() 사용이에요 — 참고용)
```python
text = "I like Java"
print("Python".join(text.split("Java")))
```

## basic_part3_q2
### 반복문과 연산자 표
연산 기호와 계산 함수를 묶어 두고 반복하면, 연산이 늘어나도 한 줄만 추가하면 됩니다.
```python
import operator

a, b = 20, 4
for op in (operator.add, operator.sub, operator.mul, operator.truediv):
    print(op(a, b))
```

## basic_part3_q3
### divmod로 몫과 나머지 한 번에
divmod는 (몫, 나머지)를 같이 돌려줍니다. 몫만 쓰면 됩니다.
```python
q, r = divmod(17, 5)
print(q)
```

## basic_part3_q5
### pow 함수와 곱셈
** 대신 pow(5, 2)나 5 * 5로도 됩니다.
```python
print(pow(5, 2))
```

## basic_part3_q8
### 비교 연산자 이어 쓰기
파이썬은 `20 <= age <= 30`처럼 비교를 이어 쓸 수 있습니다. 수학 식처럼 읽혀서 더 짧고 실수가 적습니다. (문제 조건은 and 사용이에요 — 참고용)
```python
age = 25
print(20 <= age <= 30)
```

## intermediate_part4_q3
### 삼항 연산자 한 줄
`값1 if 조건 else 값2`로 if-else를 한 줄에 씁니다.
```python
number = 7
print("짝수입니다." if number % 2 == 0 else "홀수입니다.")
```

## intermediate_part4_q4
### 삼항 연산자
조건에 따라 두 값 중 하나를 고르는 경우는 한 줄로 충분합니다.
```python
score = 75
print("합격" if score >= 60 else "불합격")
```

## intermediate_part4_q6
### 딕셔너리와 비교 결과
(number > 0) - (number < 0)은 양수면 1, 음수면 -1, 0이면 0이 됩니다. 이 값을 키로 문구를 꺼냅니다. 분기가 많을 때 쓰는 표 방식의 예입니다. (문제는 if-elif-else 연습이에요 — 참고용)
```python
number = -5
sign = (number > 0) - (number < 0)
messages = {1: "양수입니다.", -1: "음수입니다.", 0: "0입니다."}
print(messages[sign])
```

## intermediate_part4_q7
### 경계값 표 + 반복문
기준 점수와 등급을 표로 두고 위에서부터 확인합니다. 등급이 늘어나도 표만 고치면 됩니다.
```python
score = 85
grade = "D"
for cut, letter in ((90, "A"), (80, "B"), (70, "C")):
    if score >= cut:
        grade = letter
        break
print(grade)
```
### bisect로 구간 찾기
정렬된 경계값에서 몇 번째 구간인지 이분탐색으로 찾습니다. 등급이 아주 많을 때 유용합니다.
```python
from bisect import bisect_right

score = 85
print("DCBA"[bisect_right([70, 80, 90], score)])
```

## intermediate_part4_q9
### 배송비를 계산해서 출력
"무료"인지보다 배송비 숫자를 먼저 계산해 두면, 나중에 결제 금액 계산에도 그대로 쓸 수 있습니다.
```python
price = 65000
fee = 0 if price >= 50000 else 3000
print("무료 배송" if fee == 0 else f"배송비 {fee}원")
```

## intermediate_part4_q10
### all()로 조건 모으기
조건이 여러 개면 리스트에 모아 all()로 "모두 참인가"를 확인할 수 있습니다.
```python
is_login = True
is_admin = True
print("관리자 페이지 접속 가능" if all([is_login, is_admin]) else "접속 불가")
```

## intermediate_part5_q4
### 음수 인덱스로 자르기
끝에서 한 칸 전까지는 -1로 쓸 수 있습니다. 리스트 길이가 바뀌어도 "처음과 끝을 뺀 나머지"가 됩니다.
```python
numbers = [10, 20, 30, 40, 50]
print(numbers[1:-1])
```

## intermediate_part5_q5
### + 로 새 리스트 만들기
append는 원래 리스트를 바꾸고, +는 새 리스트를 만듭니다. 원본을 지켜야 할 때 씁니다. (문제 조건은 append() 사용이에요 — 참고용)
```python
fruits = ["사과", "바나나"]
fruits = fruits + ["딸기"]
print(fruits)
```

## intermediate_part5_q6
### 컴프리헨션으로 걸러 내기
remove는 처음 나온 하나만 지웁니다. 같은 값을 모두 지우고 싶다면 컴프리헨션으로 남길 것만 고릅니다. (문제 조건은 remove() 사용이에요 — 참고용)
```python
fruits = ["사과", "바나나", "포도"]
fruits = [f for f in fruits if f != "바나나"]
print(fruits)
```

## intermediate_part5_q9
### sorted()로 새 리스트
sort()는 원본을 바꾸고 None을 돌려주며, sorted()는 정렬된 새 리스트를 돌려줍니다. (문제 조건은 sort() 사용이에요 — 참고용)
```python
numbers = [5, 2, 4, 1, 3]
print(sorted(numbers))
```

## intermediate_part5_q10
### count로 확인
개수가 0보다 크면 들어 있는 것입니다. in이 더 빠르고 읽기 좋지만, "몇 개 있는지"도 필요할 때 씁니다. (문제 조건은 in 사용이에요 — 참고용)
```python
fruits = ["사과", "바나나", "포도"]
print(fruits.count("바나나") > 0)
```

## intermediate_part6_q7
### 언패킹으로 합치기
`(*a, *b)`는 두 튜플의 원소를 풀어서 새 튜플에 담습니다. 리스트와 섞을 때도 씁니다.
```python
tuple1 = (1, 2, 3)
tuple2 = (4, 5, 6)
print((*tuple1, *tuple2))
```

## intermediate_part6_q9
### 인덱스로 꺼내기
언패킹 대신 위치로 꺼내도 됩니다. 값이 많을 때는 언패킹이 훨씬 읽기 좋습니다.
```python
data = ("민수", 25)
name = data[0]
age = data[1]
print(name)
print(age)
```

## advanced_part7_q1
### while문으로
for 대신 while로 같은 일을 할 수 있습니다. 변수를 직접 늘려야 해서 실수(무한 반복)할 여지가 있습니다. (문제 조건은 for와 range() 사용이에요 — 참고용)
```python
i = 1
while i <= 5:
    print(i)
    i += 1
```
### 리스트를 한꺼번에
range를 풀어서 sep="\n"으로 한 번에 출력합니다.
```python
print(*range(1, 6), sep="\n")
```

## advanced_part7_q3
### range의 간격(step)
2부터 2씩 건너뛰면 처음부터 짝수만 나와서 if가 필요 없습니다.
```python
for i in range(2, 11, 2):
    print(i)
```

## advanced_part7_q4
### sum과 range
1부터 5까지 더하기는 sum(range(1, 6)) 한 줄입니다.
```python
print(sum(range(1, 6)))
```
### 공식으로
1부터 n까지의 합은 n × (n + 1) / 2 입니다. n이 아무리 커도 한 번 계산이면 끝납니다.
```python
n = 5
print(n * (n + 1) // 2)
```

## advanced_part7_q6
### reversed()로 뒤집기
range(1, 6)을 뒤집어 돌립니다. step -1보다 읽기 쉬울 때가 많습니다.
```python
for i in reversed(range(1, 6)):
    print(i)
```

## advanced_part7_q7
### 구구단을 함수로
단을 매개변수로 받는 함수로 만들면 다른 단도 한 줄로 출력할 수 있습니다.
```python
def times_table(dan):
    for i in range(1, 10):
        print(f"{dan} x {i} = {dan * i}")

times_table(2)
```

## advanced_part7_q8
### 3부터 3씩
3의 배수는 3부터 3씩 늘리면 바로 나옵니다. (문제는 % 연산 연습이에요 — 참고용)
```python
for i in range(3, 21, 3):
    print(i)
```

## advanced_part7_q9
### for문으로
같은 일을 for로 쓰면 증가를 잊을 일이 없습니다. while은 "몇 번 돌지 모를 때" 씁니다. (문제는 while 연습이에요)
```python
for i in range(1, 6):
    print(i)
```

## advanced_part7_q10
### sum() 한 줄
반복문이 하는 일을 sum이 대신합니다. (문제 조건은 for 사용이에요 — 참고용)
```python
numbers = [10, 20, 30, 40]
print(sum(numbers))
```

## advanced_part8_q4
### pow와 곱셈, 람다
같은 일을 하는 여러 방법입니다. 한 줄로 값을 돌려주는 함수는 람다로도 쓸 수 있어요.
```python
square = lambda n: n * n
print(square(5))
```

## advanced_part8_q5
### 삼항 연산자로 한 줄
두 값 중 하나를 돌려주는 함수는 return 한 줄로 충분합니다.
```python
def check_age(age):
    return "성인" if age >= 19 else "미성년자"

print(check_age(20))
```

## advanced_part8_q6
### 리스트 인덱스로 고르기
n % 2는 0 또는 1이므로, 그 값을 인덱스로 써서 문구를 고를 수 있습니다.
```python
def check_number(n):
    return ["짝수", "홀수"][n % 2]

print(check_number(8))
```

## advanced_part8_q7
### max() 내장 함수
두 값 중 큰 값은 max(a, b)입니다. 직접 비교를 연습한 뒤에는 이렇게 씁니다.
```python
def find_max(a, b):
    return max(a, b)

print(find_max(10, 20))
```
### 삼항 연산자
if-else를 한 줄로 줄인 모양입니다.
```python
def find_max(a, b):
    return a if a > b else b

print(find_max(10, 20))
```

## advanced_part8_q8
### 할인율을 매개변수로
기본값이 있는 매개변수로 만들면 다른 할인율에도 쓸 수 있습니다.
```python
def discount(price, rate=0.1):
    return price * (1 - rate)

print(discount(10000))
```

## advanced_part8_q9
### 언패킹으로 한 번에
print(*items, sep="\n")은 리스트의 값을 하나씩 줄 바꿔 출력합니다.
```python
def print_items(items):
    print(*items, sep="\n")

print_items(["사과", "바나나", "포도"])
```

## advanced_part8_q10
### 경계값 표로 등급 고르기
점수 기준을 표로 두면 등급이 바뀌어도 함수 본문은 그대로입니다.
```python
def get_grade(score):
    for cut, grade in ((90, "A"), (80, "B"), (70, "C")):
        if score >= cut:
            return grade
    return "D"

print(get_grade(85))
```

## advanced_part9_q1
### dict() 함수로 만들기
키가 문자열이면 dict(키=값) 형태로도 만들 수 있습니다.
```python
student = dict(name="민수", age=20)
print(student)
```

## advanced_part9_q2
### get()으로 꺼내기
get()은 키가 없을 때 에러 대신 None(또는 기본값)을 돌려줍니다.
```python
student = {"name": "민수", "age": 20}
print(student.get("name"))
```

## advanced_part9_q3
### update()로 추가
여러 개를 한 번에 추가할 때 편합니다.
```python
student = {"name": "민수", "age": 20}
student.update({"major": "컴퓨터공학"})
print(student)
```

## advanced_part9_q4
### 기존 값을 이용해 바꾸기
나이를 1 늘리는 일이라면 += 로 쓸 수 있습니다.
```python
student = {"name": "민수", "age": 20}
student["age"] += 1
print(student)
```

## advanced_part9_q5
### pop()으로 지우면서 값 받기
pop은 지운 값을 돌려줘서, 지우기 전에 값이 필요할 때 씁니다. (문제 조건은 del 사용이에요 — 참고용)
```python
student = {"name": "민수", "age": 20}
removed = student.pop("age")
print(student)
```

## advanced_part9_q8
### 키로 돌며 꺼내기
items() 대신 키로 돌면서 값을 꺼낼 수도 있습니다. items()가 더 짧고 빠릅니다. (문제 조건은 items() 사용이에요 — 참고용)
```python
student = {"name": "민수", "age": 20}
for key in student:
    print(key, student[key])
```

## advanced_part9_q9
### get()과 기본값
없는 상품을 물어볼 수 있다면 get(키, 기본값)이 안전합니다.
```python
prices = {"키보드": 30000, "마우스": 15000, "모니터": 200000}
print(prices.get("키보드", "없는 상품"))
```

## advanced_part9_q10
### 컴프리헨션으로 고른 뒤 출력
조건에 맞는 이름만 리스트로 모은 뒤 한 번에 출력합니다. 고른 결과를 다른 곳에서도 쓸 때 좋습니다.
```python
scores = {"민수": 90, "철수": 70, "영희": 85}
passed = [name for name, score in scores.items() if score >= 80]
print(*passed, sep="\n")
```

## numpy_q1
### np.mean 함수
메서드(scores.mean()) 대신 함수(np.mean(scores))로도 씁니다. 리스트를 바로 넣어도 됩니다.
```python
import numpy as np

scores = np.array([80, 90, 75, 95, 100])
print(np.mean(scores))
```

## numpy_q2
### np.where로 위치를 찾아 꺼내기
조건이 참인 위치(인덱스)를 구한 뒤 그 위치의 값을 꺼냅니다. 불리언 인덱싱이 하는 일을 두 단계로 나눈 것입니다.
```python
import numpy as np

arr = np.array([10, 15, 20, 25, 30])
idx = np.where(arr >= 20)
print(arr[idx])
```

## np_b1
### np.sum 함수
메서드(cups.sum()) 대신 함수 모양으로 씁니다. 리스트를 바로 넣어도 됩니다.
```python
import numpy as np

cups = np.array([3, 7, 2, 9, 4])
print(np.sum(cups))
```

## np_b2
### np.multiply
연산자 * 대신 함수 이름으로도 씁니다. 결과는 같습니다.
```python
import numpy as np

prices = np.array([1200, 3500, 800, 4100])
print(np.multiply(prices, 2))
```

## np_b3
### np.shape · np.size 함수
속성 대신 함수로도 같은 값을 얻습니다.
```python
import numpy as np

table = np.array([[1, 2, 3], [4, 5, 6]])
print(np.shape(table))
print(np.size(table))
```

## np_b4
### 범위를 만든 뒤 거르기
arange로 2~10을 만들고 짝수만 남깁니다. step을 쓰는 것이 더 간단하지만, 조건이 복잡할 때 이 방식을 씁니다.
```python
import numpy as np

nums = np.arange(2, 11)
print(nums[nums % 2 == 0])
```

## np_i1
### np.max · np.argmax 함수
메서드 대신 함수 모양으로 씁니다.
```python
import numpy as np

temps = np.array([29, 31, 27, 25, 28, 32, 33])
print(np.max(temps))
print(np.argmax(temps))
```

## np_i2
### 행마다 반복해서 더하기
axis=1이 무엇을 하는지 반복문으로 풀어 본 것입니다. 결과를 배열로 다시 만들어 출력 모양을 맞춥니다.
```python
import numpy as np

grid = np.arange(12).reshape(3, 4)
print(np.array([row.sum() for row in grid]))
```

## np_i3
### count_nonzero
조건 배열에서 True의 개수를 세는 함수입니다.
```python
import numpy as np

scores = np.array([92, 79, 88, 95, 58, 87, 81, 90, 73, 66])
print(np.count_nonzero(scores >= 80))
```

## np_a1
### np.mean에 axis
함수 모양으로 쓰고, 반올림은 결과 배열의 round 메서드로 합니다.
```python
import numpy as np

scores = np.array([
    [85, 78, 92],
    [92, 88, 79],
    [76, 95, 88],
    [88, 82, 95],
])
print(np.mean(scores, axis=0).round(1))
```

## np_a2
### np.mean · np.std 함수로
메서드 대신 함수 모양으로 쓴 같은 계산입니다.
```python
import numpy as np

scores = np.array([70, 80, 90, 100])
z = (scores - np.mean(scores)) / np.std(scores)
print(z.round(2))
```

## np_e1
### np.outer (바깥 곱)
두 1차원 배열의 모든 조합을 곱한 표를 만드는 함수입니다. reshape 없이 같은 표가 나옵니다.
```python
import numpy as np

prices = np.array([10000, 25000, 40000])
rates = np.array([0.1, 0.2, 0.3])
print(np.outer(prices, 1 - rates).astype(int))
```
### np.newaxis로 차원 늘리기
reshape(3, 1) 대신 [:, np.newaxis]로 세로 배열을 만들어 브로드캐스팅합니다.
```python
import numpy as np

prices = np.array([10000, 25000, 40000])
rates = np.array([0.1, 0.2, 0.3])
print((prices[:, np.newaxis] * (1 - rates)).astype(int))
```

## np_e2
### 리스트 컴프리헨션으로 만들고 배열로
np.where가 하는 일을 반복문으로 풀어 본 것입니다. 큰 배열에서는 np.where가 훨씬 빠릅니다.
```python
import numpy as np

scores = np.array([85, 58, 72, 45, 90, 60])
print(np.array(['P' if s >= 60 else 'F' for s in scores]))
```

## pd_b1
### 행 수와 열 수를 따로
len(df)는 행 수, len(df.columns)는 열 수입니다. 튜플로 묶으면 shape와 같습니다.
```python
import pandas as pd

df = pd.read_csv('data/students.csv')
print((len(df), len(df.columns)))
```

## pd_b2
### list()로 감싸기
df.columns를 list()에 넣어도 열 이름 리스트가 됩니다.
```python
import pandas as pd

df = pd.read_csv('data/students.csv')
print(list(df.columns))
```

## pd_b3
### 점 표기법으로 열 꺼내기
열 이름이 변수 이름처럼 생겼으면 df.수학처럼 꺼낼 수도 있습니다. (공백이나 특수 문자가 있으면 [ ]만 됩니다)
```python
import pandas as pd

df = pd.read_csv('data/students.csv')
print(df.수학.mean())
```

## pd_b4
### iloc로 위치 지정
앞의 3행은 행 위치 0~2, 열은 이름으로 고릅니다. loc는 이름, iloc는 위치 기준입니다.
```python
import pandas as pd

df = pd.read_csv('data/students.csv')
print(df.loc[:2, ['이름', '국어']])
```

## pd_i1
### query 메서드
조건을 문자열로 쓰는 방식입니다. 조건이 길어질 때 읽기 좋습니다.
```python
import pandas as pd

df = pd.read_csv('data/students.csv')
print(df.query('수학 >= 90')['이름'].tolist())
```
### loc에 조건과 열을 한 번에
행 조건과 열 이름을 loc 하나로 고릅니다.
```python
import pandas as pd

df = pd.read_csv('data/students.csv')
print(df.loc[df['수학'] >= 90, '이름'].tolist())
```

## pd_i2
### nlargest
"큰 순서로 n개"를 뽑는 전용 메서드입니다. 정렬 후 head보다 짧습니다.
```python
import pandas as pd

df = pd.read_csv('data/students.csv')
print(df.nlargest(3, '국어')['이름'].tolist())
```

## pd_i3
### sum(axis=1)로 총점
여러 열을 고른 뒤 행 방향으로 더합니다. 과목이 늘어도 리스트만 고치면 됩니다.
```python
import pandas as pd

df = pd.read_csv('data/students.csv')
df['총점'] = df[['국어', '영어', '수학']].sum(axis=1)
best = df.sort_values('총점', ascending=False).iloc[0]
print(best['이름'])
print(best['총점'])
```

## pd_i4
### groupby와 size
반으로 묶은 뒤 묶음마다 행 수를 셉니다. groupby 결과는 반 이름순으로 정렬되어 나옵니다.
```python
import pandas as pd

df = pd.read_csv('data/students.csv')
print(df.groupby('반').size().rename('count'))
```

## pd_a1
### agg로 이름 붙여 집계
groupby 뒤 agg를 쓰면 여러 집계를 한 번에 할 수 있습니다. 하나만 쓰면 mean과 같습니다.
```python
import pandas as pd

df = pd.read_csv('data/students.csv')
print(df.groupby('반')['수학'].agg('mean').round(1))
```

## pd_a2
### assign으로 열 만들며 이어 쓰기
원본을 바꾸지 않고 새 열을 붙인 데이터프레임을 만들어, 메서드를 줄줄이 이어 씁니다(메서드 체이닝).
```python
import pandas as pd

df = pd.read_csv('data/sales.csv')
result = (
    df.assign(매출=df['수량'] * df['단가'])
      .groupby('지점')['매출'].sum()
      .sort_values(ascending=False)
)
print(result)
```

## pd_a3
### 평균을 구할 때만 0으로
fillna를 원본에 저장하지 않고, 평균을 낼 때만 채운 값을 씁니다. 원본의 빈칸 정보를 지키고 싶을 때 좋습니다.
```python
import pandas as pd

df = pd.read_csv('data/weather.csv')
print(df['강수량'].isna().sum())
filled = df.assign(강수량=df['강수량'].fillna(0))
print(filled.groupby('도시')['강수량'].mean().round(2))
```

## pd_e1
### groupby + unstack
월과 지점으로 묶어 합계를 구한 뒤, 지점을 열로 펼칩니다. pivot_table이 속에서 하는 일입니다.
```python
import pandas as pd

df = pd.read_csv('data/sales.csv')
df['매출'] = df['수량'] * df['단가']
df['월'] = pd.to_datetime(df['날짜']).dt.month
print(df.groupby(['월', '지점'])['매출'].sum().unstack())
```

## pd_e2
### 정렬해서 첫 줄
도시별 평균을 큰 순서로 정렬하면 첫 줄이 답입니다.
```python
import pandas as pd

df = pd.read_csv('data/weather.csv')
avg = (df['최고기온'] - df['최저기온']).groupby(df['도시']).mean().sort_values(ascending=False)
print(avg.index[0])
print(round(avg.iloc[0], 2))
```

## lambda_q1
### 리스트 컴프리헨션
map + lambda는 컴프리헨션으로 바꿔 쓸 수 있고, 파이썬에서는 이쪽이 더 흔합니다. (문제는 map과 lambda 연습이에요)
```python
numbers = [1, 2, 3, 4, 5]
print(list(x ** 2 for x in numbers))
```
### 이름 있는 함수를 map에
lambda 대신 def로 만든 함수를 넘겨도 됩니다. 함수가 길어지면 이쪽이 읽기 좋습니다.
```python
def square(x):
    return x ** 2

numbers = [1, 2, 3, 4, 5]
print(list(map(square, numbers)))
```

## algorithm_q1
### 투 포인터로 비교
뒤집은 문자열을 만들지 않고 양 끝에서 안쪽으로 오며 비교합니다.
```python
def is_palindrome(word):
    left, right = 0, len(word) - 1
    while left < right:
        if word[left] != word[right]:
            return False
        left += 1
        right -= 1
    return True

print(is_palindrome("kayak"))
print(is_palindrome("python"))
```

## algorithm_q2
### 리스트로 수열 만들기
수열을 리스트에 차례로 쌓은 뒤 10번째(인덱스 9)를 꺼냅니다. 수열 전체가 필요할 때 좋습니다.
```python
fib = [1, 1]
while len(fib) < 10:
    fib.append(fib[-1] + fib[-2])
print(fib[9])
```
### 재귀 (+ 기억하기)
점화식을 그대로 재귀로 씁니다. lru_cache가 없으면 n이 커질수록 같은 계산을 엄청 반복합니다.
```python
from functools import lru_cache

@lru_cache(maxsize=None)
def fibonacci(n):
    return 1 if n <= 2 else fibonacci(n - 1) + fibonacci(n - 2)

print(fibonacci(10))
```

## algorithm_q3
### 반복문으로 곱하기
math.factorial이 하는 일을 직접 계산합니다.
```python
result = 1
for i in range(1, 6):
    result *= i
print(result)
```
### math.prod
범위 안의 수를 모두 곱하는 함수입니다(파이썬 3.8+).
```python
import math

print(math.prod(range(1, 6)))
```

## algorithm_q4
### 직접 거르고 정렬
set과 sorted가 하는 일을 반복문으로 풀어 봅니다. (문제 조건은 set()과 sorted() 사용이에요 — 참고용)
```python
numbers = [4, 2, 8, 2, 4, 9, 1, 8]
unique = []
for n in numbers:
    if n not in unique:
        unique.append(n)
unique.sort()
print(unique)
```
