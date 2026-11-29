## algo_array_two_sum
### 딕셔너리로 한 바퀴 (O(n))
모범 풀이는 모든 쌍을 비교해서 O(n²)입니다. 지금 수와 짝이 될 수(target - x)를 전에 봤는지 딕셔너리로 확인하면 한 바퀴에 끝나서, 입력이 수만 개여도 빠릅니다.
```python
def solution(nums, target):
    seen = {}                      # 값 -> 위치
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
```

## algo_array_max
### 정렬해서 마지막 값
정렬하면 가장 큰 값이 맨 뒤에 옵니다. 다만 정렬은 O(n log n)이라 한 바퀴 도는 모범 풀이(O(n))보다 느립니다. 짧게 쓰고 싶을 때만 쓰세요. (실무라면 max(nums) 한 줄입니다 — 이 문제에서는 금지)
```python
def solution(nums):
    return sorted(nums)[-1]
```
### reduce로 접기
functools.reduce는 "앞에서부터 둘씩 비교해 하나로 줄이기"를 함수로 표현합니다. 반복문의 다른 모양입니다.
```python
from functools import reduce

def solution(nums):
    return reduce(lambda a, b: a if a > b else b, nums)
```

## algo_array_second_max
### 정렬 없이 한 바퀴 (O(n))
가장 큰 값과 두 번째 값을 변수 두 개로 들고 다니면 정렬(O(n log n)) 없이 한 바퀴에 구할 수 있습니다. 같은 값이 다시 나오면 건너뛰는 것이 포인트입니다.
```python
def solution(nums):
    first = second = float('-inf')
    for n in nums:
        if n > first:
            first, second = n, first
        elif first > n > second:
            second = n
    return second
```

## algo_string_reverse
### 리스트에 모아 거꾸로 합치기
문자열에 한 글자씩 앞에 붙이면 매번 새 문자열을 만들어 느려질 수 있습니다. 리스트에 모은 뒤 뒤에서부터 꺼내 join 하면 큰 입력에서도 빠릅니다.
```python
def solution(s):
    chars = list(s)
    result = []
    while chars:
        result.append(chars.pop())     # 뒤에서부터 꺼낸다
    return ''.join(result)
```
### reversed() 내장 함수
슬라이싱 대신 reversed()로 뒤집힌 순서를 받아 이어 붙입니다.
```python
def solution(s):
    return ''.join(reversed(s))
```

## algo_string_palindrome
### 양 끝에서 투 포인터
뒤집은 문자열을 새로 만들지 않고, 양 끝에서 안쪽으로 오며 비교합니다. 다른 글자가 나오면 바로 멈추므로 긴 문자열에서 유리합니다.
```python
def solution(s):
    left, right = 0, len(s) - 1
    while left < right:
        if s[left] != s[right]:
            return False
        left += 1
        right -= 1
    return True
```

## algo_string_anagram
### 글자 수 세기 (Counter)
정렬은 O(n log n)이고, 글자마다 개수를 세어 비교하면 O(n)입니다.
```python
from collections import Counter

def solution(a, b):
    return Counter(a) == Counter(b)
```

## algo_array_remove_dup
### 직접 걸러서 정렬
set이 하는 일을 직접 해 봅니다. 이미 본 값은 건너뛰고 새 값만 모은 뒤 정렬합니다.
```python
def solution(nums):
    seen = set()
    unique = []
    for n in nums:
        if n not in seen:
            seen.add(n)
            unique.append(n)
    unique.sort()
    return unique
```
### 딕셔너리 키로 중복 제거
dict.fromkeys는 순서를 지키며 중복을 없앱니다(파이썬 3.7+).
```python
def solution(nums):
    return sorted(dict.fromkeys(nums))
```

