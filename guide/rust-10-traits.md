---
id: RUST_10_TRAITS
title: Rust 10. 트레이트와 제네릭
category: rust
---
# Rust 10. 트레이트와 제네릭

## 1. 트레이트 — 공통 기능의 약속

트레이트는 "이 타입은 이런 메서드를 가진다"는 약속이에요. 다른 언어의 인터페이스와 비슷해요.

```run
trait Shape {
    fn area(&self) -> f64;
    fn name(&self) -> String {          // 기본 구현 (덮어쓸 수 있음)
        String::from("도형")
    }
}

struct Circle { r: f64 }
struct Square { side: f64 }

impl Shape for Circle {
    fn area(&self) -> f64 { 3.14159 * self.r * self.r }
    fn name(&self) -> String { String::from("원") }
}

impl Shape for Square {
    fn area(&self) -> f64 { self.side * self.side }
}

fn main() {
    let shapes: Vec<Box<dyn Shape>> = vec![Box::new(Circle { r: 1.0 }), Box::new(Square { side: 2.0 })];
    for s in &shapes {
        println!("{}: {:.2}", s.name(), s.area());
    }
}
```

> `Box<dyn Shape>`는 "Shape를 구현한 무엇이든"을 한 벡터에 담는 방법이에요(동적 디스패치).

## 2. 제네릭과 트레이트 경계

```run
use std::fmt::Display;

// T는 비교(PartialOrd)와 복사(Copy)가 되는 타입이면 무엇이든
fn largest<T: PartialOrd + Copy>(items: &[T]) -> T {
    let mut best = items[0];
    for &x in items {
        if x > best { best = x; }
    }
    best
}

// where 절로 길어진 경계를 정리
fn show_pair<A, B>(a: A, b: B) -> String
where
    A: Display,
    B: Display,
{
    format!("<{a}, {b}>")
}

fn main() {
    println!("{}", largest(&[3, 9, 2]));
    println!("{}", largest(&[1.5, -2.0, 0.3]));
    println!("{}", largest(&['가', '하', '나']));
    println!("{}", show_pair("점수", 100));
}
```

> 제네릭 함수는 컴파일러가 실제로 쓰인 타입마다 코드를 따로 만들어요(단형화). 그래서 유연하면서도 속도 손해가 없어요.

## 3. 자주 쓰는 표준 트레이트와 derive

```run
use std::fmt;

#[derive(Debug, Clone, PartialEq, PartialOrd)]
struct Version(u32, u32);

impl fmt::Display for Version {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "v{}.{}", self.0, self.1)
    }
}

fn main() {
    let a = Version(1, 2);
    let b = a.clone();
    println!("{} {:?} 같은가? {} 더 새것? {}", a, b, a == b, Version(2, 0) > a);
}
```

| 트레이트 | 주는 기능 | derive 가능 |
|---|---|---|
| `Debug` | `{:?}` 출력 | ✔ |
| `Display` | `{}` 출력 | 직접 구현 |
| `Clone` / `Copy` | `.clone()` / 대입 시 복사 | ✔ |
| `PartialEq` / `Eq` | `==` 비교 | ✔ |
| `PartialOrd` / `Ord` | `<`, `>` 비교, 정렬 | ✔ |
| `Default` | 기본값 `T::default()` | ✔ |

```quiz
Q: fn largest<T: PartialOrd>(...)에서 <T: PartialOrd>의 뜻은?
* T는 크기 비교가 가능한 타입이어야 한다
- T는 PartialOrd라는 이름의 구조체다
- T는 정수여야 한다
> 트레이트 경계는 제네릭 타입이 갖춰야 할 기능을 적는 거예요. 그래서 함수 안에서 > 비교를 쓸 수 있어요.
Q: 구조체를 {}로 출력하려면?
- #[derive(Display)]를 붙인다
* std::fmt::Display 트레이트를 직접 구현한다
- {}는 구조체에 쓸 수 없다
> Display는 derive할 수 없어서 fmt 메서드를 직접 구현해요. {:?}용 Debug는 derive할 수 있어요.
Q: 서로 다른 타입이지만 같은 트레이트를 구현한 값들을 한 Vec에 담으려면?
- Vec<Shape>
* Vec<Box<dyn Shape>>
- Vec<impl Shape>
> 트레이트 객체 dyn Shape는 크기가 정해지지 않아서 Box로 감싸 담아요.
```
