---
id: RUST_6_STRUCTS
title: Rust 6. 구조체와 메서드
category: rust
---
# Rust 6. 구조체와 메서드

## 1. 구조체 정의와 사용

```run
#[derive(Debug)]               // {:?}로 출력할 수 있게
struct Student {
    name: String,
    grade: u8,
    active: bool,
}

fn main() {
    let mut s = Student {
        name: String::from("민수"),
        grade: 2,
        active: true,
    };
    s.grade += 1;                         // 바꾸려면 변수 전체가 mut
    println!("{} {}학년", s.name, s.grade);
    println!("{:?}", s);
    println!("{:#?}", s);                 // 보기 좋게 줄 바꿈

    let s2 = Student { name: String::from("지수"), ..s };   // 나머지 필드는 s에서
    println!("{} {}학년 {}", s2.name, s2.grade, s2.active);
}
```

## 2. impl — 메서드와 연관 함수

```run
#[derive(Debug, Clone, Copy)]
struct Rect {
    w: f64,
    h: f64,
}

impl Rect {
    // 연관 함수 (self 없음) — Rect::new(...)로 부름. 생성자 역할
    fn new(w: f64, h: f64) -> Self {
        Rect { w, h }
    }
    fn square(size: f64) -> Self {
        Rect { w: size, h: size }
    }
    // &self: 읽기만
    fn area(&self) -> f64 {
        self.w * self.h
    }
    fn can_hold(&self, other: &Rect) -> bool {
        self.w > other.w && self.h > other.h
    }
    // &mut self: 값을 바꿈
    fn scale(&mut self, k: f64) {
        self.w *= k;
        self.h *= k;
    }
}

fn main() {
    let mut big = Rect::new(4.0, 3.0);
    let small = Rect::square(2.0);
    println!("넓이 {} / 작은 걸 담을 수 있나? {}", big.area(), big.can_hold(&small));
    big.scale(2.0);
    println!("{:?} 넓이 {}", big, big.area());
}
```

| 첫 매개변수 | 뜻 | 부르는 쪽 |
|---|---|---|
| `&self` | 빌려서 읽기 | 그대로 |
| `&mut self` | 빌려서 바꾸기 | 변수가 `let mut` |
| `self` | 값을 가져가 소비 | 부른 뒤 그 값은 못 씀 |
| (없음) | 연관 함수 | `타입::함수()` |

## 3. 튜플 구조체와 유닛 구조체

```run
struct Meters(f64);           // 이름 있는 튜플 — 단위를 타입으로 구분
struct Seconds(f64);
struct Marker;                // 필드 없는 유닛 구조체

fn speed(d: Meters, t: Seconds) -> f64 {
    d.0 / t.0
}

fn main() {
    println!("{} m/s", speed(Meters(100.0), Seconds(12.5)));
    let _m = Marker;
    // speed(Seconds(12.5), Meters(100.0));   ← 순서를 바꾸면 타입 오류로 잡아 줌
}
```

```quiz
Q: 구조체의 값을 바꾸는 메서드의 첫 매개변수는?
- self
- &self
* &mut self
> 값을 바꾸려면 가변으로 빌려야 해서 &mut self를 받아요. 호출하는 변수도 let mut이어야 해요.
Q: fn new(w: f64) -> Self 처럼 self가 없는 함수는 어떻게 부르나요?
* Rect::new(1.0)
- rect.new(1.0)
- new Rect(1.0)
> self가 없는 연관 함수는 타입 이름과 ::로 불러요.
Q: 구조체를 {:?}로 출력하려면 무엇이 필요한가요?
- impl Print
* #[derive(Debug)]
- use std::fmt::Show;
> #[derive(Debug)]를 붙이면 컴파일러가 Debug 구현을 만들어 줘서 {:?}로 출력할 수 있어요.
```
