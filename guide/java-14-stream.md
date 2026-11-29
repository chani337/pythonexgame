---
id: JAVA_14_STREAM
title: Java 14. 스트림 API와 람다 정리
category: java
---
# Java 14. 스트림 API와 람다 정리

## 1. 람다식 — 짧은 함수

Java 8부터 **함수를 값처럼** 넘길 수 있게 되었습니다. `(매개변수) -> 결과`로 씁니다.

| 형태 | 예 |
|---|---|
| 매개변수 하나 | `x -> x * 2` |
| 여러 개 | `(a, b) -> a + b` |
| 여러 줄 | `x -> { int y = x * 2; return y + 1; }` |
| 메서드 참조 | `String::length`, `System.out::println` |

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("서연", "민수", "가은", "지훈"));

        names.sort((a, b) -> a.compareTo(b));     // 람다로 정렬 기준
        System.out.println(names);

        names.forEach(n -> System.out.println("안녕, " + n));
        names.removeIf(n -> n.startsWith("가"));   // 조건에 맞는 것 지우기
        System.out.println(names);
    }
}
```

---

## 2. 스트림이란?

스트림은 컬렉션의 원소를 **물 흐르듯 단계별로** 처리하는 도구입니다. for문 없이 "거르고 → 바꾸고 → 모으는" 일을 한 줄로 이어 씁니다.

```
리스트.stream()   →   .filter(...)   →   .map(...)   →   .collect(...)
   (시작)              (중간 연산)          (중간 연산)        (최종 연산)
```

> **최종 연산을 부르기 전에는 아무 일도 일어나지 않습니다.** 그리고 스트림은 한 번 쓰면 끝입니다(재사용 불가).

```java
import java.util.List;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        List<Integer> nums = List.of(5, 12, 7, 20, 3, 18);

        // 10 이상만 골라서 2배 한 리스트
        List<Integer> result = nums.stream()
                .filter(n -> n >= 10)
                .map(n -> n * 2)
                .collect(Collectors.toList());
        System.out.println(result);              // [24, 40, 36]

        // for문으로 같은 일을 하면
        // List<Integer> r = new ArrayList<>();
        // for (int n : nums) if (n >= 10) r.add(n * 2);
    }
}
```

---

## 3. 자주 쓰는 중간 연산

| 연산 | 하는 일 |
|---|---|
| `filter(조건)` | 조건이 참인 것만 |
| `map(변환)` | 각 원소를 바꾸기 |
| `sorted()` / `sorted(비교)` | 정렬 |
| `distinct()` | 중복 제거 |
| `limit(n)` / `skip(n)` | 앞의 n개만 / n개 건너뛰기 |

```java
import java.util.Comparator;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> words = List.of("banana", "kiwi", "apple", "kiwi", "fig", "cherry");

        words.stream()
             .distinct()
             .sorted(Comparator.comparing(String::length).thenComparing(Comparator.naturalOrder()))
             .limit(3)
             .forEach(System.out::println);        // fig, kiwi, apple
    }
}
```

---

## 4. 자주 쓰는 최종 연산

```java
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        List<Integer> scores = List.of(85, 92, 78, 64, 95);

        System.out.println(scores.stream().count());                          // 개수
        System.out.println(scores.stream().mapToInt(Integer::intValue).sum());     // 합
        System.out.println(scores.stream().mapToInt(Integer::intValue).average().orElse(0)); // 평균
        System.out.println(scores.stream().anyMatch(s -> s >= 90));           // 하나라도?
        System.out.println(scores.stream().allMatch(s -> s >= 60));           // 모두?

        Optional<Integer> best = scores.stream().max(Integer::compare);
        System.out.println(best.get());

        int total = scores.stream().reduce(0, (a, b) -> a + b);               // 직접 누적
        System.out.println(total);

        String joined = scores.stream().map(String::valueOf).collect(Collectors.joining(", "));
        System.out.println(joined);
    }
}
```

> `max`, `findFirst`처럼 결과가 **없을 수도 있는** 연산은 `Optional`을 돌려줍니다. 비어 있을 때를 대비해 `orElse(기본값)`을 쓰는 습관을 들이세요.

---

## 5. 그룹으로 묶기 — groupingBy

```java
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class Main {
    record Student(String name, int grade, int score) {}

    public static void main(String[] args) {
        List<Student> students = List.of(
            new Student("민수", 1, 85), new Student("서연", 2, 92),
            new Student("지훈", 1, 78), new Student("가은", 2, 88));

        Map<Integer, List<String>> byGrade = students.stream()
            .collect(Collectors.groupingBy(Student::grade,
                     Collectors.mapping(Student::name, Collectors.toList())));
        System.out.println(byGrade);           // {1=[민수, 지훈], 2=[서연, 가은]}

        Map<Integer, Double> avg = students.stream()
            .collect(Collectors.groupingBy(Student::grade,
                     Collectors.averagingInt(Student::score)));
        System.out.println(avg);               // {1=81.5, 2=90.0}
    }
}
```

> `record`는 Java 16부터 쓸 수 있는 **데이터만 담는 간단한 클래스**입니다. 생성자·getter(`name()`)·`toString`을 자동으로 만들어 줍니다.

---

## 6. 숫자 스트림 — IntStream

```java
import java.util.stream.IntStream;

public class Main {
    public static void main(String[] args) {
        System.out.println(IntStream.rangeClosed(1, 10).sum());             // 1~10 합
        System.out.println(IntStream.range(0, 5).map(i -> i * i).boxed().toList());   // [0, 1, 4, 9, 16]
        int[] arr = {3, 1, 4, 1, 5};
        System.out.println(IntStream.of(arr).max().getAsInt());
    }
}
```

```quiz
Q: nums.stream().filter(n -> n > 0).map(n -> n * 2); 까지만 쓰고 끝내면?
- 양수를 2배 한 리스트가 nums에 저장된다
* 최종 연산이 없어서 아무 계산도 일어나지 않는다
- 컴파일 에러가 난다
- 결과가 화면에 출력된다
> 스트림의 중간 연산은 게으르게(lazy) 동작해서 collect, forEach, count 같은 최종 연산이 있어야 실행됩니다.

Q: 결과가 없을 수도 있는 max()가 돌려주는 타입은?
- null
- int
* Optional
- List
> 값이 없을 수 있음을 표현하는 Optional을 돌려줍니다. orElse 등으로 안전하게 꺼냅니다.
```
