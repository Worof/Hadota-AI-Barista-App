<div align="center">

<img src="docs/assets/hero.svg" alt="Hadota - Egyptian Arabic AI Barista" width="100%">

# حدوتة · Hadota AI Barista

**An Egyptian-Arabic coffee agent that learns every user's taste from ratings and words.**
Branching questions · expert coffee rules · per-user contextual bandit · community tables · full test and analytics suite.

![PWA](https://img.shields.io/badge/PWA-installable-3f4a2b) ![JS](https://img.shields.io/badge/vanilla-JavaScript-e8b86a) ![Supabase](https://img.shields.io/badge/Supabase-auth%20%2B%20Postgres%20%2B%20RLS-3ecf8e) ![Vercel](https://img.shields.io/badge/deployed%20on-Vercel-000000) ![Tests](https://img.shields.io/badge/tests-passing-b8322a) ![RL](https://img.shields.io/badge/learning-LinUCB%20contextual%20bandit-b8322a)

</div>
---

## Contents

1. [What problem does it solve?](#1-what-problem-does-it-solve)
2. [See it](#2-see-it)
3. [Architecture](#3-architecture)
4. [Tech stack and the role of each tool](#4-tech-stack-and-the-role-of-each-tool)
5. [Repository map](#5-repository-map)
6. [How the app is built](#6-how-the-app-is-built)
7. [The question engine](#7-the-question-engine)
8. [The recommendation engine (expert system)](#8-the-recommendation-engine-expert-system)
9. [AI architecture](#9-ai-architecture)
10. [Models: what is used and what is not](#10-models-what-is-used-and-what-is-not)
11. [Reinforcement learning in detail](#11-reinforcement-learning-in-detail)
12. [Feedback to taste: tags and Arabic text](#12-feedback-to-taste-tags-and-arabic-text)
13. [Does it really learn? The evidence](#13-does-it-really-learn-the-evidence)
14. [Backend: Supabase](#14-backend-supabase)
15. [Voice and sound](#15-voice-and-sound)
16. [PWA and offline](#16-pwa-and-offline)
17. [Deployment: Vercel + Supabase](#17-deployment-vercel--supabase)
18. [Testing](#18-testing)
19. [Analytics package](#19-analytics-package)
20. [The catalog](#20-the-catalog)
21. [Limitations and roadmap](#21-limitations-and-roadmap)

---

## 1. What problem does it solve?

Hadota's customers are **coffee addicts** who drink several cups a day and keep looking for a cup they cannot find anywhere else. Generic recommenders fail them in two ways: they ask the same questions of everybody, and they never get better at *you*.

Hadota answers with three ideas:

| Idea | How |
|---|---|
| Ask only what matters | A branching questionnaire. A Turkish-coffee drinker never sees espresso questions; a latte drinker is asked about milk. |
| Recommend with coffee knowledge, not guesses | A rule-based expert system picks bean, roast, grind, dose, water, temperature and the spices to **grind with the beans** (tahweeg). |
| Get better at *this* user | A per-user contextual bandit (LinUCB) plus learned taste offsets, fed by star ratings and by the user's own words ("too bitter", "مش حامضة كفاية"). |

It speaks Egyptian Arabic, has a café-ambience entrance with the barista greeting "أيوة جااااي", keeps every recipe the user generated (with favourites and a full recipe page), and has a community ("قهوة الحكواتية") with a Twitter/Facebook-style news feed («آخر الأخبار») plus members-only tables that every member must approve newcomers into.

## 2. See it

<div align="center">
<img src="docs/assets/walkthrough.gif" alt="App walkthrough" width="300">
</div>

| Splash | Home | Question | Result |
|:--:|:--:|:--:|:--:|
| <img src="docs/assets/screens/01-splash.png" width="170"> | <img src="docs/assets/screens/02-home.png" width="170"> | <img src="docs/assets/screens/03-question.png" width="170"> | <img src="docs/assets/screens/04-result.png" width="170"> |

| Your opinion | "Next time…" | What Hadota learned | Community |
|:--:|:--:|:--:|:--:|
| <img src="docs/assets/screens/05-feedback.png" width="170"> | <img src="docs/assets/screens/06-next-time.png" width="170"> | <img src="docs/assets/screens/07-profile.png" width="170"> | <img src="docs/assets/screens/08-community.png" width="170"> |

| Usage | Recipe page | Favourites | Menu |
|:--:|:--:|:--:|:--:|
| <img src="docs/assets/screens/10-usage.png" width="170"> | <img src="docs/assets/screens/11-recipe.png" width="170"> | <img src="docs/assets/screens/12-favorites.png" width="170"> | <img src="docs/assets/screens/13-menu.png" width="170"> |

| Product page | Tables (outsider) | Members and requests | News feed |
|:--:|:--:|:--:|:--:|
| <img src="docs/assets/screens/14-product.png" width="170"> | <img src="docs/assets/screens/15-tables-outsider.png" width="170"> | <img src="docs/assets/screens/16-members-requests.png" width="170"> | <img src="docs/assets/screens/17-news-feed.png" width="170"> |

<sub>Screenshots are real renders of the app with sample data.</sub>

## 3. Architecture

<div align="center">
<img src="docs/assets/architecture-flow.svg" alt="Animated architecture" width="100%">
</div>

**Principle: intelligence at the edge, the server only for identity and community.** All questioning, recommendation and learning run in the browser (`engine.js`). That makes the app fast, usable offline, and private: a user's taste model never has to leave the device unless they have an account.

```mermaid
flowchart LR
  subgraph Device["User device (PWA)"]
    UI["UI · js/*.js"]
    ENG["Engine · engine.js<br/>rules → LinUCB → taste offsets"]
    LS[("localStorage<br/>profile · model · log")]
    SW["Service worker<br/>offline cache"]
    WA["Web Audio café loop<br/>recorded voice + mic"]
  end
  subgraph Vercel["Vercel"]
    ST["Static files + CDN"]
  end
  subgraph SB["Supabase"]
    AU["Auth"]
    DB[("Postgres + RLS")]
    RPC["RPC trending_topics()"]
    EF["Edge Function ask-hadota"]
  end
  LLM["Optional LLM provider<br/>OpenAI-compatible"]
  ST -- "HTTPS" --> UI
  UI <--> ENG
  ENG <--> LS
  UI <--> SW
  UI <--> WA
  UI -- "anon key + JWT" --> AU
  UI -- "REST / RPC" --> DB
  UI --> RPC
  UI --> EF
  EF -. "server-side key" .-> LLM
```

One session end to end:

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant UI as js/*.js
  participant E as engine.js
  participant L as localStorage
  participant S as Supabase
  U->>UI: types name, answers a question
  UI->>E: nextQuestion(answers)
  E-->>UI: next question (or none)
  UI->>E: recommend(answers, model, prefs)
  E-->>UI: blend, roast, grind, dose, features x
  UI->>L: save history entry
  UI->>S: track("result_shown") (signed-in only, batched)
  U->>UI: rates 1-5, taps tags, writes opinion
  UI->>E: learn(model, x, reward) + applyFeedback(prefs, tags)
  UI->>L: save model and offsets
  UI->>S: track("rated"), feedback row, profile sync
  Note over UI,E: next session starts with the updated model
```

## 4. Tech stack and the role of each tool

| Layer | Tool | Role |
|---|---|---|
| Language | **Vanilla JavaScript (ES2020)**, HTML, CSS | No framework and no build step: the whole app is a handful of static files, easy to host and to audit. |
| UI | Hand-written CSS with design tokens, RTL layout, dark mode | `style.css`: cream, espresso, brick-red, olive and gold palette, one spacing scale, layouts for phone, tablet and desktop; fonts Lalezar (headings) and IBM Plex Sans Arabic (body), self-hosted in `assets/fonts` so they work offline. |
| Engine | **`engine.js`** (pure functions) | Question flow, expert scoring, bandit learner, feedback tags. Deterministic and unit-testable in plain Node. |
| Content | `data.js`, catalog in `engine.js` | Egyptian-Arabic strings; 25 beans, 33 drinks, 32 flavours, 37 add-ons. |
| Client storage | `localStorage` | Profile, model matrices, history, usage log (guests stay fully local). |
| PWA | `manifest.webmanifest`, `sw.js` | Installable app, offline fallback. Network-first so updates always arrive. |
| Audio | **Web Audio API** | Looping café ambience (recorded loop, base64 or file). |
| Voice out | Recordings of one Egyptian man (ElevenLabs, Khaled) | Never a random device voice (§15) |
| Voice in | Web Speech API (`SpeechRecognition`, `ar-EG`) | 🎤 on every question (spoken answers are matched to options by `matchOptions`) and in the chat. Chrome/Edge send audio to the vendor's servers. |
| Backend | **Supabase**: Auth, Postgres, Row Level Security, RPC, Edge Functions, Storage | Accounts, tables, join requests and votes, chat, news-feed posts/likes/comments/reposts, photo and video storage, usage events, trending topics. |
| Hosting | **Vercel** (static) | Global CDN, HTTPS (required for install/service worker), preview deploys. |
| Tests | Node built-in **`node:test`**, Python `unittest`, **Playwright** (Chromium) | Correctness, learning, analytics, UI end-to-end, voice. |
| Analytics | **Python** (pandas, numpy, matplotlib) | Is the agent learning? A/B lift, calibration, funnel, retention, charts. |
| CI | GitHub Actions | Runs all suites on every push (`.github/workflows/ci.yml`). |
| Origin | TypeScript + React prototype | The engine was first written in TypeScript (`reference-src/`) and ported to plain JS. |

## 5. Repository map

```text
index.html · js/               the screens, one job per file (map: docs/ARCHITECTURE.md)
style.css                      design tokens, light and dark themes, every component
hadota.js                      the animated character: looks, walks, reacts (layers cut by scripts/cut_hadota.py)
engine.js                      QUESTIONS, nextQuestion, recommend, LinUCB (newModel/learn/stats), taste offsets, tags
data.js                        Egyptian-Arabic strings (T) and constants
backend.js                     One interface, three backends: Supabase · claude.ai preview · local-only
config.js                      Supabase URL + anon key (public by design)
sw.js · manifest.webmanifest   PWA
assets/                        character (webp), café loop (mp3), recorded voice clips
supabase/schema.sql            base: 8 tables, RLS, triggers, trending_topics()
supabase/migrations/002_*.sql  members-only tables, join requests approved by all members, social news feed, media buckets
supabase/migrations/003_*.sql  counters that cannot be faked, deletable reposted posts, media deletion, delete_my_data()
supabase/migrations/004_*.sql  notifications, push, shared learning, answer votes, knowledge base, daily limits
supabase/migrations/005_*.sql  the coffee knowledge itself (generated from knowledge.js)
supabase/migrations/013        reminders that arrive, news from the owner
supabase/migrations/012        guests choose from a link
supabase/migrations/011        reminders planned ahead (beans, coffee of the day)
supabase/migrations/010        report, block, limits, similar taste, delete my account
supabase/migrations/006-009    checked facts, trial push, kept answers, error reports, rating reminders, owner's page
supabase/functions/            ask-hadota (chat) · read-bag (photo of a coffee bag) · send-push · hadota-voice · _shared (AI model, sign-in check)
tests/                         engine · learning · simulator · e2e (Playwright) · voice
analytics/                     Python package: metrics, charts, HTML report
scripts/                       demo event generator, voice-lines.mjs (lines to record), train_router.mjs (brain), seed_knowledge.mjs, cut_hadota.py (character)
docs/                          ARCHITECTURE.md · PROCESS.md · LEARNING.md · TESTING.md · DEPLOY.ar.md · animated assets
reference-src/                 original TypeScript sources (archive)
```

## 6. How the app is built

**Evolution.** The project grew in deliberate steps, each one verified before the next:

| Step | What was added | Why |
|---|---|---|
| 1 | TypeScript prototype: question engine, catalog, recommender, first LinUCB | Get the domain logic right before any UI |
| 2 | Static Egyptian-Arabic app (home, splash with café sound, name saved per user) | A real product feel, no framework needed |
| 3 | Branching questions, tahweeg as a *suggestion*, shop and blog | Customers asked for coffee-specific, personal flows |
| 4 | Accounts, community tables, chat, topics (Supabase + RLS) | A community for addicts needs real online accounts |
| 5 | Learning upgrade: 25 candidates, feedback tags, Arabic text reading, A/B holdout | The learning had to be *provable* |
| 6 | Test suites, simulator, analytics package, CI | "Master full-stack" quality bar |
| 7 | PWA, male-first voice picker, recorded-voice pipeline | Installable app and the right voice |

**Runtime construction.** `index.html` loads `config.js`, the Supabase UMD script, then `engine.js`, `data.js`, `backend.js`, `hadota.js` and the files in `js/`. These are classic scripts sharing one global scope, which keeps the engine importable in Node tests with a two-line loader (`new Function(src + "return {…}")`).

**State.** One user object per account, in `localStorage` and (when signed in) mirrored to `user_data`:

```json
{ "name": "…", "arm": "learner|control",
  "model": { "n": 7, "A": "12×12", "b": "12" },
  "prefs": { "pa": -0.5, "pb": 0, "ps": 0, "pr": -0.5 },
  "history": [ { "answers": {}, "blend": [], "x": "12 features", "rating": 4, "fb": { "tags": [], "text": "" } } ] }
```

## 7. The question engine

Questions are declarative: each has a `when(answers)` guard and `options(answers)`. `nextQuestion` returns the first unanswered question whose guard is true, and **auto-answers** questions that have a single possible option.

```mermaid
flowchart TD
  A["serve: hot / iced"] --> B["drink (33 drinks, filtered by serve)"]
  B --> C["gear (methods valid for that drink)"]
  C -->|"not traditional"| D["strength"]
  D -->|"black coffee only"| E["acidity + body"]
  D --> F["aroma families (up to 3)"]
  E --> F
  F --> G["flavours (up to 4, from the chosen families)"]
  G -->|"milk drink"| H["milk type"]
  G --> I["sweetness"]
  H --> I
  I -->|"not none"| J["sweetener"]
  I --> K["add-ons (syrups, sauces, toppings, extras)"]
  J --> K
  K -->|"not traditional"| L["roast"]
  L --> M["caffeine: normal / gentle / kick"]
  K -->|"traditional"| M
  M --> R["recommend()"]
```

**Spoken answers.** Every question has a 🎤 button. The browser's `ar-EG` recogniser returns up to 3 transcripts; `matchOptions` normalises Arabic (diacritics, أإآ، ة، ى، "ال"), compares each option label word by word (exact, prefix, one-letter typo) plus a small synonym list (سخنة/ساخن/دافي, ساقعة/مثلج/ايس…), and picks the option (or several, for multiple choice). Ties and no-match are refused with a message rather than guessed. Each question is spoken **once**: choices in a multiple-choice question update the screen without repeating the line.

Examples of branching: *Turkish/Arabic coffee* skips strength, acidity, body, aroma and roast (roast is fixed medium-dark); *milk-free espresso* is asked acidity and body; *iced* drinks only offer iced add-ons. Add-ons never include ground spices: those are **suggested by Hadota** and ground with the beans (see §8).

## 8. The recommendation engine (expert system)

`recommend(answers, model, prefs)` is a pipeline:

```mermaid
flowchart LR
  A["answers"] --> T["targets<br/>acidity · body · roast"]
  T --> S["scoreBean × 25"]
  S --> C["25 candidate blends<br/>(sliding windows of 3 beans)"]
  C --> R["re-rank with the user's LinUCB model"]
  R --> D["dose · water · temperature"]
  D --> M["milk · sweetness · add-ons"]
  M --> X["tahweeg suggestion"]
  X --> O["result + feature vector x"]
```

**Roast** (`pickRoast`): an explicit request always wins. Otherwise: traditional coffee → medium-dark; fruity/floral majority → light; roasted/spicy majority → medium-dark; two or more "roasted" flavours → dark; milk drinks (≥100 ml) are pushed one step darker; learned offset `pr` shifts the result.

**Bean score** (`scoreBean`), summed per bean:

| Term | Points |
|---|---|
| Acidity close to target | `3 − 1.2·|acidity − target|` |
| Body close to target | `3 − |body − target|` |
| Requested flavours present in the bean's notes | `2.2 × matches` (max 3) |
| Requested aroma families present | `1.2 × matches` |
| Bean is sold in the chosen roast | `+1.2` |
| Caffeine preference (gentle / kick) | `(3 − caffeine)·0.8` or `caffeine·0.9` |
| Requested region | `+3.5` |
| Requested species (Arabica/Robusta/Liberica/Excelsa) | `+6` |
| Milk drink and body ≥ 2 | `+0.8` |
| Learned sweetness offset active | `3 − 0.8·|sweet − (2 + ps)|` |

**Blend**: the lead bean plus the next two in each window; shares ∝ `(score − min + 1)²`, rounded to multiples of 5 that sum to exactly 100 (largest-remainder).

**Brew parameters** (`doseFor`):

| Method | Grind | Dose | Water (output for espresso) | Temp | Time |
|---|---|---|---|---|---|
| Ibrik / kanaka (Turkish, Arabic) | extra fine | 7 g | 70 ml | n/a | 3 min |
| Espresso | fine | 9 g per shot | 30 ml per shot | 93 °C | 30 s |
| Moka pot | medium-fine | 8 g per shot | 56 ml per shot | n/a | 4 min |
| AeroPress | medium-fine | 7.5 g per shot | 50 ml per shot | 90 °C | 2 min |
| French press | coarse | 15 g | 240 ml | 94 °C | 4 min |
| Pour-over | medium | 15 g | 240 ml | 94 °C | 3 min |
| Cold brew | coarse | 40 g | 320 ml | cold | 14 h |
| Phin (Vietnamese) | medium-fine | 20 g | 100 ml | 92 °C | 5 min |

Strength scales dose by 0.9 / 1 / 1.15. These values are checked by tests against accepted ranges (§18).

**Tahweeg** (spices ground with the beans, suggested, never chosen by the user) in `js/blend.js`: cardamom 4 g, cinnamon 2 g, clove 0.5 g, nutmeg 0.3 g, anise 1 g, black pepper 0.4 g, mastic 0.5 g, ginger 1 g, saffron 0.1 g **per 100 g of beans**; Arabic coffee defaults to cardamom 10 g + saffron + clove; nutty/cocoa flavours add cinnamon and cardamom, sweet flavours add mastic and cinnamon, roasted flavours add cardamom and clove; fruity/floral wishes get none. *These ratios are reasonable defaults, not roaster-verified.*

## 9. AI architecture

Hadota is **not** one model. It is four cooperating layers, ordered from most reliable to most personal, plus an optional language layer.

```mermaid
flowchart TB
  L1["Layer 1 · Expert rules<br/>works from the very first question<br/>coffee knowledge, no data needed"]
  L2["Layer 2 · Contextual bandit (LinUCB)<br/>per-user, learns from star ratings<br/>re-ranks 25 candidate blends"]
  L3["Layer 3 · Taste offsets<br/>learns from words and tags<br/>acidity · body · sweetness · roast"]
  L4["Layer 4 · Measurement<br/>A/B holdout · events · analytics<br/>proves or disproves layers 2-3"]
  OPT["Optional · language layer<br/>Ask Hadota via Edge Function (LLM)<br/>rule-based answers as safety net"]
  L1 --> L2 --> L3 --> L4
  L4 -. "tune and verify" .-> L2
  OPT -.-> L1
```

| Layer | Technique | Data needed | Fails safe to |
|---|---|---|---|
| 1 Expert rules | Hand-built scoring and brew tables | none | n/a (always available) |
| 2 Bandit | Online ridge regression with UCB exploration, d = 12 | ratings (full trust after 3) | Layer 1 |
| 3 Offsets | Bounded additive shifts from tags and Arabic keywords | any feedback | Layer 1 |
| 4 Measurement | 10 % control group, events table, Python report | usage | n/a |
| Optional language | LLM through a Supabase Edge Function | none | rule-based "gold" answers |

Design choices that matter: **cold start is the rules** (trust = 0), **nothing the learner does can break the brew parameters** (it only chooses among candidate blends and nudges targets within ±1.5 levels), and **every layer can be switched off** without breaking the one below.

## 10. Models: what is used and what is not

> Honest inventory: **no large neural network runs inside the app, and no language model is fine-tuned.** With a handful of ratings per person, a small interpretable online model beats a large one, and it runs on a phone with no server.

| Component | Type | Status | Notes |
|---|---|---|---|
| Expert scoring (`scoreBean`) | Hand-built rules | **Active** | The reliable baseline |
| LinUCB per user | Contextual bandit (online ridge regression + UCB) | **Active** | Custom ~40-line implementation, no library |
| Taste offsets + Arabic keyword reader | Heuristic online adaptation, regex NLU | **Active** | Only produces tags a user could tap |
| Control-group A/B | Experiment design | **Active** (10 %) | `HOLDOUT` in `js/core.js` |
| Understanding (`brain.js`) | Mixture of experts + attention retrieval, trained on 449 sentences | **Active** | 14 KB, on the phone, offline |
| Browser STT | Web Speech `SpeechRecognition` (`ar-EG`) | **Active** (Chrome) | Audio is processed by the browser vendor |
| Egyptian male voice | **ElevenLabs** `eleven_v4`, voice Khaled | **Active** for the 40 short lines | Free plan: non-commercial, credit required (§15) |
| Chat LLM | Any OpenAI-compatible model; default Gemini Flash-Lite | **Optional** | Used only when the phone is not sure. Needs `LLM_KEY` |
| Claude (`sample`) | LLM | Only inside the claude.ai preview | Not part of the deployed app |
| Alternative TTS | Habibi-TTS (EGY), MMS-TTS-ara | Evaluated | MMS-TTS-ara reads Modern Standard Arabic and its licence is non-commercial (check before use) |

## 11. Reinforcement learning in detail

The learner is a **contextual bandit**: reinforcement learning with one decision per round and no state transitions. Each recommendation is an *action*, the user's rating is the *reward*, and the goal is to maximise future ratings while still exploring.

<div align="center">
<img src="docs/assets/learning-loop.svg" alt="Animated learning loop" width="640">
</div>

**Why a bandit and not deep RL?** A user gives perhaps 5 to 30 ratings in total. Deep RL needs thousands of samples per user; a bandit with 12 features learns meaningfully from 3. It is interpretable ("what does Hadota think I like?") and needs no GPU.

**Context vector `x` of a blend** (12 numbers in 0..1, `featuresOf`):

| Index | Feature |
|---|---|
| 0 | Acidity (blend-weighted ÷ 3) |
| 1 | Body (÷ 3) |
| 2 | Natural sweetness (÷ 3) |
| 3 | Caffeine (÷ 3) |
| 4-10 | Share of the blend in each aroma family: fruity, floral, sweet, nutty-cocoa, spices, roasted, other |
| 11 | Roast level (light = 0 … dark = 1) |

**Per-user state:** `A` (12×12, starts as identity) and `b` (12 zeros). **Reward** from stars: $r = (\text{stars} - 3)/2 \in [-1, 1]$.

**Update:** $A \leftarrow A + xx^\top$, $\; b \leftarrow b + r\,x$, $\; n \leftarrow n+1$.
**Re-rating the same blend** replaces the old reward instead of double counting: $b \leftarrow b + (r_{new} - r_{old})\,x$.
**Skipping** ("try another blend" without rating) is a small penalty: $r = -0.25$.

**Prediction and exploration** for a candidate with features $x$:

$$\hat\mu = \hat\theta^\top x,\quad \hat\theta = A^{-1}b,\qquad \sigma = \alpha\sqrt{x^\top A^{-1} x},\quad \alpha = 0.35$$

**Final ranking** of the 25 candidates:

$$\text{score}_i = \text{norm}_i + \tau(n)\,\big[\,8\,(\hat\mu_i - \bar\mu) + 0.6\,\sigma_i\,\big],\qquad \tau(n)=\min(1, n/3)$$

where $\text{norm}_i$ is the expert score rescaled to [0, 1] across candidates, $\bar\mu$ is the mean prediction (so only *differences between blends* matter, not the user's overall mood), and $\tau$ ramps trust from the rules to the learner over the first three ratings. A pick that is not the expert's first choice is logged as `explored`.

```mermaid
stateDiagram-v2
  [*] --> ColdStart
  ColdStart: n = 0 · pure expert rules
  Warming: 0 < n < 3 · rules blended with learner (τ = n/3)
  Trusted: n ≥ 3 · learner fully weighted, still exploring
  ColdStart --> Warming: first rating
  Warming --> Trusted: third rating
  Trusted --> Trusted: every rating, tag or skip
```

**Hyper-parameters** (`REC_CFG` in `engine.js`) were tuned on simulated users with seeds separate from the evaluation seeds:

| Parameter | Old | Now | Effect |
|---|---|---|---|
| Candidates | 6 | **25** | The learner can reach every bean, not just the expert's top few |
| Gain on predicted reward | 4 | **8** | Stronger personalisation once trusted |
| Trust ramp (ratings) | 5 | **3** | Learner takes over sooner |
| α (uncertainty) | 0.35 | 0.35 | Unchanged |
| Exploration weight | 0.6 | 0.6 | Unchanged |

## 12. Feedback to taste: tags and Arabic text

After every result the user can say what they felt. Each tag moves one of four **taste offsets** by half a level (bounded to ±1.5), and the offsets bend the *targets* used by the expert score on the next recommendation, even if the user answers the questions identically.

| Tag (Arabic) | Offset | Effect next time |
|---|---|---|
| حامضة زيادة | acidity −0.5 | lower acidity target |
| مش حامضة كفاية | acidity +0.5 | higher acidity target |
| تقيلة زيادة | body −0.5 | lighter body |
| خفيفة زيادة | body +0.5 | fuller body |
| مُرّة أو محروقة | roast −0.5 | lighter roast |
| باهتة ومش غامقة كفاية | roast +0.5 | darker roast |
| حلوة زيادة | sweetness −0.5 | less sweet beans |
| مش حلوة كفاية | sweetness +0.5 | sweeter beans |
| مظبوطة بالظبط | none | keep going |

**Opinions any time.** The opinion box is on every recipe page, under the result, and on the usage page (general taste statements). Besides tapping tags, the user can type anything. `extractRules` reads each clause with cues for liking (بحب، عايز، نفسي…) and disliking (مبحبش، بكره، بلاش، مش عايز…), finds flavour-family words (فواكه، شوكولاتة، توابل…), and the caffeine wish (قليل / تصحصحني). Results are stored per user as **taste rules** that change the scoring on every later session:

| The user writes | Stored rule | Effect |
|---|---|---|
| "بحب الشوكولاتة والمكسرات ومبحبش الفواكه" | likes nutty-cocoa, avoids fruity (±1 per statement, bounded ±2) | `+1.6 × weight` on every bean with that aroma family |
| "عايزها تصحصحني" | caffeine = kick | used when the caffeine question was not answered |
| "حامضة شوية" | acidity offset −0.5 | lower acidity target |

`ruleLines(prefs)` renders the current rules as Arabic sentences; they are shown on the usage page and sent (without the user's name) to the optional LLM so chat answers respect them. The opinion text is kept in the user's profile as a timeline of notes with what Hadota changed.

Free text is read by `tagsFromText`: Arabic is normalised (diacritics removed, أإآ→ا, ى→ي, ة→ه) and matched against ordered regular expressions with negation handled first (so "مش حامضة" becomes *not-bright*, not *too-acidic*), and a false-positive guard ("أول مرة بالمية" produces nothing). It is a keyword reader, not language understanding, and it can only produce tags that exist in the table. The written text stays in the user's own profile; **only the tags** go to the analytics events.

## 13. Does it really learn? The evidence

Three independent lines of proof, from cheapest to strongest:

**A. Simulation (offline).** Simulated users have a hidden stable taste and rate what they get; their stated answers are only partly informative. Evaluated on 5 held-out seeds × 200 users × 30 sessions with the real `engine.js`:

<div align="center">
<img src="docs/assets/learning-race.gif" alt="Animated learning race" width="620">
</div>

<div align="center">
<img src="docs/assets/policy-bars.png" alt="Policy comparison" width="720">
</div>

| Policy | First 5 sessions | Last 5 sessions | Rated 4-5 (last 5) |
|---|---|---|---|
| Random bean | 2.78 | 2.76 | 27 % |
| Rules only | 2.93 | 2.92 | 29 % |
| Learner v1 (6 candidates) | 2.97 | 3.28 | 42 % |
| **Learner v2 + feedback tags (shipped)** | **3.21** | **3.87** | **69 %** |
| Oracle (upper bound) | 4.32 | 4.32 | 88 % |

*What this shows:* the mechanism works and the upgrade roughly doubled the gain. *What it does not show:* that real people behave like the simulated ones. The hidden taste and noise are the author's model, and the oracle shares that model, so read it as a comparison, not a target.

**B. Tests that fail if learning breaks** (`tests/learning.test.mjs`): liked styles are predicted higher than disliked ones; re-rating does not double count; a new user gets exactly the rules' answer; "too acidic" feedback really lowers the next acidity; the learner beats rules and random by ≥ 0.4 stars in simulation.

**C. A/B test with real users (the real proof).** A deterministic 10 % of accounts (hash of name and creation time) form a **control arm** that gets recommendations with no personalisation. Events go to the `events` table; export and run the report:

```bash
python3 -m analytics.report --events events.csv --out report
```

The charts below come from **simulated demo events** with the same schema, to show what the report looks like:

| Learner vs control | Are predictions grounded? |
|:--:|:--:|
| <img src="docs/assets/ab-learning-curve.png" width="400"> | <img src="docs/assets/calibration.png" width="300"> |

| Does telling Hadota what was wrong help? | Does each user improve? |
|:--:|:--:|
| <img src="docs/assets/feedback-effect.png" width="400"> | <img src="docs/assets/per-user.png" width="360"> |

**Success criteria** (see `docs/LEARNING.md`): learner minus control ≥ +0.3 stars from the 6th rating on with the 95 % interval above zero; correlation between predicted and given reward > 0.3; at least 60 % of users with 8+ ratings improving by more than 0.2 stars. If these are not met after about 30 users per arm, the report says *NOT PROVEN*.

## 14. Backend: Supabase

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "has"
  AUTH_USERS ||--|| USER_DATA : "owns"
  AUTH_USERS ||--o{ EVENTS : "emits"
  AUTH_USERS ||--o{ FEEDBACK : "gives"
  PROFILES ||--o{ TABLES : "hosts"
  TABLES ||--o{ TABLE_MEMBERS : "seats"
  PROFILES ||--o{ TABLE_MEMBERS : "joins"
  TABLES ||--o{ TABLE_REQUESTS : "receives"
  PROFILES ||--o{ TABLE_REQUESTS : "sends"
  TABLE_REQUESTS ||--o{ TABLE_VOTES : "collects"
  TABLES ||--o{ MESSAGES : "contains"
  PROFILES ||--o{ MESSAGES : "writes"
  PROFILES ||--o{ POSTS : "publishes"
  TABLES |o--o{ POSTS : "scopes (null = public)"
  POSTS ||--o{ POST_LIKES : "gets"
  POSTS ||--o{ POST_COMMENTS : "gets"
  POSTS |o--o{ POSTS : "reposted as"
  PROFILES { uuid id PK
    string name }
  TABLES { uuid id PK
    uuid host FK
    string title
    int capacity
    int members_n }
  TABLE_REQUESTS { uuid id PK
    uuid table_id FK
    uuid user_id FK
    string status }
  TABLE_VOTES { uuid request_id PK
    uuid voter_id PK
    boolean approve }
  POSTS { uuid id PK
    uuid author FK
    uuid table_id FK
    string body
    string media_path
    uuid repost_of FK
    int like_count }
  EVENTS { bigint id PK
    uuid user_id FK
    string name
    string arm }
```

**Joining a table needs every member.** Nobody can insert themselves into `table_members` any more (that policy was removed). A newcomer sends a `table_requests` row; each current member casts one vote in `table_votes`; a trigger runs `resolve_request()`: any "no" rejects the request, and when **every current member** has said yes and a seat is free, the newcomer is seated. If a member leaves, pending requests are re-checked against the remaining members. Only members can see who sits at a table, its chat, its feed and its pending requests; outsiders see the title, vibe, time and seat count.

```mermaid
sequenceDiagram
  actor N as Newcomer
  actor M1 as Member 1
  actor M2 as Member 2
  participant DB as Postgres (RLS + triggers)
  N->>DB: insert table_requests (pending)
  M1->>DB: insert table_votes (approve)
  DB->>DB: resolve_request: 1 of 2 yes, wait
  M2->>DB: insert table_votes (approve)
  DB->>DB: resolve_request: all current members said yes
  DB-->>N: seated in table_members, status approved
  Note over M1,DB: one "no" at any time sets status rejected
```

**News feed (آخر الأخبار).** `posts` (text, optional photo or video, optional `repost_of`), `post_likes`, `post_comments`; counters are kept by triggers. `table_id` null = public feed for every signed-in user; a table id = members only (enforced by RLS). A private post can only be reposted inside its own table. Photos are compressed in the browser (max 1280 px, JPEG) before upload; videos are limited to 15 MB. Public media goes to the public `media` bucket under `<user id>/…`; table media goes to the private `media-private` bucket under `<table id>/<user id>/…` and is shown through short-lived signed URLs.

| Concern | How it is solved |
|---|---|
| Accounts | Supabase Auth (email + password); a trigger creates the `profiles` row from the sign-up name. |
| Community tables | `tables` (title, vibe, time, capacity 2-12); the host is auto-seated by a trigger. |
| Capacity race | A `before insert` trigger on `table_members` **locks the table row** and counts seats, so two people cannot take the last one. |
| Chat and member list privacy | RLS: only members of a table can read its members, messages, feed and pending requests. |
| Private learning data | `user_data` is readable and writable only by its owner. |
| Trending topics | `trending_topics()` is a `security definer` function over a fixed word list; it returns **counts only**, and only for words seen at least twice in 14 days. No message is ever exposed. |
| Telemetry | `events` and `feedback`: users insert and read only their own rows; props are limited to 2 KB; free text is never sent. |
| Realtime | Polling (3.5 s chat, 5 s tables) to stay inside free-tier limits and avoid extra setup. |
| Optional LLM | `supabase/functions/ask-hadota`: the key lives in Edge Function secrets; only the question and the last blend leave the browser, never the user's name or id. |

**Security notes.** The anon key in `config.js` is public by design; protection comes from RLS (about 35 policies across both SQL files) and security-definer triggers. Never put the `service_role` key in the frontend. All user content is HTML-escaped before rendering. Known gaps: no moderation, report button or message rate limit yet (see §21).

## 15. Voice and sound

Hadota has **one voice: an Egyptian-accented man**. He is silent until the visitor presses "ادخل القهوة", then says "أيوة جاااي" and the person's name. Names are separate recordings (`"@محمد"` in the manifest, cut by `scripts/cut_names.py`); a name without one is only written. He is chosen in this order, and nothing else is ever used:

1. **Recordings** in `assets/voice/` for every fixed line and every answer in `knowledge.js`. The 40 short lines (welcome, questions, reactions) are included: ElevenLabs, model `eleven_v4`, voice *Khaled - Egyptian storyteller* (`vH0eogIcZsW3TIhM0JK6`). They were made on the free plan, so they are for **non-commercial use with credit to elevenlabs.io** (shown in the menu). Record them again on a paid plan before earning money with the app. The long chat answers have no recording yet and are shown as text.
2. **`hadota-voice`** (off unless `liveVoice: true` is set in `config.js`), an optional server function that speaks new sentences with Azure's `ar-EG-ShakirNeural`. It needs `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`.
3. Only if there are no recordings at all: the device's own *Shakir* voice. Otherwise he stays silent and the caption is enough.

`node scripts/voice-lines.mjs` lists everything that can be recorded; `assets/voice/manifest.json` maps each line to its mp3.

### 15b. How Hadota understands people

```mermaid
flowchart LR
  Q["What the person typed"] --> C{"Pregnancy or heart?"}
  C -->|yes| F["Reviewed answer"]
  C -->|no| M{"Signed in and online?"}
  M -->|yes| L["ask-hadota: language model<br/>rules + all 65 checked entries + 33 drinks + 25 beans<br/>+ taste, last blends, time + last 20 messages"]
  L --> V["Reply checked: text, steps, drink, map, sources"]
  M -->|no, or the model is busy| B["Small brain on the phone<br/>gate, attention, order reader"]
```

- The model is Gemini 3.8 Flash, then 3.6 Flash, then 3.5 Flash-Lite if one is busy (`LLM_MODELS` changes the list). 40 questions a day each (`CHAT_PER_DAY`). On Google's free tier the text may be used to improve Google's products, web search is not included, and Google's terms ask for a paid plan for users in the EEA, UK or Switzerland.
- After editing `engine.js` run `npm run catalog`, then deploy `ask-hadota` again (`--no-verify-jwt`: it checks the person itself).

- `brain.js` runs on the phone, offline. It is a small mixture of experts with attention over 65 checked entries. **It is not a large language model**; open conversation comes from the model behind `ask-hadota`, which needs an `LLM_KEY`.
- It reads Franco ("3ayez 2ahwa sa23a"), forgives one wrong letter in a word, and tells a complaint or a "how do I" from an order even when a drink is named.
- **Honest accuracy:** on 40 messages written after the last round of rules it answered 34 correctly the first time (the version before: 28). The misses were then fixed and all the messages joined `tests/questions.txt`, so scores on that file are a regression check, not proof of accuracy.
- Ratings from signed-in people are stored as 12 numbers. Once 5 people have rated, newcomers start from the average taste (`taste_prior`) instead of from zero.
- After editing `knowledge.js`: `npm run brain:train`, raise the number in `scripts/seed_knowledge.mjs` if that migration is already live, and merge: Supabase runs new migrations by itself.

### 15e. Talking to a man or a woman, and about places

- He asks once "أكلمك كراجل ولا كست؟" (`u.g`, changeable in the menu). Texts are written in the masculine; `gender.js` turns them feminine for women as they reach the screen or the voice. What members wrote themselves is marked `data-raw` and never changed. A sentence that is spelled the same but sounds different has its own recording under `"f:..."` in the manifest.
- He recommends places only in cities he has checked sources for. For any other city he says so and opens the map. "انا بقول طنطا مش اسكندرية" is taken as a correction: the refused answer is not repeated. `tests/conversations.txt` holds these dialogues.

### 15f. After the blend
- **Rating** (`js/rate.js`): a card on the first page 15 minutes to 4 days after a blend, stars on every recipe, and a server reminder (25 minutes after brewing together, otherwise an hour; once a day at most, never between 11pm and 9am).
- **Brewing together** (`js/brew.js`): the recipe's own steps with their waiting times. The timer keeps running on other pages.
- **Caffeine** (`js/caffeine.js`): an estimate, 7 mg per gram of arabica and twice that for robusta, which gives Mayo Clinic's 63 mg for a 9 g espresso. Limits are EFSA's. It says so on the page, and it is not medical advice.
- **Beans at home** (`js/shelf.js`): `recommend(..., have)` uses only them. A photo of the bag goes to `read-bag` (5 a day per person) and is not stored.
- **Memory** (`js/memory.js`): people's own sentences in `u.facts`. What a sentence changes is read from the sentence (`factDo`), so deleting it undoes it. The chat model may suggest up to two (`remember`). Health needs a tap; numbers, mail and passwords are refused. Milk and nut warnings are a help, not a guarantee.
- **Fresh beans** (`js/fresh.js`): rest 4 to 9 days by roast, best until day 30, ground coffee until day 14 (sources on the page). Each cup takes its grams out of the bag.
- **Coffee of the day** (`js/today.js`): worked out on the phone. Weather from Open-Meteo for the middle of a city the person picks: **free for non-commercial use only**, so an app that earns money needs their paid plan or another service.
- **Photo of the cup** (`js/photo.js`, function `read-cup`): 5 a day per person (`CUP_PER_DAY`), not stored.
- **Guests**: `js/party.js` reads the order and plans it: pots are placed backwards from the moment of serving for one pair of hands, with exact waiting times and only as many burners, kanakas and machines as there are. `host.js` is the live guide. `invite.js` is the link: guests have no account, so they go only through `party_info` and `party_pick` (012), up to 30 people, deleted after 3 days. Preparation minutes in `STATION` are estimates.
- **Taste training** (`js/train.js`): no server.
- **Fixing the cup** (`js/dialin.js`): one complaint changes one thing for that tool (time for the pot, dallah, French press and AeroPress; grind for the rest; dose for weak or heavy). Going too far halves the step. Limits: 3 grinder clicks, 30% time, 12% coffee.
- **Hands-free** (`js/hands.js`): the browser's own speech recognition, off until tapped. Some browsers send the sound to their maker's servers.
- **Links and pictures** (`js/share.js`): the recipe is inside the link (`#r/...`). Only known ids and sensible numbers are accepted from one.
- **Monthly story** (`js/story.js`): counted on the phone from saved recipes and cups.
- **Similar taste** (`js/alike.js`, `people_like_me`): silent until 10 people have rated, and a drink needs 3 different people.
- **Safety** (`js/safety.js`): reports, blocks, and the owner's decisions. **Privacy** (`js/privacy.js`): keep it true when a feature starts sending something new. Put a contact address in `config.js` (`contact`), otherwise it points to GitHub issues.
- **Backup AI**: secrets `LLM2_KEY`, `LLM2_URL`, `LLM2_MODELS`. It gets a shorter question (the closest facts only), because free services take fewer tokens a minute. Its answers are not kept for others.
- **Owner's page** (`#owner`): reports, errors, answers people did not like with their reason, totals. Only for ids in `app_owners`.

### 15c. Notifications

Database triggers write a row for each like, comment, reply, repost, join request, decision and table post. The app shows them under the bell. If the person allowed it, `send-push` delivers them with the app closed. To tell everybody about an update, add one row to `app_updates` in the Table Editor. Signed-in people are invited on the home and community pages (the browser is asked only after they tap), get a trial notification at once, and are registered again on every visit if the phone dropped them. The bell page has a trial button (`test_push`, 5 a day). On an iPhone this works only after the app is added to the Home Screen.

### 15d. Are the coffee facts right?

`npm run facts` compares 96 facts in the app (roasts, doses, times, ingredients, every guide answer) with what outside sources say (`data/facts.mjs`, `KB_SRC`) and scores each one out of 100:

| Part | Points | Rule |
|---|---|---|
| Best source | 40 | A standards body, science or public authority, or heritage record; B specialist or established press; C general; D shop or blog |
| Independent sources | 30 | three different websites give full marks |
| Agreement | 30 | the share of sources, weighted by quality, that accept the app's value |

75 or more is confirmed, 60 to 74 is accepted, and under 60 fails the tests, as does any contradiction. The number of sources is shown under each guide answer. The score says how well a fact is supported by the sources that were read; it is not a guarantee.

## 16. PWA and offline

`manifest.webmanifest` (RTL, standalone, 192/512 icons) and `sw.js` (network-first with cache fallback, versioned by `V`) make the app installable on desktop and phones and usable offline after the first visit (community needs the network). Bump `V` in `sw.js` whenever you change files.

## 17. Deployment: Vercel + Supabase

```mermaid
flowchart LR
  G["GitHub repo"] -->|"push"| V["Vercel<br/>static deploy, no build"]
  V --> URL["public https URL"]
  URL -->|"supabase-js"| S["Supabase project"]
  S --> A["Auth URL config<br/>Site URL = Vercel URL"]
```

1. **Supabase:** create a project, run `supabase/schema.sql` and then `supabase/migrations/002_social_and_requests.sql` then `003_fixes.sql`, `004_brain_and_notifications.sql`, `005_knowledge_seed.sql` `006_checked_facts_and_search.sql` and `007_test_notification.sql`, in that order, in the SQL editor (002 to 007 are safe to re-run), disable *Confirm email* for the MVP (or configure SMTP), copy the Project URL and the anon key into `config.js`. Under *Authentication → URL Configuration* set the Site URL to your Vercel URL.
2. **Vercel:** import the GitHub repo, framework preset **Other**, no build command, output directory the repo root. Every push redeploys.
3. **`vercel.json`:** a recommended file is in `docs/vercel.example.json` (no-cache for `sw.js`, basic security headers, clean URLs). Use it as a reference for your own.
4. **Functions:** `supabase functions deploy ask-hadota --no-verify-jwt`, `supabase functions deploy hadota-voice`, `supabase functions deploy send-push --no-verify-jwt`. Then open `https://<project>.supabase.co/functions/v1/send-push` once, so it makes its push keys.
5. **Keys (optional, in Edge Functions > Secrets):** `LLM_KEY` for the chat model; `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` for the live voice.

## 18. Testing

| Command | Suite | What it proves |
|---|---|---|
| `npm run lint` | Style and mistakes in every script | Unknown names, duplicate keys, two files using one name |
| `npm test` | 104 Node tests: engine, learning, NLU, the brain, the server functions and the Supabase adapter | Coffee rules on 1500 random questionnaires; the learner learns; opinions and spoken answers are understood; the Supabase calls, buckets and mappings are right (against a fake client) |
| `npm run test:db` | 3 database tests (needs `npm ci`) | The real SQL files run on a real Postgres engine (PGlite): counters cannot be faked, reposted posts can be deleted, people can only delete their own files and data |
| `npm run test:py` | 10 analytics tests | The report detects a real improvement and refuses to invent one |
| `npm run e2e` | 21 browser checks (Playwright) | Questionnaire → result → rating → opinion → usage → reload → delete my data |
| `npm run test:features` | 42 browser checks | Favourites, recipe pages, usage, product and article pages, one-time speech, voice answers, audio stops when hidden, join requests approved by every member, members-only content, news feed (post, photo, like, comment, repost), all routes without errors |
| `npm run test:voice` | 9 voice checks | Recordings first, only an Egyptian male device voice after that, never half a voice |
| `npm run test:smart` | 32 browser checks | Chat, blends from plain words, notifications, push, guide, voice order, mute |
| `npm run test:newer` | 38 browser checks | One-tap rating, brewing together, caffeine, beans at home, photo of the bag, why an answer was bad, owner's page, test copy |
| `npm run sim` | Held-out evaluation | Regenerates the table in §13 |
| `npm run test:all` | Everything | |

Examples of what the engine tests assert: grind matches the method; brew ratios stay in accepted ranges (pour-over 1:13 to 1:18.5, French press 1:12 to 1:18.5, cold brew 1:6 to 1:9); water 88-96 °C; espresso is 9 g and 30 ml per shot; Turkish coffee is extra fine; Arabic (Gulf) coffee is blonde, boiled and unsweetened; no fact contradicts its sources; an explicit roast, species or region is always respected; fruity wishes lead to lighter roasts than roasted ones; the lead bean beats a random bean for the same answers more than 90 % of the time; spices are never user add-ons.

During development two tests failed for reasons that were wrong *test assumptions* (espresso volume counted as water; neutral ratings still add exploration) and were corrected; nothing was loosened to hide an engine bug.

## 19. Analytics package

`analytics/` turns usage into answers: `loader.py` (Supabase CSV/JSON, in-app export, demo events) → `metrics.py` (learning curve, A/B lift with bootstrap interval, calibration, per-user improvement, exploration effect, tag effect, funnel, retention, segments) → `charts.py` (11 charts) → `report.py` (HTML report with plain-language verdicts).

```bash
pip install -r analytics/requirements.txt
python3 -m analytics.report --demo                       # demo data
python3 -m analytics.report --events events.csv          # your Supabase export
```

## 20. The catalog

```mermaid
pie showData
  title "25 beans by species"
  "Arabica" : 21
  "Robusta" : 2
  "Liberica" : 1
  "Excelsa" : 1
```

```mermaid
pie showData
  title "25 beans by region (22 origins)"
  "Americas" : 10
  "Africa" : 7
  "Asia" : 7
  "Arabia" : 1
```

```mermaid
pie showData
  title "33 drinks by family"
  "Espresso-based" : 21
  "Brewed" : 10
  "Traditional" : 2
```

Also: **32 flavours** in 7 families (fruity 5, floral 4, sweet 5, nutty-cocoa 5, spices 6, roasted 4, other 3), **37 add-ons** (syrups 11, sauces 3, toppings 9, extras 5, plus rose and orange-blossom water), 8 milks, 8 sweeteners and 5 short articles. Bean attributes (acidity, body, sweetness, caffeine, notes, aroma families, roasts) were entered from public descriptions; **have a roaster or cupping panel review them** before trusting taste claims.

## 21. Limitations and roadmap

| Limitation | Plan |
|---|---|
| Real-user learning is unproven until the A/B arm has enough users | Collect about 30 users per arm, run the report, tune `REC_CFG` |
| Simulation uses the author's model of taste | Replace with real rating logs as they arrive |
| The on-device brain misses about 3 in 10 questions it has never seen | Add an `LLM_KEY`; add missed questions from `answer_feedback` to `knowledge.js` |
| Bean data and tahweeg ratios are not roaster-verified | Cupping review; store attributes in the database |
| No moderation, report button or rate limit in the community | Report flow, per-minute message limit in an Edge Function, terms and privacy page |
| Chat, tables and the feed poll (3-6 s) instead of using Realtime | Switch to Supabase Realtime channels |
| Videos are not transcoded (15 MB limit, mp4/webm) | Transcoding service |
| The claude.ai preview enforces privacy in the UI only | Use the Supabase deployment for real privacy |
| Shop has no prices or payments | Payment provider and delivery after validation |
| Guests are not tracked remotely | By design: privacy first |

---

<div align="center"><sub>حدوتة · قهوة على مزاجك. وبالمصري. · Built with care for coffee addicts.</sub></div>
