# Contact Book (MERN)

A full-stack contact manager built with **MongoDB, Express, React and Node.js**.

## Features

- Add contacts with name, phone number and email
- View all saved contacts (sorted A–Z)
- View a single contact's details
- Edit a contact
- Delete a contact (with confirmation)
- Search contacts by name (case-insensitive, live as you type)
- Form validation on both the client and the server

## Tech stack

| Layer    | Tech                                          |
|----------|-----------------------------------------------|
| Frontend | React 18, Vite, React Router, Axios           |
| Backend  | Node.js, Express, express-validator           |
| Database | MongoDB with Mongoose                         |

## Architecture

```
React (Vite, :5173)  --HTTP/JSON-->  Express API (:5001)  --Mongoose-->  MongoDB
```

## Getting started

You need **Node.js 18+** and a MongoDB database (local MongoDB or a free MongoDB Atlas cluster).

### 1. Backend

```bash
cd server
npm install
# edit .env and set MONGO_URI (see below)
npm run dev
```

The API runs on http://localhost:5001.

`MONGO_URI` examples:
- Local MongoDB: `mongodb://127.0.0.1:27017/contactbook`
- MongoDB Atlas: `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/contactbook`

### 2. Frontend (in a second terminal)

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. In development, Vite forwards `/api` requests to the backend, so no extra config is needed.

## API endpoints

| Method | Endpoint                   | Description              |
|--------|----------------------------|--------------------------|
| GET    | `/api/contacts`            | List all contacts        |
| GET    | `/api/contacts?search=ada` | Search contacts by name  |
| GET    | `/api/contacts/:id`        | Get one contact          |
| POST   | `/api/contacts`            | Create a contact         |
| PUT    | `/api/contacts/:id`        | Update a contact         |
| DELETE | `/api/contacts/:id`        | Delete a contact         |

See `server/README.md` for request/response details.

## Project structure

```
contact-book/
├── server/                 Express + Mongoose API
│   ├── config/db.js
│   ├── models/Contact.js
│   ├── controllers/contactController.js
│   ├── routes/contactRoutes.js
│   ├── middleware/
│   ├── app.js
│   └── server.js
└── client/                 React app (Vite)
    └── src/
        ├── api/contacts.js
        ├── components/     Navbar, SearchBar, ContactCard, ContactForm, Avatar
        └── pages/          ContactList, ContactDetails, AddContact, EditContact
```

## Deployment

- **Database:** MongoDB Atlas
- **Backend:** Render (set `MONGO_URI`, `CLIENT_URL`, `NODE_ENV=production`)
- **Frontend:** Vercel or Netlify (set `VITE_API_URL` to the Render URL)

## Screenshots

_Add screenshots of the contact list, details page and form here._
