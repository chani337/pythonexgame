---
id: RUST_8_ERRORS
title: Rust 8. 에러 처리 — panic, Result, ? 연산자
category: rust
---
# Rust 8. 에러 처리 — panic, Result, ? 연산자

Rust는 에러를 두 종류로 나눠요.

| 종류 | 언제 | 방법 |
|---|---|---|
| **복구 불가능** | 버그, 절대 일어나면 안 되는 상황 | `panic!` — 프로그램을 멈춤 |
| **복구 가능** | 파일이 없음, 입력이 숫자가 아님 | `Result<T, E>` — 호출한 쪽이 처리 |

## 1. Result

```rust
enum Result<T, E> {
    Ok(T),    // 성공과 그 값
    Err(E),   // 실패와 그 이유
}
```

```run
fn parse_age(s: &str) -> Result<u8, String> {
    let n: i32 = s.trim().parse().map_err(|_| format!("'{s}'는 숫자가 아니에요"))?;
    if !(0..=150).contains(&n) {
        return Err(format!("{n}살은 범위를 벗어났어요"));
    }
    Ok(n as u8)
}

fn main() {
    for input in ["17", " 42 ", "열일곱", "200"] {
        match parse_age(input) {
            Ok(age) => println!("✔ {age}살"),
            Err(e) => println!("✘ {e}"),
        }
    }
}
```

## 2. ? 연산자 — 에러를 위로 넘기기

`?`는 "Ok면 값을 꺼내고, Err면 그 에러를 그대로 반환하며 함수를 끝낸다"는 뜻이에요. 에러 처리 코드를 아주 짧게 만들어 줘요.

```run
use std::num::ParseIntError;

fn sum_csv(line: &str) -> Result<i32, ParseIntError> {
    let mut total = 0;
    for part in line.split(',') {
        total += part.trim().parse::<i32>()?;   // 하나라도 실패하면 바로 Err 반환
    }
    Ok(total)
}

fn main() {
    println!("{:?}", sum_csv("1, 2, 3"));
    println!("{:?}", sum_csv("1, 둘, 3"));
}
```

> `?`는 Result(또는 Option)를 돌려주는 함수 안에서만 쓸 수 있어요. main도 `fn main() -> Result<(), Box<dyn std::error::Error>>`로 선언하면 ?를 쓸 수 있어요.

## 3. panic과 unwrap

```run
fn main() {
    let v = vec![1, 2, 3];
    println!("{:?}", v.get(10));        // 안전: None
    let ok: Result<i32, String> = Ok(5);
    println!("{}", ok.clone().unwrap());   // Ok라서 5 (unwrap은 값을 가져가서 clone 후 사용)
    println!("{}", ok.expect("여기서 실패하면 이 메시지와 함께 panic"));
    // v[10];                           // ← 주석을 풀면 index out of bounds panic
}
```

| 메서드 | 쓰는 곳 |
|---|---|
| `unwrap()` / `expect("이유")` | 실패하면 버그인 곳, 예제·테스트 |
| `unwrap_or(기본값)` / `unwrap_or_default()` | 실패하면 기본값을 쓸 곳 |
| `match` / `if let` | 성공·실패를 각각 처리할 곳 |
| `?` | 에러를 호출한 쪽에 맡길 곳 |

```quiz
Q: ? 연산자가 Err를 만나면?
- Err를 무시하고 다음 줄로 간다
* 그 Err를 반환하며 현재 함수를 끝낸다
- 프로그램을 panic으로 멈춘다
> ?는 에러를 위로 넘기는 연산자예요. 그래서 함수의 반환 타입도 Result(또는 Option)여야 해요.
Q: 사용자 입력이 숫자가 아닐 수 있을 때 알맞은 처리 방법은?
- panic!으로 멈춘다
* Result로 돌려주고 호출한 쪽이 처리하게 한다
- unwrap()으로 꺼낸다
> 입력 오류는 충분히 일어날 수 있는 복구 가능한 에러라 Result로 다뤄요.
Q: v.get(10)과 v[10]의 차이는? (v의 길이는 3)
* get은 None을 돌려주고, v[10]은 panic이 난다
- 둘 다 panic이 난다
- 둘 다 None을 돌려준다
> 인덱스로 직접 접근하면 범위를 벗어날 때 panic, get은 Option으로 안전하게 알려 줘요.
```
