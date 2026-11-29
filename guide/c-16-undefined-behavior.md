---
id: C_16_UNDEFINED_BEHAVIOR
title: C 16. 정의되지않은동작(UB) 피하기
category: c
---
# C 16. 정의되지않은동작(UB) 피하기

C 표준은 어떤 코드에 대해 **"결과를 정하지 않는다"**고 말합니다. 이것이 **정의되지 않은 동작(Undefined Behavior, UB)**입니다. UB가 있는 프로그램은 잘 돌아가는 것처럼 보이다가, 컴파일러나 컴퓨터가 바뀌면 엉뚱한 값을 내거나 멈춥니다. **"내 컴퓨터에선 됐는데"의 가장 큰 원인**입니다.

> 이 장의 ❌ 예제는 **보여 주기만** 합니다. 실제로 실행하면 무슨 일이 일어날지 아무도 장담할 수 없어요.

---

## 1. 배열 범위 밖 접근

C는 인덱스가 범위 안인지 검사하지 않습니다.

```c-ub
int a[3] = {1, 2, 3};
a[3] = 10;          // ❌ a[0]~a[2]까지만 있다. 옆의 다른 변수를 덮어쓸 수 있다
for (int i = 0; i <= 3; i++) printf("%d", a[i]);   // ❌ <= 가 범위를 넘는다
```

```c
#include <stdio.h>

int main(void) {
    int a[3] = {1, 2, 3};
    int n = sizeof(a) / sizeof(a[0]);      // ✅ 길이를 계산해 두고
    for (int i = 0; i < n; i++) {          // ✅ < n
        printf("%d ", a[i]);
    }
    printf("\n");
    return 0;
}
```

---

## 2. 초기화하지 않은 변수

지역 변수는 자동으로 0이 되지 않습니다. 그 자리에 남아 있던 **쓰레기 값**이 들어 있습니다.

```c-ub
int sum;            // ❌ 값이 정해지지 않았다
for (int i = 1; i <= 10; i++) sum += i;
```

```c
#include <stdio.h>

int main(void) {
    int sum = 0;                   // ✅ 반드시 초기화
    for (int i = 1; i <= 10; i++) sum += i;
    printf("%d\n", sum);
    return 0;
}
```

---

## 3. 해제한 메모리 쓰기 · 두 번 해제

```c-ub
int *p = malloc(sizeof(int));
free(p);
*p = 5;             // ❌ 이미 돌려준 메모리 (use-after-free)
free(p);            // ❌ 두 번 해제 (double free)
```

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(sizeof(int));
    if (p == NULL) return 1;       // ✅ 할당 실패 확인
    *p = 5;
    printf("%d\n", *p);
    free(p);
    p = NULL;                      // ✅ 해제 후 NULL로 — 실수로 다시 써도 바로 드러난다
    free(p);                       // free(NULL)은 아무 일도 안 해서 안전
    return 0;
}
```

---

## 4. 부호 있는 정수 넘침 (overflow)

`int`가 표현할 수 있는 최댓값을 넘는 계산은 UB입니다. (부호 없는 `unsigned`는 넘치면 0부터 다시 도는 것으로 **정의되어** 있습니다.)

```c-ub
int big = 2147483647;   // INT_MAX
big = big + 1;          // ❌ UB — 음수가 된다고 기대하면 안 된다
```

```c
#include <stdio.h>
#include <limits.h>

int safe_add(int a, int b, int *out) {
    if ((b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b)) {
        return 0;                      // ✅ 더하기 전에 넘치는지 확인
    }
    *out = a + b;
    return 1;
}

