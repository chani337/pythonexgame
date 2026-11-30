<!--
Rust problems. scripts/build-rust.mjs turns this into src/data/rustProblems.ts
and src/data/rustSolutions.ts; scripts/verify-rust.mjs runs every solution on
the Rust Playground and checks it prints the `output` block exactly (and that
the starter does not).

## id | difficulty | coding/quiz/fill | category
### 제목
설명 (한 문단)
- 조건 (여러 줄)
keywords: println!, let mut          (코드에 꼭 있어야 하는 것, 선택)
```rust starter
```
```rust solution
```
```output
```
> 해설

quiz: 질문 문단, 보기 `* 정답` / `- 오답`, > 해설
fill: 질문 문단(빈칸은 _____), `= 정답`, > 해설
-->

## rust_var_1 | basic | coding | 변수와 출력
### 첫 Rust 프로그램
`println!` 매크로로 "안녕, Rust!"를 출력하세요.
- `fn main()` 안에 작성하세요.
- 문장 끝의 느낌표까지 똑같이 출력하세요.
keywords: println!
```rust starter
fn main() {
    // 여기에 출력 코드를 작성하세요
}
```
```rust solution
fn main() {
    println!("안녕, Rust!");
}
```
```output
안녕, Rust!
```
> `println!`은 끝에 느낌표가 붙은 매크로예요. 함수처럼 보이지만 컴파일할 때 코드로 펼쳐져서, 문자열 안의 {} 자리에 값을 끼워 넣는 일까지 검사해 줘요. 모든 문장 끝에는 세미콜론(;)을 붙여요.

## rust_var_2 | basic | coding | 변수와 출력
### 변수에 담아 출력하기
변수 `name`에 "찬희", `age`에 17을 저장하고 "찬희는 17살"을 출력하세요.
- `let`으로 변수를 선언하세요.
- `println!`의 `{}` 자리에 변수를 넣어 출력하세요.
keywords: let, {}
```rust starter
fn main() {
    // name과 age를 만들고 출력하세요
}
```
```rust solution
fn main() {
    let name = "찬희";
    let age = 17;
    println!("{}는 {}살", name, age);
}
```
```output
찬희는 17살
```
> `let`으로 변수를 만들면 Rust가 값을 보고 타입을 추론해요("찬희"는 &str, 17은 i32). `println!("{}는 {}살", name, age)`처럼 {} 순서대로 값이 들어가고, `{name}`처럼 이름을 바로 적어도 돼요.

## rust_var_3 | basic | coding | 변수와 가변성
### 바꿀 수 있는 변수 — mut
`score`를 50으로 시작해 30을 더한 뒤 출력하세요.
- `let mut`으로 선언하세요.
- `score += 30;`처럼 값을 바꾸세요.
keywords: let mut, +=
```rust starter
fn main() {
    let score = 50;
    // score에 30을 더하세요
    println!("{}", score);
}
```
```rust solution
fn main() {
    let mut score = 50;
    score += 30;
    println!("{}", score);
}
```
```output
80
```
> Rust의 변수는 기본이 불변(immutable)이에요. 바꿀 변수는 `let mut`으로 선언해야 하고, 그렇지 않으면 컴파일러가 E0384 오류로 막아요. "바뀌는 값"이 코드에 드러나서 실수가 줄어요.

## rust_quiz_mut | basic | quiz | 변수와 가변성
### let과 mut
다음 코드를 컴파일하면 어떻게 될까요? `let x = 5; x = 6;`
* 오류가 난다 — x는 불변이라 다시 대입할 수 없다
- 경고만 나고 x는 6이 된다
- x는 5로 남고 아무 일도 없다
- 실행 중에 panic이 난다
> `let`으로 만든 변수는 불변이라 다시 대입하면 컴파일 오류(E0384)가 나요. 값을 바꾸려면 `let mut x = 5;`로 선언해야 해요.

## rust_var_4 | basic | coding | 변수와 가변성
### 섀도잉(shadowing)
문자열 `"42"`를 담은 `input`을 같은 이름 `input`의 정수로 다시 선언(섀도잉)하고, 2를 곱한 값을 출력하세요.
- 두 번째 `let input`에서 `.parse()`로 숫자로 바꾸세요.
- `let input: i32 = ...` 처럼 타입을 적어 주세요.
keywords: parse
```rust starter
fn main() {
    let input = "42";
    // 같은 이름 input으로 정수를 다시 선언하세요
    println!("{}", input * 2);
}
```
```rust solution
fn main() {
    let input = "42";
    let input: i32 = input.parse().unwrap();
    println!("{}", input * 2);
}
```
```output
84
```
> 같은 이름으로 `let`을 한 번 더 쓰면 새 변수가 앞의 것을 가려요(섀도잉). mut와 달리 타입까지 바꿀 수 있어서, "문자열로 받은 값을 숫자로" 같은 변환에 자주 써요. `.parse()`는 실패할 수 있어 Result를 돌려주므로 `.unwrap()`으로 값을 꺼냈어요.

## rust_type_1 | basic | quiz | 자료형
### 정수 타입
Rust에서 정수 리터럴(예: `let n = 10;`)의 기본 타입은?
- i64
* i32
- u32
- isize
> 타입을 적지 않은 정수는 기본으로 i32(부호 있는 32비트)가 돼요. 실수는 f64가 기본이에요.

