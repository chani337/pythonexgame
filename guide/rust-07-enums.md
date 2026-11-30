---
id: RUST_7_ENUMS
title: Rust 7. enum과 match · Option
category: rust
---
# Rust 7. enum과 match · Option

## 1. 값을 품는 enum

Rust의 enum은 "이것 아니면 저것"을 나타내고, **경우마다 다른 데이터**를 담을 수 있어요.

```run
#[derive(Debug)]
enum Message {
    Quit,                         // 데이터 없음
    Move { x: i32, y: i32 },      // 이름 있는 필드
    Write(String),                // 값 하나
    Color(u8, u8, u8),            // 값 여러 개
}

fn handle(m: &Message) -> String {
    match m {
        Message::Quit => "종료".to_string(),
        Message::Move { x, y } => format!("({x}, {y})로 이동"),
        Message::Write(text) => format!("글쓰기: {text}"),
        Message::Color(r, g, b) => format!("색 #{:02x}{:02x}{:02x}", r, g, b),
    }
}

fn main() {
    let msgs = [
        Message::Move { x: 3, y: -1 },
        Message::Write(String::from("안녕")),
        Message::Color(255, 128, 0),
        Message::Quit,
    ];
    for m in &msgs {
        println!("{}", handle(m));
    }
}
```

> match는 **모든 경우**를 다뤄야 컴파일돼요(E0004). 나중에 enum에 경우가 추가되면 컴파일러가 고칠 곳을 전부 알려 줘요.

## 2. Option — null 대신

Rust에는 null이 없어요. "값이 없을 수도 있음"은 `Option<T>`로 나타내요.

```rust
enum Option<T> {
    Some(T),
    None,
}
```

```run
fn find_index(names: &[&str], target: &str) -> Option<usize> {
    for (i, n) in names.iter().enumerate() {
        if *n == target {
            return Some(i);
        }
    }
    None
}

fn main() {
    let names = ["민수", "지수", "철수"];
    for t in ["지수", "영희"] {
        match find_index(&names, t) {
            Some(i) => println!("{t}: {i}번째"),
            None => println!("{t}: 없음"),
        }
    }

    // 짧게 쓰는 방법들
    let found = find_index(&names, "철수");
    if let Some(i) = found {
        println!("if let으로 꺼내기: {i}");
    }
    println!("기본값: {}", find_index(&names, "영희").unwrap_or(999));
    println!("변환: {:?}", found.map(|i| i + 1));
}
```

| 메서드 | Some(v)일 때 | None일 때 |
|---|---|---|
| `unwrap()` | v | **panic** (조심!) |
| `unwrap_or(d)` | v | d |
| `map(f)` | Some(f(v)) | None |
| `is_some()` / `is_none()` | true / false | false / true |
| `if let Some(v) = x { }` | 블록 실행 | 건너뜀 |

## 3. match 더 쓰기 — 가드와 바인딩

```run
fn describe(n: i32) -> &'static str {
    match n {
        i32::MIN..=-1 => "음수",
        0 => "영",
        x if x % 2 == 0 => "양의 짝수",   // 가드 조건
        _ => "양의 홀수",
    }
}

fn main() {
    for n in [-3, 0, 4, 7] {
        println!("{n}: {}", describe(n));
    }
}
```

```quiz
Q: Rust에서 "값이 없을 수 있음"을 나타내는 방법은?
- null
- undefined
* Option<T> (Some 또는 None)
> Rust는 null이 없고 Option으로 나타내서, None일 때를 처리하지 않으면 컴파일이 안 돼요.
Q: match가 enum의 일부 경우를 빠뜨리면?
- 빠진 경우는 아무 일도 안 한다
* 컴파일 오류가 난다
- 실행 중 panic이 난다
> match는 모든 경우를 다뤄야 해요. 나머지를 한 번에 처리하려면 _ =>를 써요.
Q: Some일 때만 실행하고 None이면 건너뛰는 짧은 문법은?
* if let Some(v) = x { ... }
- match x only Some
- x?.do()
> if let은 한 가지 경우만 관심 있을 때 match를 짧게 쓴 거예요.
```
