(function () {
  const q = new URLSearchParams(location.search);
  if (q.get("diag") === "1") localStorage.setItem("diag", "1");
  if (q.get("diag") === "0") localStorage.removeItem("diag");
  if (localStorage.getItem("diag") !== "1") return;

  const lines = [];
  function log(s) {
    lines.push(s);
    const el = document.getElementById("diagbox");
    if (el) el.textContent = lines.join("\n");
  }
  function race(p, ms, label) {
    return Promise.race([
      p.then(v => label + ": SELESAI " + v).catch(e => label + ": ERROR " + e.message),
      new Promise(r => setTimeout(() => r(label + ": MACET >" + (ms / 1000) + " detik"), ms))
    ]);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const box = document.createElement("pre");
    box.id = "diagbox";
    box.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#062;color:#fff;font-size:11px;padding:8px;margin:0;white-space:pre-wrap;max-height:55vh;overflow:auto";
    document.body.appendChild(box);

    log("=== DIAGNOSA v2 ===");
    log("Alamat: " + location.pathname + location.search);
    log("Token di alamat: " + (location.hash.includes("access_token") ? "ADA" : "tidak ada"));

    const key = Object.keys(localStorage).find(k => k.includes("auth-token"));
    log("Sesi tersimpan: " + (key ? "ada" : "TIDAK ADA"));
    let token = null;
    if (key) {
      try { token = JSON.parse(localStorage.getItem(key)).access_token; } catch (e) {}
    }

    if (navigator.locks && navigator.locks.query) {
      const st = await navigator.locks.query();
      log("Kunci browser dipegang: " + st.held.length + ", antre: " + st.pending.length);
      st.held.forEach(l => log("  dipegang: " + l.name));
    }

    log(await race(
      fetch("https://kskluhjwmdxntstutddr.supabase.co/auth/v1/health")
        .then(r => "status " + r.status),
      5000, "Ping server Supabase"));

    if (token) {
      log(await race(
        fetch("https://kskluhjwmdxntstutddr.supabase.co/auth/v1/user", {
          headers: { apikey: "sb_publishable_ar7o7qcCW0xSgeJ1EyuFIQ_P06UHA6V", Authorization: "Bearer " + token }
        }).then(r => "status " + r.status),
        5000, "Cek token ke server"));
    }

    log(await race(
      window.db.auth.getSession().then(({ data }) => data.session ? "ada sesi" : "sesi kosong"),
      8000, "Ambil sesi (getSession)"));

    log(await race(
      window.db.auth.initialize().then(() => "ok"),
      8000, "Proses awal (initialize)"));
  });
})();
