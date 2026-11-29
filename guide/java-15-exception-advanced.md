---
id: JAVA_15_EXCEPTION_ADVANCED
title: Java 15. 예외 처리 심화 정리
category: java
---
# Java 15. 예외 처리 심화 정리

8장에서 `try-catch-finally`의 기본을 배웠습니다. 이 장에서는 **예외의 종류, 내 예외 만들기, 자원 자동 정리, 예외 바꿔 던지기**를 다룹니다.

---

## 1. 체크 예외 vs 언체크 예외

| | 체크 예외 (Checked) | 언체크 예외 (Unchecked) |
|---|---|---|
| 상속 | `Exception` (RuntimeException 제외) | `RuntimeException` |
| 처리 강제 | **반드시** `try-catch` 또는 `throws` | 강제 아님 |
| 의미 | 프로그램 밖의 문제 (파일 없음, 네트워크) | 대부분 **코드 실수** |
| 예 | `IOException`, `SQLException` | `NullPointerException`, `ArrayIndexOutOfBoundsException`, `IllegalArgumentException` |

```java
import java.io.FileReader;
import java.io.IOException;

public class Main {
    // 체크 예외: 처리하지 않으면 컴파일이 안 된다 → throws로 미루거나 catch
    static void readFile(String path) throws IOException {
        try (FileReader r = new FileReader(path)) {
            System.out.println((char) r.read());
        }
    }

    public static void main(String[] args) {
        try {
            readFile("없는파일.txt");
        } catch (IOException e) {
            System.out.println("파일 문제: " + e.getClass().getSimpleName());
        }

        // 언체크 예외: 컴파일러는 강제하지 않지만 실행 중에 터질 수 있다
        int[] arr = new int[3];
        try {
            arr[5] = 1;
        } catch (ArrayIndexOutOfBoundsException e) {
            System.out.println("인덱스 문제: " + e.getMessage());
        }
    }
}
```

---

## 2. 여러 예외 잡기

`catch`를 여러 개 쓸 때는 **구체적인 예외를 먼저**, 넓은 예외를 나중에 씁니다. 처리 방법이 같으면 `|`로 묶습니다.

```java
public class Main {
    static int parseAndDivide(String a, String b) {
        try {
            return Integer.parseInt(a) / Integer.parseInt(b);
        } catch (NumberFormatException | ArithmeticException e) {   // 멀티 캐치
            System.out.println("입력이 잘못됐어요: " + e.getClass().getSimpleName());
            return 0;
        } catch (Exception e) {                                      // 넓은 것은 맨 마지막
            System.out.println("알 수 없는 문제");
            return -1;
        }
    }

    public static void main(String[] args) {
        System.out.println(parseAndDivide("10", "2"));
        System.out.println(parseAndDivide("열", "2"));
        System.out.println(parseAndDivide("10", "0"));
    }
}
```

---

## 3. try-with-resources — 자원 자동 정리

파일, DB 연결처럼 **다 쓰면 닫아야 하는 것**은 `try (...)` 괄호 안에서 만들면, 블록이 끝날 때 **자동으로 `close()`**됩니다. 예외가 나도 닫힙니다. (`AutoCloseable`을 구현한 객체만 가능)

```java
public class Main {
    static class Door implements AutoCloseable {
        private final String name;
        Door(String name) { this.name = name; System.out.println(name + " 열기"); }
        void use() { System.out.println(name + " 사용 중"); }
        @Override public void close() { System.out.println(name + " 닫기"); }
    }

    public static void main(String[] args) {
        try (Door a = new Door("앞문"); Door b = new Door("뒷문")) {
            a.use();
            b.use();
            throw new IllegalStateException("작업 실패");
        } catch (IllegalStateException e) {
            System.out.println("잡음: " + e.getMessage());
        }
        // 출력 순서: 앞문 열기, 뒷문 열기, 사용 중..., 뒷문 닫기, 앞문 닫기, 잡음
    }
}
```

> 닫는 순서는 **연 순서의 반대**입니다. finally에서 직접 `close()`를 부르던 옛날 코드보다 짧고 안전합니다.

---

## 4. 내 예외 만들기

프로그램의 규칙을 어겼을 때 **의미 있는 이름의 예외**를 던지면 읽기 쉽습니다. 코드 실수 성격이면 `RuntimeException`, 호출하는 쪽이 꼭 대비해야 하면 `Exception`을 상속합니다.

```java
public class Main {
    static class InsufficientBalanceException extends Exception {
        private final int shortage;
        InsufficientBalanceException(int shortage) {
            super("잔액이 " + shortage + "원 부족해요");
            this.shortage = shortage;
        }
        int getShortage() { return shortage; }
    }

    static class Account {
        private int balance;
        Account(int balance) { this.balance = balance; }

        void withdraw(int amount) throws InsufficientBalanceException {
            if (amount <= 0) {
                throw new IllegalArgumentException("금액은 0보다 커야 해요");   // 코드 실수
            }
            if (amount > balance) {
                throw new InsufficientBalanceException(amount - balance);      // 업무 규칙
            }
            balance -= amount;
        }
        int getBalance() { return balance; }
    }

    public static void main(String[] args) {
        Account acc = new Account(10000);
        try {
            acc.withdraw(3000);
            acc.withdraw(9000);
        } catch (InsufficientBalanceException e) {
            System.out.println(e.getMessage() + " (부족분 " + e.getShortage() + ")");
        }
        System.out.println("잔액: " + acc.getBalance());
    }
}
```

---

## 5. 예외 바꿔 던지기 (예외 체이닝)

낮은 수준의 예외를 **더 의미 있는 예외로 감싸서** 던질 때, 원인(cause)을 함께 넘기면 나중에 원래 문제를 추적할 수 있습니다.

```java
public class Main {
    static class ConfigException extends RuntimeException {
        ConfigException(String msg, Throwable cause) { super(msg, cause); }
    }

    static int loadPort(String value) {
        try {
            return Integer.parseInt(value);
        } catch (NumberFormatException e) {
            throw new ConfigException("설정의 포트 값이 잘못됐어요: " + value, e);   // 원인 연결
        }
    }

    public static void main(String[] args) {
        try {
            loadPort("80a");
        } catch (ConfigException e) {
            System.out.println(e.getMessage());
            System.out.println("원인: " + e.getCause().getClass().getSimpleName());
        }
    }
}
```

---

## 6. 좋은 예외 처리 습관

- **빈 catch 금지**: `catch (Exception e) {}`는 문제를 숨깁니다. 최소한 로그를 남기세요.
- **너무 넓게 잡지 않기**: `catch (Exception e)` 하나로 다 잡으면 무엇이 잘못됐는지 모릅니다.
- **예외를 흐름 제어에 쓰지 않기**: 미리 확인할 수 있으면 `if`로 확인합니다.
- **finally에서 return 하지 않기**: 원래 예외가 사라집니다.

```quiz
Q: try (FileReader r = new FileReader(path)) { ... } 에서 블록이 끝나면 일어나는 일은?
- 아무 일도 없다, 직접 close를 불러야 한다
* 예외가 나든 안 나든 r.close()가 자동으로 호출된다
- 예외가 날 때만 close가 호출된다
- 프로그램이 종료된다
> try-with-resources는 AutoCloseable 자원을 블록이 끝날 때 항상 자동으로 닫습니다.

Q: 다음 중 언체크 예외(RuntimeException 계열)는?
- IOException
- SQLException
* NullPointerException
- FileNotFoundException
> NullPointerException은 RuntimeException의 하위로 처리가 강제되지 않습니다. 나머지는 체크 예외입니다.
```