## rust_type_2 | basic | coding | 자료형
### 정수 나눗셈과 실수 나눗셈
7을 2로 나눈 결과를 정수 나눗셈과 실수 나눗셈으로 각각 출력하세요. (3, 그리고 3.5)
- 첫 줄: `7 / 2` (정수)
- 둘째 줄: `7.0 / 2.0` (실수)
```rust starter
fn main() {
    // 정수 나눗셈과 실수 나눗셈을 출력하세요
}
```
```rust solution
fn main() {
    println!("{}", 7 / 2);
    println!("{}", 7.0 / 2.0);
}
```
```output
3
3.5
```
> 정수끼리 나누면 몫만 남아요(3). 실수로 계산하려면 둘 다 실수(7.0, 2.0)여야 해요. Rust는 i32와 f64를 섞어 계산하지 못해서, 필요하면 `x as f64`처럼 직접 바꿔야 해요.

## rust_type_3 | basic | fill | 자료형
### 타입 변환
정수 `n: i32`를 실수로 바꾸는 코드는 `let x = n _____ f64;` 이다. 빈칸에 들어갈 키워드는?
= as
> Rust는 타입을 자동으로 바꿔 주지 않아요. `n as f64`처럼 as로 직접 변환해요.

## rust_fn_1 | basic | coding | 함수
### 함수 만들기
두 정수를 더해 돌려주는 함수 `add(a: i32, b: i32) -> i32`를 만들고, `add(3, 4)`의 결과를 출력하세요.
- 함수의 마지막 식에 세미콜론을 붙이지 않으면 그 값이 반환돼요.
keywords: fn add, -> i32
```rust starter
// add 함수를 만드세요

fn main() {
    println!("{}", add(3, 4));
}
```
```rust solution
fn add(a: i32, b: i32) -> i32 {
    a + b
}

fn main() {
    println!("{}", add(3, 4));
}
```
```output
7
```
> Rust 함수는 매개변수와 반환 타입을 꼭 적어요. 블록의 마지막 줄을 세미콜론 없이 `a + b`로 쓰면 그 "식"의 값이 반환돼요. `return a + b;`라고 써도 같아요.

## rust_quiz_expr | intermediate | quiz | 함수
### 식과 문장
`fn five() -> i32 { 5; }` 를 컴파일하면?
- 5를 반환한다
- 0을 반환한다
* 오류 — 세미콜론 때문에 아무 값도 반환하지 않는다(() 반환)
- 경고만 나고 5를 반환한다
> `5;`처럼 세미콜론을 붙이면 문장이 되어 값이 사라지고, 블록은 `()`를 돌려줘요. i32를 약속했는데 ()가 나오니 E0308 타입 오류가 나요.

## rust_ctrl_1 | basic | coding | 제어문
### if는 값을 만든다
`score`가 60 이상이면 "합격", 아니면 "불합격"을 `result`에 담아 출력하세요. `score`는 72예요.
- `let result = if ... { ... } else { ... };` 처럼 if를 식으로 쓰세요.
keywords: if, else
```rust starter
fn main() {
    let score = 72;
    // if 식으로 result를 만드세요
}
```
```rust solution
fn main() {
    let score = 72;
    let result = if score >= 60 { "합격" } else { "불합격" };
    println!("{}", result);
}
```
```output
합격
```
> Rust의 if는 값을 돌려주는 "식"이라서 삼항 연산자 대신 `let x = if 조건 { a } else { b };`로 써요. 두 갈래의 값은 타입이 같아야 해요.

## rust_ctrl_2 | basic | coding | 반복문
### for와 범위
`for`와 범위 `1..=5`를 써서 1부터 5까지 한 줄에 하나씩 출력하세요.
- `1..=5`는 5를 포함하고, `1..5`는 5를 포함하지 않아요.
keywords: for, ..=
```rust starter
fn main() {
    // 1부터 5까지 출력하세요
}
```
```rust solution
fn main() {
    for i in 1..=5 {
        println!("{}", i);
    }
}
```
```output
1
2
3
4
5
```
> `a..b`는 b를 빼고, `a..=b`는 b까지 포함하는 범위예요. 파이썬의 range(1, 6)과 같은 일을 `1..=5`로 표현해요.

## rust_ctrl_3 | intermediate | coding | 반복문
### 1부터 100까지의 짝수 합
1부터 100까지 짝수의 합을 `for`로 구해 출력하세요.
- `sum`은 `let mut`으로 선언하세요.
- `%`로 짝수를 판별하세요.
keywords: for, %
```rust starter
fn main() {
    let mut sum = 0;
    // 짝수만 더하세요
    println!("{}", sum);
}
```
```rust solution
fn main() {
    let mut sum = 0;
    for i in 1..=100 {
        if i % 2 == 0 {
            sum += i;
        }
    }
    println!("{}", sum);
}
```
```output
2550
```
> 범위를 돌면서 `i % 2 == 0`일 때만 더해요. 나중에 배울 반복자로는 `(1..=100).filter(|i| i % 2 == 0).sum::<i32>()` 한 줄로도 써요.

## rust_ctrl_4 | intermediate | coding | 반복문
### loop와 break 값
`loop`로 `n`을 1부터 2배씩 키우다가 100을 넘는 첫 값을 `break`로 돌려받아 출력하세요.
- `let first = loop { ... break n; ... };` 모양으로 쓰세요.
keywords: loop, break
```rust starter
fn main() {
    let mut n = 1;
    // loop로 100을 넘는 첫 2의 거듭제곱을 구하세요
}
```
```rust solution
fn main() {
    let mut n = 1;
    let first = loop {
        n *= 2;
        if n > 100 {
            break n;
        }
    };
    println!("{}", first);
}
```
```output
128
```
> `loop`는 조건 없는 무한 반복이에요. `break 값;`으로 빠져나오면서 값을 돌려줄 수 있어서, loop 전체가 식이 돼요.

