---
id: ML_4_ENSEMBLE
title: 머신러닝 4. 앙상블 · 그리드서치
category: ml
---
# 머신러닝 4. 앙상블 · 그리드서치

> 🎯 학습 목표 — ① 앙상블(Ensemble) 개념을 이해할 수 있다. ② 앙상블 모델을 활용하여 학습하는 방법을 이해하고 사용할 수 있다.

## 한눈에 보기

- 앙상블 = 여러 모델을 연결해 **더 강력한 모델**을 만드는 기법 (집단지성)
- **보팅**: 다른 종류 모델 투표 / **배깅**: 같은 종류 모델 병렬 / **부스팅**: 같은 종류 모델 순차적으로 오류 개선
- 대표 모델: 랜덤 포레스트(배깅), AdaBoost · GBM · XGBoost(부스팅)
- **GridSearchCV**: 하이퍼파라미터 조합을 모두 시도해 최고 조합을 찾아 줌

---

## 1. 앙상블의 종류

| 종류 | 모델 구성 | 방식 |
|---|---|---|
| **보팅 (Voting)** | 여러 개의 **다른 종류** 모델 | 예측 결과를 투표 혹은 평균으로 최종 선정 |
| **배깅 (Bagging)** | 여러 개의 **같은 종류** 모델 | 데이터 샘플링을 다르게(중첩 허용, Bootstrap) 해서 투표/평균 |
| **부스팅 (Boosting)** | 여러 개의 **같은 종류** 모델 | **순차적**으로 학습-예측하며 오류를 개선 |

### 앙상블 학습의 특징

- 단일 모델의 약점을 여러 모델을 결합해 보완
- 뛰어난 모델만 모으는 것보다 **서로 다른 유형**을 섞는 게 오히려 도움이 될 수 있음
- 랜덤 포레스트와 부스팅 알고리즘은 모두 **결정 트리**를 기반으로 함
- 결정 트리의 단점(과적합)은 수십~수천 개 결합으로 보완, 장점(직관적 분류 기준)은 강화

### 하드 보팅 vs 소프트 보팅

| 하드 보팅 | 소프트 보팅 |
|---|---|
| 각 모델의 예측 클래스로 **다수결** | 각 모델의 **클래스별 확률을 평균**해 가장 높은 클래스 선택 |

### 직접 해 보기 — 하드와 소프트가 다른 답을 내는 경우

```run
# 모델 3개가 낸 "합격일 확률"
probs = {"모델A": 0.55, "모델B": 0.52, "모델C": 0.05}

hard_votes = ["합격" if p >= 0.5 else "불합격" for p in probs.values()]
hard = max(set(hard_votes), key=hard_votes.count)
print("하드 보팅 표:", hard_votes, "→", hard)

avg = sum(probs.values()) / len(probs)
soft = "합격" if avg >= 0.5 else "불합격"
print(f"소프트 보팅 평균 확률: {avg:.2f} → {soft}")
print("모델C가 '확실히 불합격'이라고 본 정도까지 반영하는 게 소프트 보팅이에요.")
```

### 배깅 vs 부스팅

| 비교 | Bagging | Boosting |
|---|---|---|
| 특징 | **병렬** 앙상블 (각 모델이 서로 독립적) | **연속** 앙상블 (이전 모델의 오차를 고려) |
| 대표 알고리즘 | Random Forest | AdaBoost, Gradient Boosting, XGBoost |
| 데이터 선택 | 무작위 선택 | 무작위 선택 + **오류 데이터에 가중치** |

---

## 2. 랜덤 포레스트 (Random Forest) — 배깅

- 여러 결정 트리가 각자 데이터를 샘플링해 학습 → 모든 트리의 **소프트 보팅**으로 예측
- 서로 다른 방향으로 과대적합된 트리를 많이 만들고 평균 내어 **일반화**
- 다양한 트리를 만드는 방법: 트리마다 사용하는 **데이터**를 무작위 선택 + 노드 분할 기준이 되는 **특성**을 무작위 선택
- 분류와 회귀 모두 가능

```python
from sklearn.ensemble import RandomForestClassifier

rf_clf = RandomForestClassifier(n_estimators=100,  # 결정 트리의 개수
                                random_state=0)    # 랜덤 시드
```

### 직접 해 보기 — 부트스트랩 샘플링

배깅의 "중첩을 허용해서 뽑기"는 이런 모양이에요. 같은 샘플이 여러 번 뽑히고, 한 번도 안 뽑히는 샘플도 생겨서 트리마다 보는 데이터가 달라져요.

```run
import random

random.seed(1)
data = ["A", "B", "C", "D", "E", "F"]
for tree in range(1, 4):
    sample = [random.choice(data) for _ in data]
    left_out = sorted(set(data) - set(sample))
    print(f"트리{tree}: {sample}  안 뽑힘: {left_out}")
```

## 3. 부스팅 (Boosting)

1. 처음 모델이 예측 → 잘못 분류된 데이터에 **가중치** 부여
2. 부여된 가중치가 다음 모델에 영향
3. 잘못 분류된 데이터에 집중해 개선된 규칙을 만드는 단계를 반복

### AdaBoost (Adaptive Boosting)

- 트리 기반이지만 랜덤 포레스트처럼 트리들이 독립적이지 않음
- 동작 순서: ① 첫 트리로 대충 분류 → ② 틀린 데이터에 높은 가중치, 맞은 데이터에 낮은 가중치 → ③④ 가중치를 반영해 다시 분류 반복 → ⑤ 진행한 분류들을 **결합**

