# Contactly – Contact Book (MERN)

A full-stack contact manager built with **MongoDB, Express, React and Node.js**.

## Features

- Sign up and log in; every user has their own private contact list
- Add contacts with name, phone number and email
- View all saved contacts (sorted A–Z)
- View a single contact's details
- Edit a contact
- Delete a contact (with confirmation)
- Search contacts by name (case-insensitive, live as you type)
- Form validation on both the client and the server

## Website pages

| URL                  | Who can see it     | What it is                                   |
|----------------------|--------------------|----------------------------------------------|
| `/`                  | Everyone           | Home page: what the site does, sign-up links |
| `/register`          | Logged-out visitors | Create an account                           |
| `/login`             | Logged-out visitors | Log in                                      |
| `/contacts`          | Logged-in users    | Your contacts: search, A–Z filter, pages     |
| `/contacts/new`      | Logged-in users    | Add a contact                                |
| `/contacts/:id`      | Logged-in users    | One contact's details                        |
| `/contacts/:id/edit` | Logged-in users    | Edit a contact                               |

## Tech stack

| Layer    | Tech                                          |
|----------|-----------------------------------------------|
| Frontend | React 18, Vite, React Router, Axios           |
| Backend  | Node.js, Express, express-validator, JWT, bcrypt |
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
# edit .env: set MONGO_URI (see below) and JWT_SECRET (any long random string)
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
| POST   | `/api/auth/register`       | Create an account        |
| POST   | `/api/auth/login`          | Log in, get a token      |
| GET    | `/api/auth/me`             | Get the logged-in user   |
| GET    | `/api/contacts`            | List all contacts        |
| GET    | `/api/contacts?search=ada` | Search contacts by name  |
| GET    | `/api/contacts/:id`        | Get one contact          |
| POST   | `/api/contacts`            | Create a contact         |
| PUT    | `/api/contacts/:id`        | Update a contact         |
| DELETE | `/api/contacts/:id`        | Delete a contact         |

All contact endpoints require `Authorization: Bearer <token>` and only return the logged-in user's contacts. See `server/README.md` for details.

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
        ├── api/            client.js (adds the token), auth.js, contacts.js
        ├── context/        AuthContext.jsx (who is logged in)
        ├── components/     SiteHeader, SiteFooter, ContactTable, ContactForm, TextField, Avatar, ...
        └── pages/          Home, Login, Register, ContactList, ContactDetails, AddContact, EditContact
```

### 3. Test data (optional)

Sign up in the app, then add 50 Nigerian test contacts to your account:

```bash
cd server
npm run seed -- you@example.com
npm run seed:remove -- you@example.com   # removes them again
```

## Deployment

- **Database:** MongoDB Atlas
- **Backend:** Render (set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV=production`)
- **Frontend:** Vercel or Netlify (set `VITE_API_URL` to the Render URL)

## Screenshots

_Add screenshots of the contact list, details page and form here._