## rust_ctrl_5 | intermediate | coding | 제어문
### FizzBuzz
1부터 15까지 3의 배수는 "Fizz", 5의 배수는 "Buzz", 둘 다면 "FizzBuzz", 나머지는 숫자를 출력하세요.
- `match`로 `(i % 3, i % 5)` 튜플을 나눠 보세요.
keywords: match
```rust starter
fn main() {
    for i in 1..=15 {
        // match (i % 3, i % 5) { ... }
    }
}
```
```rust solution
fn main() {
    for i in 1..=15 {
        match (i % 3, i % 5) {
            (0, 0) => println!("FizzBuzz"),
            (0, _) => println!("Fizz"),
            (_, 0) => println!("Buzz"),
            _ => println!("{}", i),
        }
    }
}
```
```output
1
2
Fizz
4
Buzz
Fizz
7
8
Fizz
Buzz
11
Fizz
13
14
FizzBuzz
```
> 튜플 `(나머지3, 나머지5)`로 match하면 네 경우가 한눈에 보여요. `_`는 "아무 값이나"예요. match는 위에서부터 처음 맞는 갈래를 실행하므로 (0, 0)을 먼저 둬야 해요.

## rust_own_1 | intermediate | quiz | 소유권
### 이동(move)
다음 코드의 결과는? `let a = String::from("hi"); let b = a; println!("{}", a);`
- hi가 출력된다
- 빈 문자열이 출력된다
* 컴파일 오류 — a의 값이 b로 이동(move)해서 a를 쓸 수 없다
- 실행 중 panic
> String 같은 힙 데이터는 대입하면 소유권이 이동해요. 이후 a는 무효라 E0382 오류가 나요. 둘 다 쓰려면 `let b = a.clone();`처럼 복사해야 해요.

## rust_own_2 | intermediate | coding | 소유권
### 소유권 오류 고치기 — clone
아래 코드는 `greeting`이 `copy`로 이동해서 컴파일되지 않아요. `.clone()`을 써서 두 변수를 모두 출력하게 고치세요.
- `greeting`과 `copy`를 차례로 출력해야 해요.
keywords: clone
```rust starter
fn main() {
    let greeting = String::from("안녕");
    let copy = greeting;
    println!("{}", greeting);
    println!("{}", copy);
}
```
```rust solution
fn main() {
    let greeting = String::from("안녕");
    let copy = greeting.clone();
    println!("{}", greeting);
    println!("{}", copy);
}
```
```output
안녕
안녕
```
> `let copy = greeting;`은 소유권을 옮겨서 greeting을 무효로 만들어요. `.clone()`은 힙 데이터까지 깊은 복사를 해서 두 개의 독립된 String을 만들어요. 다만 복사는 비용이 있어서, 읽기만 할 거면 참조(&)로 빌리는 게 보통 더 좋아요.

## rust_own_3 | intermediate | coding | 빌림과 참조
### 참조로 빌려주기
문자열의 글자 수를 세는 함수 `count(s: &String) -> usize`를 만들고, `word`를 넘긴 뒤에도 `word`를 출력하세요.
- `count(&word)`처럼 참조로 넘기세요.
- 출력: 단어와 글자 수 (`.chars().count()` 사용)
keywords: &String, &word
```rust starter
// count 함수를 만드세요

fn main() {
    let word = String::from("러스트");
    let n = count(word);
    println!("{} {}", word, n);
}
```
```rust solution
fn count(s: &String) -> usize {
    s.chars().count()
}

fn main() {
    let word = String::from("러스트");
    let n = count(&word);
    println!("{} {}", word, n);
}
```
```output
러스트 3
```
> 값을 그대로 넘기면 소유권이 함수로 이동해 버려요. `&word`로 넘기면 "빌려주기"라서 함수가 끝나도 word는 그대로예요. 한글은 한 글자가 여러 바이트라 `.len()`(바이트 수 9)이 아니라 `.chars().count()`(글자 수 3)를 썼어요.

## rust_own_4 | intermediate | coding | 빌림과 참조
### 가변 참조로 바꾸기
`v`에 값을 추가하는 함수 `add_one(v: &mut Vec<i32>)`를 만들어, 벡터 끝에 1을 넣으세요. 두 번 부른 뒤 `{:?}`로 출력하세요.
- `let mut v = vec![0];`
- `add_one(&mut v);`를 두 번 호출하세요.
keywords: &mut
```rust starter
// add_one 함수를 만드세요

fn main() {
    let mut v = vec![0];
    // add_one을 두 번 호출하세요
    println!("{:?}", v);
}
```
```rust solution
fn add_one(v: &mut Vec<i32>) {
    v.push(1);
}

fn main() {
    let mut v = vec![0];
    add_one(&mut v);
    add_one(&mut v);
    println!("{:?}", v);
}
```
```output
[0, 1, 1]
```
> 빌린 값을 바꾸려면 가변 참조 `&mut`가 필요해요. 변수도 `let mut`이어야 하고, 넘길 때도 `&mut v`라고 적어요. 같은 값에 대한 가변 참조는 한 번에 하나만 있을 수 있어서 데이터 경쟁이 컴파일 단계에서 막혀요.

