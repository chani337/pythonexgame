## js_q3
### 반복문으로 이어 붙이기
repeat()가 하는 일을 for문으로 풀어 보면 이렇습니다. (문제 조건은 repeat() 사용이에요 — 참고용)
```js
let result = "";
for (let i = 0; i < 3; i++) {
  result += "파이팅! ";
}
console.log(result);
```
### Array(n).fill + join
길이 3짜리 배열을 같은 값으로 채운 뒤 이어 붙입니다.
```js
console.log(Array(3).fill("파이팅! ").join(""));
```

## js_q4
### if-else
삼항 연산자 대신 if-else로 쓰면 분기 안에서 여러 줄을 실행할 수 있습니다.
```js
const number = 7;
if (number % 2 === 0) {
  console.log("짝수");
} else {
  console.log("홀수");
}
```

## js_q6
### at(-1)
최신 자바스크립트(ES2022)의 at()은 음수 인덱스를 지원합니다. 끝에서부터 셀 때 짧고 읽기 좋습니다. (문제는 length - 1 연습이에요 — 참고용)
```js
const numbers = [10, 20, 30, 40];
console.log(numbers.at(-1));
```
### slice(-1)
끝에서 하나를 잘라 새 배열을 만든 뒤 꺼냅니다.
```js
const numbers = [10, 20, 30, 40];
console.log(numbers.slice(-1)[0]);
```

## js_q7
### 문자열 + 연결
템플릿 리터럴 이전의 방식입니다. 변수가 많아질수록 따옴표와 +가 늘어나 읽기 어려워집니다. (문제 조건은 템플릿 리터럴이에요 — 참고용)
```js
const name = "찬희";
const score = 95;
console.log(name + "님의 점수는 " + score + "점입니다.");
```

## js_q9
### 배열 join
여러 단어를 공백으로 이을 때는 배열에 담아 join(" ")을 쓰면 단어 수와 상관없이 같은 코드입니다.
```js
console.log(["Hello", "World"].join(" "));
```

## js_q10
### if-else
삼항 연산자 대신 if-else로 나눠 씁니다.
```js
const age = 15;
if (age >= 18) {
  console.log("성인");
} else {
  console.log("미성년자");
}
```

## js_q11
### while문
for 대신 while로도 같은 합을 구할 수 있습니다.
```js
let total = 0;
let i = 1;
while (i <= 10) {
  total += i;
  i++;
}
console.log(total);
```
### 공식으로
1부터 n까지의 합은 n × (n + 1) / 2 입니다. (문제는 for문 연습이에요 — 참고용)
```js
const n = 10;
console.log((n * (n + 1)) / 2);
```

## js_q12
### for...of로 직접 모으기
map이 하는 일을 반복문으로 풀어 보면 이렇습니다.
```js
const numbers = [1, 2, 3, 4, 5];
const squares = [];
for (const n of numbers) {
  squares.push(n ** 2);
}
console.log(squares.join(", "));
```
### Array.from
Array.from(배열, 변환 함수)도 map과 같은 일을 합니다.
```js
const numbers = [1, 2, 3, 4, 5];
console.log(Array.from(numbers, (n) => n * n).join(", "));
```

## js_q13
### 처음부터 짝수만 만들기
Array.from으로 2, 4, …, 10을 바로 만듭니다. 걸러 낼 필요가 없습니다.
```js
console.log(Array.from({ length: 5 }, (_, i) => (i + 1) * 2).join(", "));
```

## js_q14
### for...of로 더하기
reduce가 속에서 하는 일입니다.
```js
const numbers = [10, 20, 30, 40, 50];
let sum = 0;
for (const n of numbers) sum += n;
console.log(sum);
```

## js_q15
### Math.max와 펼침 연산자
Math.max는 인자를 여러 개 받으므로, 배열을 ...으로 펼쳐 넣습니다.
```js
function getMax(numbers) {
  return Math.max(...numbers);
}

console.log(getMax([3, 7, 2, 9, 4]));
```
### reduce로 비교
두 값씩 비교하며 큰 값을 남깁니다.
```js
function getMax(numbers) {
  return numbers.reduce((a, b) => (a > b ? a : b));
}

console.log(getMax([3, 7, 2, 9, 4]));
```

## js_q16
### 에러 클래스 만들기
Error를 상속한 클래스를 만들면 catch에서 instanceof로 종류를 구분할 수 있습니다.
```js
class DivideByZeroError extends Error {}

function divide(a, b) {
  if (b === 0) throw new DivideByZeroError("0으로 나눌 수 없습니다.");
  return a / b;
}

try {
  divide(10, 0);
} catch (error) {
  if (error instanceof DivideByZeroError) console.log(error.message);
}
```

## js_q17
### 잔액 보호 (#비공개 필드)
#balance처럼 #을 붙인 필드는 클래스 밖에서 직접 바꿀 수 없습니다. 출금할 때 잔액도 확인합니다.
```js
class Account {
  #balance;
  constructor(owner, balance) {
    this.owner = owner;
    this.#balance = balance;
  }
  deposit(amount) {
    this.#balance += amount;
  }
  withdraw(amount) {
    if (amount > this.#balance) throw new Error("잔액 부족");
    this.#balance -= amount;
  }
  get balance() {
    return this.#balance;
  }
}

const acc = new Account("찬희", 10000);
acc.deposit(5000);
acc.withdraw(3000);
console.log(acc.balance);
```

