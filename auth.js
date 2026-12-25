// ===== AUTH, PROFIL, MENU =====
let currentUser = null;
let myProfile = null;
let selectedBorder = "none";
let pendingAvatarFile = null;

function setAvatar(img, profile) {
  if (profile && profile.avatar_url) {
    img.src = profile.avatar_url;
    img.style.visibility = "visible";
  } else {
    img.removeAttribute("src");
    img.style.visibility = "hidden";
  }
}

function ownerTag() {
  return el("span", { className: "owner-tag", textContent: "OWNER" });
}

async function usernameTaken(name, exceptId) {
  const { data } = await db.from("profiles")
    .select("id").ilike("username", name).maybeSingle();
  return !!data && data.id !== exceptId;
}

function validUsername(name) {
  return /^[A-Za-z0-9_]{3,20}$/.test(name);
}

$("loginBtn").addEventListener("click", async () => {
  const { error } = await db.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: location.origin + location.pathname
    }
  });
  if (error) alert("Login gagal: " + error.message);
});

// Tampilkan alasan kalau login gagal setelah balik dari Google
db.auth.initialize().then(({ error }) => {
  if (error) $("loginMsg").textContent = "Login gagal: " + error.message;
  checkAuth();
});

async function checkAuth() {
  const { data } = await db.auth.getSession();
  currentUser = data.session ? data.session.user : null;

  if (!currentUser) {
    myProfile = null;
    $("menuBtn").classList.remove("show");
    $("swipeHint").classList.remove("show");
    $("loginBox").hidden = false;
    $("setupBox").hidden = true;
    showPage("auth");
    return;
  }

  const { data: profile, error: profileError } = await db.from("profiles")
    .select("*").eq("id", currentUser.id).maybeSingle();

  if (profileError) {
    $("loginMsg").textContent =
      "Gagal ambil profil: " + profileError.message;
    showPage("auth");
    return;
  }

  if (!profile) {
    $("loginBox").hidden = true;
    $("setupBox").hidden = false;
    $("authText").textContent =
      "Tinggal satu langkah, pilih username kamu.";
    const googleName =
      currentUser.user_metadata.full_name || "";
    $("setupUsername").value =
      googleName.replace(/[^A-Za-z0-9_]/g, "").slice(0, 20);
    showPage("auth");
    return;
  }

  myProfile = profile;
  applyProfile();
  $("menuBtn").classList.add("show");
  $("swipeHint").classList.add("show");
  showPage("profile");
  loadChat();
}

$("setupBtn").addEventListener("click", async () => {
  const name = $("setupUsername").value.trim();
  const msg = $("setupMsg");
  msg.className = "form-msg";

  if (!validUsername(name)) {
    msg.textContent =
      "Username 3-20 karakter, huruf, angka, atau underscore.";
    return;
  }
  if (await usernameTaken(name, currentUser.id)) {
    msg.textContent = "Username sudah dipakai, coba yang lain.";
    return;
  }

  const { error } = await db.from("profiles").insert({
    id: currentUser.id,
    username: name,
    avatar_url: currentUser.user_metadata.avatar_url || null
  });

  if (error) {
    msg.textContent = error.code === "23505"
      ? "Username sudah dipakai, coba yang lain."
      : "Gagal: " + error.message;
    return;
  }
  checkAuth();
});

function applyProfile() {
  selectedBorder = myProfile.border || "none";

  setAvatar($("menuAvatar"), myProfile);
  $("menuUsername").textContent = myProfile.username;
  $("menuRole").textContent =
    myProfile.role === "owner" ? "Owner" : "Member";

  setAvatar($("myAvatar"), myProfile);
  $("myUsername").textContent = myProfile.username;
  $("editUsername").value = myProfile.username;
  $("myAvatarWrap").className =
    "avatar-wrap border-" + selectedBorder;

  $("myTag").replaceChildren(
    ...(myProfile.role === "owner" ? [ownerTag()] : [])
  );

  if ($("ownerBorderBtn")) {
    $("ownerBorderBtn").disabled = myProfile.role !== "owner";
  }
  document.querySelectorAll("#borderPicker button")
    .forEach(btn => {
      btn.classList.toggle(
        "on", btn.dataset.border === selectedBorder);
    });
}

document.querySelectorAll("#borderPicker button")
  .forEach(btn => {
    btn.addEventListener("click", () => {
      selectedBorder = btn.dataset.border;
      $("myAvatarWrap").className =
        "avatar-wrap border-" + selectedBorder;
      document.querySelectorAll("#borderPicker button")
        .forEach(b => b.classList.toggle("on", b === btn));
    });
  });

$("avatarInput").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  pendingAvatarFile = file;
  $("myAvatar").src = URL.createObjectURL(file);
  $("myAvatar").style.visibility = "visible";
});

$("saveProfileBtn").addEventListener("click", async () => {
  const name = $("editUsername").value.trim();
  const msg = $("profileMsg");
  msg.className = "form-msg";

  if (!validUsername(name)) {
    msg.textContent =
      "Username 3-20 karakter, huruf, angka, atau underscore.";
    return;
  }
  if (await usernameTaken(name, currentUser.id)) {
    msg.textContent = "Username sudah dipakai, coba yang lain.";
    return;
  }

  let avatarUrl = myProfile.avatar_url;

  if (pendingAvatarFile) {
    const ext = (pendingAvatarFile.name.split(".").pop() || "jpg")
      .toLowerCase();
    const path = currentUser.id + "/avatar." + ext;
    const { error: upError } = await db.storage
      .from("avatars")
      .upload(path, pendingAvatarFile, { upsert: true });
    if (upError) {
      msg.textContent = "Upload foto gagal: " + upError.message;
      return;
    }
    avatarUrl = db.storage.from("avatars")
      .getPublicUrl(path).data.publicUrl + "?t=" + Date.now();
    pendingAvatarFile = null;
  }

  const { data, error } = await db.from("profiles")
    .update({
      username: name,
      avatar_url: avatarUrl,
      border: selectedBorder
    })
    .eq("id", currentUser.id)
    .select().single();

  if (error) {
    msg.textContent = error.code === "23505"
      ? "Username sudah dipakai, coba yang lain."
      : "Gagal: " + error.message;
    return;
  }

  myProfile = data;
  applyProfile();
  msg.className = "form-msg ok";
  msg.textContent = "Profil tersimpan.";
});

