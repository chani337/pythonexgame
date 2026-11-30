---
id: RUST_12_LIFETIMES
title: Rust 12. 수명(lifetime)과 다음 걸음
category: rust
---
# Rust 12. 수명(lifetime)과 다음 걸음

## 1. 수명이 왜 필요할까

참조는 원래 값보다 오래 살 수 없어요(5장 규칙 ②). 대부분은 컴파일러가 알아서 확인하지만, **참조를 돌려주는 함수**에서 "어느 입력에서 온 참조인지" 알 수 없을 때는 우리가 적어 줘야 해요.

```rust
fn longest(a: &str, b: &str) -> &str {   // ← E0106: missing lifetime specifier
    if a.len() >= b.len() { a } else { b }
}
```

```run
// 'a: "결과는 a와 b 둘 다 살아 있는 동안만 유효하다"
fn longest<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let s1 = String::from("러스트");
    let result;
    {
        let s2 = String::from("페리스와 친구들");
        result = longest(&s1, &s2);
        println!("더 긴 것: {}", result);   // s2가 살아 있는 동안 사용 → OK
    }
    // println!("{}", result);   ← s2가 사라진 뒤라 오류 (E0597)
}
```

> 수명 표시는 값의 수명을 늘리거나 바꾸지 않아요. 참조들 사이의 **관계를 컴파일러에게 알려 주는 것**뿐이에요.

## 2. 수명 생략 규칙

다음 경우엔 컴파일러가 알아서 정해 줘서 안 써도 돼요.

- 참조 입력이 **하나**면, 결과는 그 입력과 같은 수명 (`fn first(s: &str) -> &str`)
- 메서드에 `&self`가 있으면, 결과는 self와 같은 수명

## 3. 구조체에 참조 담기

```run
struct Excerpt<'a> {
    part: &'a str,     // 이 구조체는 part가 가리키는 문자열보다 오래 살 수 없음
}

impl<'a> Excerpt<'a> {
    fn shout(&self) -> String {
        self.part.to_uppercase()
    }
}

fn main() {
    let novel = String::from("call me ishmael. some years ago...");
    let first = novel.split('.').next().unwrap();
    let ex = Excerpt { part: first };
    println!("{} / {}", ex.part, ex.shout());
}
```

> 처음에는 구조체에 참조 대신 `String` 같은 **소유한 값**을 넣는 게 훨씬 쉬워요. 수명은 성능이 정말 필요할 때 써도 늦지 않아요.

## 4. 다음 걸음

| 주제 | 키워드 |
|---|---|
| 스마트 포인터 | `Box`, `Rc`, `RefCell`, `Arc` |
| 동시성 | `std::thread`, `Mutex`, 채널(`mpsc`) — 빌림 규칙이 데이터 경쟁을 막아 줌 |
| 비동기 | `async`/`.await`, tokio |
| 모듈과 크레이트 | `mod`, `pub`, `use`, crates.io |
| 테스트 | `#[test]`, `cargo test` |
| 실전 | 웹 서버(axum), CLI(clap), WebAssembly(wasm-bindgen) |

추천 자료: 공식 책 「The Rust Programming Language」(한국어 번역판도 있어요), Rust by Example, Rustlings(작은 연습 문제 모음).

```quiz
Q: 수명 표시 'a가 하는 일은?
- 값의 수명을 'a만큼 늘린다
* 참조들 사이의 수명 관계를 컴파일러에게 알려 준다
- 값을 힙에 할당한다
> 수명 표시는 관계를 적는 주석 같은 거라 실행에는 영향이 없어요.
Q: fn first(s: &str) -> &str 에 수명을 안 써도 되는 이유는?
* 참조 입력이 하나라서 결과가 그 입력의 수명을 따른다고 컴파일러가 정해 준다
- &str은 수명이 없어서
- 반환값이 복사되기 때문에
> 수명 생략 규칙 덕분에 입력 참조가 하나면 따로 적지 않아도 돼요.
Q: 두 참조 중 하나를 돌려주는 함수에서 E0106 오류가 나는 이유는?
- 함수 이름이 잘못돼서
* 결과가 어느 입력에서 온 참조인지 컴파일러가 알 수 없어서
- 참조는 반환할 수 없어서
> 어느 입력의 수명을 따라야 하는지 알 수 없으니 <'a>로 관계를 적어 줘야 해요.
```
