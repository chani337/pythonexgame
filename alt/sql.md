## sql_q3
### 조건을 서브쿼리로 나눠 보기
먼저 개발팀만 고른 결과(인라인 뷰)에서 다시 점수를 거릅니다. AND 하나가 하는 일을 두 단계로 나눈 것입니다. (문제 조건은 AND 사용이에요 — 참고용)
```sql
SELECT name FROM (SELECT * FROM users WHERE dept = '개발팀') WHERE score >= 90;
```

## sql_q4
### IN으로 짧게
같은 열을 OR로 여러 번 비교할 때는 IN 목록이 짧고 읽기 좋습니다. (문제 조건은 OR 사용이에요 — 참고용)
```sql
SELECT name FROM users WHERE dept IN ('기획팀', '디자인팀');
```

## sql_q5
### SUBSTR로 첫 글자 비교
첫 글자를 잘라서 비교해도 같은 결과입니다. LIKE '김%'는 인덱스를 탈 수 있어 보통 더 빠릅니다. (문제 조건은 LIKE 사용이에요 — 참고용)
```sql
SELECT name FROM users WHERE SUBSTR(name, 1, 1) = '김';
```

## sql_q6
### 비교 연산자 두 개
BETWEEN A AND B는 >= A AND <= B와 같습니다(양 끝 포함). (문제 조건은 BETWEEN 사용이에요 — 참고용)
```sql
SELECT name, age FROM users WHERE age >= 20 AND age <= 25;
```

## sql_q7
### OR로 풀어 쓰기
IN 목록은 OR 비교를 묶은 것입니다. (문제 조건은 IN 사용이에요 — 참고용)
```sql
SELECT name, dept FROM users WHERE dept = '개발팀' OR dept = '기획팀';
```

## sql_q8
### 열 번호로 정렬
ORDER BY 2는 "SELECT의 두 번째 열(score)로 정렬"이라는 뜻입니다. 짧지만 열 순서를 바꾸면 정렬도 바뀌니 주의하세요.
```sql
SELECT name, score FROM users ORDER BY 2 DESC;
```

## sql_q9
### ROWNUM과 인라인 뷰 (옛 오라클 방식)
오라클 12c 이전에는 정렬한 결과를 서브쿼리로 감싼 뒤 ROWNUM으로 잘랐습니다. 정렬을 안쪽에서 해야 순서가 맞습니다. (문제 조건은 FETCH FIRST 사용이에요 — 참고용)
```sql
SELECT name, score FROM (SELECT name, score FROM users ORDER BY score DESC) WHERE ROWNUM <= 3;
```

## sql_q10
### GROUP BY로 중복 없애기
부서로 묶으면 부서마다 한 줄이 나와서 DISTINCT와 같은 결과가 됩니다. 개수 같은 집계를 함께 볼 때 이 방식을 씁니다. (문제 조건은 DISTINCT 사용이에요 — 참고용)
```sql
SELECT dept FROM users GROUP BY dept;
```

## sql_q11
### COUNT(열)
COUNT(*)는 모든 행을, COUNT(열)은 그 열이 NULL이 아닌 행만 셉니다. id처럼 비어 있지 않은 열이면 결과가 같습니다.
```sql
SELECT COUNT(id) AS cnt FROM users;
```

## sql_q12
### 합계 ÷ 개수
AVG는 SUM / COUNT와 같습니다. 정수끼리 나누면 소수점이 버려질 수 있어 1.0을 곱해 실수로 만듭니다. (문제 조건은 AVG() 사용이에요 — 참고용)
```sql
SELECT SUM(score) * 1.0 / COUNT(score) AS avg_score FROM users;
```

## sql_q14
### 인라인 뷰에서 먼저 집계
부서별 평균을 먼저 구한 결과를 감싸서 WHERE로 거릅니다. HAVING이 하는 일을 두 단계로 나눈 것입니다. (문제 조건은 HAVING 사용이에요 — 참고용)
```sql
SELECT dept, avg_score FROM (SELECT dept, AVG(score) AS avg_score FROM users GROUP BY dept) WHERE avg_score >= 85;
```

## sql_q15
### 정렬해서 맨 위 값
각 값을 정렬 후 첫 줄로 구해도 됩니다. MAX/MIN이 훨씬 짧고 빠르지만, "가장 큰 값을 가진 행 전체"가 필요할 때 이 방식을 씁니다. (문제 조건은 MAX()·MIN() 사용이에요 — 참고용)
```sql
SELECT (SELECT score FROM users ORDER BY score DESC FETCH FIRST 1 ROWS ONLY) AS max_score,
       (SELECT score FROM users ORDER BY score FETCH FIRST 1 ROWS ONLY) AS min_score
FROM dual;
```

