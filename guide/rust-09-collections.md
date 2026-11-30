---
id: RUST_9_COLLECTIONS
title: Rust 9. 컬렉션 — Vec, String, HashMap
category: rust
---
# Rust 9. 컬렉션 — Vec, String, HashMap

## 1. Vec — 늘어나는 배열

```run
fn main() {
    let mut v: Vec<i32> = Vec::new();
    v.push(3);
    v.push(1);
    v.push(4);
    let mut w = vec![10, 20, 30];        // 매크로로 바로 만들기

    println!("{:?} 길이 {}", v, v.len());
    println!("첫 값 {}, 안전하게 {:?}", v[0], v.get(99));
    println!("pop: {:?}, 남은 것 {:?}", w.pop(), w);

    v.sort();
    println!("정렬 {:?}, 4가 있나? {}", v, v.contains(&4));

    for x in &mut v {    // 가변으로 빌려 돌면서 바꾸기
        *x *= 10;
    }
    println!("{:?}", v);
}
```

> `for x in &v` 빌려서 읽기 / `for x in &mut v` 빌려서 바꾸기 / `for x in v` 값을 가져가며(v 소비) 돌기

## 2. String

```run
fn main() {
    let mut s = String::from("Rust");
    s.push(' ');                    // 글자 하나
    s.push_str("는 빠르다");        // 문자열
    let t = s.clone() + "!";       // + 는 왼쪽 String을 가져가서 새로 만듦
    let u = format!("{} / {}", s, t); // format!은 아무것도 가져가지 않음
    println!("{u}");

    let hello = "안녕하세요";
    println!("바이트 {}, 글자 {}", hello.len(), hello.chars().count());
    println!("거꾸로: {}", hello.chars().rev().collect::<String>());
    println!("{:?}", "a,b,,c".split(',').collect::<Vec<_>>());
    println!("{}", "  공백  ".trim());
    println!("{}", "rust".to_uppercase().replace("UST", "ust!"));
}
```

> 한글은 UTF-8로 한 글자가 3바이트라 `len()`은 바이트 수예요. 글자 단위로 셀 땐 `chars()`를 써요. Rust는 `s[0]`처럼 문자열을 인덱스로 꺼내는 걸 막아서 글자가 잘리는 실수를 예방해요.

## 3. HashMap

```run
use std::collections::HashMap;

fn main() {
    let mut scores: HashMap<String, u32> = HashMap::new();
    scores.insert(String::from("민수"), 80);
    scores.insert(String::from("지수"), 95);
    scores.insert(String::from("민수"), 85);           // 같은 키면 덮어쓰기

    println!("지수: {:?}", scores.get("지수"));
    println!("영희: {}", scores.get("영희").copied().unwrap_or(0));

    // 단어 세기: entry().or_insert()
    let text = "rust is fast rust is safe";
    let mut count: HashMap<&str, i32> = HashMap::new();
    for w in text.split_whitespace() {
        *count.entry(w).or_insert(0) += 1;
    }
    let mut pairs: Vec<_> = count.into_iter().collect();
    pairs.sort();                                    // HashMap은 순서가 없어서 정렬해서 출력
    println!("{:?}", pairs);
}
```

| 하고 싶은 것 | 코드 |
|---|---|
| 넣기 / 덮어쓰기 | `map.insert(k, v)` |
| 꺼내기 (Option) | `map.get(&k)` |
| 없을 때만 넣기 | `map.entry(k).or_insert(v)` |
| 지우기 | `map.remove(&k)` |
| 키 순서가 필요하면 | `BTreeMap` 사용 |

```quiz
Q: "안녕".len()의 값은?
- 2
* 6
- 1
> len()은 바이트 수예요. 한글은 한 글자가 3바이트라 6이고, 글자 수는 chars().count()로 세요.
Q: 단어별 개수를 셀 때 키가 없으면 0으로 넣고 1을 더하는 코드는?
* *map.entry(w).or_insert(0) += 1;
- map[w] += 1;
- map.get(w) + 1;
> entry().or_insert(0)은 값의 가변 참조를 돌려줘서 *로 바로 더할 수 있어요.
Q: for x in v (v는 Vec) 다음에 v를 다시 쓰면?
- 문제없다
* 오류 — for가 v를 가져가(소비해) 버렸다
- v가 빈 벡터가 된다
> for x in v는 값을 가져가며 돌아요. 반복 후에도 쓰려면 for x in &v로 빌려서 돌아야 해요.
```
