# Contactly – Contact Book (MERN)

**Contactly** is a full-stack contact book website built with **MongoDB, Express, React and Node.js**. Each user signs up for their own account and gets a private contact list they can add to, search, edit and delete from, on any device.

- **Live website:** [contactly-roqeeb.vercel.app](https://contactly-roqeeb.vercel.app)
- **API:** [contact-book-api-lh1i.onrender.com](https://contact-book-api-lh1i.onrender.com)

> The free backend sleeps after 15 minutes without visitors, so the first request can take up to 50 seconds. After that it is fast.

![Contactly home page](docs/screenshots/home-light.jpg)

## Features

- **User accounts:** sign up, log in and log out. Passwords are hashed with bcrypt and sessions use JWT tokens.
- **Private contact lists:** every contact belongs to one user. Nobody can see, edit or delete another user's contacts.
- **Add contacts** with a name, phone number and (optional) email, address, birthday and notes.
- **Contact photos:** upload a picture; the browser crops and shrinks it before saving.
- **Favourites:** star the people you contact most and filter to show only them.
- **Groups:** tag contacts as Family, Work, School, Church, Mosque or your own labels, and filter by group.
- **Birthdays:** see how many fall this month, whose is next, and the age they turn.
- **Import contacts** from a phone or Google export (.vcf or .csv): preview, skip duplicates, add hundreds at once.
- **View all contacts** in a table, sorted A–Z, with an A–Z filter and pages of 10.
- **Contact details** page with call, email and copy buttons.
- **Edit** and **delete** contacts (delete asks for confirmation first).
- **Search by name:** case-insensitive, and the list updates as you type.
- **Dark mode:** a light/dark toggle that remembers your choice and follows your device setting by default.
- **Works on phones:** layouts adapt from desktop down to small screens.
- **Validation** on both the frontend (instant feedback) and the backend (the real protection).

## Screenshots

| Light mode | Dark mode |
|---|---|
| ![Contacts page, light](docs/screenshots/contacts-light.jpg) | ![Contacts page, dark](docs/screenshots/contacts-dark.jpg) |
| ![Home page, light](docs/screenshots/home-light.jpg) | ![Home page, dark](docs/screenshots/home-dark.jpg) |

On a phone:

<p>
  <img src="docs/screenshots/mobile-light.jpg" alt="Contact list on a phone, light mode" width="260" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-dark.jpg" alt="Contact details on a phone, dark mode" width="260" />
</p>

_Screenshots use sample data; all email addresses are on example.com._

## How to use it

1. Open the [live website](https://contactly-roqeeb.vercel.app) and click **Create free account**.
2. Click **Add contact**, enter a name and phone number (email is optional) and click **Save contact**.
3. Your contacts appear under **My contacts**. Type in the search box or click a letter to filter them.
4. Click a contact to see its details, or use the buttons to call, edit or delete it.
5. Click **Import** to add the contacts exported from your phone or Google in one go.
6. Use the 🌙 / ☀️ button at the top right to switch between light and dark mode.

## Tech stack

| Layer    | Tech |
|----------|------|
| Frontend | React 18, Vite, React Router, Axios |
| Backend  | Node.js, Express, express-validator, JSON Web Tokens, bcrypt |
| Database | MongoDB Atlas with Mongoose |
| Hosting  | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## Architecture

```
React website (Vercel)  --HTTPS/JSON-->  Express API (Render)  --Mongoose-->  MongoDB Atlas
```

The website never talks to the database directly. Every request goes through the API, which checks the user's login token and the data before reading or writing anything.

## Website pages

| URL                  | Who can see it      | What it is |
|----------------------|---------------------|------------|
| `/`                  | Everyone            | Home page: what the site does, with sign-up links |
| `/register`          | Logged-out visitors | Create an account |
| `/login`             | Logged-out visitors | Log in |
| `/contacts`          | Logged-in users     | Your contacts: search, A–Z filter, pages |
| `/contacts/new`      | Logged-in users     | Add a contact |
| `/contacts/import`   | Logged-in users     | Import contacts from a .vcf or .csv file |
| `/contacts/:id`      | Logged-in users     | One contact's details |
| `/contacts/:id/edit` | Logged-in users     | Edit a contact |

## API endpoints

| Method | Endpoint                   | Description |
|--------|----------------------------|-------------|
| POST   | `/api/auth/register`       | Create an account |
| POST   | `/api/auth/login`          | Log in and get a token |
| GET    | `/api/auth/me`             | Get the logged-in user |
| GET    | `/api/contacts`            | List your contacts |
| GET    | `/api/contacts?search=ada` | Search your contacts by name |
| GET    | `/api/contacts/:id`        | Get one contact |
| POST   | `/api/contacts`            | Create a contact |
| PUT    | `/api/contacts/:id`        | Update a contact |
| DELETE | `/api/contacts/:id`        | Delete a contact |
| PATCH  | `/api/contacts/:id/favorite` | Star or unstar a contact (`{ "favorite": true }`) |
| POST   | `/api/contacts/import`     | Add up to 1,000 contacts at once; skips duplicates by phone number |

All contact endpoints require an `Authorization: Bearer <token>` header and only ever return the logged-in user's contacts. See [`server/README.md`](server/README.md) for request and response details.

## Run it on your own computer

You need **Node.js 18+** and a MongoDB database (MongoDB installed locally, or a free MongoDB Atlas cluster).

**1. Backend**

```bash
cd server
npm install
cp .env.example .env    # then set MONGO_URI and JWT_SECRET (any long random string)
npm run dev             # API on http://localhost:5001
```

`MONGO_URI` examples:
- Local MongoDB: `mongodb://127.0.0.1:27017/contactbook`
- MongoDB Atlas: `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/contactbook`

**2. Frontend** (in a second terminal)

```bash
cd client
npm install
npm run dev             # website on http://localhost:5173
```

In development, Vite forwards `/api` requests to the backend, so no extra setup is needed.

**3. Test data (optional)**

Sign up in the app, then add 50 Nigerian test contacts to your account:

```bash
cd server
npm run seed -- you@example.com
npm run seed:remove -- you@example.com   # removes them again
```

## Deployment

| Part     | Service | Settings |
|----------|---------|----------|
| Database | MongoDB Atlas | Free M0 cluster, network access `0.0.0.0/0` |
| Backend  | Render (root directory `server`) | `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (the website's address), `NODE_ENV=production` |
| Frontend | Vercel (root directory `client`) | `VITE_API_URL` (the Render address) |

Pushing to the `main` branch on GitHub redeploys both Render and Vercel automatically.

## Project structure

```
contact-book/
├── server/                     Express + Mongoose API
│   ├── config/db.js            MongoDB connection
│   ├── models/                 User.js (hashed passwords), Contact.js (each has an owner)
│   ├── controllers/            authController.js, contactController.js
│   ├── routes/                 authRoutes.js, contactRoutes.js
│   ├── middleware/             auth.js (checks the JWT), validation, error handling
│   ├── seed.js                 adds 50 test contacts
│   ├── app.js
│   └── server.js
├── client/                     React website (Vite)
│   └── src/
│       ├── api/                client.js (adds the token), auth.js, contacts.js
│       ├── context/            AuthContext.jsx (who is logged in)
│       ├── components/         SiteHeader, SiteFooter, ThemeToggle, ContactTable, ContactForm, ...
│       └── pages/              Home, Login, Register, ContactList, ContactDetails, AddContact, EditContact
└── docs/screenshots/
```

## Author

Built by **Roqeeb Ojetola** as a MERN stack certification project.
