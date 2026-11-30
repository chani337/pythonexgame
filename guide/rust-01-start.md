---
id: RUST_1_START
title: Rust 1. 시작하기 — cargo와 첫 프로그램
category: rust
---
# Rust 1. 시작하기 — cargo와 첫 프로그램

Rust는 **C처럼 빠르면서 메모리 오류를 컴파일할 때 막아 주는** 언어예요. 가비지 컬렉터 없이 "소유권" 규칙으로 메모리를 관리해서, 운영체제·브라우저·게임 엔진·웹 서버처럼 속도와 안전이 모두 중요한 곳에서 쓰여요. 컴파일러가 깐깐한 대신, 컴파일만 되면 많은 버그가 이미 걸러져 있어요.

> 이 탭의 「실행하기」는 Rust 공식 온라인 실행기(Rust Playground)에서 코드를 컴파일해 돌려요. 인터넷이 필요하고, 처음에는 몇 초 걸릴 수 있어요.

---

## 1. 첫 프로그램

```run
fn main() {
    println!("안녕, Rust!");
    println!("{} + {} = {}", 2, 3, 2 + 3);
}
```

- `fn main()`은 프로그램이 시작되는 함수예요.
- `println!`의 느낌표는 **매크로**라는 뜻이에요. 문자열 안의 `{}` 자리에 뒤의 값이 차례로 들어가요.
- 문장 끝에는 세미콜론(`;`)을 붙여요.

## 2. 내 컴퓨터에 설치하기

```bash
# 설치 (macOS · Linux). Windows는 rustup.rs 에서 설치 파일을 받아요.
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

rustc --version     # 컴파일러 버전 확인
cargo new hello     # 새 프로젝트 만들기
cd hello
cargo run           # 빌드 + 실행
```

`cargo`는 Rust의 **빌드 도구이자 패키지 관리자**예요. `cargo new`가 만든 폴더 구조는 이래요.

```txt
hello/
├── Cargo.toml     ← 프로젝트 이름, 버전, 의존성(크레이트) 목록
└── src/
    └── main.rs    ← 코드
```

| 명령 | 하는 일 |
|---|---|
| `cargo new 이름` | 새 프로젝트 |
| `cargo run` | 빌드하고 실행 |
| `cargo build --release` | 최적화해서 빌드 (배포용) |
| `cargo check` | 실행 파일 없이 컴파일 검사만 (빠름) |
| `cargo add 크레이트` | 외부 라이브러리 추가 |

## 3. 출력 형식

```run
fn main() {
    let name = "페리스";
    let score = 92.456;
    println!("{name}님, 점수는 {score:.1}점");   // 변수 이름을 바로, 소수 첫째 자리까지
    println!("{:>6}|{:<6}|{:^6}", "오른", "왼", "가운");  // 정렬과 폭
    println!("{:?}", vec![1, 2, 3]);              // {:?} = 디버그 출력
    eprintln!("이건 오류 출력(stderr)으로 가요");
}
```

> `{}`는 사람이 읽는 출력(Display), `{:?}`는 개발자용 디버그 출력(Debug)이에요. 벡터처럼 Display가 없는 타입은 `{:?}`로 출력해요.

```quiz
Q: Rust 프로그램이 시작되는 함수는?
* fn main()
- fn start()
- public static void main
> Rust도 C·Java처럼 main 함수에서 시작해요.
Q: println! 끝의 느낌표가 뜻하는 것은?
- 중요한 함수라는 표시
* 매크로라는 표시
- 예외를 던질 수 있다는 표시
> 이름 끝의 !는 매크로예요. 컴파일할 때 코드로 펼쳐져서 {} 개수와 인자 개수가 맞는지도 검사해 줘요.
Q: 새 프로젝트를 만들고 실행하는 cargo 명령의 순서로 맞는 것은?
* cargo new → cargo run
- cargo init → cargo start
- rustc new → rustc run
> cargo new로 프로젝트를 만들고, 폴더 안에서 cargo run으로 빌드와 실행을 한 번에 해요.
```