## algo_array_rotate
### deque.rotate
collections.deque에는 회전 기능이 이미 있습니다. 양수면 오른쪽으로 돌립니다.
```python
from collections import deque

def solution(nums, k):
    d = deque(nums)
    d.rotate(k)
    return list(d)
```
### 인덱스 계산으로 새 리스트
오른쪽으로 k칸 돌리면 새 리스트의 i번째는 원래 (i - k)번째 값입니다. 음수 인덱스는 % 로 감쌉니다.
```python
def solution(nums, k):
    n = len(nums)
    return [nums[(i - k) % n] for i in range(n)] if n else []
```

## algo_string_count_vowels
### sum과 제너레이터 한 줄
조건에 맞으면 True(=1)를 더하는 방식입니다.
```python
def solution(s):
    return sum(ch in 'aeiou' for ch in s.lower())
```
### 모음마다 count
모음이 5개뿐이라, 모음별로 str.count를 더해도 됩니다.
```python
def solution(s):
    low = s.lower()
    return sum(low.count(v) for v in 'aeiou')
```

## algo_array_flatten_sum
### sum 안에 sum
행마다 합을 구하고, 그 합들을 다시 더합니다.
```python
def solution(matrix):
    return sum(sum(row) for row in matrix)
```
### 펼친 뒤 더하기
컴프리헨션으로 2차원을 1차원으로 펼친 다음 한 번에 더합니다.
```python
def solution(matrix):
    return sum(n for row in matrix for n in row)
```

## algo_string_most_frequent
### Counter와 정렬 기준
(개수 내림차순, 글자 오름차순)으로 고르면 동점 처리까지 한 줄입니다.
```python
from collections import Counter

def solution(s):
    counts = Counter(s.replace(' ', ''))
    return min(counts, key=lambda ch: (-counts[ch], ch))
```

## algo_sort_bubble
### 교환이 없으면 일찍 멈추기
한 바퀴 동안 한 번도 바꾸지 않았다면 이미 정렬된 것입니다. 거의 정렬된 입력에서 훨씬 빨리 끝납니다.
```python
def solution(nums):
    nums = nums[:]
    n = len(nums)
    for i in range(n):
        swapped = False
        for j in range(n - i - 1):
            if nums[j] > nums[j + 1]:
                nums[j], nums[j + 1] = nums[j + 1], nums[j]
                swapped = True
        if not swapped:
            break
    return nums
```
### 선택 정렬
버블 정렬과 같은 O(n²)이지만, 매번 남은 것 중 가장 작은 값을 찾아 앞으로 보내는 방식입니다. 교환 횟수가 적습니다.
```python
def solution(nums):
    nums = nums[:]
    for i in range(len(nums)):
        m = i
        for j in range(i + 1, len(nums)):
            if nums[j] < nums[m]:
                m = j
        nums[i], nums[m] = nums[m], nums[i]
    return nums
```

## algo_sort_by_length
### 직접 묶어서 정렬
(길이, 원래 위치)로 정렬하면 "길이가 같으면 원래 순서"를 직접 보장할 수 있습니다. 파이썬 sorted는 원래 이 성질(안정 정렬)을 가지고 있어 모범 풀이처럼 key=len만으로 충분합니다.
```python
def solution(words):
    indexed = sorted(enumerate(words), key=lambda p: (len(p[1]), p[0]))
    return [w for _, w in indexed]
```

## algo_sort_merge_two
### heapq.merge
정렬된 여러 리스트를 합치는 표준 도구입니다. 내부에서 모범 풀이와 같은 비교를 합니다.
```python
import heapq

def solution(a, b):
    return list(heapq.merge(a, b))
```
### 앞에서 하나씩 꺼내기 (deque)
두 리스트를 큐로 보고, 맨 앞끼리 비교해 작은 쪽을 꺼냅니다.
```python
from collections import deque

def solution(a, b):
    qa, qb = deque(a), deque(b)
    result = []
    while qa and qb:
        result.append(qa.popleft() if qa[0] <= qb[0] else qb.popleft())
    return result + list(qa) + list(qb)
```

