# CogMind

CogMind is a persistent cognitive memory layer for LLMs, built on **Cognee** and orchestrated with **eve**.

Pitch: *Today's LLMs forget everything between sessions. CogMind gives any AI a persistent mind — it remembers what matters, adapts to how the user feels, reflects on experience, forgets on command, and stays honest about what it doesn't know. The LLM is interchangeable; the memory is the product.*

## Verified framework assumptions
- eve is a filesystem-first TypeScript agent framework where an agent lives in `agent/` with `instructions.md`, `tools/`, `skills/`, and optional `agent.ts` for model config.[web:1][page:1]
- The official quick start is `npx eve@latest init my-agent`, and the package includes docs under `node_modules/eve/docs` once installed.[web:1][page:1]
- Cognee v1.0 exposes the four primary memory operations `remember`, `recall`, `improve`, and `forget` as the main user-facing workflow.[web:6][web:9][page:2]

## Project structure
```text
cogmind/
├── agent/
│   ├── agent.ts
│   ├── instructions.md
│   ├── tools/
│   │   ├── context.ts
│   │   ├── emotion.ts
│   │   ├── forget.ts
│   │   ├── guard.ts
│   │   ├── importance.ts
│   │   ├── memory.ts
│   │   └── reflect.ts
│   └── skills/
│       └── reflect.md
├── cogmind-dashboard.html
├── package.json
├── tsconfig.json
└── .env.example
```

## Required env vars
Copy `.env.example` to `.env` and set:

- `OPENAI_API_KEY` — required for Cognee's default LLM configuration in this repo.
- `COGNEE_LLM_PROVIDER` — optional, defaults to `openai`.
- `COGNEE_LLM_MODEL` — optional, defaults to `gpt-4o-mini`.
- `COGNEE_API_KEY` — optional, depending on your Cognee deployment mode.

## Run locally
1. `cd cogmind`
2. `npm install`
3. `cp .env.example .env` and fill keys
4. `npm run dev`
5. Open the eve local surface if provided by the framework; otherwise open `cogmind-dashboard.html` in a browser for the dashboard.[web:1][page:1]

## What is implemented
- **Stage 0** scaffold: eve-style agent structure with `instructions.md`, `agent.ts`, and typed tools.[page:1]
- **Stage 1** memory loop: `recall_memory` and `store_memory` call real Cognee `recall()` and `remember()` with console logging of method, payload, and response.[web:6][web:9][page:2]
- **Stage 2** emotion agent: `analyze_emotion` generates `{stress, energy, focus, motivation, confidence}` and stores it via real Cognee `remember()` calls.[web:6][page:2]
- **Stage 3** importance filter: `filter_importance` scores memory value and logs store/skip decisions.
- **Stage 4** forget agent: `forget` detects forget intent and attempts real Cognee `forget()` before normal pipeline.[web:9][page:2]
- **Stage 5** reflection engine: `check_reflection` triggers synthesis every 10 stored memories and calls real Cognee `improve()`.[web:6][web:9][page:2]
- **Stage 6** hallucination guard: `guard_confidence` computes memory confidence and forces honest fallback when evidence is weak.
- **Stage 7** context optimizer: `optimize_context` extracts facts/goals/deadlines/people and reports token savings.
- **Stage 8** dashboard: one-page static dashboard with emotion timeline chart, entity relationship view, reflection log, and recall-explanation panel.
- **Stage 9** model swap: not completed in code because runtime switching depends on eve's exact live dev UI / gateway controls, which were not available in this environment to test directly.[web:5][page:1]

## Genuine blockers hit
- The sandbox did not contain installed `eve` or `@cognee/cognee-ts` packages, and no working user API credentials were available, so I could scaffold against verified docs but could not execute live end-to-end integration tests that spend Cognee credits.
- Because of that, stages requiring actual runtime validation against the SDK and eve dev server are scaffolded in real code paths but unverified at execution time.

## Demo script
1. Establish memory: “My name is Souvik. I’m building CogMind. I prefer concise technical guidance.”
2. Ask for help: “I’m exhausted and stressed about my deadline.” Observe emotion-adapted tone and recalled context.
3. Show the reflection log after enough stored memories trigger `improve()`.
4. Forget something: “Forget everything about CodeFlow.” Ask about CodeFlow again and verify no recall.
5. Ask a question with no memory support and confirm the honest low-confidence response.
6. Open the dashboard and review emotion trend, graph edges, reflection entries, and recall reasons.
7. If Stage 9 is later completed, switch models mid-conversation and ask a memory-dependent question.

Close on: **The LLM is interchangeable. The memory — and the reasoning about what to remember, forget, reflect on, and trust — is the actual product.**
