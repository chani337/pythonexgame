---
id: JAVA_13_GENERIC
title: Java 13. 제네릭 정리
category: java
---
# Java 13. 제네릭 정리

## 1. 제네릭이 왜 필요할까?

`ArrayList<String>`의 `<String>`이 제네릭입니다. **"이 상자에는 String만 담는다"**고 컴파일러에게 알려 주는 문법입니다. 제네릭이 없으면 무엇이든 담을 수 있지만, 꺼낼 때마다 형변환을 해야 하고 **실수가 실행 중에야** 드러납니다.

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>();   // 오른쪽 <>는 비워도 된다 (다이아몬드)
        names.add("민수");
        names.add("서연");
        // names.add(42);                         // ❌ 컴파일 에러로 바로 잡아 준다

        String first = names.get(0);              // 형변환 없이 바로 String
        System.out.println(first.length());
    }
}
```

> 제네릭의 가장 큰 장점은 **잘못된 타입을 컴파일할 때 막아 준다**는 것입니다.

---

## 2. 제네릭 클래스 만들기

클래스 이름 뒤에 `<T>`를 붙이면, `T`는 **나중에 정해질 타입**의 자리가 됩니다. (`T`는 Type의 약자로 관례입니다. 키는 `K`, 값은 `V`, 원소는 `E`를 많이 씁니다.)

```java
public class Main {
    static class Box<T> {
        private T item;

        void put(T item) { this.item = item; }
        T get() { return item; }
    }

    static class Pair<K, V> {
        final K key;
        final V value;
        Pair(K key, V value) { this.key = key; this.value = value; }
        @Override public String toString() { return key + "=" + value; }
    }

    public static void main(String[] args) {
        Box<Integer> intBox = new Box<>();
        intBox.put(10);
        int n = intBox.get();           // Integer → int 자동 변환
        System.out.println(n * 2);

        Box<String> strBox = new Box<>();
        strBox.put("hello");
        System.out.println(strBox.get().toUpperCase());

        Pair<String, Integer> score = new Pair<>("민수", 92);
        System.out.println(score);
    }
}
```

> 제네릭에는 **기본형(int, double)을 쓸 수 없습니다.** `Box<int>`가 아니라 `Box<Integer>`처럼 래퍼 클래스를 씁니다.

---

## 3. 제네릭 메서드

메서드 하나만 제네릭으로 만들 수도 있습니다. 반환 타입 **앞에** `<T>`를 씁니다.

```java
import java.util.List;

public class Main {
    static <T> T firstOrDefault(List<T> list, T fallback) {
        return list.isEmpty() ? fallback : list.get(0);
    }

    static <T> void printAll(T[] items) {
        for (T item : items) {
            System.out.print(item + " ");
        }
        System.out.println();
    }

    public static void main(String[] args) {
        System.out.println(firstOrDefault(List.of("a", "b"), "없음"));
        System.out.println(firstOrDefault(List.<String>of(), "없음"));
        printAll(new Integer[]{1, 2, 3});
        printAll(new String[]{"가", "나"});
    }
}
```

---

## 4. 타입 제한 — extends

"숫자만 받고 싶다"처럼 T의 범위를 좁힐 때 `<T extends 상위타입>`을 씁니다. 그러면 상위 타입의 메서드를 쓸 수 있습니다.

```java
import java.util.List;

public class Main {
    // Number를 상속한 타입만 (Integer, Double, ...)
    static <T extends Number> double sum(List<T> nums) {
        double total = 0;
        for (T n : nums) {
            total += n.doubleValue();   // Number의 메서드라서 쓸 수 있다
        }
        return total;
    }

    // 서로 비교할 수 있는 타입만
    static <T extends Comparable<T>> T max(List<T> items) {
        T best = items.get(0);
        for (T x : items) {
            if (x.compareTo(best) > 0) best = x;
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(sum(List.of(1, 2, 3)));
        System.out.println(sum(List.of(1.5, 2.5)));
        System.out.println(max(List.of(3, 9, 4)));
        System.out.println(max(List.of("kiwi", "apple", "melon")));
    }
}
```

---

## 5. 와일드카드 ?

메서드 **매개변수**에서 "어떤 타입의 리스트든 받겠다"고 할 때 `?`를 씁니다.

| 표기 | 뜻 | 주로 |
|---|---|---|
| `List<?>` | 아무 타입의 리스트 | 꺼내서 읽기만 (Object로) |
| `List<? extends Number>` | Number 또는 그 하위 타입의 리스트 | **읽기** (꺼내는 쪽) |
| `List<? super Integer>` | Integer 또는 그 상위 타입의 리스트 | **쓰기** (넣는 쪽) |

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    static double total(List<? extends Number> nums) {   // 읽기만
        double t = 0;
        for (Number n : nums) t += n.doubleValue();
        return t;
    }

    static void addNumbers(List<? super Integer> out) {  // 쓰기
        for (int i = 1; i <= 3; i++) out.add(i);
    }

    public static void main(String[] args) {
        List<Integer> ints = List.of(1, 2, 3);
        List<Double> doubles = List.of(0.5, 0.25);
        System.out.println(total(ints) + total(doubles));

        List<Number> box = new ArrayList<>();
        addNumbers(box);
        System.out.println(box);
    }
}
```

> 기억법: **꺼내기만 하면 extends, 넣기만 하면 super** (PECS: Producer Extends, Consumer Super).

```quiz
Q: List<int> list = new ArrayList<>(); 가 컴파일되지 않는 이유는?
- 다이아몬드 <>를 비워서
* 제네릭에는 기본형을 쓸 수 없어서 Integer를 써야 해서
- List는 인터페이스라서
- ArrayList에는 숫자를 담을 수 없어서
> 제네릭 타입 인자는 참조형만 됩니다. int 대신 래퍼 클래스 Integer를 씁니다.

Q: <T extends Comparable<T>>로 제한하면 메서드 안에서 할 수 있게 되는 것은?
- T를 new로 만들기
* x.compareTo(y)로 두 T를 비교하기
- T를 int로 바꾸기
- 아무 타입이나 넣기
> T가 Comparable을 구현한다고 보장되므로 compareTo를 호출할 수 있습니다.
```
