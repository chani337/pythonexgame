---
id: ML_6_CLASSIFICATION
title: 머신러닝 6. 선형 분류 · 분류 평가 지표
category: ml
---
# 머신러닝 6. 선형 분류 · 분류 평가 지표

> 🎯 학습 목표 — ① 선형분류 모델을 이해하고 사용할 수 있다. ② 다양한 모델 평가 방법을 이해할 수 있다.

## 한눈에 보기

- 선형 분류 = 선형함수 값(ŷ)이 **0보다 크면 양성, 작으면 음성**
- **로지스틱 회귀**: 이름은 회귀지만 **분류** 모델. 시그모이드로 0~1 확률을 만듦
- **SVM**: 두 클래스 사이 **마진을 최대화**하는 경계를 찾음
- 분류 평가는 **혼동 행렬**에서 출발: 정확도 · 재현율 · 정밀도 · F1 · ROC/AUC

---

## 1. 선형 분류 (Linear Classification)

선형회귀 직선으로 **두 집단을 나눌 수 있다**는 점에서 착안

```txt
ŷ = w₁x₁ + w₂x₂ + … + b
ŷ > 0 → 양성 클래스(positive)
ŷ < 0 → 음성 클래스(negative)
```

대표 모델: **Logistic Regression**, **SVM**

## 2. 로지스틱 회귀 (Logistic Regression)

- 선형 모델 기반으로 **이진 분류**(0과 1)를 수행
- 선형 모델을 분류에 쓰는 이유: 학습·예측이 빠름, 매우 큰 데이터셋에서도 잘 동작, 특성이 많을수록 잘 동작

### 시그모이드 함수

선형함수의 결과값을 **0~1 사이의 확률**(ŷ이 양성일 확률)로 변환

```txt
σ(z) = 1 / (1 + e^(-z))
```

> 📝 예: 공부 시간(x) → 합격(1) / 불합격(0). 직선 대신 S자 곡선으로 확률을 예측해요.

### 교차 엔트로피 오차 (Cross Entropy Error)

선형 분류의 **비용함수** (cf. 선형 회귀의 비용함수는 MSE)

```txt
CE = -[ y·log(ŷ) + (1-y)·log(1-ŷ) ]
정답이 1이면 -log(ŷ), 정답이 0이면 -log(1-ŷ) 만 남아요.
```

### 직접 해 보기 — 시그모이드와 교차 엔트로피

```run
import math

def sigmoid(z):
    return 1 / (1 + math.exp(-z))

for z in (-4, -1, 0, 1, 4):
    print(f"z={z:2} → 확률 {sigmoid(z):.3f}")

def cross_entropy(y, p):
    return -(y * math.log(p) + (1 - y) * math.log(1 - p))

print()
print("정답 1, 예측 0.9 →", round(cross_entropy(1, 0.9), 3), "(잘 맞힘: 작은 벌점)")
print("정답 1, 예측 0.1 →", round(cross_entropy(1, 0.1), 3), "(자신 있게 틀림: 큰 벌점)")
```

```python
from sklearn.linear_model import LogisticRegression

log_reg = LogisticRegression()
log_reg.fit(X_train, y_train)
prob = log_reg.predict_proba(X_test)  # 클래스별 확률
pred = log_reg.predict(X_test)
```

## 3. SVM (Support Vector Machine)

- 두 클래스를 구분하는 **초평면(결정 경계)**을 학습하는 선형 분류기
- 결정 경계와 가장 가까운 샘플 = **서포트 벡터**
- 초평면과 서포트 벡터 사이 거리(**마진**)를 최대화 → 일반화 성능 향상

| 장점 | 단점 |
|---|---|
| 고차원 데이터에 강함 | 연산량이 많아 샘플이 많으면 **학습이 매우 느림** |
| 마진 최적화로 복잡한 경계를 만들지 않음 → 과대적합 위험 낮음 | **하이퍼파라미터 선택에 민감** |
| **커널 함수**로 비선형 분류도 처리 가능 | |

```python
from sklearn.svm import SVC

svc = SVC(kernel='linear')   # 비선형이면 kernel='rbf'
svc.fit(X_train, y_train)
```

---

## 4. 분류 모델 평가 지표

### 혼동 행렬 (Confusion Matrix)

| | 예측 Negative | 예측 Positive |
|---|---|---|
| **실제 Negative** | **TN** 실제 False를 False로 (정답) | **FP** 실제 False를 True로 (오답) |
| **실제 Positive** | **FN** 실제 True를 False로 (오답) | **TP** 실제 True를 True로 (정답) |

> 💡 읽는 법: 앞 글자(T/F)는 **맞혔는지**, 뒤 글자(P/N)는 **뭐라고 예측했는지**

### 지표 정리

