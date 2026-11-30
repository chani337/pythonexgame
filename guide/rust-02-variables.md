---
id: RUST_2_VARIABLES
title: Rust 2. 변수 · 가변성 · 자료형
category: rust
---
# Rust 2. 변수 · 가변성 · 자료형

## 1. 기본은 불변 — let과 let mut

Rust의 변수는 **기본적으로 바꿀 수 없어요(불변)**. 바꿀 변수는 `mut`를 붙여요. "이 값은 바뀐다"가 코드에 드러나서 실수가 줄어요.

```run
fn main() {
    let x = 5;
    // x = 6;          // ← 주석을 풀면 E0384: 불변 변수에 다시 대입
    let mut count = 0;
    count += 1;
    count += 1;
    println!("x = {}, count = {}", x, count);
}
```

## 2. 섀도잉 — 같은 이름으로 다시 선언

```run
fn main() {
    let spaces = "   ";          // &str
    let spaces = spaces.len();   // usize — 같은 이름, 다른 타입
    println!("공백 {}칸", spaces);

    let n = 5;
    {
        let n = n * 2;           // 이 블록 안에서만 10
        println!("안: {}", n);
    }
    println!("밖: {}", n);       // 5
}
```

> mut는 같은 변수의 값을 바꾸고, 섀도잉은 새 변수를 만들어 이름을 가려요. 섀도잉은 타입도 바꿀 수 있어요.

## 3. 상수

```rust
const MAX_POINTS: u32 = 100_000;   // 타입 표기 필수, 대문자, _로 자릿수 구분
```

## 4. 스칼라 타입

| 분류 | 타입 | 비고 |
|---|---|---|
| 부호 있는 정수 | `i8` `i16` `i32` `i64` `i128` `isize` | 기본은 **i32** |
| 부호 없는 정수 | `u8` `u16` `u32` `u64` `u128` `usize` | 인덱스·길이는 **usize** |
| 실수 | `f32` `f64` | 기본은 **f64** |
| 불리언 | `bool` | `true` / `false` |
| 문자 | `char` | 작은따옴표, 유니코드 한 글자 (`'가'`, `'🦀'`) |

```run
fn main() {
    let a: u8 = 255;
    let b = 7 / 2;          // 정수 나눗셈 → 3
    let c = 7.0 / 2.0;      // 실수 나눗셈 → 3.5
    let d = 10 as f64 / 4.0; // as로 타입 변환 → 2.5
    let heart = '❤';
    println!("{a} {b} {c} {d} {heart}");
    println!("u8 최댓값 {}, i32 최댓값 {}", u8::MAX, i32::MAX);
    println!("{:?}", a.checked_add(1));   // 넘치면 None
}
```

> Rust는 i32와 f64를 섞어 계산하지 않아요. 필요하면 `as`로 직접 바꿔요. 디버그 빌드에서 정수가 범위를 넘으면 panic이 나서 오버플로를 바로 알 수 있어요.

## 5. 복합 타입 — 튜플과 배열

```run
fn main() {
    let person: (&str, i32, f64) = ("민수", 17, 172.5);   // 튜플: 타입이 달라도 됨
    let (name, age, _) = person;                            // 구조 분해
    println!("{} {} {}", name, age, person.2);

    let scores = [90, 85, 77];          // 배열: 같은 타입, 길이 고정
    let zeros = [0; 5];                 // [0, 0, 0, 0, 0]
    println!("{} {:?} 길이 {}", scores[0], zeros, scores.len());
}
```

```quiz
Q: 값을 나중에 바꿀 변수를 선언하는 방법은?
- let x = 0;
* let mut x = 0;
- var x = 0;
> Rust 변수는 기본이 불변이라 바꿀 거면 mut를 붙여요.
Q: 타입을 적지 않은 정수와 실수의 기본 타입은?
* i32와 f64
- i64와 f32
- isize와 f64
> 정수 리터럴은 i32, 실수 리터럴은 f64가 기본이에요.
Q: 섀도잉에 대한 설명으로 맞는 것은?
- 같은 변수의 값을 바꾸는 것이라 mut가 필요하다
* let으로 같은 이름의 새 변수를 만들어 앞의 것을 가린다. 타입도 바꿀 수 있다
- 다른 함수의 변수를 빌려 쓰는 것이다
> 섀도잉은 새 변수를 만드는 거라 mut 없이도 되고 타입이 달라져도 돼요.
```
