# What changed

One entry for each version people get. The number is in `package.json` and `js/errors.js` (a test keeps them the same).
Third number = fixes, second = something new, first = something old stops working.

## 1.5.1 (December 2026)
- Hadota says his jokes aloud: 22 new recordings in his own voice.

## 1.5.0 (December 2026)
- Hadota is funny: 18 jokes with 8 new moves when he is tapped, in a new order each time (dance, spin, sneeze, too much coffee, a dramatic faint, walking backwards, eyebrows, a proud moustache).
- He yawns, sometimes tells a joke by himself (only written), falls asleep when nobody is there, and complains when he is tickled too much.
- Whoever asked their phone for less motion sees none of the moves.

## 1.4.3 (December 2026)
- Notifications that were cut off on the way are sent again, up to five times. Before, one slow start of the server lost them, and they were seen only inside the app.
- The trial notification comes ten seconds later, so there is time to close the app. The page then says whether this device really showed it, and what to check if not.
- The bell counts only what is also sent to the phone. News of the app has its own place under the list.

## 1.4.2 (December 2026)
- In the live guide for guests, "wait about 21 minutes" now counts down.
- The learning simulation (`npm run sim`) runs again.
- A new README, with recordings and simulations made from the app itself (`npm run readme`).

## 1.4.1 (December 2026)
- Reminders arrive by themselves: after brewing on time (also at night), after "not made yet" again in three hours, and the coffee of the day at 9 for whoever allows notifications (three mornings without a visit, then it stops).
- The invitation to turn on notifications says what will come, and also shows after a blend.
- The notifications page lists the next reminders with their times.
- A guest's choice from the link reaches the host's phone. The owner can send news to everybody.

## 1.4.0 (December 2026)
**Coffee for guests, rebuilt**
- Every guest has a drink of their own: any of the app's drinks, hot or iced, sugar, milk, decaf. Written in one sentence with names, or picked. Regulars are remembered.
- Guests can choose for themselves from a link, without an account. Deleted after 3 days.
- One timed plan so everything is ready together, for the pots, burners and machine that person has: what can wait is started first, the Turkish is made last.
- Checks the beans at home, says what to make the night before, and guides live with a timer for each pot.

## 1.3.0 (December 2026)
**New**
- Hadota remembers what people tell him ("الموكا بوت بتاعتي ٣ فناجين", "مبحبش القرفة"), uses it in recipes and answers, and shows the list. Anything can be deleted, and its effect goes with it. Health is kept only after a yes.
- Beans at home: roast date, best days, grams left, and reminders.
- The coffee of the day: from taste, beans, weather and yesterday's caffeine, with a morning reminder for who wants it.
- A photo of the cup or the grind, for a careful guess at what to change.
- Coffee for guests: one plan with the amounts and the order.
- Taste training: four short lessons with a blind test.

## 1.2.1 (December 2026)
- Buttons are the person talking to Hadota, so they no longer turn feminine for a woman ("امسح حسابي", not "امسحي حسابي"). What he says to her still does.

## 1.2.0 (December 2026)
**New**
- Hadota fixes the cup, not only the blend: "bitter" or "sour" changes the grind, the time or the amount for that person's own brewing tool, one thing at a time, and remembers what worked.
- Hands-free brewing: "اللي بعدها", "ابدأ الوقت", "وقّف" (where the browser can listen).
- A recipe can be sent as a link and as a picture. The link has no name in it.
- The coffee story of a month, with a picture to share.
- "People with your taste liked": drinks only, and only after enough people have rated.
- Report and block in El Hakawateya. Three reports from three people hide something until the owner decides.
- A privacy page, and "delete my account".

**Inside**
- Limits on posts, comments, messages and tables per minute.
- The chat can have a second AI service as a backup (`LLM2_KEY`, `LLM2_URL`, `LLM2_MODELS`). Off until the three are set.

## 1.1.1 (December 2026)
- Hadota says "الوقت خلص!" when the brewing timer ends, and "اللي بعدها." after the first step.

## 1.1.0 (December 2026)
**New**
- Rate a cup in one tap on the first page, on every recipe, and from a reminder after the coffee.
- Brewing together: one step at a time, with a timer that keeps running on other pages.
- Today's caffeine, with a gentle note in the evening and past 400 mg.
- Beans at home: blends made only from them, and a photo of the bag is read for you.
- 👎 asks why. The owner has a page with errors, bad answers and totals.
- Errors on people's phones are reported, without any personal data.

**Better**
- Hadota's chat uses the best model for hard questions, and keeps general answers for 30 days.
- The test copy never touches real people's data.

**Inside**
- `app.js` became 17 files, one job each. The AI model is one swappable file. Style checks on every change.

## 1.0.0 (December 2026)
- The interview and blends, learning from ratings, chat, El Hakawateya, notifications, his voice, names, and speaking to women as women.