| 지표 | 공식 | 의미 |
|---|---|---|
| 정확도 (Accuracy) | (TP+TN) / 전체 | 전체 중 맞게 예측한 비율 |
| 재현율 (Recall) | TP / (TP+FN) | **실제 양성** 중 예측 양성 비율 (Sensitivity, Hit rate) |
| 정밀도 (Precision) | TP / (TP+FP) | **예측 양성** 중 실제 양성 비율 |
| F1-Score | 2·P·R / (P+R) | 정밀도와 재현율의 **조화평균**, 0~1, 1에 가까울수록 좋음 |

> ⚠️ 정확도의 함정 — 100명 중 암 환자 5명인데 모두 「암 아님」으로 예측해도 정확도는 **95%**. 하지만 재현율은 **0**이에요. 불균형 데이터에서는 정확도만 보면 안 돼요.

### 직접 해 보기 — 혼동 행렬과 지표 계산

```run
def report(actual, pred):
    tp = sum(a == 1 and p == 1 for a, p in zip(actual, pred))
    tn = sum(a == 0 and p == 0 for a, p in zip(actual, pred))
    fp = sum(a == 0 and p == 1 for a, p in zip(actual, pred))
    fn = sum(a == 1 and p == 0 for a, p in zip(actual, pred))
    acc = (tp + tn) / len(actual)
    recall = tp / (tp + fn) if tp + fn else 0
    precision = tp / (tp + fp) if tp + fp else 0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0
    print(f"TP={tp} TN={tn} FP={fp} FN={fn}")
    print(f"정확도 {acc:.2f} · 재현율 {recall:.2f} · 정밀도 {precision:.2f} · F1 {f1:.2f}")

# 정확도의 함정: 100명 중 암 환자 5명, 전부 "암 아님"으로 예측
actual = [1] * 5 + [0] * 95
print("모두 음성으로 찍은 모델")
report(actual, [0] * 100)

print()
print("환자 5명 중 4명을 찾고, 건강한 사람 3명을 잘못 잡은 모델")
pred = [1, 1, 1, 1, 0] + [1, 1, 1] + [0] * 92
report(actual, pred)
```

### 상황별로 중요한 지표

| 재현율(Recall)이 중요한 경우 | 정밀도(Precision)가 중요한 경우 |
|---|---|
| 실제 양성을 음성으로 놓치면(FN) 큰일 | 실제 음성을 양성으로 잘못 판단하면(FP) 큰일 |
| 암 진단, 금융 사기 판별, 도둑 판별 | 스팸메일 분류(정상 메일을 스팸 처리하면 안 됨), 아이용 안전 영상 분류 |

### ROC curve와 AUC

- **ROC curve**: 임계값을 바꿔 가며 (FPR, TPR)을 그린 곡선
- **AUC**: ROC 곡선 아래 면적. 양성과 음성을 얼마나 잘 구분하는지 0~1로 표현 — 1에 가까울수록 좋은 모델, 불균형 데이터에도 강하고 공정한 평가 가능

```python
from sklearn.metrics import (confusion_matrix, accuracy_score, recall_score,
                             precision_score, f1_score, roc_auc_score)

print(confusion_matrix(y_test, pred))
print(accuracy_score(y_test, pred), recall_score(y_test, pred),
      precision_score(y_test, pred), f1_score(y_test, pred))
print(roc_auc_score(y_test, log_reg.predict_proba(X_test)[:, 1]))
```

---

## ⚠️ 헷갈리기 쉬운 포인트

- 로지스틱 **회귀**는 **분류** 모델이에요.
- 재현율 분모는 **실제** 양성(TP+FN), 정밀도 분모는 **예측** 양성(TP+FP)
- 「모두 양성」으로 찍으면 재현율은 1이 되지만 정밀도는 바닥 → 그래서 F1로 균형을 봐요.

```quiz
Q: 시그모이드 함수의 역할은?
* 선형함수 결과를 0~1 사이 확률로 바꾼다
- 오차를 제곱해서 부호를 없앤다
- 마진을 최대화한다
> 시그모이드는 어떤 실수든 0과 1 사이 값으로 바꿔서 "양성일 확률"로 읽게 해 줘요.
Q: TP=40, FP=10, FN=20일 때 정밀도와 재현율은?
* 정밀도 0.8, 재현율 약 0.67
- 정밀도 약 0.67, 재현율 0.8
- 둘 다 0.8
> 정밀도 = 40/(40+10) = 0.8, 재현율 = 40/(40+20) ≈ 0.67이에요.
Q: 정상 메일을 스팸으로 잘못 보내면 큰일인 스팸 필터에서 중요한 지표는?
- 재현율
* 정밀도
- 정확도
> 음성(정상 메일)을 양성(스팸)으로 잘못 잡는 FP를 줄여야 하므로 정밀도가 중요해요.
Q: 로지스틱 회귀는 어떤 문제를 푸는 모델인가요?
- 회귀
* 분류
- 군집
> 이름에 회귀가 들어가지만 시그모이드 확률로 클래스를 고르는 분류 모델이에요.
```