## algo_sort_kth_largest
### 힙으로 k개만 (heapq.nlargest)
전체를 정렬하지 않고 큰 값 k개만 뽑습니다. n이 크고 k가 작을 때 빠릅니다(O(n log k)).
```python
import heapq

def solution(nums, k):
    return heapq.nlargest(k, nums)[-1]
```
### 크기 k인 최소 힙 유지
힙에 k개만 남기면 힙의 맨 위(가장 작은 값)가 곧 k번째로 큰 값입니다.
```python
import heapq

def solution(nums, k):
    heap = []
    for n in nums:
        heapq.heappush(heap, n)
        if len(heap) > k:
            heapq.heappop(heap)
    return heap[0]
```

## algo_sort_custom_dict
### 두 번 정렬 (안정 정렬 활용)
덜 중요한 기준(이름)으로 먼저 정렬하고, 중요한 기준(점수 내림차순)으로 다시 정렬합니다. 파이썬 정렬은 같은 값의 순서를 지키므로 동점은 이름순으로 남습니다. 문자열을 내림차순으로 해야 할 때 특히 유용합니다.
```python
def solution(students):
    by_name = sorted(students, key=lambda s: s[0])
    by_score = sorted(by_name, key=lambda s: s[1], reverse=True)
    return [name for name, _ in by_score]
```

## algo_binary_search
### 재귀로 이분탐색
범위를 반씩 줄이는 과정을 재귀로 표현합니다. 반복문 버전과 하는 일은 같습니다.
```python
def solution(nums, target, low=0, high=None):
    if high is None:
        high = len(nums) - 1
    if low > high:
        return -1
    mid = (low + high) // 2
    if nums[mid] == target:
        return mid
    if nums[mid] < target:
        return solution(nums, target, mid + 1, high)
    return solution(nums, target, low, mid - 1)
```
### bisect 모듈
bisect_left가 "target 이상이 처음 나오는 위치"를 이분탐색으로 찾아 줍니다. 그 자리에 target이 있는지만 확인하면 됩니다.
```python
from bisect import bisect_left

def solution(nums, target):
    i = bisect_left(nums, target)
    return i if i < len(nums) and nums[i] == target else -1
```

## algo_binary_search_insert
### bisect_left 한 줄
이 문제가 바로 bisect_left의 정의입니다. 직접 구현을 익힌 뒤에는 표준 도구를 쓰면 됩니다.
```python
from bisect import bisect_left

def solution(nums, target):
    return bisect_left(nums, target)
```

## algo_binary_search_sqrt
### 뉴턴 방법
x ← (x + n/x) / 2 를 반복하면 제곱근에 빠르게 다가갑니다. 정수 나눗셈으로 하면 내림한 제곱근에서 멈춥니다. 이분탐색보다 반복 횟수가 훨씬 적습니다.
```python
def solution(n):
    if n < 2:
        return n
    x = n
    while x * x > n:
        x = (x + n // x) // 2
    return x
```
### math.isqrt (참고)
파이썬 3.8+의 math.isqrt가 바로 이 값을 줍니다. 문제 조건(math.sqrt 금지)의 취지와는 다르니 참고만 하세요.
```python
import math

def solution(n):
    return math.isqrt(n)
```

## algo_binary_search_first_occurrence
### bisect_left로 첫 위치
bisect_left는 같은 값이 여러 개면 가장 왼쪽 위치를 돌려줍니다.
```python
from bisect import bisect_left

def solution(nums, target):
    i = bisect_left(nums, target)
    return i if i < len(nums) and nums[i] == target else -1
```
### lo < hi 형태의 이분탐색
"target 이상인 첫 위치"를 찾는 범위를 [lo, hi)로 잡으면 결과 변수를 따로 두지 않아도 됩니다.
```python
def solution(nums, target):
    lo, hi = 0, len(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo if lo < len(nums) and nums[lo] == target else -1
```

