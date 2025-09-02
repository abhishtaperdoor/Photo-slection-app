

const qs = (s) => document.querySelector(s);
const qsp = (s) => new URLSearchParams(location.search).get(s);
const selectionSection = qs("#selectionSection");
const selectionNote = qs("#selectionNote");
const selectedThumbs = qs("#selectedThumbs");
const downloadZip = qs("#downloadZip");

const id = qsp("id");
let galleryId = id || null;
const API = `${location.origin}/api`;

const createForm = qs("#createForm");
const uploadSection = qs("#uploadSection");
const links = qs("#links");
const shareLink = qs("#shareLink");
const adminLink = qs("#adminLink");
const uploadForm = qs("#uploadForm");
const imagesInput = qs("#images");
const thumbs = qs("#thumbs");
const uploadStatus = qs("#uploadStatus");

if (galleryId) {
  links.classList.remove("hidden");
  shareLink.href = `${location.origin}/gallery.html?id=${galleryId}`;
  shareLink.textContent = shareLink.href;
  adminLink.href = `${location.origin}/admin.html?id=${galleryId}`;
  adminLink.textContent = adminLink.href;
  uploadSection.classList.remove("hidden");
  loadExisting();
}

createForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(createForm));
  const res = await fetch(`${API}/galleries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const meta = await res.json();
  galleryId = meta.id;
  links.classList.remove("hidden");
  shareLink.href = meta.shareUrl;
  shareLink.textContent = meta.shareUrl;
  adminLink.href = meta.adminUrl;
  adminLink.textContent = meta.adminUrl;
  uploadSection.classList.remove("hidden");
});

uploadForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!galleryId) return alert("Create or open a gallery first.");
  const fd = new FormData();
  for (const file of imagesInput.files) fd.append("images", file);
  uploadStatus.textContent = "Uploading...";
  const res = await fetch(`${API}/galleries/${galleryId}/upload`, {
    method: "POST",
    body: fd,
  });
  const out = await res.json();
  uploadStatus.textContent = `Uploaded ${out.images?.length || 0} files.`;
  renderThumbs(out.images || []);
  await loadExisting();
});

async function loadExisting() {
  const res = await fetch(`${API}/galleries/${galleryId}`);
  if (!res.ok) return;
  const meta = await res.json();
  renderThumbs(meta.images || []);
  renderSelection(meta.selected, meta.images);

}

function renderThumbs(images) {
  thumbs.innerHTML = "";
  for (const img of images) {
    const el = document.createElement("div");
    el.className = "thumb";
    el.innerHTML = `
      <img src="${img.url}" alt="photo" />
      <div class="name">${img.filename.replace(/^\d+-/, "")}</div>
    `;
    thumbs.appendChild(el);
  }
}


function renderSelection(selected, allImages) {
  if (!selected || selected.length === 0) {
    selectionSection.classList.remove("hidden");
    selectionNote.textContent = "No photos selected yet.";
    selectedThumbs.innerHTML = "";
    downloadZip.classList.add("hidden");
    return;
  }

  selectionSection.classList.remove("hidden");
  selectionNote.textContent = `${selected.length} photos selected by client:`;
  selectedThumbs.innerHTML = "";

  for (const fn of selected) {
    const img = allImages.find(i => i.filename === fn);
    if (!img) continue;
    const el = document.createElement("div");
    el.className = "thumb";
    el.innerHTML = `
      <img src="${img.url}" alt="photo" />
      <div class="name">${img.filename.replace(/^\\d+-/, "")}</div>
    `;
    selectedThumbs.appendChild(el);
  }

  downloadZip.href = `${API}/galleries/${galleryId}/selected.zip`;
  downloadZip.classList.remove("hidden");
}

