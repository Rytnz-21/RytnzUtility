// Diagnosa login (sementara). ?diag=1 nyalain, ?diag=0 matiin.
(() => {
  const q = new URLSearchParams(location.search);
  if (q.get("diag") === "0") localStorage.removeItem("diag");
  if (q.get("diag") === "1") localStorage.setItem("diag", "1");
  if (localStorage.getItem("diag") !== "1") return;

  const h = new URLSearchParams(location.hash.slice(1));
  const lines = [];
  let box;
  const log = text => {
    // token disensor supaya aman di-screenshot
    lines.push(String(text).replace(/eyJ[\w.-]+/g, "***").slice(0, 200));
    if (box) box.textContent = lines.join("\n");
  };

  log("== DIAGNOSA LOGIN ==");
  log("Alamat: " + location.host + location.pathname);
  log("Habis klik login: " + (sessionStorage.getItem("diagKlik") ? "ya" : "tidak"));
  sessionStorage.removeItem("diagKlik");
  log("Token di alamat: " + (h.has("access_token") ? "ADA" : "TIDAK ADA"));
  const err = h.get("error_description") || q.get("error_description");
  if (err) log("Error dari Supabase: " + err);
  log("Sesi tersimpan: " +
    (Object.keys(localStorage).some(k => k.endsWith("-auth-token")) ? "ada" : "tidak"));

  addEventListener("error", e => log("JS error: " + e.message));
  addEventListener("unhandledrejection", e =>
    log("Error async: " + (e.reason?.message || e.reason)));
  for (const type of ["warn", "error"]) {
    const asli = console[type].bind(console);
    console[type] = (...a) => {
      log(type + ": " + (a[0]?.message || a[0]));
      asli(...a);
    };
  }
  document.addEventListener("click", e => {
    if (e.target.closest("#loginBtn")) sessionStorage.setItem("diagKlik", "1");
  }, true);

  const batas = p => Promise.race([p, new Promise((_, no) =>
    setTimeout(() => no(new Error("MACET lebih dari 10 detik")), 10000))]);

  addEventListener("DOMContentLoaded", async () => {
    box = document.createElement("pre");
    box.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:9999;" +
      "max-height:45vh;overflow:auto;white-space:pre-wrap;padding:10px;" +
      "background:#000e;color:#7f7;border:1px solid #7f7;border-radius:10px;font-size:11px";
    document.body.append(box);
    log("Memeriksa...");
    let tahap = "proses awal";
    try {
      const init = await batas(db.auth.initialize());
      log("Proses awal: " + (init.error ? "GAGAL, " + init.error.message : "selesai"));
      tahap = "baca sesi";
      const { data } = await batas(db.auth.getSession());
      log("Sesi login: " + (data.session ? "ADA" : "TIDAK ADA"));
      if (data.session) {
        tahap = "ambil profil";
        const r = await batas(db.from("profiles").select("id")
          .eq("id", data.session.user.id).maybeSingle());
        log("Profil: " + (r.error ? "GAGAL, " + r.error.message
          : r.data ? "ketemu" : "belum ada"));
      }
    } catch (e) {
      log("MASALAH di " + tahap + ": " + e.message);
    }
    log("Halaman tampil: " + document.querySelector(".page.active")?.id);
  });
})();