## algo_binary_search_peak
### 재귀로 같은 이분탐색
오르막이면 오른쪽 절반에, 내리막이면 왼쪽 절반(mid 포함)에 봉우리가 있다는 같은 원리를 재귀로 씁니다. (봉우리가 여러 개일 때 테스트는 이분탐색이 찾는 그 봉우리를 기대하므로, 처음부터 훑는 방식은 다른 봉우리를 찾아 틀릴 수 있어요.)
```python
def solution(nums, low=0, high=None):
    if high is None:
        high = len(nums) - 1
    if low == high:
        return low
    mid = (low + high) // 2
    if nums[mid] < nums[mid + 1]:
        return solution(nums, mid + 1, high)
    return solution(nums, low, mid)
```

## algo_greedy_coin_change
### divmod로 몫과 나머지 한 번에
divmod(a, b)는 (몫, 나머지)를 같이 돌려줍니다.
```python
def solution(coins, amount):
    count = 0
    for c in coins:
        q, amount = divmod(amount, c)
        count += q
    return count
```

## algo_greedy_activity_selection
### 끝나는 시각으로 정렬 + 개수만 세기 (sorted 안에서)
모범 풀이와 같은 그리디를, 끝 시각과 시작 시각을 함께 기준으로 정렬해 같은 시각에 끝나는 회의도 일정하게 처리합니다.
```python
def solution(meetings):
    count, last_end = 0, float('-inf')
    for start, end in sorted(meetings, key=lambda m: (m[1], m[0])):
        if start >= last_end:
            count, last_end = count + 1, end
    return count
```

## algo_greedy_max_profit
### 모든 쌍 비교 (완전탐색, O(n²))
산 날 i와 판 날 j(i < j)를 모두 따져 보는 가장 직관적인 방법입니다. 답은 같지만 날짜가 많아지면 느립니다. 모범 풀이가 왜 "지금까지의 최저가"만 기억하면 되는지 비교해 보세요.
```python
def solution(prices):
    best = 0
    for i in range(len(prices)):
        for j in range(i + 1, len(prices)):
            best = max(best, prices[j] - prices[i])
    return best
```
### 하루하루 이익을 이어 붙이기 (카데인)
"어제 대비 오늘의 변화"를 더해 가다가 음수가 되면 0에서 다시 시작합니다. 최대 부분합 문제와 같은 모양입니다.
```python
def solution(prices):
    best = cur = 0
    for i in range(1, len(prices)):
        cur = max(0, cur + prices[i] - prices[i - 1])
        best = max(best, cur)
    return best
```

## algo_greedy_jump_game
### 뒤에서부터 목표 당기기
마지막 칸을 목표로 두고, 뒤에서부터 그 목표에 닿을 수 있는 칸을 찾으면 목표를 그 칸으로 옮깁니다. 끝에 목표가 0번 칸이면 도착할 수 있습니다.
```python
def solution(nums):
    goal = len(nums) - 1
    for i in range(len(nums) - 1, -1, -1):
        if i + nums[i] >= goal:
            goal = i
    return goal == 0
```
### DP로 칸마다 도달 여부
각 칸에 갈 수 있는지 표에 적어 가는 방법입니다. O(n²)까지 느려질 수 있지만 그리디가 왜 맞는지 확인하는 데 좋습니다.
```python
def solution(nums):
    can = [False] * len(nums)
    can[0] = True
    for i, n in enumerate(nums):
        if not can[i]:
            continue
        for j in range(i + 1, min(i + n, len(nums) - 1) + 1):
            can[j] = True
    return can[-1]
```

## algo_greedy_min_coins_change
### 리스트 컴프리헨션으로 펼치기
동전마다 몇 개를 쓸지 먼저 구한 뒤, 개수만큼 펼쳐서 이어 붙입니다.
```python
def solution(coins, amount):
    counts = []
    for c in coins:
        counts.append(amount // c)
        amount %= c
    return [c for c, k in zip(coins, counts) for _ in range(k)]
```