## rust_own_5 | advanced | quiz | 빌림과 참조
### 빌림 규칙
Rust의 빌림 규칙으로 옳은 것은?
- 가변 참조(&mut)는 동시에 여러 개 있어도 된다
* 불변 참조(&)는 여러 개 가능하지만, 가변 참조가 있는 동안에는 다른 참조가 없어야 한다
- 불변 참조가 있어도 원래 변수를 마음대로 바꿀 수 있다
- 참조는 원래 값보다 오래 살아도 된다
> 읽기용 &는 여러 개, 쓰기용 &mut는 딱 하나만 — 그리고 둘은 동시에 있을 수 없어요. 참조는 원래 값보다 오래 살 수 없어요(댕글링 참조 금지).

## rust_own_6 | advanced | coding | 빌림과 참조
### 빌림 오류 고치기
아래 코드는 `first`가 `list`를 빌리고 있는 동안 `list.push`로 바꾸려 해서 E0502 오류가 나요. `first`를 먼저 출력하도록 순서를 바꿔 컴파일되게 하세요.
- 출력: 첫 원소, 그다음 전체 벡터
keywords: push
```rust starter
fn main() {
    let mut list = vec![10, 20];
    let first = &list[0];
    list.push(30);
    println!("{}", first);
    println!("{:?}", list);
}
```
```rust solution
fn main() {
    let mut list = vec![10, 20];
    let first = &list[0];
    println!("{}", first);
    list.push(30);
    println!("{:?}", list);
}
```
```output
10
[10, 20, 30]
```
> push는 벡터를 더 큰 곳으로 옮길 수도 있어서, 그 전에 빌려 둔 `first`가 사라진 메모리를 가리킬 위험이 있어요. 빌림은 마지막으로 쓰인 곳에서 끝나므로, first를 다 쓴 뒤에 push하면 문제가 없어요.

## rust_struct_1 | intermediate | coding | 구조체
### 구조체와 메서드
`Rect { w: u32, h: u32 }` 구조체에 넓이를 돌려주는 메서드 `area(&self) -> u32`를 만들고, 3×4 사각형의 넓이를 출력하세요.
- `impl Rect { ... }` 블록 안에 메서드를 만드세요.
keywords: struct, impl, &self
```rust starter
struct Rect {
    w: u32,
    h: u32,
}

// impl 블록에 area 메서드를 만드세요

fn main() {
    let r = Rect { w: 3, h: 4 };
    println!("{}", r.area());
}
```
```rust solution
struct Rect {
    w: u32,
    h: u32,
}

impl Rect {
    fn area(&self) -> u32 {
        self.w * self.h
    }
}

fn main() {
    let r = Rect { w: 3, h: 4 };
    println!("{}", r.area());
}
```
```output
12
```
> 데이터는 struct에, 동작은 impl에 나눠 적어요. `&self`는 "이 값을 빌려서 읽기만 한다"는 뜻이라 메서드를 불러도 r을 계속 쓸 수 있어요.

## rust_struct_2 | intermediate | coding | 구조체
### 연관 함수(생성자)와 Debug 출력
`Point { x: i32, y: i32 }`에 `Point::new(x, y)` 연관 함수를 만들고, `#[derive(Debug)]`를 붙여 `{:?}`로 출력하세요.
- `Point::new(2, 5)`를 출력하세요.
keywords: #[derive(Debug)], fn new
```rust starter
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point::new(2, 5);
    println!("{:?}", p);
}
```
```rust solution
#[derive(Debug)]
struct Point {
    x: i32,
    y: i32,
}

impl Point {
    fn new(x: i32, y: i32) -> Self {
        Point { x, y }
    }
}

fn main() {
    let p = Point::new(2, 5);
    println!("{:?}", p);
}
```
```output
Point { x: 2, y: 5 }
```
> self가 없는 `fn new(...) -> Self`는 연관 함수라서 `Point::new`처럼 불러요(다른 언어의 생성자 역할). `#[derive(Debug)]`를 붙이면 `{:?}`로 구조체 내용을 바로 출력할 수 있어요. 필드 이름과 변수 이름이 같으면 `Point { x, y }`로 줄여 쓸 수 있어요.

## rust_struct_3 | advanced | coding | 구조체
### &mut self로 상태 바꾸기
`Counter { count: u32 }`에 `tick(&mut self)` 메서드를 만들어 count를 1 늘리세요. 3번 부른 뒤 count를 출력하세요.
- `let mut c = Counter { count: 0 };`
keywords: &mut self
```rust starter
struct Counter {
    count: u32,
}

// tick 메서드를 만드세요

fn main() {
    let mut c = Counter { count: 0 };
    c.tick();
    c.tick();
    c.tick();
    println!("{}", c.count);
}
```
```rust solution
struct Counter {
    count: u32,
}

impl Counter {
    fn tick(&mut self) {
        self.count += 1;
    }
}

fn main() {
    let mut c = Counter { count: 0 };
    c.tick();
    c.tick();
    c.tick();
    println!("{}", c.count);
}
```
```output
3
```
> 값을 바꾸는 메서드는 `&mut self`를 받아요. 그래서 호출하는 쪽 변수도 `let mut`이어야 해요. 읽기만 하면 `&self`, 값을 바꾸면 `&mut self`, 값을 소비(가져가)하면 `self`예요.

