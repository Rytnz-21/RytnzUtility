const icons = { projects: "fa-code", addons: "fa-cube", web: "fa-globe", about: "fa-user", banner: "fa-film" };
const $ = id => document.getElementById(id);

// textContent dipakai supaya isi database tidak bisa menyisipkan script
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function card(item) {
  const box = el("div", { className: "item" });
  if (item.video_url) box.append(el("video", { src: item.video_url, controls: true, playsInline: true, preload: "metadata", poster: item.image_url || "" }));
  else box.append(item.image_url
    ? el("img", { src: item.image_url, alt: item.title })
    : el("i", { className: "fa-solid " + (icons[item.category] || "fa-folder") }));
  box.append(el("h3", { textContent: item.title }), el("p", { textContent: item.description }));
  if (/^https?:\/\//i.test(item.link_url || "")) {
    box.append(el("a", { href: item.link_url, target: "_blank", rel: "noopener noreferrer", textContent: "Explore" }));
  }
  if (item.file_url) box.append(el("a", { href: item.file_url, textContent: "Download file" }));
  return box;
}

const fetchFolders = () => db.from("folders").select("*").order("sort");

const fetchListings = () =>
  db.from("listings").select("*").order("created_at", { ascending: false });
