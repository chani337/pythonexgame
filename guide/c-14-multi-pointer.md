---
id: C_14_MULTI_POINTER
title: C 14. 다중포인터와 2차원 배열
category: c
---
# C 14. 다중포인터와 2차원 배열

**포인터의 주소를 담는 포인터**가 이중 포인터(`int **`)입니다. 함수 안에서 바깥의 포인터를 바꾸거나, 크기가 정해지지 않은 2차원 배열을 만들 때 씁니다.

---

## 1. 그림으로 보기

```
int   x   = 10;     x  : [ 10 ]          주소 0x100
int  *p   = &x;     p  : [ 0x100 ]       주소 0x200
int **pp  = &p;     pp : [ 0x200 ]

*pp  == p   (0x100)
**pp == x   (10)
```

```c
#include <stdio.h>

int main(void) {
    int x = 10;
    int *p = &x;
    int **pp = &p;

    printf("%d %d %d\n", x, *p, **pp);   // 10 10 10
    **pp = 20;                           // pp → p → x 를 바꾼다
    printf("%d\n", x);                   // 20

    int y = 99;
    *pp = &y;                            // p가 y를 가리키게 바꾼다
    printf("%d\n", *p);                  // 99
    return 0;
}
```

---

## 2. 함수에서 포인터 자체를 바꾸기

함수에 `int *`를 넘기면 **가리키는 값**은 바꿀 수 있지만, **포인터 변수 자체**(어디를 가리키는지)는 못 바꿉니다. 포인터도 값으로 복사되어 넘어가기 때문입니다. 포인터를 바꾸려면 **포인터의 주소(`int **`)**를 넘깁니다.

```c
#include <stdio.h>
#include <stdlib.h>

void alloc_wrong(int *p, int n) {
    p = malloc(n * sizeof(int));     // 복사본만 바뀐다 → 밖에서는 그대로 NULL
    free(p);
}

int alloc_right(int **p, int n) {
    *p = malloc(n * sizeof(int));    // 바깥 포인터를 바꾼다
    return *p != NULL;
}

int main(void) {
    int *a = NULL;
    alloc_wrong(a, 5);
    printf("wrong: %s\n", a == NULL ? "여전히 NULL" : "할당됨");

    if (!alloc_right(&a, 5)) return 1;
    for (int i = 0; i < 5; i++) a[i] = i * i;
    printf("right: %d %d %d\n", a[0], a[2], a[4]);
    free(a);
    return 0;
}
```

---

## 3. 2차원 배열 두 가지

### 고정 크기: `int grid[3][4]`

메모리에 **한 줄로 이어서** 저장됩니다. 크기를 컴파일할 때 알아야 합니다.

```c
#include <stdio.h>

void print_grid(int rows, int cols, int g[rows][cols]) {   // C99 가변 길이 배열 매개변수
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) printf("%3d", g[r][c]);
        printf("\n");
    }
}

int main(void) {
    int grid[3][4];
    for (int r = 0; r < 3; r++)
        for (int c = 0; c < 4; c++)
            grid[r][c] = r * 4 + c;
    print_grid(3, 4, grid);
    printf("한 줄로 이어져 있다: %d\n", *(&grid[0][0] + 5));   // grid[1][1] = 5
    return 0;
}
```

### 실행 중에 크기 정하기: `int **`

**줄 포인터들의 배열**을 먼저 만들고, 줄마다 따로 할당합니다. 해제는 **줄들 먼저, 그다음 줄 포인터 배열** 순서입니다.

```c
#include <stdio.h>
#include <stdlib.h>

int **make_grid(int rows, int cols) {
    int **g = malloc(rows * sizeof(int *));      // 줄 포인터 배열
    if (!g) return NULL;
    for (int r = 0; r < rows; r++) {
        g[r] = calloc(cols, sizeof(int));        // 줄마다 (0으로 초기화)
        if (!g[r]) {
            while (r--) free(g[r]);
            free(g);
            return NULL;
        }
    }
    return g;
}

void free_grid(int **g, int rows) {
    for (int r = 0; r < rows; r++) free(g[r]);  // 줄 먼저
    free(g);                                     // 그다음 줄 포인터 배열
}

int main(void) {
    int rows = 3, cols = 5;
    int **g = make_grid(rows, cols);
    if (!g) return 1;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            g[r][c] = (r + 1) * (c + 1);         // 구구단 표 일부
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) printf("%3d", g[r][c]);
        printf("\n");
    }
    free_grid(g, rows);
    return 0;
}
```

> 이 방식은 줄마다 길이를 다르게 할 수도 있습니다(들쭉날쭉한 배열).

---

## 4. 문자열 배열과 main의 argv

`char *names[]`는 "문자열(char*)들의 배열"이고, 배열 이름은 첫 원소의 주소이므로 `char **`로 받을 수 있습니다. `main(int argc, char **argv)`의 `argv`가 바로 이것입니다.

```c
#include <stdio.h>

void print_all(char **list, int n) {
    for (int i = 0; i < n; i++) {
        printf("%d: %s (첫 글자 %c)\n", i, list[i], list[i][0]);
    }
}

int main(int argc, char **argv) {
    char *names[] = {"apple", "banana", "cherry"};
    print_all(names, 3);
    printf("프로그램 이름: %s, 인자 개수: %d\n", argv[0] ? "있음" : "없음", argc);
    return 0;
}
```

---

## 5. 읽는 요령

| 선언 | 읽는 법 |
|---|---|
| `int *p` | int를 가리키는 포인터 |
| `int **pp` | (int를 가리키는 포인터)를 가리키는 포인터 |
| `int *arr[5]` | int 포인터 5개짜리 **배열** |
| `int (*arr)[5]` | int 5개짜리 배열을 가리키는 **포인터** |
| `char **argv` | 문자열들(char*)의 배열의 시작 주소 |

```quiz
Q: int x = 5; int *p = &x; int **pp = &p; 일 때 **pp = 7; 을 실행하면?
* x가 7이 된다
- p가 7이 된다
- pp가 7이 된다
- 컴파일 에러
> **pp는 pp→p→x를 따라가므로 x를 바꿉니다.

Q: 함수 안에서 malloc한 메모리를 바깥 포인터에 담아 주려면 매개변수 타입은?
- int *p
* int **p
- int p
- void p
> 포인터 자체를 바꾸려면 그 포인터의 주소(int **)를 받아 *p = malloc(...)로 바꿉니다.
```