## rust_enum_1 | intermediate | coding | enum과 match
### enum과 match
`enum Light { Red, Yellow, Green }`을 만들고, 신호에 따라 "멈춤", "주의", "출발"을 돌려주는 함수 `action(l: Light) -> &'static str`를 만드세요. Red, Green 순서로 출력하세요.
- match로 모든 경우를 다루세요.
keywords: enum, match
```rust starter
enum Light {
    Red,
    Yellow,
    Green,
}

// action 함수를 만드세요

fn main() {
    println!("{}", action(Light::Red));
    println!("{}", action(Light::Green));
}
```
```rust solution
enum Light {
    Red,
    Yellow,
    Green,
}

fn action(l: Light) -> &'static str {
    match l {
        Light::Red => "멈춤",
        Light::Yellow => "주의",
        Light::Green => "출발",
    }
}

fn main() {
    println!("{}", action(Light::Red));
    println!("{}", action(Light::Green));
}
```
```output
멈춤
출발
```
> match는 enum의 모든 경우를 빠짐없이 다뤄야 컴파일돼요(E0004). 나중에 신호 종류가 늘어나면 컴파일러가 고칠 곳을 알려 주는 셈이에요. `&'static str`은 프로그램 내내 살아 있는 문자열 리터럴이라는 뜻이에요.

## rust_enum_2 | advanced | coding | enum과 match
### 값을 품은 enum
`enum Shape { Circle(f64), Square(f64) }`의 넓이를 구하는 함수를 만들고, 반지름 1인 원과 한 변 2인 정사각형의 넓이를 소수 둘째 자리까지 출력하세요.
- 원의 넓이는 `std::f64::consts::PI * r * r`
- `{:.2}`로 출력하세요.
keywords: match, {:.2}
```rust starter
enum Shape {
    Circle(f64),
    Square(f64),
}

fn area(s: &Shape) -> f64 {
    // match로 넓이를 구하세요
    0.0
}

fn main() {
    for s in [Shape::Circle(1.0), Shape::Square(2.0)] {
        println!("{:.2}", area(&s));
    }
}
```
```rust solution
enum Shape {
    Circle(f64),
    Square(f64),
}

fn area(s: &Shape) -> f64 {
    match s {
        Shape::Circle(r) => std::f64::consts::PI * r * r,
        Shape::Square(side) => side * side,
    }
}

fn main() {
    for s in [Shape::Circle(1.0), Shape::Square(2.0)] {
        println!("{:.2}", area(&s));
    }
}
```
```output
3.14
4.00
```
> Rust의 enum은 경우마다 다른 데이터를 품을 수 있어요. match 갈래에서 `Shape::Circle(r)`처럼 쓰면 안에 든 값을 바로 꺼내 쓸 수 있어요. `{:.2}`는 소수 둘째 자리까지 반올림해 보여 줘요.

## rust_opt_1 | intermediate | coding | Option과 Result
### Option — 값이 없을 수도 있다
벡터에서 첫 번째 짝수를 찾아 있으면 "찾음: 값", 없으면 "없음"을 출력하세요. `[3, 7, 8, 5]`와 `[1, 3]` 두 벡터로 확인하세요.
- `.iter().find(...)`는 `Option`을 돌려줘요.
- `match`로 `Some`과 `None`을 나누세요.
keywords: Some, None
```rust starter
fn first_even(v: &[i32]) -> Option<i32> {
    // 첫 번째 짝수를 찾아 Some으로, 없으면 None으로 돌려주세요
    None
}

fn main() {
    for v in [vec![3, 7, 8, 5], vec![1, 3]] {
        match first_even(&v) {
            Some(n) => println!("찾음: {}", n),
            None => println!("없음"),
        }
    }
}
```
```rust solution
fn first_even(v: &[i32]) -> Option<i32> {
    for &n in v {
        if n % 2 == 0 {
            return Some(n);
        }
    }
    None
}

fn main() {
    for v in [vec![3, 7, 8, 5], vec![1, 3]] {
        match first_even(&v) {
            Some(n) => println!("찾음: {}", n),
            None => println!("없음"),
        }
    }
}
```
```output
찾음: 8
없음
```
> Rust에는 null이 없어요. 값이 없을 수 있으면 `Option<T>`(Some(값) 또는 None)으로 돌려주고, 쓰는 쪽이 두 경우를 모두 처리하도록 강제해요. 반복자로는 `v.iter().copied().find(|n| n % 2 == 0)` 한 줄로도 돼요.

## rust_opt_2 | intermediate | quiz | Option과 Result
### unwrap의 위험
`let v: Vec<i32> = vec![]; let x = v.first().unwrap();`를 실행하면?
- x는 0이 된다
- 컴파일 오류가 난다
* 실행 중 panic으로 프로그램이 멈춘다
- x는 None이 된다
> 빈 벡터의 first()는 None이고, None에 unwrap()을 하면 panic이 나요. 실전에서는 match, if let, unwrap_or(기본값) 등으로 None을 처리해요.

