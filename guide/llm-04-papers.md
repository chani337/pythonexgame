---
id: LLM_4_PAPERS
title: LLM·RAG 4. 꼭 읽어야 할 논문 정리
category: llm
---
# LLM·RAG 4. 꼭 읽어야 할 논문 정리

## 논문 읽는 순서

```txt
1. 기초 구조 → Transformer, BERT, GPT-3
2. 학습 방식 → Scaling Laws, InstructGPT, LoRA
3. RAG 기초 → RAG, DPR, Sentence-BERT
4. RAG 심화 → HyDE, Self-RAG, CRAG, GraphRAG
5. 추론·에이전트 → CoT, ReAct, DeepSeek-R1
```

> 처음에는 ⭐ 표시된 논문만 초록과 그림 위주로 읽는다. 읽는 법은 2장 「공부하는 법」의 3회독 방법을 참고하세요.

---

## 1. 트랜스포머와 언어 모델 기초

| 논문 | 연도 | 핵심 내용 | 링크 |
|---|---|---|---|
| ⭐ Attention Is All You Need | 2017 | RNN 없이 어텐션만으로 만든 트랜스포머 제안 | [arXiv](https://arxiv.org/abs/1706.03762) |
| ⭐ BERT | 2018 | 양방향 인코더 + Masked Language Modeling | [arXiv](https://arxiv.org/abs/1810.04805) |
| ⭐ GPT-3: Language Models are Few-Shot Learners | 2020 | 모델을 크게 키우면 예시 몇 개만으로 새 작업 수행 (In-context Learning) | [arXiv](https://arxiv.org/abs/2005.14165) |
| RoFormer (RoPE) | 2021 | 회전 위치 임베딩, 현재 대부분 LLM이 사용 | [arXiv](https://arxiv.org/abs/2104.09864) |
| FlashAttention | 2022 | GPU 메모리 접근을 줄여 어텐션을 빠르게 계산 | [arXiv](https://arxiv.org/abs/2205.14135) |
| LLaMA | 2023 | 공개 데이터만으로 학습한 오픈 모델, 오픈 생태계의 시작 | [arXiv](https://arxiv.org/abs/2302.13971) |
| Mixtral of Experts | 2024 | 오픈 MoE 모델의 대표 사례 | [arXiv](https://arxiv.org/abs/2401.04088) |

### 직접 해 보기 — 어텐션을 숫자로

"Attention Is All You Need"의 핵심 계산은 질문(Q)과 각 단어의 키(K)를 내적하고, softmax로 비율을 만든 뒤 값(V)을 그 비율로 섞는 거예요.

```run
import math

def softmax(xs):
    exps = [math.exp(x) for x in xs]
    return [e / sum(exps) for e in exps]

words = ["나는", "사과를", "먹었다"]
K = [[1.0, 0.0], [0.0, 1.0], [0.5, 0.5]]      # 각 단어의 키
V = [[1.0, 0.0], [0.0, 2.0], [1.0, 1.0]]      # 각 단어의 값
q = [0.2, 1.0]                                 # "무엇을?"을 묻는 질문 벡터

d = len(q)
scores = [sum(a * b for a, b in zip(q, k)) / math.sqrt(d) for k in K]
weights = softmax(scores)
for w, word in zip(weights, words):
    print(f"{word:4} 주목도 {w:.2f}")
out = [sum(w * v[i] for w, v in zip(weights, V)) for i in range(2)]
print("섞인 결과 벡터:", [round(x, 3) for x in out])
```

---

## 2. 학습 방법과 정렬(Alignment)

| 논문 | 연도 | 핵심 내용 | 링크 |
|---|---|---|---|
| Scaling Laws for Neural Language Models | 2020 | 모델 크기·데이터·연산량과 성능의 관계 | [arXiv](https://arxiv.org/abs/2001.08361) |
| Chinchilla (Training Compute-Optimal LLMs) | 2022 | 같은 연산량이면 데이터를 더 많이 쓰는 것이 효율적 | [arXiv](https://arxiv.org/abs/2203.15556) |
| ⭐ InstructGPT | 2022 | SFT + RLHF로 사람의 지시를 따르는 모델 학습 | [arXiv](https://arxiv.org/abs/2203.02155) |
| Constitutional AI | 2022 | 원칙(헌법)을 기준으로 AI 피드백을 활용해 정렬 | [arXiv](https://arxiv.org/abs/2212.08073) |
| DPO | 2023 | 보상 모델 없이 선호도 데이터로 직접 학습 | [arXiv](https://arxiv.org/abs/2305.18290) |

---

## 3. 효율적 파인튜닝

| 논문 | 연도 | 핵심 내용 | 링크 |
|---|---|---|---|
| ⭐ LoRA | 2021 | 원래 가중치는 고정하고 작은 저랭크 행렬만 학습 | [arXiv](https://arxiv.org/abs/2106.09685) |
| ⭐ QLoRA | 2023 | 4비트 양자화 + LoRA로 GPU 메모리 대폭 절감 | [arXiv](https://arxiv.org/abs/2305.14314) |

```txt
원래 가중치 W (고정, 학습 안 함)
        +
작은 행렬 A × B (이것만 학습)
        ↓
최종 가중치 = W + AB
```

### 직접 해 보기 — LoRA가 학습할 숫자를 얼마나 줄이나

```run
d = 4096          # 큰 모델의 한 층 크기 (d × d 행렬)
for r in (8, 16, 64):
    full = d * d              # W 전체를 학습할 때
    lora = d * r + r * d      # A(d×r) + B(r×d)만 학습할 때
    print(f"rank {r:2}: 전체 {full:,}개 → LoRA {lora:,}개  ({lora / full:.2%})")
```

---

## 4. 검색과 임베딩

| 논문 | 연도 | 핵심 내용 | 링크 |
|---|---|---|---|
| ⭐ Sentence-BERT | 2019 | 문장 임베딩을 빠르게 만드는 Siamese BERT | [arXiv](https://arxiv.org/abs/1908.10084) |
| Passage Re-ranking with BERT | 2019 | BERT로 검색 결과 재정렬 (리랭커의 시작) | [arXiv](https://arxiv.org/abs/1901.04085) |
| ⭐ DPR (Dense Passage Retrieval) | 2020 | 질문·문서를 벡터로 바꿔 검색하는 Dense 검색 | [arXiv](https://arxiv.org/abs/2004.04906) |
| ColBERT | 2020 | 토큰 단위 벡터로 정밀하면서도 빠른 검색 | [arXiv](https://arxiv.org/abs/2004.12832) |

---

## 5. RAG

| 논문 | 연도 | 핵심 내용 | 링크 |
|---|---|---|---|
| ⭐ Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks | 2020 | RAG라는 이름과 구조를 처음 제안 | [arXiv](https://arxiv.org/abs/2005.11401) |
| HyDE | 2022 | 가상 답변을 먼저 생성해 그것으로 검색 | [arXiv](https://arxiv.org/abs/2212.10496) |
| ⭐ Lost in the Middle | 2023 | 긴 컨텍스트의 중간 정보를 LLM이 잘 놓침 | [arXiv](https://arxiv.org/abs/2307.03172) |
| RAGAS | 2023 | 정답 없이도 RAG를 자동 평가하는 프레임워크 | [arXiv](https://arxiv.org/abs/2309.15217) |
| Self-RAG | 2023 | 검색 필요 여부와 답변 품질을 모델이 스스로 판단 | [arXiv](https://arxiv.org/abs/2310.11511) |
| ⭐ RAG for LLMs: A Survey | 2023 | Naive → Advanced → Modular RAG 전체 정리 (입문용 추천) | [arXiv](https://arxiv.org/abs/2312.10997) |
| CRAG (Corrective RAG) | 2024 | 검색 품질을 평가하고 나쁘면 웹 검색으로 보완 | [arXiv](https://arxiv.org/abs/2401.15884) |
| RAPTOR | 2024 | 청크를 요약하며 트리로 쌓아 넓은 질문에 대응 | [arXiv](https://arxiv.org/abs/2401.18059) |
| GraphRAG | 2024 | 지식 그래프 + 커뮤니티 요약으로 전체 문서 질문에 답변 | [arXiv](https://arxiv.org/abs/2404.16130) |

```txt
Naive RAG (2020)              → 검색 → 생성
Advanced RAG (2022~2023)      → 질문 변환(HyDE) + 리랭킹 + 평가(RAGAS)
Self-correcting RAG (2023~24) → 검색 결과를 스스로 검증 (Self-RAG, CRAG)
Structured RAG (2024)         → 트리·그래프 구조 활용 (RAPTOR, GraphRAG)
Agentic RAG (2025~)           → 에이전트가 검색을 도구로 여러 번 호출
```

---

## 6. 추론과 에이전트

| 논문 | 연도 | 핵심 내용 | 링크 |
|---|---|---|---|
| ⭐ Chain-of-Thought Prompting | 2022 | "단계별로 생각"하게 하면 추론 성능 향상 | [arXiv](https://arxiv.org/abs/2201.11903) |
| ⭐ ReAct | 2022 | 생각(Reason) + 행동(Act)을 번갈아 수행, 에이전트의 기본 구조 | [arXiv](https://arxiv.org/abs/2210.03629) |
| Toolformer | 2023 | LLM이 스스로 API 호출 시점을 학습 | [arXiv](https://arxiv.org/abs/2302.04761) |
| DeepSeek-R1 | 2025 | 강화학습만으로 추론 능력을 키운 오픈 추론 모델 | [arXiv](https://arxiv.org/abs/2501.12948) |

### 직접 해 보기 — ReAct 흉내 내기

진짜 에이전트는 LLM이 "Thought / Action"을 생성하지만, 흐름을 보려고 생각을 미리 적어 둔 버전이에요. 도구를 부르고(Action), 결과(Observation)를 보고 다음 행동을 정하는 반복이 핵심이에요.

```run
from datetime import date

def search(query):
    return {"환불 규정": "환불은 구매 후 7일 이내 가능"}.get(query, "검색 결과 없음")

def get_order(order_id):
    return {"A-123": date(2026, 11, 8)}.get(order_id)

today = date(2026, 11, 11)
print("Thought: 환불 규정을 찾아야 한다.")
print("Action: search('환불 규정')")
print("Observation:", search("환불 규정"))
print("Thought: 구매일을 확인해야 한다.")
bought = get_order("A-123")
print("Action: get_order('A-123')")
print("Observation: 구매일", bought)
days = (today - bought).days
print(f"Thought: {days}일 지났으므로 7일 이내다." if days <= 7 else f"Thought: {days}일 지나서 기한이 끝났다.")
print("Answer:", "환불 가능합니다." if days <= 7 else "환불 기간이 지났습니다.")
```

---

## 7. 한국 모델 기술 보고서

| 문서 | 연도 | 핵심 내용 | 링크 |
|---|---|---|---|
| K-EXAONE Technical Report | 2026 | 236B MoE, 긴 문맥 처리를 위한 구조, 한국어·다국어 평가 | [arXiv](https://arxiv.org/abs/2601.01739) |

---

## 8. 전체 핵심 정리

- 모든 LLM의 출발점은 Attention Is All You Need(2017)이다.
- BERT는 이해, GPT는 생성 중심으로 발전했다.
- GPT-3는 모델을 크게 키우면 예시만으로 새 작업을 할 수 있음을 보여주었다.
- InstructGPT는 RLHF로 사람의 지시를 따르는 모델을 만들었다.
- LoRA와 QLoRA는 적은 자원으로 파인튜닝하는 방법이다.
- DPR과 Sentence-BERT는 Dense 검색의 기반이다.
- RAG(2020) 논문에서 검색 + 생성 구조가 처음 제안되었다.
- Lost in the Middle은 문서 배치 순서가 중요하다는 것을 보여주었다.
- Self-RAG, CRAG는 검색 결과를 스스로 검증하는 RAG이다. GraphRAG, RAPTOR는 구조를 활용해 넓은 질문에 답한다.
- CoT와 ReAct는 추론과 에이전트의 기본 아이디어이다.
- RAG 입문은 「RAG for LLMs: A Survey」부터 읽는 것이 좋다.

> 한 문장 요약: 트랜스포머 → 대규모 사전학습 → 지시 학습 → 검색 증강 → 추론·에이전트 순서로 논문을 읽으면 LLM과 RAG의 발전 흐름이 한눈에 보인다.

```quiz
Q: LoRA의 핵심 아이디어는?
* 원래 가중치는 고정하고 작은 저랭크 행렬 A×B만 학습한다
- 모델 전체를 4비트로 바꿔 다시 학습한다
- 보상 모델 없이 선호도 데이터로 학습한다
> LoRA는 W는 그대로 두고 W + AB의 A, B만 학습해서 학습할 파라미터를 크게 줄여요. 4비트 양자화를 더한 게 QLoRA, 보상 모델 없이 선호도로 학습하는 게 DPO예요.
Q: 에이전트의 기본 구조인 "생각과 행동을 번갈아 수행"을 제안한 논문은?
- Chain-of-Thought
* ReAct
- Toolformer
> ReAct는 Thought → Action → Observation을 반복하는 구조로 에이전트의 기본이 됐어요.
Q: RAG 입문용으로 먼저 읽기를 추천하는 논문은?
- GraphRAG
- FlashAttention
* RAG for LLMs: A Survey
> Naive → Advanced → Modular RAG 흐름을 한 번에 정리한 서베이라 입문용으로 좋아요.
```
