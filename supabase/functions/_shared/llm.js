// The only file that knows how to talk to an AI model. Any service with an OpenAI-style address works: change LLM_URL, LLM_MODELS and LLM_KEY, not the code.
/** Try the models in order without waiting on a slow one: a failure starts the next at once, silence starts it after `wait` ms, and the first good answer wins.
 *  When all are busy they get one more round. call(model, signal) resolves to an answer, or throws (error.fatal = stop everything). */
export function relay(models, call, { wait = 7000, total = 40000, pause = 1500, rounds = 2, slow = () => {} } = {}) {
  const queue = Array.from({ length: rounds }, () => models).flat(), stop = new AbortController(), why = [];
  return new Promise((done) => {
    let i = 0, live = 0, over = false, timer;
    const end = (v) => { if (over) return; over = true; clearTimeout(timer); clearTimeout(limit); done({ ...v, why: why.join(", ") }); stop.abort(); };
    const limit = setTimeout(() => { why.push("out of time"); end({}); }, total);
    const next = () => {
      clearTimeout(timer); if (over) return;
      if (i >= queue.length) { if (!live) end({}); return; }
      const model = queue[i++]; live++;
      timer = setTimeout(() => { slow(model); next(); }, wait);
      Promise.resolve().then(() => call(model, stop.signal)).then((value) => end({ model, value }), (e) => {
        live--; if (over) return; why.push(model + " " + (e?.message || e)); if (e?.fatal) return end({});
        clearTimeout(timer); timer = setTimeout(next, i >= models.length && i % models.length === 0 ? pause : 0);
      });
    };
    next();
  });
}

/** Which models to try, in order. `models` runs from the best to the lightest. */
export const order = (models, best) => (best ? models : [...models].reverse());
/** provider({key, url, models}).ask(messages, read, {best, max}) -> {model, value, usage, why}. read(text) turns the reply into a value; nothing = try the next model.
 *  A model that says its allowance is used up, or that kept us waiting, rests for a while instead of being asked again every time. */
const REST = new Map();
export function provider({ key, url, models, go = fetch, log = console.error }) {
  return { models, light: models.length > 1 ? models.at(-1) : "", async ask(messages, read, { best = true, max = 4000, ...pace } = {}) {
    const got = await relay(order(models, best), async (model, signal) => {
      if ((REST.get(model) || 0) > Date.now()) throw new Error("resting");
      const r = await go(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + key }, signal, body: JSON.stringify({ model, max_tokens: max, reasoning_effort: "low", response_format: { type: "json_object" }, messages }) });
      if (!r.ok) {
        const t = await r.text(); log("model", model, r.status, t.slice(0, 300));
        if (r.status === 429) REST.set(model, Date.now() + (/PerDay/i.test(t) ? 36e5 : 6e4));
        throw Object.assign(new Error(String(r.status)), { fatal: r.status === 401 });
      }
      const d = await r.json(), value = read(d?.choices?.[0]?.message?.content);
      if (!value) throw new Error("empty " + (d?.choices?.[0]?.finish_reason || ""));
      REST.delete(model); return { value, usage: d.usage };
    }, { slow: (m) => REST.set(m, Date.now() + 18e4), ...pace });
    return { model: got.model, value: got.value?.value, usage: got.value?.usage, why: got.why };
  } };
}

/** Two services as one. The second is asked only when the first gave nothing, and only with `spare()`: a shorter set of messages, because free services take less at a time.
 *  A question without `spare` (a photo) stays with the first. */
export function backup(first, second) {
  if (!first || !second) return first;
  return { ...first, async ask(messages, read, { spare, ...o } = {}) {
    const got = await first.ask(messages, read, spare ? { total: 22000, ...o } : o); if (got.value || !spare) return got;
    const more = await second.ask(spare(), read, { max: 1500, rounds: 1, total: 15000 });
    return { ...more, why: [got.why, more.why].filter(Boolean).join(" | ") };
  } };
}