## rust_opt_3 | advanced | coding | Option과 Result
### Result와 ? 연산자
문자열 두 개를 숫자로 바꿔 더하는 `add_str(a: &str, b: &str) -> Result<i32, std::num::ParseIntError>`를 만드세요. `?`로 오류를 위로 넘기세요. "10"+"20"은 결과를, "10"+"둘"은 "오류"를 출력하세요.
- `a.parse::<i32>()?`처럼 쓰세요.
keywords: ?, Result, Ok
```rust starter
fn add_str(a: &str, b: &str) -> Result<i32, std::num::ParseIntError> {
    // ?를 써서 두 수를 더해 Ok로 돌려주세요
    Ok(0)
}

fn main() {
    for (a, b) in [("10", "20"), ("10", "둘")] {
        match add_str(a, b) {
            Ok(n) => println!("{}", n),
            Err(_) => println!("오류"),
        }
    }
}
```
```rust solution
fn add_str(a: &str, b: &str) -> Result<i32, std::num::ParseIntError> {
    let x = a.parse::<i32>()?;
    let y = b.parse::<i32>()?;
    Ok(x + y)
}

fn main() {
    for (a, b) in [("10", "20"), ("10", "둘")] {
        match add_str(a, b) {
            Ok(n) => println!("{}", n),
            Err(_) => println!("오류"),
        }
    }
}
```
```output
30
오류
```
> 실패할 수 있는 일은 `Result<성공값, 오류>`로 돌려줘요. `?`는 "Ok면 값을 꺼내고, Err면 바로 그 오류를 돌려주며 함수를 끝낸다"는 뜻이라 오류 처리 코드가 아주 짧아져요.

## rust_opt_4 | intermediate | fill | Option과 Result
### 기본값으로 꺼내기
Option이 None일 때 기본값 0을 쓰려면 `opt._____(0)` 이라고 쓴다. 빈칸의 메서드 이름은?
= unwrap_or
> `unwrap_or(기본값)`은 Some이면 안의 값을, None이면 기본값을 돌려줘서 panic 없이 꺼낼 수 있어요.

## rust_col_1 | basic | coding | 컬렉션
### Vec 만들고 합 구하기
`vec![3, 1, 4, 1, 5]`의 모든 원소의 합과 개수를 출력하세요. (`합=14 개수=5`)
- `for`로 합을 구하고 `.len()`으로 개수를 구하세요.
keywords: vec!, len()
```rust starter
fn main() {
    let v = vec![3, 1, 4, 1, 5];
    // 합과 개수를 구해 출력하세요
}
```
```rust solution
fn main() {
    let v = vec![3, 1, 4, 1, 5];
    let mut sum = 0;
    for x in &v {
        sum += x;
    }
    println!("합={} 개수={}", sum, v.len());
}
```
```output
합=14 개수=5
```
> `vec![...]`는 크기가 늘어날 수 있는 벡터를 만들어요. `for x in &v`처럼 빌려서 돌아야 반복 뒤에도 v를 쓸 수 있어요(`for x in v`는 v를 소비해요).

## rust_col_2 | intermediate | coding | 컬렉션
### String 다루기
`String::new()`로 빈 문자열을 만들고, `push_str`로 "Hello", ", ", "Rust"를 차례로 붙인 뒤 출력하고, 대문자로 바꾼 것도 출력하세요.
keywords: push_str, to_uppercase
```rust starter
fn main() {
    let mut s = String::new();
    // push_str로 붙이세요
    println!("{}", s);
}
```
```rust solution
fn main() {
    let mut s = String::new();
    s.push_str("Hello");
    s.push_str(", ");
    s.push_str("Rust");
    println!("{}", s);
    println!("{}", s.to_uppercase());
}
```
```output
Hello, Rust
HELLO, RUST
```
> String은 늘어나는 문자열(힙)이고, "Hello" 같은 리터럴은 &str(빌린 문자열 조각)이에요. push_str은 &str을 받아 끝에 붙여요. 바꿀 거라 `let mut`이 필요해요.

## rust_col_3 | intermediate | coding | 컬렉션
### HashMap으로 단어 세기
"사과 배 사과 감 배 사과"에서 단어마다 몇 번 나왔는지 세어, 단어 이름순으로 "단어: 개수"를 출력하세요.
- `HashMap`과 `entry(...).or_insert(0)`을 쓰세요.
- 순서를 맞추려면 키를 모아 정렬하세요.
keywords: HashMap, entry, or_insert
```rust starter
use std::collections::HashMap;

fn main() {
    let text = "사과 배 사과 감 배 사과";
    let mut count: HashMap<&str, i32> = HashMap::new();
    // 단어를 세세요
}
```
```rust solution
use std::collections::HashMap;

fn main() {
    let text = "사과 배 사과 감 배 사과";
    let mut count: HashMap<&str, i32> = HashMap::new();
    for word in text.split_whitespace() {
        *count.entry(word).or_insert(0) += 1;
    }
    let mut keys: Vec<_> = count.keys().collect();
    keys.sort();
    for k in keys {
        println!("{}: {}", k, count[k]);
    }
}
```
```output
감: 1
배: 2
사과: 3
```
> `entry(키).or_insert(0)`은 키가 없으면 0을 넣고, 그 값의 가변 참조를 돌려줘요. 그래서 `*... += 1`로 바로 셀 수 있어요. HashMap은 순서가 정해져 있지 않아서, 출력 순서를 고정하려면 키를 정렬해요. (BTreeMap을 쓰면 처음부터 정렬돼 있어요.)

## rust_col_4 | basic | fill | 컬렉션
### 벡터에 넣기
벡터 `v`의 끝에 값 7을 넣는 코드는 `v._____(7);` 이다.
= push
> `push`는 벡터 끝에 값을 넣고, `pop`은 끝에서 값을 꺼내 Option으로 돌려줘요. 넣으려면 벡터가 `let mut`이어야 해요.

