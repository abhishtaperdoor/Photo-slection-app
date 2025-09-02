import express from "express";
import cors from "cors";
import multer from "multer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { nanoid } from "nanoid";
import archiver from "archiver";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

const PORT = process.env.PORT || 5000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

const UPLOADS_DIR = path.join(__dirname, "uploads");
const PUBLIC_DIR = path.join(__dirname, "public");
const CLIENT_DIR = path.join(__dirname, "..", "client");

// Ensure base folders exist
for (const dir of [UPLOADS_DIR, PUBLIC_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// Static hosting for client and uploaded images
app.use("/public", express.static(PUBLIC_DIR));
app.use("/", express.static(CLIENT_DIR)); // serve client files

// Multer storage per-gallery
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const { id } = req.params;
    const galleryPath = path.join(UPLOADS_DIR, id, "originals");
    fs.mkdirSync(galleryPath, { recursive: true });
    cb(null, galleryPath);
  },
  filename: function (req, file, cb) {
    // Keep original filenames but ensure uniqueness
    const time = Date.now();
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${time}-${safe}`);
  },
});
const upload = multer({ storage });

// Helper functions
const galleryMetaPath = (id) => path.join(UPLOADS_DIR, id, "gallery.json");
const galleryPublicDir = (id) => path.join(PUBLIC_DIR, "galleries", id);
const galleryOriginalsDir = (id) => path.join(UPLOADS_DIR, id, "originals");

function readGallery(id) {
  const p = galleryMetaPath(id);
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, "utf-8")); } catch { return null; }
}

function writeGallery(id, data) {
  const p = galleryMetaPath(id);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
}

// Create a new gallery
app.post("/api/galleries", (req, res) => {
  const { title = "Untitled Gallery", clientName = "" } = req.body || {};
  const id = nanoid(10);
  const meta = {
    id,
    title,
    clientName,
    createdAt: new Date().toISOString(),
    images: [],
    selected: [],
  };
  writeGallery(id, meta);
  res.json({
    ...meta,
    adminUrl: `${BASE_URL}/admin.html?id=${id}`,
    shareUrl: `${BASE_URL}/gallery.html?id=${id}`,
  });
});

// Upload images to a gallery
app.post("/api/galleries/:id/upload", upload.array("images", 200), (req, res) => {
  const { id } = req.params;
  const meta = readGallery(id);
  if (!meta) return res.status(404).json({ error: "Gallery not found" });

  // Copy uploaded files to a public folder for client viewing
  const pubDir = galleryPublicDir(id);
  fs.mkdirSync(pubDir, { recursive: true });

  for (const file of req.files || []) {
    const pubName = path.basename(file.filename);
    const pubPath = path.join(pubDir, pubName);
    fs.copyFileSync(file.path, pubPath);
    const url = `/public/galleries/${id}/${pubName}`;
    meta.images.push({ filename: file.filename, url });
  }
  writeGallery(id, meta);
  res.json({ ok: true, images: meta.images });
});

// Get gallery details
app.get("/api/galleries/:id", (req, res) => {
  const meta = readGallery(req.params.id);
  if (!meta) return res.status(404).json({ error: "Gallery not found" });
  res.json(meta);
});

// Save client's selection
app.post("/api/galleries/:id/select", (req, res) => {
  const { id } = req.params;
  const { selected = [] } = req.body || {};
  const meta = readGallery(id);
  if (!meta) return res.status(404).json({ error: "Gallery not found" });

  // Keep only filenames that exist in images
  const validNames = new Set(meta.images.map((i) => i.filename));
  const clean = selected.filter((s) => validNames.has(s));
  meta.selected = clean;
  writeGallery(id, meta);
  res.json({ ok: true, selected: meta.selected });
});

// Download selected images as a zip
app.get("/api/galleries/:id/selected.zip", (req, res) => {
  const { id } = req.params;
  const meta = readGallery(id);
  if (!meta) return res.status(404).json({ error: "Gallery not found" });
  if (!meta.selected || meta.selected.length === 0) {
    return res.status(400).json({ error: "No images selected yet" });
  }

  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", `attachment; filename="selected-${id}.zip"`);

  const archive = archiver("zip", { zlib: { level: 9 } });
  archive.on("error", (err) => res.status(500).end(err.message));
  archive.pipe(res);

  for (const filename of meta.selected) {
    const filePath = path.join(galleryOriginalsDir(id), filename);
    if (fs.existsSync(filePath)) {
      archive.file(filePath, { name: filename.replace(/^[0-9]+-/, "") });
    }
  }
  archive.finalize();
});

// Simple health check
app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Server running on ${BASE_URL}`);
});
