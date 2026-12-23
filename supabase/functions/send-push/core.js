// Text of a push message. Plain JavaScript, tested by tests/functions.test.mjs.
const others = (n) => (n > 2 ? ` و${n - 1} كمان` : n === 2 ? " وواحد كمان" : "");
export function message(n, actor) {
  const who = actor || "حد", b = n.body ? "«" + String(n.body).slice(0, 90) + "»" : "";
  const url = n.kind === "rate" || n.kind === "today" ? "#home" : n.kind === "beans" ? "#shelf" : n.kind === "guest" ? "#guests" : n.post_id ? "#post/" + n.post_id : n.table_id ? "#table/" + n.table_id : "#alerts";
  const t = {
    like: [who + others(n.n) + " عجبهم منشورك", b], comment: [who + " علّق على منشورك", b], reply: [who + " علّق على منشور انت معلّق عليه", b], repost: [who + " أعاد نشر منشورك", b],
    join: [who + " عايز ينضم للترابيزة", b + " مستنية موافقتك"], joined: ["اتقبلت في الترابيزة", b + " اتفضل اقعد"], declined: ["طلب الانضمام ماتقبلش", b], table_post: [who + " نشر في ترابيزتك", b], update: ["جديد في حدوتة", String(n.body || "")], guest: [String(n.body || "ضيف") + " اختار قهوته", "شوفها في قهوة الضيوف"], beans: ["البن اللي عندك", String(n.body || "")], today: ["قهوة النهارده", String(n.body || "")], rate: ["قهوتك طلعت إزاي؟", b + " قيّمها بدوسة واحدة"],
  }[n.kind] || ["حدوتة", b];
  if (n.kind === "like" && !(n.n > 1)) t[0] = who + " عجبه منشورك";
  return { title: t[0], body: t[1], url, tag: n.kind + "-" + (n.post_id || n.table_id || n.id) };
}
