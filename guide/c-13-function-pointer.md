---
id: C_13_FUNCTION_POINTER
title: C 13. 함수포인터와 콜백
category: c
---
# C 13. 함수포인터와 콜백

7장에서 포인터는 **변수의 주소**를 담는다고 배웠습니다. 함수도 메모리 어딘가에 있으므로 주소가 있습니다. **함수의 주소를 담는 변수**가 함수포인터입니다. 함수를 다른 함수에 넘기거나(콜백), 상황에 따라 다른 함수를 고를 때 씁니다.

---

## 1. 선언 읽기

```
반환형 (*이름)(매개변수 타입들);
```

| 선언 | 뜻 |
|---|---|
| `int (*op)(int, int);` | int 두 개를 받아 int를 돌려주는 함수를 가리키는 포인터 `op` |
| `int *op(int, int);` | ⚠️ 괄호가 없으면 "int*를 돌려주는 **함수** op"의 선언 |
| `void (*handler)(void);` | 인자도 반환값도 없는 함수의 포인터 |

> `(*이름)`의 **괄호가 핵심**입니다. 괄호가 없으면 전혀 다른 뜻이 됩니다.

```c
#include <stdio.h>

int add(int a, int b) { return a + b; }
int mul(int a, int b) { return a * b; }

int main(void) {
    int (*op)(int, int);     // 함수포인터 선언

    op = add;                // 함수 이름이 곧 주소 (&add 와 같다)
    printf("%d\n", op(3, 4));        // 7  — 일반 함수처럼 호출

    op = mul;
    printf("%d\n", (*op)(3, 4));     // 12 — (*op)(...)로 써도 같다
    return 0;
}
```

---

## 2. typedef로 읽기 쉽게

함수포인터 타입은 길어서 `typedef`로 이름을 붙여 두면 편합니다.

```c
#include <stdio.h>

typedef int (*BinaryOp)(int, int);   // "int 두 개 → int" 함수포인터 타입에 이름

int add(int a, int b) { return a + b; }
int sub(int a, int b) { return a - b; }

int apply(BinaryOp f, int x, int y) {
    return f(x, y);
}

int main(void) {
    BinaryOp f = sub;
    printf("%d\n", apply(add, 10, 3));   // 13
    printf("%d\n", apply(f, 10, 3));     // 7
    return 0;
}
```

---

## 3. 함수포인터 배열 — 메뉴, 계산기

`switch` 대신 **번호로 함수를 고르는** 표를 만들 수 있습니다.

```c
#include <stdio.h>

int add(int a, int b) { return a + b; }
int sub(int a, int b) { return a - b; }
int mul(int a, int b) { return a * b; }
int divide(int a, int b) { return b != 0 ? a / b : 0; }

int main(void) {
    int (*ops[])(int, int) = { add, sub, mul, divide };
    const char *symbols = "+-*/";

    for (int i = 0; i < 4; i++) {
        printf("12 %c 4 = %d\n", symbols[i], ops[i](12, 4));
    }
    return 0;
}
```

---

## 4. 콜백 — 동작을 넘겨주기

**"무엇을 할지"를 호출하는 쪽이 정하게** 하고 싶을 때 함수포인터를 매개변수로 받습니다. 이렇게 넘겨진 함수를 **콜백**이라 부릅니다.

```c
#include <stdio.h>

void for_each(int *arr, int n, void (*visit)(int)) {
    for (int i = 0; i < n; i++) {
        visit(arr[i]);              // 무엇을 할지는 넘겨받은 함수가 정한다
    }
}

void print_value(int x) { printf("%d ", x); }
void print_square(int x) { printf("%d ", x * x); }

int main(void) {
    int nums[] = {1, 2, 3, 4};
    for_each(nums, 4, print_value);
    printf("\n");
    for_each(nums, 4, print_square);
    printf("\n");
    return 0;
}
```

---

## 5. 실전: qsort의 비교 함수

표준 라이브러리의 `qsort`는 **어떤 타입이든** 정렬합니다. 대신 두 원소를 비교하는 방법을 함수포인터로 받습니다. 비교 함수는 `const void *` 두 개를 받아, 앞이 작으면 음수 · 같으면 0 · 크면 양수를 돌려줍니다.

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int ascending(const void *a, const void *b) {
    int x = *(const int *)a;
    int y = *(const int *)b;
    return (x > y) - (x < y);        // x - y 는 큰 수에서 넘칠 수 있어 이렇게 쓴다
}

int descending(const void *a, const void *b) {
    return ascending(b, a);
}

typedef struct {
    char name[16];
    int score;
} Student;

int by_score_desc(const void *a, const void *b) {
    const Student *s1 = a;
    const Student *s2 = b;
    if (s1->score != s2->score) return s2->score - s1->score;
    return strcmp(s1->name, s2->name);    // 점수가 같으면 이름순
}

int main(void) {
    int nums[] = {5, 2, 9, 1, 7};
    int n = sizeof(nums) / sizeof(nums[0]);

    qsort(nums, n, sizeof(int), ascending);
    for (int i = 0; i < n; i++) printf("%d ", nums[i]);
    printf("\n");

    qsort(nums, n, sizeof(int), descending);
    for (int i = 0; i < n; i++) printf("%d ", nums[i]);
    printf("\n");

    Student s[] = { {"minsu", 85}, {"seoyeon", 92}, {"gaeun", 92}, {"jihun", 78} };
    qsort(s, 4, sizeof(Student), by_score_desc);
    for (int i = 0; i < 4; i++) printf("%s %d\n", s[i].name, s[i].score);
    return 0;
}
```

```quiz
Q: double을 하나 받아 double을 돌려주는 함수를 가리키는 포인터 f의 올바른 선언은?
- double *f(double);
* double (*f)(double);
- double f*(double);
- (double *) f(double);
> 괄호로 *f를 묶어야 함수포인터입니다. double *f(double);은 double*를 돌려주는 함수 선언입니다.

Q: qsort의 비교 함수가 a가 b보다 앞에 와야 할 때 돌려줘야 하는 값은?
* 음수
- 0
- 양수
- 1만
> 음수면 a가 앞, 0이면 같음, 양수면 b가 앞입니다.
```