## sql_q16
### 표준 JOIN ... ON
콤마 조인 대신 표준(ANSI) JOIN 문법입니다. 조인 조건(ON)과 필터 조건(WHERE)이 나뉘어 읽기 쉽습니다. (문제는 WHERE 조인 연습이에요 — 참고용)
```sql
SELECT u.name, o.product FROM users u JOIN orders o ON u.id = o.user_id;
```

## sql_q17
### LEFT JOIN
(+) 표시는 오라클 전용입니다. 표준 SQL에서는 LEFT JOIN으로 왼쪽(users) 행을 모두 남깁니다. (문제 조건은 (+) 사용이에요 — 참고용)
```sql
SELECT u.name, o.product FROM users u LEFT JOIN orders o ON u.id = o.user_id;
```

## sql_q18
### JOIN ... ON + WHERE
조인 조건은 ON에, 가격 조건은 WHERE에 둡니다. (문제는 WHERE절 조인과 AND 연습이에요 — 참고용)
```sql
SELECT u.name, o.product, o.price FROM users u JOIN orders o ON u.id = o.user_id WHERE o.price >= 100000;
```

## sql_q19
### 평균을 붙여 놓고 비교 (윈도 함수)
AVG(score) OVER ()는 모든 행 옆에 전체 평균을 붙여 줍니다. 그걸 감싸서 비교합니다.
```sql
SELECT name, score FROM (SELECT name, score, AVG(score) OVER () AS avg_all FROM users) WHERE score > avg_all;
```

## sql_q20
### EXISTS
"주문이 하나라도 있는가"를 행마다 확인합니다. 큰 테이블에서는 IN보다 빠를 때가 많습니다. (문제 조건은 IN 사용이에요 — 참고용)
```sql
SELECT name FROM users u WHERE EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id);
```
### JOIN + DISTINCT
조인하면 주문 수만큼 이름이 반복되므로 DISTINCT로 한 번씩만 남깁니다. (참고용)
```sql
SELECT DISTINCT u.name FROM users u JOIN orders o ON u.id = o.user_id;
```

## sql_q21
### IN 서브쿼리
주문한 사람의 id 목록에 들어 있는지 확인합니다. (문제 조건은 EXISTS 사용이에요 — 참고용)
```sql
SELECT name FROM users WHERE id IN (SELECT user_id FROM orders);
```

## sql_q22
### OR 한 번으로
같은 테이블에서 조건만 다르면 OR로 합쳐도 됩니다. UNION은 서로 다른 테이블이나 쿼리를 합칠 때 진가가 납니다. (문제 조건은 UNION 사용이에요 — 참고용)
```sql
SELECT name FROM users WHERE dept = '개발팀' OR score >= 95;
```

## sql_q24
### 상관 서브쿼리로 순위 계산
"나보다 점수가 높은 사람 수 + 1"이 RANK와 같은 순위입니다. 동점이면 같은 순위가 나오는 것도 같습니다. (문제 조건은 RANK() 사용이에요 — 참고용)
```sql
SELECT name, score, (SELECT COUNT(*) FROM users u2 WHERE u2.score > u1.score) + 1 AS rnk FROM users u1 ORDER BY score DESC;
```

## sql_q26
### 부서 평균을 조인
부서별 평균을 따로 구한 뒤 원래 표와 부서로 연결합니다. 윈도 함수가 없던 시절의 방식입니다. (문제 조건은 OVER·PARTITION BY 사용이에요 — 참고용)
```sql
SELECT u.name, u.dept, u.score, a.dept_avg
FROM users u
JOIN (SELECT dept, AVG(score) AS dept_avg FROM users GROUP BY dept) a ON u.dept = a.dept
ORDER BY u.dept, u.id;
```

## sql_q27
### NOT EXISTS
"주문이 하나도 없는 사용자"를 그대로 옮긴 쿼리입니다. 외부 조인 + IS NULL보다 뜻이 바로 읽힙니다. (문제 조건은 (+) 사용이에요 — 참고용)
```sql
SELECT name FROM users u WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id);
```
### LEFT JOIN + IS NULL
표준 문법으로 쓴 외부 조인입니다. (참고용)
```sql
SELECT u.name FROM users u LEFT JOIN orders o ON u.id = o.user_id WHERE o.order_id IS NULL;
```

