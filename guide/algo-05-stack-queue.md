---
id: ALGO_5_STACK_QUEUE
title: 알고리즘 5. 스택과 큐
category: algorithm
---
# 알고리즘 5. 스택과 큐

| | 스택 (Stack) | 큐 (Queue) |
|---|---|---|
| 꺼내는 순서 | **나중에 넣은 것 먼저** (LIFO) | **먼저 넣은 것 먼저** (FIFO) |
| 비유 | 접시 쌓기 | 줄 서기 |
| 파이썬 | `list`의 `append` / `pop()` | `collections.deque`의 `append` / `popleft()` |
| 자주 나오는 곳 | 괄호 짝, 되돌리기, "가장 가까운 큰 수" | 순서대로 처리, BFS(그래프) |

---

## 1. 스택: 리스트로 충분하다

```run
stack = []
stack.append(1)      # push
stack.append(2)
stack.append(3)
print(stack[-1])     # 맨 위 보기 (peek): 3
print(stack.pop())   # 꺼내기: 3
print(stack.pop())   # 2
print(stack)         # [1]
print(len(stack) == 0)   # 비었나?
```

---

## 2. 대표 문제: 올바른 괄호

여는 괄호는 쌓고, 닫는 괄호가 오면 **맨 위가 짝인지** 확인합니다. 끝났을 때 스택이 비어 있어야 올바릅니다.

```run
def solution(s):
    pair = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in "([{":
            stack.append(ch)
        else:
            if not stack or stack[-1] != pair[ch]:
                return False
            stack.pop()
    return not stack

print(solution("()[]{}"))   # True
print(solution("([)]"))     # False
print(solution("(("))       # False (다 안 닫힘)
print(solution("))"))       # False (빈 스택에서 꺼내려 함)
```

---

## 3. 대표 문제: 다음으로 큰 수 (단조 스택)

각 원소마다 **오른쪽에서 처음 나오는 더 큰 수**를 찾습니다. 이중 for문이면 `O(n²)`이지만, "아직 답을 못 찾은 위치"를 스택에 쌓아 두면 `O(n)`입니다.

```run
def next_greater(nums):
    answer = [-1] * len(nums)
    stack = []                         # 답을 기다리는 인덱스들
    for i, x in enumerate(nums):
        while stack and nums[stack[-1]] < x:
            answer[stack.pop()] = x    # x가 그 위치들의 답
        stack.append(i)
    return answer

print(next_greater([2, 1, 2, 4, 3]))   # [4, 2, 4, -1, -1]
print(next_greater([3, 5, 2, 7]))      # [5, 7, 7, -1]
```

> 스택 안의 값이 항상 내림차순으로 유지돼서 **단조 스택**이라고 부릅니다. 각 원소는 한 번 들어가고 한 번 나오므로 전체 `O(n)`입니다.

---

## 4. 큐: deque를 써야 하는 이유

리스트의 `pop(0)`은 뒤의 원소를 모두 한 칸씩 당기므로 `O(n)`입니다. 큐를 쓸 때는 `deque`의 `popleft()`(`O(1)`)를 씁니다.

```run
from collections import deque

q = deque()
q.append("민수")       # 줄 서기
q.append("서연")
q.append("지훈")
print(q.popleft())     # 먼저 온 민수부터
print(q.popleft())
print(q)               # deque(['지훈'])

q.appendleft("새치기")  # 앞에 넣기도 O(1)
print(list(q))
```

---

## 5. 대표 문제: 요세푸스 (원을 돌며 k번째 빼기)

n명이 원으로 앉아 k번째 사람을 차례로 뺍니다. deque의 `rotate`로 원을 돌릴 수 있습니다.

```run
from collections import deque

def josephus(n, k):
    q = deque(range(1, n + 1))
    order = []
    while q:
        q.rotate(-(k - 1))      # 앞의 k-1명을 뒤로 보낸다
        order.append(q.popleft())
    return order

print(josephus(7, 3))   # [3, 6, 2, 7, 5, 1, 4]
```

---

## 6. 대표 문제: 프린터 대기열

중요도가 더 높은 문서가 뒤에 있으면 맨 앞 문서를 뒤로 보냅니다. 내 문서(`location`)가 몇 번째로 인쇄되는지 구합니다.

```run
from collections import deque

def solution(priorities, location):
    q = deque((p, i) for i, p in enumerate(priorities))
    printed = 0
    while q:
        p, i = q.popleft()
        if any(p < other for other, _ in q):
            q.append((p, i))           # 더 중요한 게 있으면 뒤로
        else:
            printed += 1
            if i == location:
                return printed

print(solution([2, 1, 3, 2], 2))       # 1
print(solution([1, 1, 9, 1, 1, 1], 0)) # 5
```

```quiz
Q: 큐에서 맨 앞 원소를 O(1)로 꺼내려면?
- list.pop(0)
- list.pop()
* collections.deque의 popleft()
- list.remove(list[0])
> list.pop(0)은 뒤의 원소를 모두 당기느라 O(n)입니다. deque.popleft()는 O(1)입니다.

Q: "([)]"가 올바른 괄호가 아닌 이유를 스택으로 설명하면?
* ')'가 왔을 때 스택 맨 위가 '['라서 짝이 맞지 않는다
- 여는 괄호와 닫는 괄호의 개수가 다르다
- 스택이 끝까지 비지 않는다
- 첫 글자가 닫는 괄호다
> 개수는 같지만 ')'가 올 때 맨 위가 '['입니다. 괄호는 가장 최근에 연 것부터 닫아야 합니다.
```