## algo_two_pointer_sum_sorted
### 각 수마다 짝을 이분탐색
수마다 짝(target - x)을 bisect로 찾으면 O(n log n)입니다. 투 포인터(O(n))보다 느리지만 "정렬되어 있으면 찾기가 빠르다"는 다른 시각입니다. (문제 조건은 투 포인터입니다)
```python
from bisect import bisect_left

def solution(nums, target):
    for i, x in enumerate(nums):
        j = bisect_left(nums, target - x, i + 1)
        if j < len(nums) and nums[j] == target - x:
            return [i, j]
    return []
```

## algo_two_pointer_remove_dup_sorted
### 읽는 손가락과 쓰는 손가락
진짜 투 포인터 방식입니다. 읽는 포인터는 끝까지 가고, 쓰는 포인터는 새 값을 만날 때만 한 칸 나아가며 앞쪽을 덮어씁니다. 새 리스트 없이 제자리에서 처리하는 방법입니다.
```python
def solution(nums):
    if not nums:
        return []
    nums = nums[:]
    write = 1
    for read in range(1, len(nums)):
        if nums[read] != nums[write - 1]:
            nums[write] = nums[read]
            write += 1
    return nums[:write]
```
### itertools.groupby
연속으로 같은 값끼리 묶어 주므로, 묶음의 대표값만 꺼내면 됩니다.
```python
from itertools import groupby

def solution(nums):
    return [key for key, _ in groupby(nums)]
```

## algo_sliding_window_max_sum
### 누적합으로 구간 합
누적합 prefix를 만들어 두면 i부터 k개의 합은 prefix[i+k] - prefix[i]입니다.
```python
def solution(nums, k):
    prefix = [0]
    for n in nums:
        prefix.append(prefix[-1] + n)
    return max(prefix[i + k] - prefix[i] for i in range(len(nums) - k + 1))
```
### 매번 다시 더하기 (O(nk))
가장 단순한 방법입니다. 창문을 옮길 때마다 k개를 다시 더하므로 k가 크면 느립니다. 슬라이딩 윈도우가 무엇을 아끼는지 보입니다.
```python
def solution(nums, k):
    return max(sum(nums[i:i + k]) for i in range(len(nums) - k + 1))
```

## algo_sliding_window_longest_unique
### set으로 창문 유지
창문 안의 글자를 set으로 들고, 중복이 생기면 왼쪽을 한 칸씩 줄입니다. 모범 풀이는 마지막 위치를 기억해 한 번에 건너뜁니다.
```python
def solution(s):
    window = set()
    left = best = 0
    for right, ch in enumerate(s):
        while ch in window:
            window.remove(s[left])
            left += 1
        window.add(ch)
        best = max(best, right - left + 1)
    return best
```

## algo_two_pointer_container
### 모든 쌍 비교 (O(n²))
가능한 모든 벽 쌍을 확인합니다. 정답은 같지만 벽이 많으면 느립니다. 투 포인터가 "낮은 쪽을 옮겨도 놓치지 않는" 이유와 비교해 보세요.
```python
def solution(height):
    best = 0
    for i in range(len(height)):
        for j in range(i + 1, len(height)):
            best = max(best, min(height[i], height[j]) * (j - i))
    return best
```

## algo_sliding_window_min_len
### 누적합 + 이분탐색 (O(n log n))
양수만 있으므로 누적합이 증가합니다. 각 시작점마다 "합이 target 이상이 되는 첫 끝점"을 bisect로 찾습니다.
```python
from bisect import bisect_left

def solution(nums, target):
    prefix = [0]
    for n in nums:
        prefix.append(prefix[-1] + n)
    best = float('inf')
    for i in range(len(nums)):
        j = bisect_left(prefix, prefix[i] + target)
        if j <= len(nums):
            best = min(best, j - i)
    return 0 if best == float('inf') else best
```
