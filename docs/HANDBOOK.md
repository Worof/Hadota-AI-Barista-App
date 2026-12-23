# How Hadota works

The [README](../README.md) shows what Hadota is. This handbook explains **what he does with a cup of coffee, and why**, then where to look when you want to change something or something goes wrong.

The recipe, taste and tool tables here are not typed by hand. [A script](../scripts/handbook.mjs) runs the app's own code and writes them, and a test fails when they no longer match the app.

| I want to know… | |
|---|---|
| what happens from the first question to a better second cup | [1. One person, three cups](#1-one-person-three-cups) |
| why he picked those beans | [2. Choosing the beans](#2-choosing-the-beans) |
| where the grams and minutes come from | [3. Making the coffee](#3-making-the-coffee) |
| what the stars really change | [4. Learning](#4-learning) |
| who answers in the chat | [5. The chat](#5-the-chat) |
| what he remembers about people | [6. Memory](#6-memory) |
| how he knows the beans are ready | [7. Beans, caffeine and the coffee of the day](#7-beans-caffeine-and-the-coffee-of-the-day) |
| how seven coffees are ready together | [8. Coffee for guests](#8-coffee-for-guests) |
| when the phone rings, and why it did not | [9. Notifications](#9-notifications) |
| what happens to a bad post | [10. The community](#10-the-community) |
| what is saved, and where | [11. Data](#11-data) |
| **how to change something** | [12. Changing things](#12-changing-things) |
| **what to do when something is wrong** | [13. When something is wrong](#13-when-something-is-wrong) |
| which file does what | [14. Every file](#14-every-file) |

---

## 1. One person, three cups

Mohamed wants a **hot pour-over**. He likes balanced sourness and a light body, asks for **citrus and jasmine**, takes no sugar, and leaves the roast to Hadota.

| Cup 1 | He says what was wrong | Cup 2 | Cup 3 |
|:-:|:-:|:-:|:-:|
| <img src="handbook/cup-1.png" width="200" alt="First recipe: two Ethiopian beans and a Panama Geisha"> | <img src="handbook/opinion.png" width="200" alt="Buttons such as too sour, too heavy, bitter, just right"> | <img src="handbook/cup-2.png" width="200" alt="The change: one click finer"> | <img src="handbook/cup-3.png" width="200" alt="New blend: Peru, Brazil and Java"> |

<!-- app:cup-story -->

| Cup | Blend | Recipe | Grind | What the person said |
| --- | --- | --- | --- | --- |
| 1 | 40% Ethiopia Yirgacheffe, 40% Panama Geisha, 20% Ethiopia Sidamo | 15 g, 250 ml, 94 °C, 3 min | as usual | ★★☆☆☆ "too sour" |
| 2 | 40% Ethiopia Yirgacheffe, 40% Panama Geisha, 20% Ethiopia Sidamo | 15 g, 250 ml, 94 °C, 3 min | 1 click finer | ★★★☆☆ "too sour" |
| 3 | 50% Peru Chanchamayo, 25% Brazil Santos, 25% Java Estate | 15 g, 250 ml, 94 °C, 3 min | 2 clicks finer | ★★★★★ "just right" |

<!-- /app -->

What happened between the cups:

1. **After cup 1, the grind changed.** Sour coffee often means the water took too little from it. So the next pour-over is ground finer. He also noted "a little less sour", but the same beans were still the best match.
2. **After cup 2, the beans changed.** Two disappointing cups in a row weigh more than what Mohamed said at the start. Hadota stopped trusting "citrus and jasmine" and moved to softer, nuttier beans.
3. **After cup 3, he stays there.** Five stars make this kind of blend more likely next time.

That is the whole idea of the app: **start from coffee knowledge, then believe the person's cups more than the person's answers.** The next three chapters open each step.

## 2. Choosing the beans

### First, only the questions that matter

Each question knows when it is useful. Turkish coffee is never asked about body, and only drinks with milk are asked which milk.

<!-- app:questions -->

| Drink | Questions | Which |
| --- | --- | --- |
| Turkish coffee | 6 | serve, drink, sweetness, extras, roast, caffeine |
| Arabic coffee (Gulf style) | 5 | serve, drink, extras, roast, caffeine |
| Espresso | 12 | serve, drink, tool, strength, acidity, body, aroma, flavours, sweetness, extras, roast, caffeine |
| Pour-over (V60) | 11 | serve, drink, strength, acidity, body, aroma, flavours, sweetness, extras, roast, caffeine |
| Latte | 11 | serve, drink, tool, strength, aroma, flavours, milk, sweetness, extras, roast, caffeine |

<!-- /app -->

The person can also skip all of them and write "عايز لاتيه ساقع بالكراميل" in the chat.

### Then every bean gets points

The answers become a target, and each of the 25 beans is compared with it. This is Mohamed's first cup. The beans in bold went into it:

<!-- app:cup-score -->

Target: sourness **2** of 3, body **1** of 3, roast **light**.

| Bean | Sour | Body | Tastes of | Points |
| --- | --- | --- | --- | --- |
| **Ethiopia Yirgacheffe** | 3 | 1 | jasmine, citrus, black tea, honey | **12.8** |
| **Panama Geisha** | 3 | 1 | jasmine, tropical fruit, citrus, black tea | **12.8** |
| **Ethiopia Sidamo** | 3 | 2 | berry, citrus, honey | **9.6** |
| El Salvador Pacamara | 2 | 2 | caramel, milk chocolate, citrus | **9.6** |
| Kenya AA | 3 | 2 | berry, citrus, winey | **8.4** |
| … |  |  |  |  |
| Vietnam Robusta | 0 | 3 | dark chocolate, malt, smoky, earthy | **1.6** |

<!-- /app -->

| What earns points | Up to |
|---|--:|
| a flavour he asked for, for each one | 2.2 |
| a flavour family he asked for, for each one | 1.2 |
| sourness close to the target | 3 |
| body close to the target | 3 |
| the bean is sold in the wanted roast | 1.2 |
| the region he asked for | 3.5 |
| the species he asked for | 6 |

Caffeine wishes, milk, and what he said he likes or dislikes add or remove a little more. The Gulf style has its own rules: arabica, light, from Africa or Arabia.

### Then three beans make a blend

The best bean leads, the next two support it, and the shares are rounded to 5%. Hadota builds one such blend around **every** bean, so there are 25 candidates. A new person gets the one with the most points. Someone he knows gets the one he believes they will enjoy most ([chapter 4](#4-learning)).

**If beans at home are listed, only those are used**, in the roast that is written on the bag.

In code: `nextQuestion`, `scoreBean`, `recommendBlend` in [`engine.js`](../engine.js).

## 3. Making the coffee

### The starting recipe

<!-- app:dose -->

| Tool | Grind | Coffee | Water | Heat | Time |
| --- | --- | --- | --- | --- | --- |
| Kanaka (Turkish pot) | extra fine (powder) | 7 g | 70 ml |  | 3 min |
| Dallah (Gulf pot) | medium | 25 g | 500 ml |  | 15 min, 8 small cups |
| Espresso machine | fine | 9 g | 30 ml in the cup | 93 °C | 30 s |
| Moka pot | medium-fine | 8 g | 90 ml |  | 4 min |
| AeroPress | medium-fine | 15 g | 225 ml | 93 °C | 2 min |
| French press | coarse | 15 g | 240 ml | 94 °C | 4 min |
| Pour-over | medium | 15 g | 250 ml | 94 °C | 3 min |
| Cold brew | coarse | 40 g | 320 ml |  | 14 h |
| Phin | medium-fine | 20 g | 100 ml | 92 °C | 5 min |

<!-- /app -->

"Light" uses less coffee and "strong" more: 10% and 15% for filter and pot coffee, a shot less or more for espresso drinks. If he knows the size of the person's own pot, the recipe fits that pot. These numbers are compared with outside sources by `npm run facts`.

### Fixing it after a complaint

One complaint changes **one** thing, for that tool only, and it stays for the next cup:

<!-- app:cure -->

| Tool | Bitter | Sour | Weak | Too strong |
| --- | --- | --- | --- | --- |
| Kanaka (Turkish pot) | shorter | longer | more coffee | less coffee |
| Dallah (Gulf pot) | shorter | longer | more coffee | less coffee |
| Espresso machine | grind 1 click coarser | grind 1 click finer | shorter shot | longer shot |
| Moka pot | grind 1 click coarser | grind 1 click finer | grind 1 click finer | grind 1 click coarser |
| AeroPress | shorter | longer | more coffee | less coffee |
| French press | shorter | longer | more coffee | less coffee |
| Pour-over | grind 1 click coarser | grind 1 click finer | more coffee | less coffee |
| Cold brew | grind 1 click coarser | grind 1 click finer | more coffee | less coffee |
| Phin | grind 1 click coarser | grind 1 click finer | more coffee | less coffee |

<!-- /app -->

- If the next complaint is the opposite one, he went too far, so he goes back **half** a step.
- He never moves more than 3 clicks, 30% of the time or 12% of the coffee.
- «رجّعها للمعتاد» puts everything back.

A complaint about taste also moves the taste itself, for the next **blend**:

<!-- app:tags -->

| The person says | Next blend | By |
| --- | --- | --- |
| حامضة زيادة (too sour) | less sour | 0.5 level |
| مش حامضة كفاية (not sour enough) | more sour | 0.5 level |
| تقيلة زيادة (too heavy) | lighter body | 0.5 level |
| خفيفة زيادة (too light) | fuller body | 0.5 level |
| مُرّة أو محروقة (bitter or burnt) | lighter roast | 0.5 level |
| باهتة ومش غامقة كفاية (pale, not dark enough) | darker roast | 0.5 level |
| حلوة زيادة (too sweet) | less sweet beans | 0.5 level |
| مش حلوة كفاية (not sweet enough) | sweeter beans | 0.5 level |
| مظبوطة بالظبط (just right) | stays |  |

<!-- /app -->

It can never move more than 1.5 levels, so one bad day does not ruin a profile.

### Brewing with him

He shows one step at a time and counts where the coffee has to wait. With wet hands you can say «اللي بعدها», «ابدأ الوقت» or «وقّف». The microphone is off until you tap it.

In code: `doseFor` in [`engine.js`](../engine.js), [`dialin.js`](../js/dialin.js), [`brew.js`](../js/brew.js), [`hands.js`](../js/hands.js).

## 4. Learning

Every blend is described by **12 numbers**: acidity, body, sweetness, caffeine, seven flavour families and roast. Each rating tells him whether that mix of numbers was good for **this** person. Three stars count as neutral, five as +1, one as −1.

```mermaid
flowchart LR
  A[25 candidate blends] --> B[Points from the coffee rules]
  A --> C[What this person's stars say]
  A --> D[A little curiosity]
  B --> E{Add them up}
  C --> E
  D --> E
  E --> F[The blend he makes] --> G[Stars and words] --> C
```

<!-- app:learner -->

| Setting | Value | Meaning |
| --- | --- | --- |
| `cand` | 25 | blends compared for every recipe |
| `gain` | 8 | how loudly the stars speak against the rules |
| `ramp` | 3 | ratings until he is trusted fully |
| `alpha` and `bonus` | 0.35 and 0.6 | how curious he is about blends he knows little about |

<!-- /app -->

- **No ratings yet:** only the coffee rules speak. When at least 5 people have rated, a new account starts from what they liked on average.
- **1 or 2 ratings:** a mix of both.
- **3 or more:** the person's own cups count fully.
- **Changing a rating** replaces the old one. It is not counted twice.

One account in ten gets no personal learning. That is on purpose: comparing the two groups is the only honest way to know whether learning helps real people. Set `HOLDOUT = 0` in [`core.js`](../js/core.js) to stop the comparison.

<img src="handbook/taste.png" width="200" align="right" alt="What Hadota noticed about the person's taste">

The person can see what he understood under «وصفاتي وذوقي».

**"People with your taste liked"** is something else. It appears when 10 people have at least three liked cups each, and suggests a drink only if 3 different people liked it. It never says who.

The formula and the simulation are in the [README](../README.md#does-he-really-learn), and the report for real ratings is in [`analytics/`](../analytics).

In code: `learn`, `stats` and `REC_CFG` in [`engine.js`](../engine.js), [`alike.js`](../js/alike.js).

<br clear="right">

## 5. The chat

<img src="handbook/chat.png" width="200" align="right" alt="An answer about bitter coffee, with its sources">

Two brains can answer:

| | On the phone | On the server |
|---|---|---|
| Who gets it | everybody | signed-in people |
| Needs internet | no | yes |
| How it answers | picks from 65 checked answers | writes its own, from the same 65 answers and the app's drinks and beans |
| Limit | none | 40 questions a day |
| Good at | known questions, orders | long questions, several at once, follow-ups |

The server tries a strong model first for hard questions and the light one first for easy ones. If a model is busy or silent for 7 seconds, the next one starts, and the first good answer wins. **If nothing comes back, the phone answers**, so a person never sees an error.

Questions about pregnancy or the heart get the reviewed answer, not a written one.

General questions such as "what is arabica?" are kept for 30 days without the question's text or anything about the person, so the next one gets the answer at once.

👎 saves the question and the answer for the owner's page. That is the best list of what to teach him next.

In code: [`brain.js`](../brain.js), [`knowledge.js`](../knowledge.js), [`chat.js`](../js/chat.js), [`ask-hadota`](../supabase/functions/ask-hadota), [`llm.js`](../supabase/functions/_shared/llm.js).

<br clear="right">

## 6. Memory

<img src="handbook/memory.png" width="200" align="right" alt="The list of what Hadota remembers, each with a forget button">

He keeps the person's **own sentences**, up to 40. What a sentence changes is worked out from the sentence each time, so deleting it takes away its effect too. Nothing is hidden behind the list.

<!-- app:facts -->

| Said in the chat | In English | What changes |
| --- | --- | --- |
| الموكا بوت بتاعتي ٦ فناجين | my moka pot makes 6 cups | recipes fit a 6-cup moka pot |
| الفرنش بريس بتاعي ٦٠٠ مل | my French press holds 600 ml | recipes fit a 600 ml french press |
| مبحبش القرفة | I don't like cinnamon | no cinnamon |
| بحب الشوكولاتة | I love chocolate | leans to chocolate |
| عندي حساسية من اللبن | I'm allergic to milk | milk becomes oat milk, with a warning where milk is part of the drink. Asks before keeping it |
| بشتغل بالليل | I work at night | nothing in the recipe; he knows it when you talk |
| رقمي ٠١٢٣٤٥٦٧٨٩ | my number is 0123456789 | refused, never saved |

<!-- /app -->

- A new pot replaces the old one.
- Questions ("do you like cinnamon?") and today's wishes ("I want it iced") are not kept.
- An allergy warning is a help, not a guarantee.

In code: `factDo` and `known` in [`memory.js`](../js/memory.js).

<br clear="right">

## 7. Beans, caffeine and the coffee of the day

| Beans at home | Coffee of the day | Caffeine |
|:-:|:-:|:-:|
| <img src="handbook/shelf.png" width="200" alt="A bag that still has to rest, with the grams left"> | <img src="handbook/today.png" width="200" alt="One suggestion with the reasons for it"> | <img src="handbook/caffeine.png" width="200" alt="146 of 400 mg today"> |

**Beans.** Fresh coffee needs a few days after roasting. Every cup takes its grams out of the bag, and he says so when about three cups are left.

<!-- app:fresh -->

| Roast | Rest | At its best |
| --- | --- | --- |
| Light | 9 days | day 9 to 30 |
| Medium | 6 days | day 6 to 30 |
| Medium-dark | 5 days | day 5 to 30 |
| Dark | 4 days | day 4 to 30 |
| Already ground | none | until day 14 |

<!-- /app -->

**Coffee of the day.** One suggestion until 6 pm, for whoever has made at least one blend. It is worked out on the phone. He looks at the ratings, the tools, yesterday's drinks, what is at home and the weather: from 28 °C iced drinks go up, at 17 °C or less hot ones do. After a heavy caffeine day, or from 3 pm, he suggests a gentler cup. The weather is asked for a **city the person picks**, never for their location.

**Caffeine.** An estimate: 7 mg for each gram of arabica, twice that for robusta. The line at 400 mg a day is EFSA's advice for healthy adults. A coffee day ends at 4 in the morning, not at midnight. This is not medical advice.

In code: [`fresh.js`](../js/fresh.js), [`shelf.js`](../js/shelf.js), [`today.js`](../js/today.js), [`caffeine.js`](../js/caffeine.js).

## 8. Coffee for guests

| Who wants what | The plan |
|:-:|:-:|
| <img src="handbook/guests-list.png" width="200" alt="Five guests, read from one sentence"> | <img src="handbook/guests-plan.png" width="200" alt="A timed plan from 7:26 to 7:55"> |

1. **Read the order.** "ماما تركي سادة، أحمد لاتيه ساقع، ٣ ضيوف قهوة عربي" becomes five guests. Or they choose from a link themselves, without an account.
2. **Share the pots.** Same drink, same sugar, same pot, as far as the person's pots go.
3. **Plan backwards from serving time.** What suffers most from waiting is made last:

<!-- app:stations -->

| Made | Tool | Hands before | Works alone | Hands after |
| --- | --- | --- | --- | --- |
| first | Dallah (Gulf pot) | 2 min | 15 min | 2 min |
|  | French press | 2 min | 4 min | 1 min |
|  | Phin | 1 min | 5 min | 0.5 min |
|  | Moka pot | 2 min | 4 min | 1 min |
|  | Pour-over | 4 min | no |  |
|  | AeroPress | 3 min | no |  |
|  | Espresso machine | 1.5 min | no |  |
| last | Kanaka (Turkish pot) | 4 min | no | 0.5 min |

<!-- /app -->

4. **One pair of hands.** Two jobs never need you at the same moment, and there are never more pots on the fire than burners. While the Arabic coffee boils alone, something else gets done.
5. **Host live.** One step at a time, with an alarm for every pot that works by itself. A guest who comes late does not move the steps in front of you.

The minutes of hands are estimates. A guest link takes up to 30 people and is deleted from the server after 3 days.

In code: [`party.js`](../js/party.js) thinks, [`guests.js`](../js/guests.js) shows, [`host.js`](../js/host.js) guides, [`invite.js`](../js/invite.js) is the link.

## 9. Notifications

| What | When |
|---|---|
| rate your coffee | 25 minutes after brewing together (15 hours for cold brew), or an hour after a blend. "Not made yet" asks again after 3 hours |
| your beans are at their best | on that day |
| your beans are running out | once for each bag, at 6 pm |
| coffee of the day | at the hour the person picked, 9 am at first. Stops after 3 mornings without a visit |
| a guest chose | at once |
| likes, comments, replies, table requests | at once |
| news from the owner | when it is sent from `#owner` |

Three rules decide whether the phone rings:

1. **Night is quiet.** Rating and bean reminders between 11 pm and 9 am wait until 10 am. A rating reminder within half an hour of brewing still comes, because that person is awake.
2. **Muted means muted.** Each kind can be switched off, and blocked people never cause one.
3. **The phone must have agreed.** Notifications are allowed for each device separately. On an iPhone, Hadota has to be on the Home Screen first.

**From the server to the screen.** The database asks `send-push` to send. If that is not confirmed within a minute, it is sent again, up to five times, unless it was read or is three hours old. Google or Apple accepting it does not mean the phone showed it, so the phone itself reports back when it does. The trial on the notifications page uses this to say what happened on *this* device.

Planned reminders are checked every 5 minutes, so they can be a few minutes late. The person can see what is coming on the notifications page.

In code: [`alerts.js`](../js/alerts.js), migrations [009](../supabase/migrations/009_reports_reminders_owner.sql), [011](../supabase/migrations/011_nudges.sql), [013](../supabase/migrations/013_reminders_that_arrive.sql) and [014](../supabase/migrations/014_push_until_it_arrives.sql), [`send-push`](../supabase/functions/send-push).

## 10. The community

<img src="handbook/community.png" width="200" align="right" alt="Two posts in the public feed">

**The feed** is for everybody with an account. **Tables** are small groups of 2 to 12 with their own chat and posts. A newcomer gets a seat only when **every** member says yes, and one "no" is enough to refuse.

| To keep it nice | |
|---|---|
| In one minute, one person can send | 5 posts, 10 comments, 20 messages, open 3 tables |
| Reported by 3 different people | hidden until the owner decides |
| The owner says "keep it" | later reports cannot hide it again |
| Blocked somebody | you do not see them, and they cannot notify you |

These rules live in the database, not in the app. Changing the app on your own phone does not get around them.

In code: [`community.js`](../js/community.js), [`safety.js`](../js/safety.js), migrations [002](../supabase/migrations/002_social_and_requests.sql) and [010](../supabase/migrations/010_safety_and_taste.sql).

<br clear="right">

## 11. Data

**Without an account** everything stays on the device. **With an account** a copy goes to Supabase, so the recipes are on every device.

| Leaves the phone | Goes to | Not sent |
|---|---|---|
| a chat question, the talk before it, taste, last blends, what he remembers | an AI service (Google) | name, mail |
| a photo of a bag, a cup or the grind | the same service | it is not stored by us |
| a rating, as 12 numbers and the drink | our database | the person's words |
| the chosen city | Open-Meteo | the person's location |
| an error: message, file, page, version, browser | our database | name, account, anything typed |
| speech, only after tapping the microphone | the browser's maker, in some browsers | |

The 32 tables, by what they are for:

| For | Tables |
|---|---|
| the person | `profiles`, `user_data`, `usage_quota`, `events`, `feedback` |
| learning | `recipe_ratings`, `answer_feedback` |
| the chat | `knowledge`, `chat_answers` |
| community | `posts`, `post_likes`, `post_comments`, `tables`, `table_members`, `table_requests`, `table_votes`, `messages`, `topics` |
| safety | `blocks`, `reports`, `media_trash` |
| notifications | `notifications`, `notification_prefs`, `push_subscriptions`, `rate_reminders`, `nudges`, `app_updates` |
| guests | `parties`, `party_picks` |
| running the app | `app_owners`, `app_errors`, `app_secrets` |

Each table has row-level security, so the database itself checks who may see each row. The key in `config.js` is meant to be public.

What people are told is written in [`privacy.js`](../js/privacy.js). **When a feature starts sending something new, change that page in the same pull request.**

## 12. Changing things

Every change goes: branch → tests → pull request → merge. Merging publishes the **app** (Vercel) and new **database files** (Supabase). It does **not** publish server functions.

| To change | Do this |
|---|---|
| a drink | a line in `DRINKS` in [`engine.js`](../engine.js), `npm run catalog`, then publish `ask-hadota` |
| a bean | a line in `BEANS`, `npm run catalog`, then publish `ask-hadota` and `read-bag` |
| a checked answer | [`knowledge.js`](../knowledge.js) with its source, raise the number of `OUT` in [`seed_knowledge.mjs`](../scripts/seed_knowledge.mjs), then `npm run brain:train` |
| his manners in the chat | `PERSONA` in [`ask-hadota/core.js`](../supabase/functions/ask-hadota/core.js), then publish it |
| grams, water, minutes | `doseFor` in [`engine.js`](../engine.js), then `npm run facts` |
| a page or a feature | one new file in `js/`: [how to](ARCHITECTURE.md) |
| the database | a **new** numbered file in `supabase/migrations`. Never edit one that already ran |
| "what is new" in the app | a line in `NEWS` in [`alerts.js`](../js/alerts.js) |
| a joke or a trick | a line in [`jokes.js`](../jokes.js): one sentence, never "you". A new move is a `.m-name` in `style.css` and its length in `MS` in [`hadota.js`](../hadota.js) |
| a line he says aloud | `npm run voice:lines` lists every line. Record it, then add it to `assets/voice/manifest.json` |
| any file the phone loads | raise `V` in [`sw.js`](../sw.js), and the version in `package.json` and `js/errors.js` |

After changing coffee rules, run `npm run handbook`. The tables here are written again.

**Publishing a function:** `supabase functions deploy <name> --no-verify-jwt`

**Switches,** in Supabase → Edge Functions → Secrets:

| Secret | What it does | Without it |
|---|---|---|
| `LLM_KEY` | the AI service for the chat and the photos | the phone answers, photos are off |
| `LLM_MODELS` | which models, best first | three Gemini models |
| `LLM2_KEY`, `LLM2_URL`, `LLM2_MODELS` | a second service when the first gives nothing | no backup |
| `CHAT_PER_DAY`, `BAG_PER_DAY`, `CUP_PER_DAY` | daily limits for each person | 40, 5, 5 |

## 13. When something is wrong

Start with **`#owner`** in the app. It shows errors from people's phones, answers they did not like, and reports.

| What you see | Look at |
|---|---|
| **No notification arrives** | Is it allowed on *this* device? On an iPhone, is Hadota on the Home Screen? Then send a trial from the notifications page and close the app. The page says whether the device showed it, and what to check if it did not. In the database, `push_subscriptions` has `sent_at` (Google or Apple took it), `shown_at` (it was on the screen) and `fail`. |
| **The chat suddenly gives short, simple answers** | The phone is answering. The 40 questions are used up, or the AI service is busy. See Supabase → Edge Functions → `ask-hadota` → Logs. |
| **He is silent** | The sound button at the top. Browsers allow sound only after a tap. |
| **A phone still shows the old version** | Close the app and open it again, online. If it stays, `V` in `sw.js` was not raised. |
| **A new function does nothing** | It was merged but not published. See chapter 12. |
| **A recipe looks strange** | Is there something under «البن اللي عندي»? Then only those beans are used. Otherwise look at «حدوتة لاحظ إيه على ذوقك» and the memory list. |
| **Tests pass here and fail on GitHub** | GitHub runs in another time zone. Give the test a fixed time with `+02:00`. |
| **The app is broken for everybody** | Vercel → Deployments → the last good one → Instant Rollback. Fix it afterwards. |

<img src="handbook/owner.png" width="200" alt="The owner's page: accounts, questions, ratings, votes, and news to send">

To open this page, add your user id to `app_owners`: [how to](PROCESS.md).

## 14. Every file

The base: [`engine.js`](../engine.js) knows coffee, [`data.js`](../data.js) holds the texts, [`brain.js`](../brain.js) and [`knowledge.js`](../knowledge.js) answer on the phone, [`backend.js`](../backend.js) saves, [`gender.js`](../gender.js) speaks to women as women, [`hadota.js`](../hadota.js) moves the character, [`jokes.js`](../jokes.js) has his jokes. The rest is one job for each file:

<!-- app:files -->

| File | Its job |
| --- | --- |
| [`account.js`](../js/account.js) | Sign in and out |
| [`alerts.js`](../js/alerts.js) | Notifications: the list, the bell, and push messages to the phone |
| [`alike.js`](../js/alike.js) | "People with your taste liked": drinks this person has not rated yet |
| [`blend.js`](../js/blend.js) | From questions to a finished cup: the interview, the recipe, the stars and what he learns from them |
| [`brew.js`](../js/brew.js) | Brewing together: one big step at a time, a timer where the coffee has to wait, and a sound when it is time |
| [`caffeine.js`](../js/caffeine.js) | Today's caffeine: an estimate, not a measurement and not medical advice |
| [`chat.js`](../js/chat.js) | Ask Hadota: the conversation |
| [`community.js`](../js/community.js) | El Hakawateya: tables, chat, posts and comments |
| [`core.js`](../js/core.js) | The base every other file stands on: small helpers, the saved data, device settings, icons, page pieces and messages |
| [`dialin.js`](../js/dialin.js) | Fixing the cup, not only the blend: "bitter", "sour", "weak" and "heavy" change ONE thing in how this person brews with this tool, and the change stays for the next cup |
| [`errors.js`](../js/errors.js) | Error reports |
| [`fresh.js`](../js/fresh.js) | How old the beans are and how much is left |
| [`guests.js`](../js/guests.js) | The page of coffee for guests: who wants what, the kitchen, what to prepare and when |
| [`guide.js`](../js/guide.js) | The coffee guide, and what the server knows that this copy of the app does not |
| [`hands.js`](../js/hands.js) | Brewing with wet hands: "اللي بعدها", "ابدأ الوقت", "وقّف" |
| [`home.js`](../js/home.js) | The first page, the menu, favourites, one recipe, and my recipes and taste |
| [`host.js`](../js/host.js) | Hosting live: one thing to do at a time, with an alarm for each pot that is working by itself |
| [`invite.js`](../js/invite.js) | Guests choose for themselves: the host sends a link (#pick/code), and each choice shows up on the host's list |
| [`main.js`](../js/main.js) | Starts the app: which page is open, what a tap does, the splash screen |
| [`memory.js`](../js/memory.js) | What people tell Hadota about themselves, kept as their own sentences in u.facts |
| [`owner.js`](../js/owner.js) | The owner's page (#owner): errors on people's phones, the answers they did not like, and a few totals |
| [`party.js`](../js/party.js) | The thinking behind coffee for guests: reading an order, and turning it into one timed plan |
| [`photo.js`](../js/photo.js) | A photo of the cup or of the grind -> a careful guess at what to change |
| [`privacy.js`](../js/privacy.js) | What is saved, who sees it and how to delete it, in plain words |
| [`rate.js`](../js/rate.js) | Rating in one tap: a card on the first page for the last cup, stars on every recipe, and a reminder after the coffee |
| [`safety.js`](../js/safety.js) | Keeping El Hakawateya a nice place: report something, stop seeing somebody, and the owner's list of what was reported |
| [`share.js`](../js/share.js) | A recipe as a link and as a picture |
| [`shelf.js`](../js/shelf.js) | The beans at home |
| [`shop.js`](../js/shop.js) | Beans: browse, one bean, the shopping list |
| [`story.js`](../js/story.js) | The coffee story of a month: what was made, what was drunk, what was loved and how the taste moved |
| [`today.js`](../js/today.js) | The coffee of the day: one suggestion from the taste, the beans at home, the weather and yesterday's caffeine |
| [`train.js`](../js/train.js) | Taste training: a few minutes each with things from the kitchen |
| [`voice.js`](../js/voice.js) | Everything Hadota says and hears: the typed caption, the recordings, the cafe sound, the microphone |

<!-- /app -->

---

Next: [adding a feature](ARCHITECTURE.md) · [from an idea to people's phones](PROCESS.md) · in Arabic: [learning](LEARNING.md), [testing](TESTING.md), [deploying](DEPLOY.ar.md)
