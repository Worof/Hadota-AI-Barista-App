# What changed

One entry for each version people get. The number is in `package.json` and `js/errors.js` (a test keeps them the same).
Third number = fixes, second = something new, first = something old stops working.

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
