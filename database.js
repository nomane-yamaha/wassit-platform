// DATABASE: saves and reads the data.
// Demo mode keeps it in this browser. With Supabase, only signed-in members can read it.
{
const el = id => document.getElementById(id);
const snapshot = rows => ({ docs: rows.map(r => ({ id: r.id, data: () => r.data })) });
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Builds the small set of functions that app.js uses.
function connect(read, write, remove) {
  const watchers = {};
  const refresh = async name => {
    const w = watchers[name];
    try { const rows = await read(name); w.show(snapshot(rows)); }
    catch (e) { w.fail(e); }
  };
  window.addEventListener("focus", () => Object.keys(watchers).forEach(refresh));
  return {
    collection: name => ({
      onSnapshot(show, fail) { watchers[name] = { show, fail }; refresh(name); },
      async add(data) { await write(name, newId(), data); await refresh(name); }
    }),
    doc(path) {
      const [name, id] = path.split("/");
      return {
        async set(data) { await write(name, id, data); await refresh(name); },
        async delete() { await remove(name, id); await refresh(name); }
      };
    }
  };
}

const SAMPLE = {
  containers: {
    c1: { name: "Container 1 (sample)", kind: "Full container", route: "Sea", stage: "On the way", size: "40 ft" },
    c2: { name: "Container 2 (sample)", kind: "Groupage", route: "Sea", stage: "Preparing", size: "40 ft", cap: 60, freight: 100000 }
  },
  orders: {
    o1: { client: "Client A", goods: "Pipes", container: "c2", service: "Purchase and transport", m3: 10, value: 200000, fee: 5, transport: 90000, received: 50000 }
  },
  tasks: { t1: { text: "Try the platform", who: window.CONFIG.team[0] } }
};

function demo() {
  el("demo").hidden = false;
  let all = structuredClone(SAMPLE);
  try { all = JSON.parse(localStorage.getItem("wassit-demo")) || all; } catch {}
  const save = () => { try { localStorage.setItem("wassit-demo", JSON.stringify(all)); } catch {} };
  return connect(
    async name => Object.entries(all[name] || {}).map(([id, data]) => ({ id, data })),
    async (name, id, data) => { (all[name] = all[name] || {})[id] = data; save(); },
    async (name, id) => { delete all[name][id]; save(); }
  );
}

function loadScript(src) {
  return new Promise((yes, no) => {
    const s = document.createElement("script");
    s.src = src; s.onload = yes; s.onerror = no;
    document.head.append(s);
  });
}

async function online() {
  await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js");
  const client = window.supabase.createClient(window.CONFIG.supabaseUrl, window.CONFIG.supabaseKey);
  const { data } = await client.auth.getSession();
  if (!data.session) {
    el("app").hidden = true; el("login").hidden = false;
    await new Promise(done => {
      el("login").onsubmit = async e => {
        e.preventDefault(); el("lerr").textContent = "";
        const { error } = await client.auth.signInWithPassword({ email: el("email").value.trim(), password: el("password").value });
        el("password").value = "";
        if (error) el("lerr").textContent = "Sign-in failed. Check your email and password."; else done();
      };
    });
    el("login").hidden = true; el("app").hidden = false;
  }
  el("out").hidden = false;
  el("out").onclick = async () => { await client.auth.signOut(); location.reload(); };
  const check = r => { if (r.error) throw r.error; return r.data; };
  return connect(
    async name => check(await client.from("records").select("id,data").eq("collection", name)),
    async (name, id, data) => check(await client.from("records").upsert({ collection: name, id, data })),
    async (name, id) => check(await client.from("records").delete().eq("collection", name).eq("id", id))
  );
}

window.openDatabase = async () => {
  if (!window.CONFIG.supabaseUrl) return demo();
  try { return await online(); }
  catch { el("main").textContent = "The database cannot be reached. Check your connection, then reload the page."; return new Promise(() => {}); }
};
}
