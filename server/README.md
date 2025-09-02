# Photo Select Server (Node + Express)

## Setup
1) cd server
2) Copy `.env.example` to `.env` and adjust if needed.
3) npm install
4) npm run start

The server serves the client from `../client` and exposes:
- POST /api/galleries -> create a gallery
- POST /api/galleries/:id/upload (form-data `images`) -> upload multiple images
- GET  /api/galleries/:id -> get metadata
- POST /api/galleries/:id/select -> save selection
- GET  /api/galleries/:id/selected.zip -> download selected originals as zip
