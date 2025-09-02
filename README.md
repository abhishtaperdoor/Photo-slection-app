# Photo Select – Full Stack (Share a gallery, let clients pick photos)

## Quick Start
1. Open a terminal in VS Code.
2. `cd server`
3. `cp .env.example .env` (or manually create `.env` with the same values)
4. `npm install`
5. `npm start`
6. Open http://localhost:5000/admin.html (admin page).
   - Create a gallery, copy the Share link and send it to your client.
   - Upload images to the gallery (multiple selection supported).
7. Client opens the Share link `/gallery.html?id=...`, selects photos, and clicks **Submit Selection**.
8. Back on the server, download selected originals at:
   `GET /api/galleries/:id/selected.zip` or open `http://localhost:5000/api/galleries/<id>/selected.zip` in your browser.

## Notes
- Originals are stored in `server/uploads/<galleryId>/originals` (not directly exposed).
- The client sees copies served from `/public/galleries/<galleryId>/...` for fast viewing.
- Selections are saved in `server/uploads/<galleryId>/gallery.json`.
- This template does not include authentication. For client privacy, keep gallery IDs private or extend with a PIN/password.