// ===== MENU =====
$("menuBtn").addEventListener("click", () => {
  $("menuTab").classList.toggle("open");
});

document.addEventListener("click", e => {
  if (!$("menuTab").contains(e.target) &&
      !$("menuBtn").contains(e.target)) {
    $("menuTab").classList.remove("open");
  }
});

function goMenu(page) {
  $("menuTab").classList.remove("open");
  showPage(page);
}
$("menuHome").addEventListener("click", () => goMenu("profile"));
$("menuMain").addEventListener("click", () => goMenu("listing"));
$("menuProfile").addEventListener("click", () => {
  applyProfile();
  goMenu("myprofile");
});
$("backProfileBtn").addEventListener("click", () =>
  showPage("profile"));

$("menuLogout").addEventListener("click", async () => {
  $("menuTab").classList.remove("open");
  closeChatPanel();
  await db.auth.signOut();
  checkAuth();
});

db.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_IN") checkAuth();
});

// ===== GLOBAL CHAT =====
let chatLoaded = false;
let chatChannel = null;

function openChatPanel() {
  $("chatPanel").classList.add("open");
  $("chatPanel").style.transform = "";
  const list = $("chatList");
  list.scrollTop = list.scrollHeight;
}

function closeChatPanel() {
  $("chatPanel").classList.remove("open");
  $("chatPanel").style.transform = "";
}

$("menuChat").addEventListener("click", () => {
  $("menuTab").classList.remove("open");
  openChatPanel();
});
$("closeChat").addEventListener("click", closeChatPanel);
$("swipeHint").addEventListener("click", openChatPanel);

function renderMessage(msg) {
  const profile = msg.profiles || {};
  const row = el("div", { className: "chat-msg" });

  if (profile.avatar_url) {
    row.append(el("img", {
      src: profile.avatar_url, alt: "", loading: "lazy"
    }));
  } else {
    row.append(el("div", { className: "no-avatar" }));
  }

  const time = new Date(msg.created_at)
    .toLocaleTimeString("id-ID",
      { hour: "2-digit", minute: "2-digit" });

  const who = el("div", { className: "who" },
    el("b", { textContent: msg.username }),
    ...(profile.role === "owner" ? [ownerTag()] : []),
    el("time", { textContent: time })
  );

  row.append(el("div", {}, who,
    el("p", { textContent: msg.content })));
  $("chatList").append(row);
}

async function loadChat() {
  if (chatLoaded) return;
  chatLoaded = true;

  const { data, error } = await db.from("messages")
    .select("*, profiles(username, avatar_url, border, role)")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("Chat gagal dimuat:", error);
    return;
  }

  $("chatList").replaceChildren();
  data.reverse().forEach(renderMessage);

  chatChannel = db.channel("global-chat")
    .on("postgres_changes",
      { event: "INSERT", schema: "public", table: "messages" },
      async payload => {
        const msg = payload.new;
        const { data: profile } = await db.from("profiles")
          .select("username, avatar_url, border, role")
          .eq("id", msg.user_id).maybeSingle();
        msg.profiles = profile;
        renderMessage(msg);
        const list = $("chatList");
        list.scrollTop = list.scrollHeight;
      })
    .subscribe();
}

$("chatForm").addEventListener("submit", async e => {
  e.preventDefault();
  const text = $("chatInput").value.trim();
  if (!text || !myProfile) return;
  $("chatInput").value = "";

  const { error } = await db.from("messages").insert({
    user_id: currentUser.id,
    username: myProfile.username,
    content: text
  });

  if (error) {
    alert("Pesan gagal terkirim: " + error.message);
    $("chatInput").value = text;
  }
});

// ===== GESER KE KIRI BUAT CHAT =====
let touchX = 0, touchY = 0, dragging = false;

document.addEventListener("touchstart", e => {
  if (!myProfile) return;
  if (e.target.closest("input, textarea, iframe")) return;
  touchX = e.touches[0].clientX;
  touchY = e.touches[0].clientY;
  dragging = true;
}, { passive: true });

document.addEventListener("touchmove", e => {
  if (!dragging) return;
  const dx = e.touches[0].clientX - touchX;
  const dy = e.touches[0].clientY - touchY;
  const panel = $("chatPanel");
  const isOpen = panel.classList.contains("open");

  // Gerakan tegak biarin buat scroll
  if (Math.abs(dy) > Math.abs(dx)) return;

  if (!isOpen && dx < 0) {
    panel.classList.add("dragging");
    panel.style.transform =
      "translateX(calc(100% + " + dx + "px))";
  } else if (isOpen && dx > 0) {
    panel.classList.add("dragging");
    panel.style.transform = "translateX(" + dx + "px)";
  }
}, { passive: true });

document.addEventListener("touchend", e => {
  if (!dragging) return;
  dragging = false;
  const dx = e.changedTouches[0].clientX - touchX;
  const panel = $("chatPanel");
  panel.classList.remove("dragging");

  if (!panel.classList.contains("open") && dx < -80) {
    openChatPanel();
  } else if (panel.classList.contains("open") && dx > 80) {
    closeChatPanel();
  } else {
    panel.style.transform = "";
  }
});
