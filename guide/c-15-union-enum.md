---
id: C_15_UNION_ENUM
title: C 15. 공용체와 열거형
category: c
---
# C 15. 공용체와 열거형

## 1. 공용체(union)란?

구조체(`struct`)는 멤버들이 **각자 자기 자리**를 가집니다. 공용체(`union`)는 멤버들이 **한 자리를 같이 씁니다**. 그래서 한 번에 **멤버 하나만** 의미 있는 값을 가지고, 크기는 **가장 큰 멤버**만큼입니다.

```c
#include <stdio.h>

struct S { int i; double d; char c; };
union  U { int i; double d; char c; };

int main(void) {
    printf("struct 크기: %zu\n", sizeof(struct S));   // 멤버 합 + 정렬 여백 (보통 24)
    printf("union  크기: %zu\n", sizeof(union U));    // 가장 큰 double (8)

    union U u;
    u.i = 65;
    printf("i=%d\n", u.i);
    u.d = 3.14;                 // 같은 자리에 덮어썼다
    printf("d=%.2f\n", u.d);    // 이제 의미 있는 건 d뿐 (i를 읽으면 엉뚱한 값)
    return 0;
}
```

> 공용체는 **"여러 종류 중 하나"**를 메모리를 아끼며 담을 때 씁니다. 마지막에 쓴 멤버가 아닌 멤버를 읽는 것은 피하세요.

---

## 2. 열거형(enum) — 이름 붙은 정수 상수

관련된 상수들에 **이름을 붙여** 숫자 대신 씁니다. 따로 정하지 않으면 0부터 1씩 커집니다.

```c
#include <stdio.h>

enum Color { RED, GREEN, BLUE };                  // 0, 1, 2
enum Status { OK = 200, NOT_FOUND = 404, SERVER_ERROR = 500 };
enum Weekday { MON = 1, TUE, WED, THU, FRI };     // 1, 2, 3, 4, 5

const char *color_name(enum Color c) {
    switch (c) {
        case RED:   return "빨강";
        case GREEN: return "초록";
        case BLUE:  return "파랑";
    }
    return "?";
}

int main(void) {
    enum Color c = GREEN;
    printf("%d %s\n", c, color_name(c));
    printf("%d %d\n", NOT_FOUND, WED);
    for (int i = RED; i <= BLUE; i++) printf("%s ", color_name((enum Color)i));
    printf("\n");
    return 0;
}
```

> 숫자 `2` 대신 `BLUE`라고 쓰면 코드가 무슨 뜻인지 바로 읽힙니다. `switch`에서 빠뜨린 경우가 있으면 컴파일러가 경고해 주기도 합니다(`-Wall`).

---

## 3. 태그 + 공용체 = 여러 종류를 담는 값

공용체는 **지금 어떤 멤버가 들어 있는지** 스스로 알지 못합니다. 그래서 보통 **enum으로 종류를 적어 두는 구조체**로 감쌉니다. 이것을 **태그된 공용체(tagged union)**라고 합니다.

```c
#include <stdio.h>

enum ShapeKind { CIRCLE, RECT, TRIANGLE };

struct Shape {
    enum ShapeKind kind;          // 태그: 지금 무엇이 들어 있나
    union {
        struct { double r; } circle;
        struct { double w, h; } rect;
        struct { double base, height; } tri;
    } as;
};

double area(struct Shape s) {
    switch (s.kind) {
        case CIRCLE:   return 3.14159 * s.as.circle.r * s.as.circle.r;
        case RECT:     return s.as.rect.w * s.as.rect.h;
        case TRIANGLE: return 0.5 * s.as.tri.base * s.as.tri.height;
    }
    return 0;
}

int main(void) {
    struct Shape shapes[] = {
        { .kind = CIRCLE,   .as.circle = { 2.0 } },
        { .kind = RECT,     .as.rect = { 3.0, 4.0 } },
        { .kind = TRIANGLE, .as.tri = { 6.0, 5.0 } },
    };
    const char *names[] = {"원", "사각형", "삼각형"};
    for (int i = 0; i < 3; i++) {
        printf("%s 넓이: %.2f\n", names[shapes[i].kind], area(shapes[i]));
    }
    return 0;
}
```

---

## 4. 공용체로 바이트 들여다보기

같은 메모리를 다른 타입으로 보는 데도 씁니다. 정수 하나를 바이트 단위로 보면 컴퓨터가 **바이트를 어떤 순서로 저장하는지(엔디언)** 알 수 있습니다.

```c
#include <stdio.h>
#include <stdint.h>

union Bytes {
    uint32_t value;
    unsigned char b[4];
};

int main(void) {
    union Bytes x;
    x.value = 0x11223344;
    printf("%02x %02x %02x %02x\n", x.b[0], x.b[1], x.b[2], x.b[3]);
    printf("%s 엔디언\n", x.b[0] == 0x44 ? "리틀" : "빅");   // 대부분의 PC는 리틀
    return 0;
}
```

---

## 5. 정리

| | struct | union | enum |
|---|---|---|---|
| 담는 것 | 여러 값을 **모두** | 여러 종류 중 **하나** | 이름 붙은 정수 상수 |
| 크기 | 멤버 합 (+ 여백) | 가장 큰 멤버 | int 정도 |
| 주로 | 학생 정보처럼 묶음 | 메모리 절약, 종류가 바뀌는 값 | 상태·종류·메뉴 번호 |

```quiz
Q: union { int i; double d; char c; }의 크기로 가장 알맞은 것은?
- int + double + char 의 합
* 가장 큰 멤버인 double의 크기
- 가장 작은 멤버인 char의 크기
- 항상 4바이트
> 공용체의 멤버들은 같은 자리를 함께 쓰므로 크기는 가장 큰 멤버 크기(+정렬)입니다.

Q: enum Weekday { MON = 1, TUE, WED }; 에서 WED의 값은?
- 0
- 2
* 3
- 정해지지 않는다
> 지정하지 않은 값은 앞의 값에 1씩 더해지므로 MON=1, TUE=2, WED=3입니다.
```
