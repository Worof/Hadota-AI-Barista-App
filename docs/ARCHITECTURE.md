# How the code is organised

Plain JavaScript files loaded in order by `index.html`. They share one scope, so there is no build step.

## One job per file
| File | Its job |
|---|---|
| `js/errors.js` | catches and reports errors; loaded first |
| `engine.js`, `data.js` | coffee rules, drinks, beans, all fixed texts. No screen, no network |
| `brain.js`, `knowledge.js`, `brain-model.js` | answers on the phone, without internet |
| `gender.js` | turns his words feminine |
| `backend.js` | everything that is saved: Supabase, preview, or this device only |
| `hadota.js`, `jokes.js` | the character: where he stands, how he moves, and what he jokes about |
| `js/core.js` | helpers, saved data, icons, messages, and the plug-in places below |
| `js/voice.js` | what he says and hears |
| `js/blend.js` | questions → recipe → what he learns |
| `js/home.js`, `shop.js`, `guide.js`, `chat.js`, `community.js`, `alerts.js`, `account.js` | one page or section each |
| `js/rate.js`, `caffeine.js`, `brew.js`, `shelf.js`, `owner.js`, `dialin.js`, `hands.js`, `share.js`, `story.js`, `alike.js`, `safety.js`, `privacy.js`, `memory.js`, `fresh.js`, `today.js`, `photo.js`, `party.js` (the plan) with `guests.js`, `host.js`, `invite.js` (its pages), `train.js` | one feature each |
| `js/main.js` | opens the right page and starts the app; loaded last |

## Adding something without editing old code
A feature is one new file, plus its line in `index.html` and `sw.js` (a test checks both).

| To add | Write |
|---|---|
| a page `#tea` | `V.tea = () => html`, and `ON.tea = () => {}` for work after it is drawn |
| a button | `data-a="pour"` and `Object.assign(ACT, { pour(button) {} })` |
| a piece on an existing page | `PLUG.home.push(() => html)`; places: `home`, `ask`, `recipe`, `brew`, `bean`, `more`, `context` |
| a reaction to something | `on("rated", cup => {})`; news: `auth`, `blend`, `cooked`, `rated` |
| a kind of chat answer | one line in `REPLY` (`js/chat.js`) |
| a drink or a bean | one line in `DRINKS` or `BEANS` (`engine.js`), then `npm run catalog` |
| brewing times | one line in `WAITS` (`js/brew.js`) |

## Parts that can be swapped
| Part | Its promise | To change it |
|---|---|---|
| AI model | `ask(messages, read, options) → {value, model}` in `supabase/functions/_shared/llm.js` | secrets `LLM_URL`, `LLM_MODELS`, `LLM_KEY` (backup service: `LLM2_...`); other code stays |
| Data store | the methods checked in `tests/product.test.mjs` | write one more object in `backend.js` |
| Voice | `speak(text)` in `js/voice.js`; new sentences from `Backend.voice` | that function, or `supabase/functions/hadota-voice` |

The app checks that an optional method exists before using it (`if (Backend.remind)`), so a store without a server still works.