```python
from sklearn.ensemble import AdaBoostClassifier

ada_clf = AdaBoostClassifier(n_estimators=50,
                             learning_rate=1.0,  # 가중치 갱신 변동폭 (0~1, 기본값 1.0)
                             random_state=0)
```

### GBM (Gradient Boosting Machine)

- AdaBoost와 유사하지만 **강력한 사전 가지치기** 사용
- 랜덤 포레스트보다 예측 성능이 조금 더 좋은 경우가 많음
- 대신 **학습 시간이 오래 걸리고** 튜닝 노력이 더 필요

```python
from sklearn.ensemble import GradientBoostingClassifier

gb_clf = GradientBoostingClassifier(n_estimators=100,
                                    learning_rate=0.1,  # 기본값 0.1
                                    max_depth=3,        # 작게! 보통 5보다 깊지 않게
                                    random_state=0)
```

### XGBoost

- 트리 기반 앙상블 중 **가장 각광받는** 알고리즘 중 하나, 분류 성능이 뛰어남
- GBM 기반 + **Early Stopping** + **과대적합 방지 규제** → GBM의 느린 학습·과대적합 문제 해결
- 대규모 문제에 그래디언트 부스팅을 쓰려면 XGBoost

```python
# 설치: pip install xgboost  (또는 conda install -c conda-forge py-xgboost)
from xgboost import XGBClassifier

xgb_clf = XGBClassifier(n_estimators=100, learning_rate=0.1, max_depth=3, random_state=0)
```

> 📊 실습: 유방암 데이터로 RandomForest / AdaBoost / GBM / XGBoost를 학습하고, `feature_importances_`로 특성 중요도를 bar 차트로 그려 보기

---

## 4. GridSearchCV — 하이퍼파라미터 튜닝

- 사용자가 모델과 하이퍼파라미터 후보를 지정
- GridSearchCV가 **모든 조합**을 순차적으로 바꿔 가며 (교차 검증으로) 학습·평가
- 가장 성능이 좋은 하이퍼파라미터를 알려 줌

```python
from sklearn.model_selection import GridSearchCV, KFold
from sklearn.tree import DecisionTreeClassifier

params = {
    'max_depth': [3, 5, 7],
    'max_leaf_nodes': [4, 6, 8],
    'min_samples_split': [2000, 3000, 4000],
    'min_samples_leaf': [400, 500, 600],
}

model = DecisionTreeClassifier(random_state=0)
grid = GridSearchCV(model, param_grid=params,
                    cv=KFold(n_splits=10, shuffle=True),
                    scoring='accuracy', n_jobs=-1)
grid.fit(X_train, y_train)

print(grid.best_params_)              # 최고 성능일 때의 파라미터 조합
model_best = grid.best_estimator_     # 그 조합으로 학습된 모델
print(model_best.feature_importances_)  # 영향력 높은 특성 확인
```

> ✏️ GridSearchCV의 인자 이름은 **`param_grid`**예요. (교안의 오타 GirdSerchCV, XGBClassifer 등은 실제 이름으로 고쳐 두었어요.)

### 직접 해 보기 — 그리드서치는 몇 번 학습할까?

```run
from itertools import product

params = {
    "max_depth": [3, 5, 7],
    "max_leaf_nodes": [4, 6, 8],
    "min_samples_split": [2000, 3000, 4000],
    "min_samples_leaf": [400, 500, 600],
}
combos = list(product(*params.values()))
cv = 10
print("조합 수:", len(combos))
print("처음 두 조합:", combos[:2])
print("학습 횟수 = 조합 수 × cv =", len(combos) * cv)
```

---

## ⚠️ 헷갈리기 쉬운 포인트

- 보팅은 **다른 종류**, 배깅·부스팅은 **같은 종류** 모델을 써요.
- 배깅은 **병렬(독립)**, 부스팅은 **순차(이전 오류 반영)**
- learning_rate 기본값: AdaBoost **1.0**, GBM·XGBoost **0.1**
- 그리드서치는 조합 수만큼 (× cv 횟수) 학습하므로 후보가 많을수록 오래 걸려요.

```quiz
Q: 하드 보팅과 소프트 보팅의 차이로 옳은 것은?
* 하드는 예측 클래스의 다수결, 소프트는 클래스별 확률의 평균
- 하드는 확률의 평균, 소프트는 다수결
- 하드는 같은 모델, 소프트는 다른 모델을 쓴다
> 하드 보팅은 각 모델이 고른 클래스로 다수결, 소프트 보팅은 클래스별 확률을 평균해 가장 높은 클래스를 골라요.
Q: XGBoost가 GBM보다 나은 점으로 짝지어진 것은?
- 병렬 학습과 소프트 보팅
* Early Stopping과 과대적합 방지 규제
- 스케일 조정 불필요와 시각화
> XGBoost는 GBM에 Early Stopping과 규제를 더해 학습이 빠르고 과대적합에 강해요.
Q: params 후보가 3×3×3×3이고 cv=10이면 몇 번 학습하나요?
- 81번
- 120번
* 810번
> 81개 조합 × 10 Fold = 810번 학습해요.
Q: 부스팅의 특징은?
- 각 모델이 서로 독립적으로 병렬 학습
* 이전 모델이 틀린 데이터에 가중치를 두고 순차 학습
- 서로 다른 종류의 모델이 투표
> 부스팅은 연속 앙상블이라 앞 모델의 오류를 다음 모델이 보완해요.
```
