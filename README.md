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
- **Multi-platform import:** Android, Samsung, iPhone, iCloud, Google, Outlook, Yahoo, Telegram, Excel/Sheets or a pasted list. The format is detected automatically; photos, companies and job titles come along; you preview everything and duplicates are skipped.
- **Smart search:** type everyday phrases like “friends in Lagos”, “birthdays in March”, “favourites with no email”, “haven't talked to in 2 months” or “MTN numbers”. Small typos still find the right person (“chiomma” finds Chioma). It runs in the browser, so it's instant and free.
- **Smart duplicate detection:** finds contacts with the same number (0803… and +234 803… match), the same email, the same name in a different order or with a title (“Dr. Tunde Bakare” / “Bakare Tunde”), or a small typo. Merge them in one click without losing anything, or mark them as different people. You are also warned while typing a new contact.
- **Intelligent categorisation:** reads notes, email addresses, extra details and surnames and suggests groups (“choir member” → Church, “plumber” → Services, a company email → Work, your surname → Family). Accept one at a time or apply them all at once.
- **Relationship history:** log calls, messages, meetings, emails and notes on a timeline, and see when you last spoke to anyone.
- **Smart reminders:** one-off or repeating (weekly, monthly, yearly) reminders per contact, with snooze. A badge in the navbar shows what's due today, and a Reminders page lists overdue items, today's items and birthdays in the next two weeks (with a one-tap WhatsApp birthday wish).
- **Follow-up suggestions:** set “keep in touch every 2 weeks / month / ...” on a contact and Contactly tells you when it's time. It also flags favourites you haven't contacted, people you used to talk to often who have gone quiet, and new contacts to say hello to.
- **QR code sharing:** show a contact as a QR code; scanning it with a phone camera offers “Add to contacts”. You can also download the card (.vcf), share it, or copy the details.
- **Analytics dashboard (Insights):** contacts added per month, calls/messages per month, groups, cities, mobile networks (MTN, Airtel, Glo, 9mobile), birthdays by month, most-contacted people, profile completeness and missing details. Click a bar to see those contacts.
- **Customisable profiles:** add your own fields (Company, Job title, Instagram, WhatsApp, Website, How we met...), pick a colour for the contact's card, and choose which columns show in your list.
- **View all contacts** in a table, sorted A–Z, with an A–Z filter and pages of 10.
- **Contact details** page with call, WhatsApp, email, share and copy buttons.
- **Edit** and **delete** contacts (delete asks for confirmation first).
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
| `/contacts/import`   | Logged-in users     | Import from any platform, a file or a pasted list |
| `/contacts/duplicates` | Logged-in users   | Review and merge duplicate contacts |
| `/contacts/organise` | Logged-in users     | Accept suggested groups for many contacts at once |
| `/reminders`         | Logged-in users     | Reminders, upcoming birthdays and follow-up suggestions |
| `/insights`          | Logged-in users     | Analytics dashboard |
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
| GET    | `/api/contacts/duplicates` | Groups of contacts that look like the same person |
| POST   | `/api/contacts/duplicates/dismiss` | Mark contacts as different people |
| POST   | `/api/contacts/merge`      | Merge duplicates into one contact |
| POST   | `/api/contacts/bulk-groups` | Add suggested groups to many contacts |
| POST   | `/api/contacts/:id/interactions` | Log a call, message, meeting, email or note |
| DELETE | `/api/contacts/:id/interactions/:entryId` | Remove a history entry |
| POST   | `/api/contacts/:id/reminders` | Add a reminder |
| PATCH  | `/api/contacts/:id/reminders/:reminderId` | Mark done (repeating ones move to the next date), snooze or edit |
| DELETE | `/api/contacts/:id/reminders/:reminderId` | Delete a reminder |
| POST   | `/api/contacts/:id/follow-up/snooze` | Hide follow-up suggestions for a contact for a while |
| GET    | `/api/reminders`           | Reminders due, upcoming birthdays and follow-up suggestions |
| GET    | `/api/insights`            | Numbers for the analytics dashboard |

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
│   ├── models/                 User.js (hashed passwords), Contact.js (owner, history, reminders, extra fields)
│   ├── controllers/            authController.js, contactController.js, insightsController.js
│   ├── routes/                 authRoutes.js, contactRoutes.js, insightsRoutes.js
│   ├── utils/                  duplicates.js (duplicate finder), insights.js (analytics, reminders, follow-ups)
│   ├── middleware/             auth.js (checks the JWT), validation, error handling
│   ├── seed.js                 adds 50 test contacts
│   ├── app.js
│   └── server.js
├── client/                     React website (Vite)
│   └── src/
│       ├── api/                client.js (adds the token), auth.js, contacts.js
│       ├── context/            AuthContext.jsx (who is logged in)
│       ├── components/         SiteHeader, ContactTable, ContactForm, HistoryPanel, RemindersPanel, QrShareDialog, Charts, ...
│       ├── utils/              smartSearch.js, categorize.js, importParsers.js, vcard.js, ...
│       └── pages/              Home, ContactList, ContactDetails, Add/EditContact, ImportContacts,
│                               Duplicates, Organise, Reminders, Insights, Login, Register
└── docs/screenshots/
```

## Author

Built by **Roqeeb Ojetola** as a MERN stack certification project.
