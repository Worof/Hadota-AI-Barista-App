/* "People with your taste liked": drinks this person has not rated yet. The server answers with drinks and how many people, never who, and with nothing until enough people have rated. */
let ALIKE = [];
const learnAlike = () => {
  if (!Backend.peopleLikeMe || !ACCT) return;
  Backend.peopleLikeMe()
    .then(l => {
      ALIKE = l.filter(x => drinkById(x.drink));
      if (ALIKE.length && page() === "home") render();
    })
    .catch(() => {}); // a suggestion that did not come is not an error for the user
};
on("auth", a => {
  ALIKE = [];
  if (a) learnAlike();
});
on("rated", () => setTimeout(learnAlike, 2000));
PLUG.home.push(() =>
  me() && ALIKE.length
    ? `<section class="sec"><h2>ناس ذوقهم زيك حبّوا</h2><div class="quick">${ALIKE.map(x => {
        const d = drinkById(x.drink);
        return `<button data-a="quick" data-s="${d.serve[0]}" data-id="${d.id}">${ic(d.serve[0])}<span>${A(d.name).replace(/\s*\(.*\)/, "")}<small class="mute">${x.n < 11 ? x.n + " ناس" : x.n + " واحد"}</small></span></button>`;
      }).join("")}</div></section>`
    : "",
);
