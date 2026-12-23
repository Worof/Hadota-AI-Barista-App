// Which server the app talks to. Fill "live" from Supabase > Project Settings > API (the publishable key is meant to be public; RLS protects the data).
// The test copy (your computer, and the link Vercel makes for every branch) never touches real people's data. To give it a server of its own, fill "test".
(() => {
  const live = { supabaseUrl: "https://cmedbpimqbkrzrlejrcu.supabase.co", supabaseKey: "sb_publishable_vcGXb_8fB4nd4q9J-tLHaA_iDilZjGO" };
  const test = { supabaseUrl: "", supabaseKey: "" };
  const h = location.hostname, isTest = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(h) || /(-git-|-[a-z0-9]{9}-)[a-z0-9-]*\.vercel\.app$/.test(h);
  window.HADOTA_CONFIG = { ...(isTest ? test : live), env: isTest ? "test" : "live" };
})();
