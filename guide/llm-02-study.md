---
id: LLM_2_STUDY
title: LLM·RAG 2. LLM · RAG 공부하는 법
category: llm
---
# LLM·RAG 2. LLM · RAG 공부하는 법

## 1. 공부 전 알아두기

LLM 분야는 변화가 매우 빠르다. 따라서 두 가지를 나눠서 공부하는 것이 좋다.

```txt
잘 안 변하는 것 (깊게 공부)
→ 트랜스포머 구조 / 임베딩과 유사도 / 검색 원리 (BM25, 벡터 검색) / 평가 방법 / 프롬프트 설계 원칙

빨리 변하는 것 (필요할 때 찾아보기)
→ 최신 모델 이름과 순위 / 프레임워크 API 사용법 / 가격과 벤치마크 점수
```

> 원리는 외우고, 도구는 검색한다.

---

## 2. 단계별 학습 로드맵

### Step 1. 기초 다지기

- 파이썬 (함수, 클래스, 패키지 설치, 가상환경)
- 벡터와 행렬, 내적, 코사인 유사도
- 딥러닝 기본 (손실 함수, 경사하강법, 과적합) — 이 가이드의 「머신러닝」 탭 5·6장과 이어져요
- 토큰화와 임베딩
- API 호출과 JSON

확인 질문: 두 문장의 코사인 유사도를 직접 계산할 수 있는가? 토큰과 단어의 차이를 설명할 수 있는가?

### 직접 해 보기 — 내적과 코사인 유사도

```run
import math

a = [1, 2, 3]
b = [2, 4, 6]      # a와 방향이 같고 길이만 2배
c = [3, -1, 0]     # a와 거의 직각

def dot(u, v):
    return sum(x * y for x, y in zip(u, v))

def norm(u):
    return math.sqrt(dot(u, u))

for name, v in (("b", b), ("c", c)):
    print(f"a·{name} = {dot(a, v):3}   코사인 유사도 = {dot(a, v) / (norm(a) * norm(v)):.3f}")
print("→ 코사인은 길이가 아니라 '방향'이 같은지를 봐요.")
```

### Step 2. 트랜스포머 이해

```txt
셀프 어텐션 → Q·K·V → 멀티 헤드 → 인코더/디코더 → BERT(이해) vs GPT(생성)
```

확인 질문: GPT가 문장을 생성하는 과정을 토큰 단위로 설명할 수 있는가? 임베딩 모델이 주로 인코더 구조인 이유를 설명할 수 있는가?

### Step 3. LLM 활용

모델을 만드는 것보다 **잘 쓰는 것**을 먼저 익힌다.

- 프롬프트 엔지니어링 (역할, 예시, 출력 형식 지정)
- 시스템 프롬프트와 사용자 프롬프트의 차이
- Temperature, max_tokens 파라미터
- 구조화 출력 (JSON), 함수 호출(Tool Use), 스트리밍
- 토큰 비용 계산

```txt
실습
1. Claude / OpenAI / Gemini API로 같은 질문 비교하기
2. 리뷰 감성 분류를 프롬프트만으로 해보기
3. JSON 형식으로 일정 정보 추출하기
4. 날씨 API를 함수 호출로 연결하기
```

### Step 4. RAG 구현

「RAG 구축 방법 정리」(1장) 내용을 순서대로 직접 구현한다.

```txt
1. 프레임워크 없이 순수 파이썬으로 최소 RAG 만들기 (임베딩 → Chroma → 검색 → LLM)
2. PDF 파싱 + 청킹 방식별 비교
3. BM25 추가해서 하이브리드 검색
4. 리랭커 추가
5. LangChain 또는 LlamaIndex로 다시 만들기
6. Streamlit / FastAPI로 화면 붙이기
```

> 프레임워크부터 쓰면 내부 동작을 모르게 된다. 한 번은 직접 만들어본다.

### Step 5. RAG 평가와 고도화

- 평가 데이터셋 만들기 (질문 / 정답 / 근거 문서)
- Recall@k, MRR로 검색 평가 / RAGAS로 Faithfulness, Relevancy 평가
- 청크 크기 · 임베딩 모델 · top-k 바꿔가며 비교 실험
- Self-RAG, CRAG, GraphRAG 중 하나 적용해보기

| 실험 | 청크 | 임베딩 | 검색 | Recall@5 | Faithfulness | 메모 |
|---|---|---|---|---|---|---|
| 1 | 500자 | MiniLM | Dense | | | 기준선 |
| 2 | 500자 | BGE-M3 | Dense | | | 임베딩 변경 |
| 3 | 500자 | BGE-M3 | Hybrid | | | BM25 추가 |
| 4 | 500자 | BGE-M3 | Hybrid + Rerank | | | 리랭커 추가 |

### Step 6. 파인튜닝

- Full FT vs LoRA vs QLoRA
- SFT(지도 미세조정) 데이터 형식, DPO(선호도 학습)
- Hugging Face Transformers, PEFT, TRL
- 파인튜닝 vs RAG 판단 기준

### Step 7. 에이전트와 배포

- ReAct (생각 → 행동 → 관찰 반복)
- 툴 사용과 MCP(Model Context Protocol), 멀티 에이전트 구조
- 로깅·모니터링 (어떤 문서가 검색됐는지 기록)
- 비용·속도 최적화 (캐싱, 작은 모델 라우팅), Docker 배포

---

## 3. 논문 읽는 법

