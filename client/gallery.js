const qs = (s) => document.querySelector(s);
const qsa = (s) => Array.from(document.querySelectorAll(s));
const qsp = (s) => new URLSearchParams(location.search).get(s);

const API = `${location.origin}/api`;
const id = qsp("id");

const grid = qs("#grid");
const count = qs("#count");
const saveStatus = qs("#saveStatus");
const title = qs("#galleryTitle");
const note = qs("#clientNote");

const selectAllBtn = qs("#selectAll");
const clearAllBtn = qs("#clearAll");
const submitBtn = qs("#submitSelection");

let images = [];
let selected = new Set();

if (!id) {
  document.body.innerHTML = "<p style='padding:20px'>Invalid link. Missing gallery id.</p>";
  throw new Error("Missing id");
}

init();

async function init() {
  const res = await fetch(`${API}/galleries/${id}`);
  if (!res.ok) {
    document.body.innerHTML = "<p style='padding:20px'>This gallery does not exist.</p>";
    return;
  }
  const meta = await res.json();
  title.textContent = meta.title || "Choose Your Photos";
  if (meta.clientName) note.textContent = `Hi ${meta.clientName}, please tick the photos you want edited and hit "Submit Selection".`;
  images = meta.images || [];
  selected = new Set(meta.selected || []);
  render();
}

function render() {
  grid.innerHTML = "";
  for (const img of images) {
    const wrap = document.createElement("label");
    wrap.className = "thumb";
    const isChecked = selected.has(img.filename);
    wrap.innerHTML = `
      <input type="checkbox" ${isChecked ? "checked" : ""} data-fn="${img.filename}" />
      <img src="${img.url}" alt="photo" loading="lazy"/>
      <div class="name">${img.filename.replace(/^\d+-/, "")}</div>
    `;
    grid.appendChild(wrap);
  }
  updateCount();
  wireChecks();
}

function wireChecks() {
  qsa('input[type="checkbox"]').forEach(chk => {
    chk.addEventListener("change", (e) => {
      const fn = e.target.getAttribute("data-fn");
      if (e.target.checked) selected.add(fn); else selected.delete(fn);
      updateCount();
    });
  });
}

function updateCount() {
  count.textContent = `${selected.size} selected`;
}

selectAllBtn.addEventListener("click", () => {
  images.forEach(img => selected.add(img.filename));
  render();
});
clearAllBtn.addEventListener("click", () => {
  selected.clear();
  render();
});

submitBtn.addEventListener("click", async () => {
  saveStatus.textContent = "Saving...";
  const res = await fetch(`${API}/galleries/${id}/select`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ selected: Array.from(selected) }),
  });
  if (res.ok) {
    saveStatus.textContent = `Saved! You can close this page now.`;
  } else {
    saveStatus.textContent = "Error saving selection.";
  }
});