## sql_q28
### LEFT JOIN + COALESCE
COALESCE는 표준 SQL의 NVL입니다. 인자를 여러 개 받아 처음으로 NULL이 아닌 값을 돌려줍니다. (문제 조건은 (+)와 NVL 사용이에요 — 참고용)
```sql
SELECT u.name, COALESCE(o.product, '주문없음') AS product FROM users u LEFT JOIN orders o ON u.id = o.user_id;
```

## sql_q29
### 낮은 등급부터 거꾸로
조건 순서를 바꿔 "80 미만이면 C"부터 확인해도 됩니다. CASE는 위에서부터 처음 맞는 것을 고르므로 순서가 중요합니다.
```sql
SELECT name, CASE WHEN score < 80 THEN 'C' WHEN score < 90 THEN 'B' ELSE 'A' END AS grade FROM users;
```

## sql_expert_recursive_cte
### 재귀 CTE
시작 행(1)에서 출발해 n < 10인 동안 n + 1을 이어 붙입니다.
```sql
WITH RECURSIVE seq(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM seq WHERE n < 10
)
SELECT n FROM seq ORDER BY n;
```
### 다른 표의 행 번호 빌리기
행이 10개 이상인 표가 있으면 ROW_NUMBER로 1~10을 만들 수도 있습니다. 표 크기에 기대는 방식이라 재귀 CTE가 더 안전합니다. (참고용)
```sql
SELECT n FROM (SELECT ROW_NUMBER() OVER (ORDER BY a.id, b.id) AS n FROM users a, users b) WHERE n <= 10;
```

## sql_expert_rank_window
### 상관 서브쿼리로 순위
나보다 점수가 높은 사람 수에 1을 더하면 RANK와 같은 순위가 됩니다. 행마다 서브쿼리를 돌려 큰 표에서는 느립니다. (참고용)
```sql
SELECT name, score, (SELECT COUNT(*) FROM users u2 WHERE u2.score > u1.score) + 1 AS rnk
FROM users u1
ORDER BY score DESC;
```

## sql_expert_correlated_subquery
### 부서 평균을 조인
부서별 평균을 한 번만 구해 조인하므로, 행마다 서브쿼리를 다시 돌리지 않습니다.
```sql
SELECT u.name, u.score
FROM users u
JOIN (SELECT dept, AVG(score) AS avg_score FROM users GROUP BY dept) a ON u.dept = a.dept
WHERE u.score > a.avg_score
ORDER BY u.name;
```
### 윈도 함수
AVG() OVER (PARTITION BY dept)로 부서 평균을 각 행 옆에 붙인 뒤 비교합니다.
```sql
SELECT name, score
FROM (SELECT name, score, AVG(score) OVER (PARTITION BY dept) AS dept_avg FROM users)
WHERE score > dept_avg
ORDER BY name;
```

## sql_expert_join_having
### 인라인 뷰로 먼저 합계
주문 합계를 사용자별로 먼저 구해 두고, 사용자 표와 조인한 뒤 WHERE로 거릅니다.
```sql
SELECT u.name, t.total_price
FROM users u
JOIN (SELECT user_id, SUM(price) AS total_price FROM orders GROUP BY user_id) t ON u.id = t.user_id
WHERE t.total_price >= 200000
ORDER BY t.total_price DESC;
```

## sql_expert_top_n_per_group
### RANK() OVER (PARTITION BY)
부서 안에서 점수 순위를 매기고 1등만 남깁니다. "부서별 상위 3명"처럼 N을 바꾸기 쉽습니다. 동점이면 둘 다 나옵니다.
```sql
SELECT dept, name, score
FROM (SELECT dept, name, score, RANK() OVER (PARTITION BY dept ORDER BY score DESC) AS rnk FROM users)
WHERE rnk = 1
ORDER BY dept;
```
### 부서별 최고점과 조인
부서별 최고 점수를 한 번 구해 두고, 부서와 점수가 모두 같은 행을 찾습니다.
```sql
SELECT u.dept, u.name, u.score
FROM users u
JOIN (SELECT dept, MAX(score) AS max_score FROM users GROUP BY dept) m
  ON u.dept = m.dept AND u.score = m.max_score
ORDER BY u.dept;
```

## sql_expert_lag_window
### LAG + 이름 붙인 창
같은 OVER 절을 여러 번 쓸 때는 WINDOW로 이름을 붙여 둘 수 있습니다(SQLite·PostgreSQL 지원, 오라클은 21c부터).
```sql
SELECT name, score, score - LAG(score) OVER w AS diff
FROM users
WINDOW w AS (ORDER BY score DESC)
ORDER BY score DESC;
```

