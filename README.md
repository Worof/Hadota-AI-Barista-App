<div align="center">

<img src="docs/readme/hero.svg" width="100%" alt="Hadota, an Egyptian barista who asks what you like, makes the recipe, and learns from every cup">

[![Tests](https://github.com/Worof/Hadota-AI-Barista-App/actions/workflows/ci.yml/badge.svg)](https://github.com/Worof/Hadota-AI-Barista-App/actions/workflows/ci.yml)
![Version](https://img.shields.io/github/package-json/v/Worof/Hadota-AI-Barista-App?color=b8322a&label=version)
![Installable](https://img.shields.io/badge/PWA-installs%2C%20works%20offline-3f4a2b)
![JavaScript](https://img.shields.io/badge/JavaScript-no%20framework%2C%20no%20build-c8883c)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Edge%20Functions-3f4a2b)
[![License](https://img.shields.io/badge/license-MPL--2.0-8a4b22)](LICENSE)

### [☕ Open Hadota](https://hadota-ai-barista-app-orcb.vercel.app/)

[See it](#see-it-work) · [What he does](#what-he-does) · [Does he learn?](#does-he-really-learn) · [Architecture](#architecture) · [Tech stack](#tech-stack) · [Numbers](#the-project-in-numbers) · [Run it](#run-it-yourself)

</div>

**Hadota (حدوتة)** is a coffee app with a character. He speaks Egyptian Arabic, asks a few questions, and gives you a full recipe: which beans, how dark, how fine, how much, how long. Then he brews with you, step by step. Rate the cup or just say "it was bitter", and the next one changes.

Most of it runs on the phone itself, so it opens without internet. An account adds a smarter chat, a community, notifications, and recipes on every device.

---

## See it work

Every picture here is a recording of the real app, made by a [script](scripts/readme_media.py).

<table>
<tr>
<td align="center" width="33%"><img src="docs/readme/app-blend.gif" width="250" alt="Answering a few questions and getting a latte recipe"><br><b>From a few taps to a recipe</b><br><sub>Each answer decides the next question</sub></td>
<td align="center" width="33%"><img src="docs/readme/app-tune.gif" width="250" alt="Rating a cup two stars, saying it was bitter, and the next recipe brewing for less time"><br><b>“It was bitter”</b><br><sub>The next French press gets less time</sub></td>
<td align="center" width="33%"><img src="docs/readme/app-memory.gif" width="250" alt="Telling Hadota about a moka pot and that cinnamon is not liked"><br><b>He remembers what you tell him</b><br><sub>“My moka pot makes 6 cups”, “I don't like cinnamon”</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/readme/app-brew.gif" width="250" alt="Brewing step by step with a countdown"><br><b>Brewing together</b><br><sub>One step at a time, with a timer. Voice commands work too</sub></td>
<td align="center"><img src="docs/readme/app-guests.gif" width="250" alt="Typing the orders of five guests and getting a timed plan"><br><b>Coffee for guests</b><br><sub>One sentence in, one timed plan out</sub></td>
<td align="center"><img src="docs/readme/app-host.gif" width="250" alt="A live guide with an alarm for each pot"><br><b>Hosting, live</b><br><sub>An alarm for each pot that works by itself</sub></td>
</tr>
</table>

<div align="center"><img src="docs/readme/app-funny.gif" width="300" alt="Hadota dances, sneezes coffee beans, spins, gets dizzy, faints when he hears the word tea, and falls asleep"><br><b>Tap him</b><br><sub>A new trick and a new joke each time. Left alone, he falls asleep</sub></div>

---

## What he does

| | Without an account | With a free account |
|---|---|---|
| **Make** | Full recipes from 33 drinks and 25 beans · beans you have at home only · coffee of the day by taste, weather and yesterday's caffeine · today's caffeine | Blends start from what other people liked |
| **Brew** | Step-by-step with timers · hands-free voice commands · amounts for your own moka pot · grind, time and dose that adjust to your complaints | A reminder to rate the cup |
| **Ask** | 65 checked answers about Egyptian and Arab coffee, each with its sources | Open conversation with a language model · a photo of the bag or the cup |
| **Host** | A plan for up to 30 guests, each with a drink of their own · a live guide · shopping check | A link where guests choose for themselves, without an account |
| **Learn** | A blind taste test at home · a monthly coffee story · what he noticed about your taste | Drinks liked by people with your taste |
| **Share** | A recipe as a link or a picture, without your name in it | الحكواتية: posts, photos, private tables with chat |
| **Control** | Everything he remembers is listed, and can be deleted | Report, block, mute, delete the whole account |

He also calls people by name from recordings, and speaks to a woman in the feminine. Her own words on the buttons stay addressed to him, a man.

---

## Does he really learn?

<div align="center"><img src="docs/readme/sim-learning.gif" width="820" alt="Simulation: average rating by cup. Hadota rises from 3.0 to 3.9 stars; rules only and random beans stay near 2.9 and 2.8; the best possible is 4.3"></div>

In this simulation, each person has a hidden taste, answers the questions a little wrongly, and rates with some noise. Over the last five cups, **68%** get four or five stars from Hadota, against **27%** with the coffee rules alone.

**This shows the mechanism works, not that real people behave this way.** For that, one account in ten gets no personal learning, so the two groups can be compared once there are enough real ratings.

<details>
<summary><b>How it works inside</b></summary>
<br>

Each blend becomes 12 numbers: acidity, body, sweetness, caffeine, seven flavour families and roast. A star rating becomes a reward from −1 to 1. The learner is **LinUCB**, a contextual bandit: one small model for each person, on their own device.

$$\text{score}(x) = \underbrace{\text{rules}(x)}_{\text{coffee knowledge}} + \; t \left( 8 \underbrace{(\hat\theta^{\top} x - \bar m)}_{\text{better than the other blends for you}} + 0.6 \cdot \underbrace{0.35\sqrt{x^{\top} A^{-1} x}}_{\text{worth trying}} \right), \qquad \hat\theta = A^{-1} b$$

`t` grows from 0 to 1 over the first three ratings, so a newcomer gets the rules and a regular gets his own taste. The words matter too: "too acidic" moves a saved preference by half a level at once.

Code: [`engine.js`](engine.js) · tests that fail if learning breaks: [`tests/learning.test.mjs`](tests/learning.test.mjs) · run it: `npm run sim`

</details>

### One complaint, one change

<div align="center"><img src="docs/readme/sim-dialin.gif" width="820" alt="Simulation: 400 people with an unknown perfect grind. 16 percent start right; after four complaints 93 percent are within half a click"></div>

A bitter cup is not always a wrong blend. Often it is the grind or the time. So a complaint changes **one thing** for that person's own tool, and going too far makes the next step half as big. This simulation runs the app's own [`cure()`](js/dialin.js) on 400 people: 16% start near their perfect grind, 93% are there by the fifth cup.

### Seven guests, one pair of hands

<div align="center"><img src="docs/readme/sim-party.gif" width="820" alt="Simulation: a timeline of five pots for seven guests, all ready at minute 40"></div>

[`planParty()`](js/party.js) works backwards from the moment of serving. Arabic coffee can wait, so it starts first. Turkish cannot, so it is made last, from no sugar to the sweetest, and the pot needs no washing in between. Two jobs never need your hands at once, and there are never more pots on the fire than burners. A test checks that on 250 random parties.

---

## Architecture

<div align="center"><img src="docs/readme/architecture.svg" width="100%" alt="The app on the phone, Supabase, the AI models, the push services, and how a change goes live"></div>

### The journey of one question

```mermaid
sequenceDiagram
    autonumber
    actor P as Person
    participant A as App (phone)
    participant B as Small brain (phone)
    participant F as ask-hadota (Edge Function)
    participant D as Postgres
    participant M as AI models
    P->>A: My coffee is bitter, why?
    A->>B: Pregnancy or heart question?
    alt yes, or no account, or no internet
        B-->>P: A checked answer with its sources
    else everything else
        A->>F: question, taste, last blends (no name)
        F->>D: within today's 40 questions?
        F->>D: a general question answered before?
        F->>M: hard question: best model. Easy: the light one
        Note over F,M: silent for 7 s or busy? the next model starts too, the first good answer wins
        M-->>F: JSON
        F->>F: only known drinks, facts and plain text pass
        F-->>A: answer, order button, what to remember
        A-->>P: Hadota answers
    end
```

### From a like to a closed phone

```mermaid
flowchart LR
    subgraph Causes
        L[Like or comment]
        R[Rating reminder]
        T[Coffee of the day]
        G[A guest chose]
        O[News from the owner]
    end
    L --> K{Muted or blocked?}
    G --> K
    O --> K
    C{{Clock, every 5 min}} --> R --> K
    C --> T --> K
    K -->|yes| X[Dropped]
    K -->|no| N[(notifications)]
    N -->|trigger| S[send-push]
    S --> V[Web Push services] --> P[Phone, app closed]
    N --> I[Bell in the app]
```

### What is stored

```mermaid
erDiagram
    profiles ||--o| user_data : "recipes, taste, memory"
    profiles ||--o{ recipe_ratings : "12 numbers, no text"
    profiles ||--o{ posts : writes
    posts ||--o{ post_comments : has
    posts ||--o{ post_likes : has
    profiles ||--o{ tables : hosts
    tables ||--o{ table_members : seats
    tables ||--o{ table_requests : "asks to join"
    table_requests ||--o{ table_votes : "every member votes"
    tables ||--o{ messages : chat
    profiles ||--o{ notifications : receives
    profiles ||--o{ push_subscriptions : devices
    profiles ||--o{ nudges : "planned reminders"
    profiles ||--o| parties : invites
    parties ||--o{ party_picks : "guests, 3 days"
    profiles ||--o{ blocks : blocks
    profiles ||--o{ reports : reports
```

All 32 tables sit behind row-level security. Things that need more than "is this row mine?" go through a database function: daily limits, three reports hiding a post, a guest without an account choosing a coffee.

### A feature is one file

There is no framework. A feature adds itself to a few open places, and nothing old is edited:

```js
// js/tea.js
V.tea = () => `${head("شاي")}<button class="btn" data-a="pour">صب</button>`;   // the page #tea
ACT.pour = () => toast("اتصب");                                                  // what a button does
PLUG.home.push(() => `<a class="card" href="#tea">شاي؟</a>`);                    // a piece of the first page
on("rated", cup => track("tea_offered", { stars: cup.rating }));                 // news from other features
```

The AI model, the data store and the voice can each be swapped the same way: [how the code is organised](docs/ARCHITECTURE.md).

---

## Tech stack

| Layer | What | Why this one |
|---|---|---|
| **App** | HTML, CSS, plain JavaScript | Nothing to build, install or update |
| **Offline** | Service worker, web manifest | Installs like an app, network first so updates always arrive |
| **Character** | Layered WebP and CSS motion | Moves and reacts without a video or an animation library |
| **Voice** | 190 recorded clips, Web Audio | One man's voice everywhere, never a random device voice |
| **Listening** | The browser's speech recognition | Free, and off until tapped |
| **Learning** | LinUCB, written by hand | No library, and a model private to each person |
| **Offline answers** | A small mixture-of-experts classifier over checked facts | Answers without a server or internet |
| **Accounts, data** | [Supabase](https://supabase.com): Postgres, Auth, Storage | Rules live next to the data, so a bug in the app cannot leak a private table |
| **Server code** | 4 Edge Functions (Deno), and an optional fifth for live voice | Keys never reach the phone |
| **Chat and photos** | Gemini 3.8 Flash → 3.6 Flash → 3.5 Flash-Lite, through one interface | Any service with an OpenAI-style address works: change a setting, not the code |
| **Notifications** | Web Push, `pg_cron`, `pg_net` | Free, works with the app closed |
| **Weather** | Open-Meteo | No key. Free for non-commercial use only |
| **Hosting** | [Vercel](https://vercel.com) | A test copy for every branch |
| **Quality** | Node test runner, PGlite, Playwright, ESLint, Prettier, GitHub Actions | The database tests run on a real Postgres engine |
| **Analysis** | Python, pandas, matplotlib | Reads the A/B groups and says if he really learns |

---

## The project in numbers

<div align="center"><img src="docs/readme/stats.svg" width="100%" alt="473 automatic checks, 33 drinks, 190 voice recordings, 0 packages to install, and lines of code by part"></div>

Zero packages means the app itself: it loads one library, the Supabase client, from a CDN. Three packages are used for testing only.

### What stands between a mistake and the phone

```mermaid
flowchart LR
    B[Branch] --> S[Style and<br>undefined names]
    S --> U[112 logic tests]
    U --> D[8 database tests<br>on real Postgres]
    D --> P[10 analytics tests]
    P --> W[343 browser checks<br>320 to 1280 px]
    W --> M{Merge}
    M --> V[Vercel: the app]
    M --> Q[Supabase: new migrations]
    M -.by hand.-> E[Edge Functions]
    V --> R[Errors on people's phones<br>reach the owner's page]
    R -.-> B
```

Coffee facts are tested too. `npm run facts` compares 96 facts in the app with 67 outside sources and fails on a contradiction: **72 are confirmed, 24 accepted, 0 wrong.**

---

## Privacy and safety

- **Without an account**, recipes and ratings stay on the device.
- **The chat** sends the question, the taste and the last blends, never the name or mail. On Google's free plan the text may be used to improve its products, and [the app says so](js/privacy.js).
- **Anything about health** is remembered only after a yes. Numbers, mail and passwords are refused.
- **Photos** of bags and cups are read and not kept.
- **Errors** arrive without names or typed text.
- **Community:** report, block, limits per minute, and an owner who decides.
- **Leaving** deletes the account, the photos and everything written.

---

## How it grew

```mermaid
timeline
    title Hadota, December 2026
    1.0 : Questions and recipes : Learning from ratings : Chat, community, notifications : His voice, and names
    1.1 : One-tap rating : Brewing together : Caffeine : Beans at home and bag photos
    1.2 : Fixing the cup : Hands-free : Links and pictures : Monthly story : Report, block, privacy
    1.3 : He remembers : Fresh beans : Coffee of the day : Photo of the cup : Taste training
    1.4 : Coffee for guests, timed and live : Reminders that arrive by themselves
```

Every version, in words: [CHANGELOG.md](CHANGELOG.md).

---

## Run it yourself

```bash
git clone https://github.com/Worof/Hadota-AI-Barista-App.git
cd Hadota-AI-Barista-App
python3 -m http.server 8000      # then open http://localhost:8000
```

That is the whole app without accounts or a server. It never touches real people's data.

| To | Run |
|---|---|
| install the test tools | `npm ci` and `pip install playwright pillow && playwright install chromium` |
| check everything | `npm run test:all` |
| see the learning simulation | `npm run sim` |
| check the coffee facts | `npm run facts` |
| count the numbers and record the pictures again | `npm run sim && npm run readme` |

<details>
<summary><b>With your own accounts, chat and notifications</b></summary>
<br>

1. Make a free Supabase project. Run `supabase/schema.sql`, then the files in `supabase/migrations/` in order.
2. Put the project's address and its **publishable** key in `config.js`.
3. Publish `ask-hadota`, `read-bag`, `read-cup` and `send-push` with JWT checks off. Each one checks who is asking by itself.
4. Add the secret `LLM_KEY` in Supabase, never in the code. Optional: `LLM_MODELS`, and a second service with `LLM2_KEY`, `LLM2_URL`, `LLM2_MODELS`.
5. Open the `send-push` address once. It makes its own notification keys.
6. Add your account's id to `app_owners` to see the owner's page.

Step by step in Arabic: [docs/DEPLOY.ar.md](docs/DEPLOY.ar.md).

</details>

<details>
<summary><b>Where things are</b></summary>
<br>

```
index.html, style.css     the page and its look
engine.js, data.js        coffee rules, questions, learning, drinks and beans
brain.js, knowledge.js    answers without internet
gender.js                 speaking to a woman as a woman
backend.js                everything that is saved
hadota.js                 the character
js/                       one file for each feature
supabase/migrations/      the database, one numbered file for each change
supabase/functions/       chat, photos, notifications
tests/                    logic, database and browser tests
analytics/                does he really learn? the report
scripts/                  recordings, pictures of this page, facts, voice lines
docs/                     architecture, process, testing, handbook
```

</details>

---

## Honest limits

- **Not yet proven on real people.** The learning is shown in simulation. Real ratings are still too few.
- **The free AI plan has moods.** When the better models are busy, a smaller one answers, sometimes clumsily.
- **A photo cannot taste.** What he says about a cup is a guess, and he says that.
- **Bean descriptions are general.** A roaster or a tasting panel should review them before anyone sells by them.
- **Preparation times for guests are estimates.**
- **Caffeine numbers are estimates**, and nothing here is medical advice.
- **The shop is a list, not a store.** Buying the beans would need agreements with roasters.

---

## More to read

| | |
|---|---|
| [Handbook](docs/HANDBOOK.md) | why he picks what he picks, what is saved, how to change things, and what to do when something is wrong |
| [Architecture](docs/ARCHITECTURE.md) | how to add a feature without touching old code |
| [Process](docs/PROCESS.md) | how a change is planned, tested and published |
| [Learning](docs/LEARNING.md) · [Testing](docs/TESTING.md) · [Deploying](docs/DEPLOY.ar.md) | in Arabic |

Licensed under the [Mozilla Public License 2.0](LICENSE).

<div align="center"><sub>قهوة على مزاجك. وبالمصري.</sub></div>
