---
id: RUST_3_FUNCTIONS
title: Rust 3. 함수와 제어문 — 식(expression)으로 생각하기
category: rust
---
# Rust 3. 함수와 제어문 — 식(expression)으로 생각하기

## 1. 함수

매개변수와 반환 타입은 **반드시** 적어요. 블록의 마지막 줄을 세미콜론 없이 쓰면 그 값이 반환돼요.

```run
fn add(a: i32, b: i32) -> i32 {
    a + b                  // 세미콜론 없음 = 이 값을 반환
}

fn grade(score: u32) -> char {
    if score >= 90 {
        return 'A';        // 중간에 빠져나갈 땐 return
    }
    if score >= 80 { 'B' } else { 'C' }
}

fn main() {
    println!("{} {} {}", add(2, 3), grade(95), grade(81));
}
```

> **문장(statement)**은 값을 만들지 않고(`let x = 5;`), **식(expression)**은 값을 만들어요(`5`, `a + b`, `{ ... }`, `if ...`). 식 끝에 `;`를 붙이면 문장이 되어 값이 사라져요 — 반환 타입 오류(E0308)의 가장 흔한 원인이에요.

## 2. if는 식이다

```run
fn main() {
    let temp = 28;
    let advice = if temp >= 30 {
        "에어컨을 켜세요"
    } else if temp >= 20 {
        "딱 좋아요"
    } else {
        "겉옷을 챙기세요"
    };
    println!("{}", advice);
}
```

조건에는 반드시 `bool`이 와야 해요. `if 1 { }`처럼 숫자를 쓰면 오류예요.

## 3. 반복문 — loop, while, for

```run
fn main() {
    // loop: 무한 반복, break 값으로 결과를 돌려줄 수 있음
    let mut n = 1;
    let over = loop {
        n *= 3;
        if n > 50 { break n; }
    };
    println!("50을 넘는 첫 3의 거듭제곱: {}", over);

    // while
    let mut countdown = 3;
    while countdown > 0 {
        print!("{}… ", countdown);
        countdown -= 1;
    }
    println!("발사!");

    // for + 범위: 1..5는 1~4, 1..=5는 1~5
    let mut sum = 0;
    for i in 1..=10 { sum += i; }
    println!("1~10 합 = {}", sum);

    // 컬렉션 돌기, 거꾸로, 번호와 함께
    for (i, fruit) in ["사과", "배", "감"].iter().enumerate().rev() {
        println!("{}: {}", i, fruit);
    }
}
```

## 4. match 맛보기

```run
fn main() {
    for n in [1, 5, 10, 42] {
        let size = match n {
            1 => "하나",
            2..=9 => "한 자리",
            10 | 20 | 30 => "딱 떨어지는 수",
            _ => "그 밖",
        };
        println!("{} → {}", n, size);
    }
}
```

> match는 위에서부터 처음 맞는 갈래를 실행하고, 모든 경우를 다뤄야 해요. `_`는 "나머지 전부"예요. enum과 함께 쓸 때 진가가 나와요(7장).

```quiz
Q: 다음 함수의 문제는? fn double(x: i32) -> i32 { x * 2; }
- 문제없다
* 세미콜론 때문에 값을 반환하지 않아 타입 오류가 난다
- 매개변수에 mut가 없어서 오류다
> x * 2;는 문장이 되어 ()를 돌려줘요. 세미콜론을 지우거나 return x * 2;로 써야 해요.
Q: for i in 1..5 에서 i가 가지는 값은?
* 1, 2, 3, 4
- 1, 2, 3, 4, 5
- 0, 1, 2, 3, 4
> a..b는 b를 포함하지 않아요. 5까지 포함하려면 1..=5예요.
Q: loop에서 값을 돌려주며 빠져나오는 방법은?
- return 값;
* break 값;
- exit(값);
> break 값;을 쓰면 loop 전체가 그 값을 가진 식이 돼요.
```
