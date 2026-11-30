---
id: RUST_5_BORROWING
title: Rust 5. 빌림과 참조 · 슬라이스
category: rust
---
# Rust 5. 빌림과 참조 · 슬라이스

소유권을 넘기지 않고 값을 잠깐 쓰게 해 주는 게 **참조(reference)**, 그걸 쓰는 걸 **빌림(borrowing)**이라고 해요.

## 1. 불변 참조 &

```run
fn length(s: &String) -> usize {   // String을 빌려 옴
    s.chars().count()
}                                  // 빌린 것뿐이라 정리하지 않음

fn main() {
    let word = String::from("소유권");
    let n = length(&word);         // &로 빌려줌
    println!("{}의 글자 수 {}", word, n);  // word는 그대로
}
```

## 2. 가변 참조 &mut

```run
fn shout(s: &mut String) {
    s.push_str("!!!");
}

fn main() {
    let mut msg = String::from("안녕");   // 변수도 mut
    shout(&mut msg);                     // 넘길 때도 &mut
    println!("{}", msg);
}
```

## 3. 빌림 규칙 — 컴파일러가 지키는 두 가지

> ① 어느 순간이든 **가변 참조 하나** 또는 **불변 참조 여러 개** 중 하나만 있을 수 있다. ② 참조는 원래 값보다 오래 살 수 없다.

```rust
let mut s = String::from("hi");
let r1 = &s;
let r2 = &s;          // 불변 참조 여러 개 OK
let r3 = &mut s;      // ← E0502: 불변으로 빌려 둔 동안 가변으로 빌릴 수 없음
println!("{} {}", r1, r2);
```

빌림은 **마지막으로 쓰인 곳에서 끝나요.** 그래서 순서만 바꾸면 돼요.

```run
fn main() {
    let mut s = String::from("hi");
    let r1 = &s;
    let r2 = &s;
    println!("{} {}", r1, r2);   // r1, r2는 여기서 끝
    let r3 = &mut s;             // 이제 가변으로 빌려도 OK
    r3.push_str(" there");
    println!("{}", r3);
}
```

> 이 규칙 덕분에 "한쪽이 읽는 동안 다른 쪽이 바꾸는" 데이터 경쟁이 컴파일 단계에서 사라져요. 스레드를 써도 마찬가지예요.

## 4. 슬라이스 — 일부를 빌리기

```run
fn first_word(s: &str) -> &str {
    match s.find(' ') {
        Some(i) => &s[..i],
        None => s,
    }
}

fn main() {
    let sentence = String::from("hello rust world");
    println!("{}", first_word(&sentence));   // &String은 &str로 자동 변환

    let nums = [10, 20, 30, 40, 50];
    let middle = &nums[1..4];                // &[i32] 슬라이스
    println!("{:?} 합 {}", middle, middle.iter().sum::<i32>());
}
```

| 타입 | 뜻 |
|---|---|
| `String` | 소유한, 늘어날 수 있는 문자열 (힙) |
| `&str` | 문자열의 일부(또는 전체)를 빌린 조각. `"리터럴"`도 &str |
| `&[T]` | 배열·벡터의 일부를 빌린 조각 |

> 함수 매개변수는 `&String`보다 `&str`, `&Vec<T>`보다 `&[T]`로 받는 게 좋아요. 더 많은 종류의 값을 받을 수 있어요.

> 한글은 한 글자가 3바이트라 `&s[0..1]`처럼 글자 중간을 자르면 panic이 나요. 글자 단위로 다룰 땐 `.chars()`를 써요.

```quiz
Q: 같은 값에 대해 동시에 가질 수 있는 참조로 맞는 것은?
- 가변 참조 여러 개
* 불변 참조 여러 개 (가변 참조는 없을 때)
- 가변 참조와 불변 참조를 하나씩
> 읽기용 &는 여러 개, 쓰기용 &mut는 하나만이고, 둘이 동시에 있을 수는 없어요.
Q: 함수가 문자열을 읽기만 할 때 매개변수 타입으로 가장 좋은 것은?
- String
- &mut String
* &str
> &str로 받으면 String(&String이 자동 변환)과 문자열 리터럴을 모두 받을 수 있고 소유권도 가져가지 않아요.
Q: let mut v = vec![1]; let first = &v[0]; v.push(2); println!("{}", first); 가 오류인 이유는?
* first가 v를 빌린 동안 push로 v를 바꾸려 해서
- 벡터는 push할 수 없어서
- first가 i32라서
> push가 벡터를 다른 곳으로 옮길 수 있어 first가 사라진 메모리를 가리킬 위험이 있어요. 그래서 빌린 동안 수정을 막아요(E0502).
```