## js_q18
### then으로 이어 쓰기
await 대신 Promise의 then에 다음 할 일을 넘깁니다. async/await가 나오기 전의 방식입니다.
```js
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

await wait(100).then(() => console.log("완료"));
```

## js_expert_closure_counter
### 클로저 + let
바깥 함수의 count를 안쪽 함수가 기억합니다. 밖에서는 count에 접근할 방법이 없습니다.
```js
function makeCounter() {
  let count = 0;
  return () => ++count;
}

const counter = makeCounter();
console.log(counter());
console.log(counter());
console.log(counter());
```
### 제너레이터를 감싼 카운터
1, 2, 3을 내주는 무한 제너레이터의 next를 감싸 숫자만 돌려줍니다.
```js
function makeCounter() {
  const gen = (function* () {
    let n = 1;
    while (true) yield n++;
  })();
  return () => gen.next().value;
}

const counter = makeCounter();
console.log(counter());
console.log(counter());
console.log(counter());
```

## js_expert_memo_fib
### memo 객체로 재귀
이미 계산한 n은 memo에서 바로 꺼냅니다.
```js
function fib(n, memo = {}) {
  if (n < 2) return n;
  if (memo[n] !== undefined) return memo[n];
  memo[n] = fib(n - 1, memo) + fib(n - 2, memo);
  return memo[n];
}

console.log(fib(40));
```
### 반복문으로 (재귀 없이)
직전 두 값만 들고 앞으로 가면 메모도 재귀도 필요 없습니다. (문제는 memo 사용 연습이에요 — 참고용)
```js
function fib(n) {
  let a = 0;
  let b = 1;
  for (let i = 0; i < n; i++) [a, b] = [b, a + b];
  return a;
}

console.log(fib(40));
```

## js_expert_hof_pipeline
### filter → map → reduce
짝수 거르기 → 제곱 → 더하기를 차례로 이어 씁니다.
```js
function solution(nums) {
  return nums
    .filter((n) => n % 2 === 0)
    .map((n) => n * n)
    .reduce((sum, n) => sum + n, 0);
}

console.log(solution([1, 2, 3, 4, 5, 6]));
```
### reduce 하나로
거르기·바꾸기·더하기를 reduce 한 번에 합칩니다. 배열을 여러 번 돌지 않지만, 체이닝보다 읽기는 어렵습니다.
```js
function solution(nums) {
  return nums.reduce((sum, n) => (n % 2 === 0 ? sum + n * n : sum), 0);
}

console.log(solution([1, 2, 3, 4, 5, 6]));
```

## js_expert_generator_fib
### 구조 분해로 두 값 갱신
[a, b] = [b, a + b]로 임시 변수 없이 두 값을 한 번에 바꿉니다.
```js
function* fibGen() {
  let [a, b] = [0, 1];
  while (true) {
    yield a;
    [a, b] = [b, a + b];
  }
}

const gen = fibGen();
const result = [];
for (let i = 0; i < 8; i++) {
  result.push(gen.next().value);
}
console.log(result);
```

## js_expert_class_inheritance
### 메서드 오버라이드
자식 클래스에서 같은 이름의 메서드를 다시 정의합니다.
```js
class Animal {
  speak() {
    return "...";
  }
}

class Dog extends Animal {
  speak() {
    return "멍멍!";
  }
}

class Cat extends Animal {
  speak() {
    return "야옹!";
  }
}

const animals = [new Dog(), new Cat()];
animals.forEach((a) => console.log(a.speak()));
```
### 소리만 생성자로 넘기기
자식마다 다른 것이 문자열뿐이라면 부모가 speak를 하나만 갖고, 자식은 super()로 소리만 넘깁니다.
```js
class Animal {
  constructor(sound = "...") {
    this.sound = sound;
  }
  speak() {
    return this.sound;
  }
}

class Dog extends Animal {
  constructor() {
    super("멍멍!");
  }
}

class Cat extends Animal {
  constructor() {
    super("야옹!");
  }
}

const animals = [new Dog(), new Cat()];
animals.forEach((a) => console.log(a.speak()));
```

## js_expert_promise_all_sum
### Promise.all + 구조 분해
세 Promise를 동시에 기다린 뒤 결과 배열을 a, b, c로 풀어 더합니다.
```js
function delayedValue(value, ms) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

async function solution() {
  const [a, b, c] = await Promise.all([
    delayedValue(10, 50),
    delayedValue(20, 30),
    delayedValue(30, 10),
  ]);
  return a + b + c;
}

console.log(await solution());
```
### 먼저 시작해 두고 차례로 await
Promise를 먼저 만들어 두면(=동시에 시작) 그다음 하나씩 await해도 전체 시간은 가장 긴 것 하나만큼입니다. Promise.all이 하는 일을 풀어 쓴 것입니다.
```js
function delayedValue(value, ms) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

async function solution() {
  const p1 = delayedValue(10, 50);
  const p2 = delayedValue(20, 30);
  const p3 = delayedValue(30, 10);
  return (await p1) + (await p2) + (await p3);
}

console.log(await solution());
```