## sqlc_b7
### 연도로 비교
입사일 앞 4글자(연도)가 2020 이상인지 봅니다. 'YYYY-MM-DD' 문자열은 그대로 비교해도 날짜 순서와 같아서 원래 풀이가 더 간단합니다.
```sql
SELECT name, hire_date FROM employees WHERE SUBSTR(hire_date, 1, 4) >= '2020' ORDER BY hire_date;
```

## sqlc_b11
### 열 번호로 정렬
SELECT의 두 번째 열(price)로 정렬합니다.
```sql
SELECT name, price FROM products WHERE price <= 50000 ORDER BY 2;
```

## sqlc_b12
### GROUP BY로 중복 없애기
카테고리로 묶으면 카테고리마다 한 줄씩 나옵니다. (문제 조건은 DISTINCT 사용이에요 — 참고용)
```sql
SELECT category FROM products GROUP BY category ORDER BY category;
```

## sqlc_b13
### FETCH FIRST (오라클·표준)
LIMIT은 MySQL·SQLite·PostgreSQL 문법이고, 오라클과 표준 SQL은 FETCH FIRST n ROWS ONLY를 씁니다.
```sql
SELECT name, salary FROM employees ORDER BY salary DESC FETCH FIRST 3 ROWS ONLY;
```

## sqlc_b14
### COUNT(열)
emp_id처럼 비어 있지 않은 열을 세도 전체 행 수와 같습니다. email처럼 NULL이 있는 열을 세면 숫자가 달라지니 주의하세요.
```sql
SELECT COUNT(emp_id) AS 직원수 FROM employees;
```

## sqlc_b17
### 비교 연산자 두 개
BETWEEN은 양 끝을 포함하는 >= AND <= 와 같습니다. (문제 조건은 BETWEEN 사용이에요 — 참고용)
```sql
SELECT name, salary FROM employees WHERE salary >= 3500 AND salary <= 4500 ORDER BY emp_id;
```

## sqlc_b18
### OR로 풀어 쓰기
IN은 OR 비교를 묶은 것입니다. (문제 조건은 IN 사용이에요 — 참고용)
```sql
SELECT name, position FROM employees WHERE position = '대리' OR position = '과장' ORDER BY emp_id;
```

## sqlc_i2
### 식을 그대로 정렬 기준으로
별칭 대신 계산식을 ORDER BY에 그대로 써도 됩니다. 별칭을 쓰는 쪽이 읽기 쉽습니다.
```sql
SELECT position, ROUND(AVG(salary), 1) AS 평균연봉 FROM employees GROUP BY position ORDER BY AVG(salary) DESC;
```

## sqlc_i4
### COUNT(dept_id)와 HAVING만으로
NULL 부서도 한 그룹이 되지만, COUNT(dept_id)는 NULL을 세지 않아 0명이 되므로 HAVING에서 걸러집니다. WHERE로 먼저 빼는 쪽이 의도가 분명합니다.
```sql
SELECT dept_id, COUNT(dept_id) AS 인원 FROM employees GROUP BY dept_id HAVING COUNT(dept_id) >= 2 ORDER BY dept_id;
```

## sqlc_i5
### 콤마 조인 + WHERE
FROM에 두 표를 나열하고 WHERE에 연결 조건을 쓰는 오라클 전통 방식입니다. 조인 조건을 빠뜨리면 모든 조합(카티션 곱)이 나오니 주의하세요.
```sql
SELECT e.name, d.dept_name FROM employees e, departments d WHERE e.dept_id = d.dept_id ORDER BY e.emp_id;
```

## sqlc_i6
### 스칼라 서브쿼리로 세기
부서마다 그 부서 직원 수를 서브쿼리로 셉니다. 직원이 없으면 COUNT가 0이라 LEFT JOIN 없이도 0명이 나옵니다.
```sql
SELECT d.dept_name, (SELECT COUNT(*) FROM employees e WHERE e.dept_id = d.dept_id) AS 인원
FROM departments d
ORDER BY d.dept_id;
```

## sqlc_i8
### CASE WHEN
COALESCE가 하는 일을 CASE로 풀어 쓴 것입니다. (문제 조건은 COALESCE 사용이에요 — 참고용)
```sql
SELECT name, CASE WHEN email IS NULL THEN '미등록' ELSE email END AS 이메일 FROM employees ORDER BY emp_id;
```
### NVL (오라클)
오라클에서는 NVL(값, 대체값)을 많이 씁니다. COALESCE는 표준이고 인자를 여러 개 받을 수 있습니다. (참고용)
```sql
SELECT name, NVL(email, '미등록') AS 이메일 FROM employees ORDER BY emp_id;
```

