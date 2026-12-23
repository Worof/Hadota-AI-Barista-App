// Text of a push message, and what to do with each device's answer. Plain JavaScript, tested by tests/functions.test.mjs.
/** a short name for a device, so a repeated send skips the ones that have it */
export const mark = (endpoint) => String(endpoint).slice(-24);
/** Sends to every device that does not have it yet. ok = the push service took it, gone = that registration no longer exists, refused = it will never take it like this, again = worth another try */
export async function deliver(devices, send, have = []) {
  const r = { ok: [], gone: [], refused: [], again: [] };
  await Promise.all((devices || []).filter((d) => !have.includes(mark(d.endpoint))).map(async (d) => {
    try { await send(d); r.ok.push(d.endpoint); } catch (e) {
      const c = e?.statusCode || 0, why = [c || "", String(e?.body || e?.message || "").slice(0, 120)].filter(Boolean).join(" ");
      if (c === 404 || c === 410) r.gone.push(d.endpoint); else (c >= 400 && c < 500 && c !== 408 && c !== 429 ? r.refused : r.again).push([d.endpoint, why]);
    }
  }));
  return r;
}
export const TRIAL = { title: "الإشعارات واصلة", body: "كده أي جديد هيوصلك وحدوتة مقفول.", url: "#alerts", tag: "trial" };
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
