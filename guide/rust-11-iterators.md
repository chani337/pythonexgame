---
id: RUST_11_ITERATORS
title: Rust 11. 반복자와 클로저
category: rust
---
# Rust 11. 반복자와 클로저

## 1. 클로저 — 이름 없는 함수

```run
fn main() {
    let add = |a: i32, b: i32| a + b;     // 타입은 대부분 추론돼요
    let square = |x| x * x;
    println!("{} {}", add(2, 3), square(7));

    let bonus = 10;
    let with_bonus = |score: i32| score + bonus;   // 바깥 변수 bonus를 캡처
    println!("{}", with_bonus(80));

    let mut log = Vec::new();
    let mut record = |msg: &str| log.push(msg.to_string());  // 캡처한 것을 바꾸면 mut
    record("시작");
    record("끝");
    println!("{:?}", log);
}
```

## 2. 반복자 어댑터

반복자는 **게을러서**, `collect()`나 `sum()` 같은 "소비" 메서드가 불릴 때 비로소 돌아요.

```run
fn main() {
    let nums = vec![3, 8, 1, 9, 4, 6];

    let evens: Vec<i32> = nums.iter().filter(|&&x| x % 2 == 0).cloned().collect();
    let doubled: Vec<i32> = nums.iter().map(|x| x * 2).collect();
    let total: i32 = nums.iter().sum();
    let max = nums.iter().max();
    let first_big = nums.iter().find(|&&x| x > 5);
    let all_pos = nums.iter().all(|&x| x > 0);
    let count = nums.iter().filter(|&&x| x > 3).count();

    println!("짝수 {:?}", evens);
    println!("두 배 {:?}", doubled);
    println!("합 {} 최대 {:?} 처음 5 초과 {:?} 모두 양수 {} 3 초과 개수 {}", total, max, first_big, all_pos, count);

    // 체이닝: 홀수만 제곱해서 더하기
    let s: i32 = (1..=10).filter(|x| x % 2 == 1).map(|x| x * x).sum();
    println!("홀수 제곱합 {}", s);

    // enumerate, zip, skip, take
    for (i, (a, b)) in ["가", "나", "다"].iter().zip([1, 2, 3]).enumerate().skip(1).take(2) {
        println!("{i}: {a}{b}");
    }
}
```

| 어댑터 (게으름) | 소비자 (실행) |
|---|---|
| `map`, `filter`, `enumerate`, `zip`, `rev`, `skip`, `take`, `chain`, `cloned` | `collect`, `sum`, `count`, `max`, `min`, `find`, `any`, `all`, `fold`, `for_each` |

## 3. iter, iter_mut, into_iter

```run
fn main() {
    let mut v = vec![1, 2, 3];
    for x in v.iter() { print!("{} ", x); }        // &i32: 빌려서 읽기
    for x in v.iter_mut() { *x += 10; }            // &mut i32: 빌려서 바꾸기
    println!("{:?}", v);
    let owned: Vec<String> = v.into_iter().map(|x| format!("#{x}")).collect();  // i32를 가져감
    println!("{:?}", owned);
    // println!("{:?}", v);   ← into_iter가 v를 소비해서 오류
}
```

## 4. fold — 누적하기

```run
fn main() {
    let words = ["rust", "is", "fun"];
    let sentence = words.iter().fold(String::new(), |mut acc, w| {
        if !acc.is_empty() { acc.push(' '); }
        acc.push_str(w);
        acc
    });
    println!("{sentence}");
    let product = (1..=5).fold(1u64, |acc, x| acc * x);
    println!("5! = {product}");
}
```

> 반복자 체이닝은 컴파일러가 for 문과 같은 속도의 코드로 바꿔 줘요(제로 코스트 추상화). 읽기 좋은 쪽을 고르면 돼요.

```quiz
Q: v.iter().map(|x| x * 2); 만 쓰고 끝내면?
- v의 모든 값이 2배가 된다
* 아무 일도 일어나지 않는다 (반복자는 게으르다)
- 새 벡터가 v에 저장된다
> map은 어댑터라서 collect 같은 소비자가 있어야 실제로 돌아요. 컴파일러도 경고를 내요.
Q: 바깥 변수를 바꾸는 클로저를 만들려면?
* 클로저를 담는 변수를 let mut으로 선언한다
- 클로저 안에서 static을 쓴다
- 바깥 변수를 const로 바꾼다
> 캡처한 값을 바꾸는 클로저(FnMut)는 호출할 때 자신도 바뀌므로 let mut이 필요해요.
Q: 벡터를 돌면서 원소를 직접 바꾸려면?
- v.iter()
* v.iter_mut()
- v.into_iter()
> iter_mut()은 &mut 참조를 줘서 *x += 1처럼 바꿀 수 있어요.
```
