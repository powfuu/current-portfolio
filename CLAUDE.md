# CLAUDE.md

> This file is read by AI coding assistants to understand the project context. Keep it accurate and up to date.

## Stack

- Language:   TypeScript 5.4
- Framework:  Angular 17.3 (standalone components)
- Testing:    Karma + Jasmine, Cypress 13

## Project structure

```
/
├── src/           # Source code
├── tests/         # Test files
├── docs/
│   └── features/  # Feature context (managed by ctxflow)
└── CLAUDE.md
```

## Architecture

Single-route portfolio (`BaseComponent`). Services live in `domain/shared/services`. The motion layer is `MotionService`, the only place that creates Lenis or registers GSAP plugins; it also turns content hover off while the mouse wheel scrolls (`html.wheel-scrolling`, cleared on the next real mouse move). The technologies section is a flat CSS marquee driven by GSAP (no 3D transforms: they broke hit-testing; no WebGL). The everit.ai chat answers through `services/chatbot/chat-engine.ts`, a pure intent matcher grounded only in the CV and `assets/data`; `chat-engine.questions.ts` is its question battery and must stay green. Project images are built by `scripts/images`; the CV PDFs by `scripts/cv`.

<!-- Describe the high-level architecture: main components, data flow, key boundaries.
     Update this when structure changes. -->

## Approvals

<!-- Authoritative list of approved dependencies. Check before adding anything new. -->

| Library / Tool | Version | Purpose |
|---------------|---------|---------|
| gsap | ^3.15.1 | Timelines + ScrollTrigger scroll storytelling |
| lenis | ^1.3.30 | Smooth scroll synced with ScrollTrigger |
| ImageMagick + webp (brew, dev machine only) | latest | Mockup framing + WebP conversion script |
| PyMuPDF (pip, local venv `scripts/cv/.venv`, not in package.json) | latest | CV PDF patch script |

## Rules (non-negotiable)

1. Read `docs/features/<feature>/requirements.md` BEFORE implementing any feature.
2. Write tests before marking a task as complete.
3. Check **## Approvals** before adding any new dependency.
4. Keep this file updated when the stack or rules change.

## What NOT to do

- Do NOT add libraries not in **## Approvals** without updating it first.
- Do NOT commit to main/master directly — use feature branches and code review.
- Do NOT skip requirements.md when starting a feature.
- Do NOT change architecture without updating **## Architecture** in this file.
