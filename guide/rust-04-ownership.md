---
id: RUST_4_OWNERSHIP
title: Rust 4. 소유권 — Rust의 핵심
category: rust
---
# Rust 4. 소유권 — Rust의 핵심

Rust가 가비지 컬렉터 없이 메모리를 안전하게 관리하는 방법이 **소유권(ownership)**이에요. 규칙은 세 가지뿐이에요.

> ① 모든 값에는 주인(owner) 변수가 하나 있다. ② 주인은 한 번에 하나뿐이다. ③ 주인이 스코프를 벗어나면 값은 자동으로 정리(drop)된다.

---

## 1. 스코프와 drop

```run
struct Noisy(&'static str);

impl Drop for Noisy {
    fn drop(&mut self) {
        println!("{} 정리됨", self.0);
    }
}

fn main() {
    let _a = Noisy("a");
    {
        let _b = Noisy("b");
        println!("안쪽 블록 끝");
    }                         // ← 여기서 b가 정리
    println!("main 끝");
}                             // ← 여기서 a가 정리
```

## 2. 이동(move)

`String`처럼 힙에 데이터를 가진 값을 다른 변수에 대입하면, 복사가 아니라 **소유권이 이동**해요. 주인이 둘이면 같은 메모리를 두 번 정리하게 되니까요.

```rust
let s1 = String::from("hello");
let s2 = s1;              // 소유권이 s2로 이동
println!("{}", s1);       // ← E0382: borrow of moved value: `s1`
```

```run
fn main() {
    let s1 = String::from("hello");
    let s2 = s1.clone();      // 힙 데이터까지 깊은 복사
    println!("{} {}", s1, s2);

    let x = 5;
    let y = x;                // i32는 Copy 타입이라 그냥 복사
    println!("{} {}", x, y);
}
```

| 대입하면 | 타입 |
|---|---|
| **복사(Copy)** | 정수, 실수, bool, char, 그리고 이것들로만 된 튜플·배열 |
| **이동(Move)** | String, Vec, HashMap, Box 등 힙 데이터를 가진 타입 |

## 3. 함수와 소유권

함수에 값을 넘기는 것도 대입과 같아요. String을 넘기면 함수로 이동해서, 호출한 쪽에서는 더 못 써요.

```run
fn take(s: String) -> usize {
    s.len()
}                                  // 여기서 s가 정리

fn give_back(s: String) -> String {
    s                              // 소유권을 돌려줌
}

fn main() {
    let a = String::from("러스트");
    let n = take(a);
    // println!("{}", a);          // ← 이동했으니 오류
    println!("바이트 길이 {}", n);

    let b = String::from("페리스");
    let b = give_back(b);          // 돌려받으면 다시 쓸 수 있음
    println!("{}", b);
}
```

> 매번 돌려받는 건 번거로워요. 그래서 "빌려주기" — 참조(&)가 있어요(5장).

```quiz
Q: let s2 = s1; (s1은 String) 후에 s1을 쓰면?
- s1과 s2가 같은 값을 출력한다
* 컴파일 오류 — 소유권이 s2로 이동했다
- s1은 빈 문자열이 된다
> 힙 데이터를 가진 String은 대입하면 이동해요. 둘 다 쓰려면 clone()으로 복사하거나 참조로 빌려야 해요.
Q: 대입해도 이동하지 않고 복사되는 타입은?
* i32, bool, char
- String, Vec
- HashMap
> 크기가 정해진 단순 값들은 Copy 트레이트가 있어 대입하면 복사돼요.
Q: 값이 정리(drop)되는 시점은?
- 프로그램이 끝날 때 한꺼번에
- 가비지 컬렉터가 돌 때
* 주인 변수가 스코프를 벗어날 때
> Rust는 주인이 스코프를 벗어나는 순간 자동으로 정리해요. 언제 정리되는지 코드만 보고 알 수 있어요.
```