## rust_iter_1 | intermediate | coding | 반복자와 클로저
### map과 collect
`vec![1, 2, 3, 4]`의 각 원소를 제곱한 새 벡터를 `iter().map(...).collect()`로 만들어 `{:?}`로 출력하세요.
keywords: map, collect
```rust starter
fn main() {
    let v = vec![1, 2, 3, 4];
    // 제곱한 벡터를 만드세요
}
```
```rust solution
fn main() {
    let v = vec![1, 2, 3, 4];
    let squares: Vec<i32> = v.iter().map(|x| x * x).collect();
    println!("{:?}", squares);
}
```
```output
[1, 4, 9, 16]
```
> `|x| x * x`는 클로저(이름 없는 함수)예요. 반복자는 게을러서 map만으로는 아무 일도 안 하고, `collect()`가 실제로 돌면서 결과를 모아요. 어떤 컬렉션으로 모을지 `Vec<i32>`처럼 타입을 알려 줘야 해요.

## rust_iter_2 | advanced | coding | 반복자와 클로저
### filter · map · sum 체이닝
1부터 10까지 중 홀수만 골라 제곱한 뒤 모두 더한 값을 반복자 체이닝 한 줄로 구해 출력하세요.
- for 문을 쓰지 말고 `filter`, `map`, `sum`을 이어 쓰세요.
keywords: filter, map, sum
```rust starter
fn main() {
    // (1..=10)에서 홀수만 골라 제곱해 더하세요
}
```
```rust solution
fn main() {
    let total: i32 = (1..=10).filter(|x| x % 2 == 1).map(|x| x * x).sum();
    println!("{}", total);
}
```
```output
165
```
> 1, 3, 5, 7, 9의 제곱 합 = 1+9+25+49+81 = 165. 반복자 체이닝은 컴파일러가 for 문과 같은 속도의 코드로 바꿔 줘서(제로 코스트 추상화) 읽기 좋으면서 느리지도 않아요.

## rust_iter_3 | advanced | coding | 반복자와 클로저
### 환경을 캡처하는 클로저
`limit`보다 큰 값만 남기는 클로저 `over`를 만들어, `vec![5, 12, 8, 20]`에서 `limit = 10`보다 큰 값만 출력하세요.
- 바깥 변수 `limit`를 클로저 안에서 그대로 쓰세요.
keywords: |
```rust starter
fn main() {
    let limit = 10;
    let v = vec![5, 12, 8, 20];
    // limit를 캡처하는 클로저로 거르세요
}
```
```rust solution
fn main() {
    let limit = 10;
    let v = vec![5, 12, 8, 20];
    let over = |x: &&i32| **x > limit;
    let big: Vec<&i32> = v.iter().filter(over).collect();
    println!("{:?}", big);
}
```
```output
[12, 20]
```
> 클로저는 자신이 만들어진 곳의 변수(limit)를 기억해서 쓸 수 있어요(캡처). `iter()`는 &i32를, filter는 그 참조의 참조(&&i32)를 넘겨서 `**x`로 값을 꺼냈어요. `v.iter().filter(|x| **x > limit)`처럼 바로 써도 돼요.

## rust_trait_1 | advanced | coding | 트레이트
### 트레이트 구현하기
`trait Speak { fn speak(&self) -> String; }`을 `Dog`와 `Cat`에 구현해 각각 "멍멍", "야옹"을 돌려주게 하고, 둘을 출력하세요.
keywords: trait, impl Speak for
```rust starter
trait Speak {
    fn speak(&self) -> String;
}

struct Dog;
struct Cat;

// Dog와 Cat에 Speak를 구현하세요

fn main() {
    println!("{}", Dog.speak());
    println!("{}", Cat.speak());
}
```
```rust solution
trait Speak {
    fn speak(&self) -> String;
}

struct Dog;
struct Cat;

impl Speak for Dog {
    fn speak(&self) -> String {
        String::from("멍멍")
    }
}

impl Speak for Cat {
    fn speak(&self) -> String {
        String::from("야옹")
    }
}

fn main() {
    println!("{}", Dog.speak());
    println!("{}", Cat.speak());
}
```
```output
멍멍
야옹
```
> 트레이트는 "이런 기능을 할 수 있다"는 약속(다른 언어의 인터페이스)이에요. `impl 트레이트 for 타입`으로 타입마다 구현해요. 필드가 없는 `struct Dog;`는 이름 자체가 값이라 `Dog.speak()`처럼 쓸 수 있어요.

## rust_trait_2 | expert | coding | 트레이트
### 제네릭과 트레이트 경계
`Speak`를 구현한 무엇이든 받아 두 번 말하게 하는 제네릭 함수 `twice<T: Speak>(x: &T)`를 만드세요. Dog로 불러서 "멍멍 멍멍"을 출력하세요.
keywords: <T: Speak>
```rust starter
trait Speak {
    fn speak(&self) -> String;
}

struct Dog;

impl Speak for Dog {
    fn speak(&self) -> String {
        String::from("멍멍")
    }
}

// twice 함수를 만드세요

fn main() {
    twice(&Dog);
}
```
```rust solution
trait Speak {
    fn speak(&self) -> String;
}

struct Dog;

impl Speak for Dog {
    fn speak(&self) -> String {
        String::from("멍멍")
    }
}

fn twice<T: Speak>(x: &T) {
    println!("{} {}", x.speak(), x.speak());
}

fn main() {
    twice(&Dog);
}
```
```output
멍멍 멍멍
```
> `<T: Speak>`는 "T는 Speak를 구현한 타입이어야 한다"는 트레이트 경계예요. 그래서 함수 안에서 x.speak()를 부를 수 있어요. 컴파일러가 실제 타입마다 코드를 따로 만들어 줘서(단형화) 실행 속도 손해가 없어요.