## sqlc_i9
### 충분부터 거꾸로
CASE는 위에서 처음 맞는 조건을 고르므로, 순서를 바꾸려면 조건도 함께 바꿔야 합니다.
```sql
SELECT name, CASE WHEN stock >= 10 THEN '충분' WHEN stock > 0 THEN '부족' ELSE '품절' END AS 상태 FROM products ORDER BY product_id;
```

## sqlc_i11
### 서울 부서를 먼저 골라 조인
서울 부서만 담은 인라인 뷰와 조인합니다. 조인할 행이 줄어드는 효과가 있습니다.
```sql
SELECT e.name, d.dept_name
FROM employees e
JOIN (SELECT dept_id, dept_name FROM departments WHERE location = '서울') d ON e.dept_id = d.dept_id
ORDER BY e.emp_id;
```

## sqlc_i12
### 윈도 함수로 평균 붙이기
AVG(salary) OVER ()로 각 행에 전체 평균을 붙인 뒤 감싸서 비교합니다.
```sql
SELECT name, salary
FROM (SELECT name, salary, AVG(salary) OVER () AS avg_all FROM employees)
WHERE salary > avg_all
ORDER BY salary DESC;
```

## sqlc_i13
### 식으로 묶기
별칭 대신 같은 식으로 GROUP BY 합니다. 오라클은 GROUP BY에 SELECT의 별칭을 쓸 수 없어서 이렇게 씁니다.
```sql
SELECT SUBSTR(hire_date, 1, 4) AS 입사연도, COUNT(*) AS 인원 FROM employees GROUP BY SUBSTR(hire_date, 1, 4) ORDER BY 1;
```

## sqlc_i14
### 먼저 집계한 뒤 이름 붙이기
직원 표에서 부서별 최고·최저를 먼저 구하고, 부서 이름은 나중에 조인으로 붙입니다.
```sql
SELECT d.dept_name, s.최고, s.최저
FROM (SELECT dept_id, MAX(salary) AS 최고, MIN(salary) AS 최저 FROM employees WHERE dept_id IS NOT NULL GROUP BY dept_id) s
JOIN departments d ON s.dept_id = d.dept_id
ORDER BY d.dept_id;
```

## sqlc_d1
### 열 이름을 적어서
실무에서는 표의 열 순서가 바뀌어도 안전하도록 열 이름을 적어서 넣습니다. 적지 않은 열(email)은 NULL이 됩니다.
```sql
INSERT INTO employees (emp_id, name, dept_id, position, salary, hire_date)
VALUES (9, '강하늘', 10, '사원', 3600, '2026-10-01');
```

## sqlc_d3
### INSERT 두 번
한 줄씩 두 번 넣어도 결과는 같습니다. 한 번에 넣는 쪽이 짧고, 데이터베이스와 주고받는 횟수도 줄어듭니다.
```sql
INSERT INTO departments (dept_id, dept_name, location) VALUES (50, '마케팅팀', '서울');
INSERT INTO departments (dept_id, dept_name, location) VALUES (60, '영업팀', '대전');
```

## sqlc_d6
### 서브쿼리로 대상 고르기
부서 이름만 알 때는 서브쿼리로 dept_id를 찾아 씁니다.
```sql
UPDATE employees SET salary = salary + 200 WHERE dept_id = (SELECT dept_id FROM departments WHERE dept_name = '개발팀');
```

## sqlc_d7
### 서브쿼리로 대상 고르기
카테고리가 '주변기기'인 상품 번호 목록을 서브쿼리로 고른 뒤 그 상품만 바꿉니다. 다른 표를 기준으로 대상을 고를 때 쓰는 모양입니다.
```sql
UPDATE products SET price = price * 1.1 WHERE product_id IN (SELECT product_id FROM products WHERE category = '주변기기');
```

## sqlc_t7
### 표 수준 FOREIGN KEY
열 정의 뒤에 FOREIGN KEY (...) REFERENCES ...를 따로 씁니다. 여러 열을 묶어 참조할 때는 이 모양만 됩니다.
```sql
CREATE TABLE order_logs (
  id INTEGER PRIMARY KEY,
  product_id INTEGER,
  qty INTEGER NOT NULL,
  FOREIGN KEY (product_id) REFERENCES products(product_id)
);
```

## sqlc_t5
### 콤마 조인으로 만든 뷰
뷰 안의 SELECT는 어떤 조인 문법이든 됩니다.
```sql
CREATE VIEW seoul_staff AS
SELECT e.name, d.dept_name
FROM employees e, departments d
WHERE e.dept_id = d.dept_id AND d.location = '서울';
```
