---
id: JS_13_CLOSURE
title: JS 13. 클로저와 스코프
category: js
---
# JS 13. 클로저와 스코프

## 1. 스코프 — 변수가 보이는 범위

| 선언 | 스코프 | 다시 대입 | 특징 |
|---|---|---|---|
| `const` | 블록 `{ }` | ❌ | 기본으로 이걸 쓴다 |
| `let` | 블록 `{ }` | ✅ | 값이 바뀌어야 할 때 |
| `var` | **함수** 전체 | ✅ | 옛날 방식. 블록을 무시해서 헷갈린다 → 쓰지 않기 |

```js
if (true) {
  const a = 1;
  let b = 2;
  var c = 3;
}
console.log(typeof a, typeof b); // undefined undefined — 블록 밖에서 안 보인다
console.log(c);                  // 3 — var는 블록을 뚫고 나온다

const outer = "바깥";
function show() {
  const inner = "안쪽";
  console.log(outer, inner);     // 안쪽 함수는 바깥 변수를 볼 수 있다
}
show();
```

안쪽에서는 바깥이 보이고, 바깥에서는 안쪽이 안 보입니다. 이렇게 **함수를 어디에 썼는지**로 보이는 범위가 정해지는 것을 **렉시컬 스코프**라고 합니다.

---

## 2. 클로저 — 바깥 변수를 기억하는 함수

함수 안에서 만든 함수는, 바깥 함수가 끝난 뒤에도 **바깥 변수에 계속 접근**할 수 있습니다. 이 함수를 **클로저**라고 합니다.

```js
function makeCounter() {
  let count = 0;                 // 밖에서 직접 건드릴 수 없는 비밀 변수
  return function () {
    count += 1;
    return count;
  };
}

const c1 = makeCounter();
const c2 = makeCounter();
console.log(c1(), c1(), c1()); // 1 2 3
console.log(c2());             // 1 — 각자 따로 기억한다
```

---

## 3. 클로저로 비공개 상태 만들기

`count`처럼 **바깥에서 바로 바꿀 수 없는 값**을 만들고, 정해진 함수로만 바꾸게 할 수 있습니다.

```js
function createAccount(initial) {
  let balance = initial;
  return {
    deposit(amount) {
      if (amount <= 0) throw new Error("0보다 큰 금액만");
      balance += amount;
      return balance;
    },
    withdraw(amount) {
      if (amount > balance) return "잔액 부족";
      balance -= amount;
      return balance;
    },
    getBalance: () => balance,
  };
}

const acc = createAccount(1000);
console.log(acc.deposit(500));    // 1500
console.log(acc.withdraw(3000));  // 잔액 부족
console.log(acc.getBalance());    // 1500
console.log(acc.balance);         // undefined — 직접 꺼낼 방법이 없다
```

---

## 4. 함수를 만드는 함수 (커링)

```js
const multiplier = (n) => (x) => x * n;
const double = multiplier(2);
const triple = multiplier(3);
console.log(double(10), triple(10));   // 20 30

const greet = (greeting) => (name) => `${greeting}, ${name}!`;
console.log(["민수", "서연"].map(greet("안녕")));   // [ '안녕, 민수!', '안녕, 서연!' ]
```

---

## 5. 반복문과 클로저 — var의 함정

`var`는 반복마다 새로 생기지 않고 **변수 하나를 같이 써서**, 나중에 실행되는 함수들이 모두 마지막 값을 봅니다. `let`은 반복마다 새 변수를 만들어 줍니다.

```js
const withVar = [];
for (var i = 0; i < 3; i++) {
  withVar.push(() => i);
}
console.log(withVar.map((f) => f()));   // [ 3, 3, 3 ]

const withLet = [];
for (let j = 0; j < 3; j++) {
  withLet.push(() => j);
}
console.log(withLet.map((f) => f()));   // [ 0, 1, 2 ]
```

---

## 6. 실전 예: 한 번만 실행, 결과 기억하기

```js
function once(fn) {
  let done = false;
  let result;
  return (...args) => {
    if (!done) {
      done = true;
      result = fn(...args);
    }
    return result;
  };
}

const init = once(() => {
  console.log("초기화!");
  return 42;
});
console.log(init(), init(), init());   // "초기화!"는 한 번만 찍힌다

function memoize(fn) {
  const cache = new Map();
  return (n) => {
    if (!cache.has(n)) cache.set(n, fn(n));
    return cache.get(n);
  };
}

const fib = memoize((n) => (n < 2 ? n : fib(n - 1) + fib(n - 2)));
console.log(fib(50));     // 12586269025 — 기억 없이는 한참 걸린다
```

> 클로저는 변수를 오래 붙잡고 있으므로, 큰 데이터를 쓸데없이 기억하지 않게 주의하세요.

```quiz
Q: makeCounter()를 두 번 호출해 만든 c1, c2에 대해 c1(); c1(); c2(); 를 실행하면 c2()의 결과는?
- 3
* 1
- 2
- undefined
> makeCounter를 부를 때마다 새 count가 생깁니다. c2는 자기 count를 처음 올려 1입니다.

Q: for (var i = 0; i < 3; i++) fs.push(() => i); 후 fs[0]()의 결과는?
- 0
- undefined
* 3
- 에러
> var는 반복 전체에서 i 하나를 공유하므로 반복이 끝난 뒤의 값 3을 봅니다. let을 쓰면 0입니다.
```