```txt
1회독 (10분)   → 제목, 초록, 그림, 결론만 읽기 → "이 논문은 무엇을 해결했는가?" 한 줄 정리
2회독 (1시간)  → 방법(Method)과 실험 표 읽기 → 기존 방식과 무엇이 다른지 정리
3회독 (필요할 때만) → 수식과 구현 세부 사항, 공개 코드 실행해보기
```

```txt
논문명:
연도 / 저자(기관):
한 줄 요약:
해결한 문제:
핵심 아이디어:
기존 방식과 차이:
한계:
내 프로젝트에 쓸 수 있는 점:
```

> 추천 논문 목록은 4장 「꼭 읽어야 할 논문 정리」에 있다.

---

## 4. 복습 방법

- **정리 규칙**: 개념은 "~이다"로 한 문장 정의부터 쓴다 / 흐름은 ↓ 화살표 다이어그램으로 / 비교는 표로 / 예시는 직접 만든 문장으로 / 마지막에 핵심 정리와 한 문장 요약
- **복습 주기**: 공부한 당일 한 문장 요약 → 1일 후 핵심 정리만 다시 읽기 → 1주 후 확인 질문에 보지 않고 답하기 → 1달 후 누군가에게 설명하듯 말로 해보기
- **설명해보기 (파인만 기법)**: 모르는 사람에게 설명한다고 생각하고 적어본다. 막히는 부분이 모르는 부분이다.

---

## 5. 추천 학습 자료

| 자료 | 내용 | 추천 단계 |
|---|---|---|
| [Hugging Face LLM Course](https://huggingface.co/learn) | 트랜스포머, 토크나이저, 파인튜닝 실습 | Step 2, 6 |
| [The Illustrated Transformer (Jay Alammar)](https://jalammar.github.io/illustrated-transformer/) | 그림으로 보는 트랜스포머 | Step 2 |
| [Andrej Karpathy - Neural Networks: Zero to Hero](https://karpathy.ai/zero-to-hero.html) | GPT를 처음부터 직접 구현 | Step 2 |
| [Stanford CS224N](https://web.stanford.edu/class/cs224n/) | NLP 전반 강의 | Step 1~2 |
| [Anthropic 문서 - Prompt Engineering](https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/overview) | 프롬프트 설계 원칙 | Step 3 |
| [LangChain 문서](https://python.langchain.com/) | RAG·에이전트 프레임워크 | Step 4, 7 |
| [LlamaIndex 문서](https://docs.llamaindex.ai/) | RAG 특화 프레임워크 | Step 4 |
| [RAGAS 문서](https://docs.ragas.io/) | RAG 평가 | Step 5 |

---

## 6. 8주 학습 계획 예시

| 주차 | 내용 | 결과물 |
|---|---|---|
| 1주 | 임베딩, 코사인 유사도, 트랜스포머 복습 | 문장 유사도 검색 코드 |
| 2주 | LLM API, 프롬프트, 구조화 출력 | JSON 추출기 |
| 3주 | 최소 RAG (순수 파이썬 + Chroma) | FAQ 챗봇 |
| 4주 | 파싱·청킹·하이브리드 검색·리랭커 | PDF 기반 문서 Q&A |
| 5주 | RAG 평가 (평가셋, RAGAS) | 실험 비교 표 |
| 6주 | 고급 RAG (Self-RAG / GraphRAG 중 1개) | 개선 버전 |
| 7주 | 함수 호출·에이전트·MCP | RAG를 도구로 쓰는 에이전트 |
| 8주 | 배포 · 모니터링 · 포트폴리오 정리 | 배포된 서비스 + README |

---

## 최종 학습 순서

```txt
1. 파이썬과 벡터 기초        8. 파싱과 청킹
2. 토큰화와 임베딩          9. 하이브리드 검색과 리랭킹
3. 트랜스포머와 셀프 어텐션  10. RAG 평가
4. BERT와 GPT              11. 고급 RAG
5. LLM API와 프롬프트       12. 파인튜닝 (LoRA, QLoRA, DPO)
6. 구조화 출력과 함수 호출   13. 에이전트와 MCP
7. 최소 RAG 직접 구현       14. 배포와 모니터링
```

> 한 문장 정리: LLM과 RAG는 트랜스포머와 임베딩 원리를 먼저 이해한 뒤, 최소 RAG를 직접 만들고 평가하며 개선하는 순서로 공부하는 것이 좋다.

```quiz
Q: "깊게 공부할 것"에 해당하는 것은?
- 최신 모델 이름과 순위
- 프레임워크 API 사용법
* 임베딩과 유사도, 검색 원리
> 모델 순위나 API는 금방 바뀌니 필요할 때 찾아보고, 잘 안 변하는 원리를 깊게 공부해요.
Q: RAG를 처음 구현할 때 권장하는 방법은?
- 처음부터 LangChain으로 만든다
* 프레임워크 없이 순수 파이썬으로 최소 RAG를 직접 만들어 본다
- 파인튜닝부터 시작한다
> 프레임워크부터 쓰면 내부 동작을 모르게 되니 한 번은 직접 만들어 보는 게 좋아요.
Q: 논문 1회독에서 하는 일은?
* 제목·초록·그림·결론만 읽고 무엇을 해결했는지 한 줄로 정리
- 수식을 모두 따라 계산
- 공개 코드를 실행
> 1회독은 10분 안에 큰 그림만, 수식과 코드는 필요할 때 3회독에서 봐요.
```
