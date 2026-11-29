---
id: JAVA_16_CONCURRENCY
title: Java 16. 동시성 기초 — 스레드와 동기화
category: java
---
# Java 16. 동시성 기초 — 스레드와 동기화

## 1. 스레드란?

**스레드**는 프로그램 안에서 동시에 실행되는 작업의 흐름입니다. 지금까지의 코드는 `main` 스레드 하나에서 위에서 아래로 실행됐습니다. 스레드를 여러 개 만들면 **여러 일을 동시에(번갈아)** 할 수 있습니다. 다운로드하면서 화면을 그리는 것처럼요.

---

## 2. 스레드 만들고 기다리기

`Thread`에 할 일(`Runnable`, 람다)을 넘기고 `start()`로 시작합니다. `join()`은 그 스레드가 **끝날 때까지 기다립니다**.

```java
public class Main {
    public static void main(String[] args) throws InterruptedException {
        Runnable task = () -> {
            String name = Thread.currentThread().getName();
            for (int i = 1; i <= 3; i++) {
                System.out.println(name + " - " + i);
            }
        };

        Thread a = new Thread(task, "작업A");
        Thread b = new Thread(task, "작업B");
        a.start();                // run()이 아니라 start()! run()은 그냥 지금 스레드에서 실행된다
        b.start();

        a.join();                 // 둘 다 끝날 때까지 기다림
        b.join();
        System.out.println("main 끝");
    }
}
```

> 실행할 때마다 A와 B의 출력 순서가 **달라질 수 있습니다.** 스레드가 언제 실행될지는 운영체제가 정하기 때문입니다.

---

## 3. 경쟁 상태 (Race Condition)

여러 스레드가 **같은 변수를 동시에 바꾸면** 값이 꼬입니다. `count++`는 "읽기 → 1 더하기 → 쓰기" 세 단계라서, 두 스레드가 같은 값을 읽고 각자 써 버리면 한 번이 사라집니다.

```java
public class Main {
    static int count = 0;

    public static void main(String[] args) throws InterruptedException {
        Runnable add = () -> {
            for (int i = 0; i < 100_000; i++) {
                count++;                      // 안전하지 않다!
            }
        };
        Thread t1 = new Thread(add);
        Thread t2 = new Thread(add);
        t1.start(); t2.start();
        t1.join(); t2.join();
        System.out.println("기대값 200000, 실제: " + count);   // 대부분 200000보다 작다
    }
}
```

---

## 4. 해결 1: synchronized

`synchronized`를 붙인 메서드(또는 블록)는 **한 번에 한 스레드만** 들어갈 수 있습니다. 나머지는 줄을 서서 기다립니다.

```java
public class Main {
    static class Counter {
        private int count = 0;
        synchronized void increment() { count++; }   // 한 번에 하나씩
        synchronized int get() { return count; }
    }

    public static void main(String[] args) throws InterruptedException {
        Counter c = new Counter();
        Runnable add = () -> {
            for (int i = 0; i < 100_000; i++) c.increment();
        };
        Thread t1 = new Thread(add);
        Thread t2 = new Thread(add);
        t1.start(); t2.start();
        t1.join(); t2.join();
        System.out.println(c.get());                 // 항상 200000
    }
}
```

---

## 5. 해결 2: AtomicInteger

숫자 하나를 안전하게 바꾸는 일이라면 `java.util.concurrent.atomic`의 클래스가 더 간단하고 빠릅니다.

```java
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        AtomicInteger count = new AtomicInteger();
        Runnable add = () -> {
            for (int i = 0; i < 100_000; i++) count.incrementAndGet();
        };
        Thread t1 = new Thread(add);
        Thread t2 = new Thread(add);
        t1.start(); t2.start();
        t1.join(); t2.join();
        System.out.println(count.get());             // 200000
    }
}
```

---

## 6. 스레드 풀 — ExecutorService

스레드를 일마다 새로 만드는 것은 비쌉니다. **미리 만들어 둔 스레드들(풀)에 일을 맡기는** 방식이 실무의 기본입니다. `submit`은 결과를 나중에 받을 수 있는 `Future`를 돌려줍니다.

```java
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class Main {
    static long sumRange(int from, int to) {
        long s = 0;
        for (int i = from; i <= to; i++) s += i;
        return s;
    }

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(4);
        List<Future<Long>> parts = new ArrayList<>();
        for (int k = 0; k < 4; k++) {
            int from = k * 250_000 + 1;
            int to = (k + 1) * 250_000;
            parts.add(pool.submit(() -> sumRange(from, to)));   // 4조각으로 나눠 동시에
        }
        long total = 0;
        for (Future<Long> f : parts) total += f.get();          // 결과가 나올 때까지 기다려 합친다
        pool.shutdown();                                          // 꼭 종료!
        System.out.println(total);                                // 500000500000
    }
}
```

> 람다 안에서 쓰는 바깥 변수(`from`, `to`)는 **값이 바뀌지 않아야(effectively final)** 합니다. 그래서 반복문 안에서 새 변수에 담았습니다.

---

## 7. 동시성 코드의 주의점

- 공유 변수는 **동기화**(`synchronized`, Atomic, 동시성 컬렉션 `ConcurrentHashMap`)로 보호한다.
- 일반 `ArrayList`, `HashMap`은 여러 스레드가 동시에 쓰면 안전하지 않다.
- 스레드 풀은 다 쓰면 `shutdown()`한다.
- **교착 상태(Deadlock)**: 두 스레드가 서로가 가진 잠금을 기다리며 영원히 멈추는 상황. 잠금을 거는 순서를 항상 같게 하면 피할 수 있다.

```quiz
Q: 두 스레드가 count++를 10만 번씩 했는데 결과가 20만보다 작다. 원인은?
- 스레드가 너무 느려서
* count++가 읽기·더하기·쓰기 세 단계라 동시에 실행되면 갱신이 사라져서
- int의 범위를 넘어서
- join을 불러서
> 경쟁 상태입니다. synchronized나 AtomicInteger로 한 번에 하나씩 바꾸게 해야 합니다.

Q: 스레드를 시작하는 올바른 메서드는?
- run()
* start()
- join()
- execute()
> start()가 새 스레드를 만들어 run()을 실행합니다. run()을 직접 부르면 지금 스레드에서 그냥 실행됩니다.
```