## rust_trait_3 | expert | coding | 트레이트
### Display로 출력 모양 정하기
`struct Money(i64)`에 `std::fmt::Display`를 구현해서 `println!("{}", Money(1500))`이 "1500원"을 출력하게 하세요.
keywords: impl fmt::Display, write!
```rust starter
use std::fmt;

struct Money(i64);

// Display를 구현하세요

fn main() {
    println!("{}", Money(1500));
}
```
```rust solution
use std::fmt;

struct Money(i64);

impl fmt::Display for Money {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}원", self.0)
    }
}

fn main() {
    println!("{}", Money(1500));
}
```
```output
1500원
```
> `{}`로 출력하려면 그 타입이 Display 트레이트를 구현해야 해요(없으면 E0277). `write!(f, ...)`는 println!처럼 형식을 만들어 f에 써요. `self.0`은 튜플 구조체의 첫 번째 칸이에요.

## rust_life_1 | expert | coding | 수명
### 수명(lifetime) 표시
두 문자열 조각 중 더 긴 것을 돌려주는 `longest<'a>(a: &'a str, b: &'a str) -> &'a str`를 완성하세요. "rust"와 "ferris"로 불러 결과를 출력하세요.
keywords: 'a
```rust starter
fn longest(a: &str, b: &str) -> &str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    println!("{}", longest("rust", "ferris"));
}
```
```rust solution
fn longest<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    println!("{}", longest("rust", "ferris"));
}
```
```output
ferris
```
> 돌려주는 참조가 a에서 왔는지 b에서 왔는지 컴파일러는 알 수 없어서 E0106 오류가 나요. `'a`는 "결과는 a와 b가 둘 다 살아 있는 동안만 유효하다"고 알려 주는 표시예요. 값이 아니라 관계를 적는 거라 실행에는 영향이 없어요.

## rust_quiz_why | basic | quiz | Rust 소개
### Rust의 특징
Rust가 메모리를 안전하게 지키는 방법으로 옳은 것은?
- 가비지 컬렉터가 실행 중에 메모리를 정리한다
* 소유권·빌림 규칙을 컴파일할 때 검사한다
- 프로그래머가 free()를 직접 호출해야 한다
- 모든 값을 복사해서 공유를 막는다
> Rust는 가비지 컬렉터 없이, 컴파일러가 소유권과 빌림 규칙을 검사해서 메모리 오류를 실행 전에 막아요. 그래서 C처럼 빠르면서도 안전해요.

## rust_quiz_cargo | basic | fill | Rust 소개
### 새 프로젝트 만들기
터미널에서 새 Rust 프로젝트 `hello`를 만드는 명령은 `cargo _____ hello` 이다.
= new
> `cargo new hello`로 프로젝트를 만들고, 폴더 안에서 `cargo run`으로 빌드와 실행을 한 번에 해요. cargo는 Rust의 빌드 도구이자 패키지 관리자예요.

## rust_challenge_1 | expert | coding | 챌린지
### 소수 구하기 — 에라토스테네스의 체
30 이하의 소수를 에라토스테네스의 체로 구해 공백으로 이어 한 줄에 출력하세요.
- `vec![true; n + 1]`로 체를 만드세요.
- 결과를 `Vec<String>`으로 모아 `join(" ")`하세요.
keywords: vec![true;
```rust starter
fn main() {
    let n = 30;
    // 에라토스테네스의 체로 소수를 구하세요
}
```
```rust solution
fn main() {
    let n = 30;
    let mut is_prime = vec![true; n + 1];
    is_prime[0] = false;
    is_prime[1] = false;
    let mut i = 2;
    while i * i <= n {
        if is_prime[i] {
            let mut j = i * i;
            while j <= n {
                is_prime[j] = false;
                j += i;
            }
        }
        i += 1;
    }
    let primes: Vec<String> = (2..=n).filter(|&k| is_prime[k]).map(|k| k.to_string()).collect();
    println!("{}", primes.join(" "));
}
```
```output
2 3 5 7 11 13 17 19 23 29
```
> `vec![true; n + 1]`은 true가 n+1개 든 벡터예요. 인덱스는 usize라서 n도 usize로 추론돼요. 소수의 배수를 지우는 건 i*i부터 시작해도 충분해요(그 아래 배수는 더 작은 소수가 이미 지웠어요).

## rust_challenge_2 | expert | coding | 챌린지
### 단어 뒤집기
"Rust는 빠르고 안전하다"의 단어 순서를 뒤집어 출력하세요. ("안전하다 빠르고 Rust는")
- `split_whitespace()`, `rev()`, `collect::<Vec<_>>()`, `join(" ")`을 이어 쓰세요.
keywords: rev
```rust starter
fn main() {
    let s = "Rust는 빠르고 안전하다";
    // 단어 순서를 뒤집어 출력하세요
}
```
```rust solution
fn main() {
    let s = "Rust는 빠르고 안전하다";
    let reversed: Vec<&str> = s.split_whitespace().rev().collect();
    println!("{}", reversed.join(" "));
}
```
```output
안전하다 빠르고 Rust는
```
> split_whitespace는 공백으로 나눈 &str 조각들의 반복자를 주고, rev()가 순서를 뒤집어요. 문자열을 새로 복사하지 않고 원래 문자열을 빌린 조각(&str)만 모으기 때문에 메모리를 아껴요.