int main(void) {
    int r;
    printf("%s\n", safe_add(INT_MAX, 1, &r) ? "ok" : "넘침!");
    if (safe_add(100, 23, &r)) printf("%d\n", r);

    long long wide = (long long)INT_MAX + 1;   // ✅ 더 넓은 타입으로 계산
    printf("%lld\n", wide);

    unsigned int u = UINT_MAX;
    u = u + 1;                                 // unsigned는 0으로 돌아가는 것이 정해져 있다
    printf("%u\n", u);
    return 0;
}
```

---

## 5. 문자열 끝의 '\0'과 버퍼 넘침

C 문자열은 마지막에 `'\0'`이 있어야 끝을 압니다. 공간이 한 칸 모자라거나 너무 긴 글자를 복사하면 넘칩니다.

```c-ub
char name[5] = "hello";     // ❌ '\0' 자리가 없다 (6칸 필요)
char buf[8];
strcpy(buf, "this is too long");   // ❌ 버퍼를 넘어서 쓴다
```

```c
#include <stdio.h>
#include <string.h>

int main(void) {
    char name[6] = "hello";                    // ✅ 글자 5개 + '\0'
    char buf[8];
    snprintf(buf, sizeof(buf), "%s", "this is too long");   // ✅ 크기를 넘지 않게 자른다
    printf("%s / %s (길이 %zu)\n", name, buf, strlen(buf));
    return 0;
}
```

---

## 6. 한 문장에서 같은 변수를 두 번 바꾸기

```c-ub
int i = 1;
i = i++ + ++i;             // ❌ 순서가 정해져 있지 않다
printf("%d %d\n", i++, i); // ❌ 인자 계산 순서도 정해져 있지 않다
```

> **한 문장에서 같은 변수를 바꾸고 읽는 것을 섞지 마세요.** 문장을 나누면 됩니다.

---

## 7. NULL 포인터 역참조와 지역 변수 주소 반환

```c-ub
int *p = NULL;
*p = 3;                    // ❌ NULL을 따라감

int *make(void) {
    int local = 42;
    return &local;         // ❌ 함수가 끝나면 사라지는 변수의 주소
}
```

```c
#include <stdio.h>
#include <stdlib.h>

int *make(void) {
    int *p = malloc(sizeof(int));   // ✅ 함수가 끝나도 남는 메모리 (호출한 쪽이 free)
    if (p) *p = 42;
    return p;
}

int main(void) {
    int *p = make();
    if (p != NULL) {                // ✅ 쓰기 전에 NULL 확인
        printf("%d\n", *p);
        free(p);
    }
    return 0;
}
```

---

## 8. UB를 잡아 주는 도구

| 도구 | 쓰는 법 | 잡아 주는 것 |
|---|---|---|
| 컴파일러 경고 | `gcc -Wall -Wextra` | 초기화 안 한 변수, 형식 문자열 실수 등 |
| AddressSanitizer | `gcc -fsanitize=address -g` | 범위 밖 접근, use-after-free, double free |
| UBSan | `gcc -fsanitize=undefined -g` | 정수 넘침, 잘못된 시프트 등 |
| Valgrind | `valgrind ./a.out` | 메모리 누수, 잘못된 접근 |

> **경고를 에러처럼 대하세요.** `-Wall -Wextra -Werror`로 컴파일하면 경고가 하나라도 있으면 빌드가 멈춥니다. 이 장의 ✅ 예제들은 모두 이 옵션으로 경고 없이 컴파일됩니다.

```quiz
Q: int a[3]; 에 대해 for (int i = 0; i <= 3; i++) a[i] = 0; 의 문제는?
- 아무 문제 없다
* i가 3일 때 범위 밖 a[3]에 써서 정의되지 않은 동작이 된다
- 컴파일 에러가 난다
- 무한 반복된다
> 길이 3인 배열의 인덱스는 0~2입니다. <=로 쓰면 a[3]에 쓰게 되고 C는 이를 검사하지 않습니다.

Q: 다음 중 정의된 동작(UB가 아닌 것)은?
- int x = INT_MAX; x = x + 1;
* unsigned int u = UINT_MAX; u = u + 1;
- int *p = NULL; *p = 1;
- free(p); free(p);
> 부호 없는 정수의 넘침은 0으로 돌아가는 것으로 정의되어 있습니다. 부호 있는 정수 넘침은 UB입니다.
```
