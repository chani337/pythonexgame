---
id: JS_14_GENERATOR
title: JS 14. 이터러블과 제너레이터
category: js
---
# JS 14. 이터러블과 제너레이터

## 1. 이터러블 — for...of로 돌 수 있는 것

배열, 문자열, `Map`, `Set`은 `for...of`로 하나씩 꺼낼 수 있습니다. 이런 값을 **이터러블**이라 부릅니다. 일반 객체 `{}`는 이터러블이 아닙니다.

```js
for (const ch of "안녕") console.log(ch);
for (const [key, value] of new Map([["a", 1], ["b", 2]])) console.log(key, value);
for (const x of new Set([1, 1, 2])) console.log(x);

const obj = { a: 1, b: 2 };
for (const [k, v] of Object.entries(obj)) console.log(k, v);   // 객체는 entries로
```

> `for...in`은 객체의 **키**를 도는 다른 문법입니다. 배열에는 `for...of`를 쓰세요.

---

## 2. 이터레이터 — next()로 하나씩

이터러블에서 `[Symbol.iterator]()`를 부르면 **이터레이터**가 나옵니다. `next()`를 부를 때마다 `{ value, done }`을 돌려줍니다. `for...of`가 속에서 하는 일입니다.

```js
const it = [10, 20][Symbol.iterator]();
console.log(it.next());   // { value: 10, done: false }
console.log(it.next());   // { value: 20, done: false }
console.log(it.next());   // { value: undefined, done: true }
```

---

## 3. 제너레이터 함수 — function* 와 yield

`function*`로 만든 함수는 호출해도 바로 실행되지 않고 **제너레이터**를 돌려줍니다. `next()`를 부르면 다음 `yield`까지 실행하고 **멈춥니다**.

```js
function* countUp(n) {
  console.log("시작");
  for (let i = 1; i <= n; i++) {
    yield i;              // 값을 내주고 여기서 멈춘다
  }
  console.log("끝");
}

const g = countUp(3);
console.log(g.next());    // 시작 → { value: 1, done: false }
console.log(g.next());    // { value: 2, done: false }
for (const x of g) {      // 남은 것 이어서
  console.log(x);         // 3, 그리고 "끝"
}
```

---

## 4. 무한 수열과 필요한 만큼만 꺼내기

제너레이터는 값을 **요청할 때 하나씩** 만들기 때문에 끝이 없어도 됩니다.

```js
function* fibonacci() {
  let [a, b] = [0, 1];
  while (true) {
    yield a;
    [a, b] = [b, a + b];
  }
}

function* take(iterable, n) {
  let i = 0;
  for (const x of iterable) {
    if (i++ >= n) return;
    yield x;
  }
}

console.log([...take(fibonacci(), 10)]);   // 앞의 10개만
```

> 펼침 연산자 `[...이터러블]`은 이터러블을 배열로 바꿉니다. 끝이 없는 제너레이터에 바로 쓰면 영원히 끝나지 않으니 `take` 같은 것으로 잘라서 씁니다.

---

## 5. 제너레이터로 이어 붙이기 (지연 계산 파이프라인)

```js
function* range(start, end) {
  for (let i = start; i < end; i++) yield i;
}
function* filter(iter, pred) {
  for (const x of iter) if (pred(x)) yield x;
}
function* map(iter, fn) {
  for (const x of iter) yield fn(x);
}

function* take(iter, n) {
  for (const x of iter) {
    if (n-- <= 0) return;
    yield x;
  }
}

// 100만까지의 7의 배수를 제곱 — 하지만 실제로 계산되는 건 5개뿐
const result = map(filter(range(1, 1_000_000), (x) => x % 7 === 0), (x) => x * x);
console.log([...take(result, 5)]);   // [ 49, 196, 441, 784, 1225 ]
```

---

## 6. yield* — 다른 이터러블 그대로 내보내기

```js
function* flatten(arr) {
  for (const x of arr) {
    if (Array.isArray(x)) yield* flatten(x);   // 안쪽 배열을 펼쳐서 그대로
    else yield x;
  }
}

console.log([...flatten([1, [2, [3, 4]], 5, [[6]]])]);   // [ 1, 2, 3, 4, 5, 6 ]
```

---

## 7. 내 객체를 이터러블로 만들기

객체에 `[Symbol.iterator]` 제너레이터 메서드를 넣으면 `for...of`와 펼침 연산자를 쓸 수 있습니다.

```js
class Playlist {
  constructor(...songs) {
    this.songs = songs;
  }
  *[Symbol.iterator]() {
    for (const s of this.songs) yield `♪ ${s}`;
  }
}

const list = new Playlist("봄날", "밤편지", "에잇");
for (const song of list) console.log(song);
console.log([...list].length);
```

```quiz
Q: function* 로 만든 함수를 호출하면 바로 일어나는 일은?
- 함수 본문이 끝까지 실행된다
* 본문은 실행되지 않고 제너레이터 객체가 반환된다
- 첫 번째 yield 값이 반환된다
- 에러가 난다
> 제너레이터 함수는 호출 시 제너레이터만 만들고, next()가 불릴 때마다 다음 yield까지 실행됩니다.

Q: 이터레이터의 next()가 더 이상 값이 없을 때 돌려주는 것은?
- null
- undefined
* { value: undefined, done: true }
- 에러를 던진다
> next()는 항상 { value, done } 객체를 돌려주고, 끝나면 done이 true가 됩니다.
```
