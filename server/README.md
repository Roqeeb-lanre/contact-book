# Contactly API (MERN backend)

REST API for Contactly, the contact book app, built with Node.js, Express, MongoDB and Mongoose.

## Setup

```bash
cd server
npm install
cp .env.example .env     # then fill in your MongoDB Atlas connection string
npm run dev              # starts with nodemon on http://localhost:5001
```

### Environment variables

| Variable     | Example                                   | Purpose                                  |
|--------------|-------------------------------------------|------------------------------------------|
| `PORT`       | `5001`                                    | Port the API listens on                  |
| `MONGO_URI`  | `mongodb+srv://user:pass@cluster/contactbook` | MongoDB connection string            |
| `CLIENT_URL` | `http://localhost:5173`                   | Allowed frontend origin(s), comma-separated |
| `JWT_SECRET` | `a-long-random-string`                    | Signs login tokens (keep it private)     |
| `NODE_ENV`   | `development`                             | Hides error stack traces in `production` |

## Authentication

Users sign up and log in; each user only ever sees their own contacts.

| Method | Endpoint             | Body                        | Returns                 |
|--------|----------------------|-----------------------------|-------------------------|
| POST   | `/api/auth/register` | `name`, `email`, `password` | `201` `{ user, token }` |
| POST   | `/api/auth/login`    | `email`, `password`         | `200` `{ user, token }` |
| GET    | `/api/auth/me`       | (token required)            | `200` `{ user }`        |

Passwords are hashed with bcrypt. The token is a JWT valid for 7 days. Send it on every contact request:

```
Authorization: Bearer <token>
```

All `/api/contacts` routes below require this header and only return the logged-in user's contacts. Without a valid token they return `401`.

## Contact endpoints

| Method | Endpoint                    | Description                      | Success |
|--------|-----------------------------|----------------------------------|---------|
| GET    | `/api/contacts`             | List all contacts (A–Z)          | 200     |
| GET    | `/api/contacts?search=ada`  | Search by name (case-insensitive) | 200    |
| GET    | `/api/contacts/:id`         | Get one contact                  | 200     |
| POST   | `/api/contacts`             | Create a contact                 | 201     |
| PUT    | `/api/contacts/:id`         | Update a contact                 | 200     |
| DELETE | `/api/contacts/:id`         | Delete a contact                 | 200     |
| PATCH  | `/api/contacts/:id/favorite` | Star or unstar a contact        | 200     |
| POST   | `/api/contacts/import`      | Add up to 1,000 contacts at once | 201     |
| GET    | `/api/contacts/duplicates`  | Likely duplicates, grouped       | 200     |
| POST   | `/api/contacts/duplicates/dismiss` | `{ ids }`: mark as different people | 200 |
| POST   | `/api/contacts/merge`       | `{ keepId, mergeIds }`: merge into one | 200 |
| POST   | `/api/contacts/bulk-groups` | `{ updates: [{ id, add: ['Work'] }] }` | 200 |
| POST   | `/api/contacts/:id/interactions` | `{ type, date?, note? }` log history | 201 |
| DELETE | `/api/contacts/:id/interactions/:entryId` | Remove a history entry | 200 |
| POST   | `/api/contacts/:id/reminders` | `{ title, dueDate, repeat? }` | 201 |
| PATCH  | `/api/contacts/:id/reminders/:reminderId` | `{ done }`, `{ snoozeDays }` or edits | 200 |
| DELETE | `/api/contacts/:id/reminders/:reminderId` | Delete a reminder | 200 |
| POST   | `/api/contacts/:id/follow-up/snooze` | `{ days }` hide follow-up suggestions | 200 |
| GET    | `/api/reminders?today=YYYY-MM-DD` | Due reminders, birthdays, follow-up suggestions | 200 |
| GET    | `/api/insights?today=YYYY-MM-DD`  | Analytics dashboard numbers | 200 |

### Request body (POST / PUT)

```json
{
  "name": "Ada Lovelace",
  "phone": "+234 801 234 5678",
  "email": "ada@example.com"
}
```

`name` and `phone` are required. Optional fields:

| Field | Rules |
|---|---|
| `email` | A valid email address |
| `address` | Up to 200 characters |
| `notes` | Up to 1,000 characters |
| `birthday` | `YYYY-MM-DD`, not in the future |
| `photo` | A JPEG, PNG or WebP image as a data URL, up to about 110 KB (the website shrinks photos to 256 × 256 first) |
| `groups` | Up to 5 names of up to 20 characters each |
| `favorite` | `true` or `false` |
| `customFields` | Up to 10 `{ label, value }` pairs (label ≤ 30, value ≤ 200 characters) |
| `profileColor` | `navy`, `blue`, `teal`, `green`, `gold`, `rose` or `purple` |
| `followUpEvery` | Days between contacts: `0` (off), `7`, `14`, `30`, `60`, `90`, `180` or `365` |

On `PUT`, sending an optional field as `""` removes it.

### Import

`POST /api/contacts/import` with `{ "contacts": [{ "name", "phone", "email"?, "address"?, "notes"?, "birthday"?, "groups"? }, …] }` (up to 1,000).
Rows without a name or a valid phone number are skipped and reported. A row whose phone number (last 10 digits) is already in your contacts, or earlier in the same list, counts as a duplicate and is skipped.

```json
{ "added": 110, "duplicates": 8, "invalid": 2, "invalidRows": [{ "row": 14, "name": "", "reason": "No name" }] }
```

### Relationship history, reminders and follow-ups

- Interaction `type` is `call`, `message`, `meeting`, `email` or `note`; `date` can't be in the future. The newest date is saved as `lastContactedAt`.
- Reminder `repeat` is `none`, `weekly`, `monthly` or `yearly`. Marking a repeating reminder done moves it to its next date instead of closing it.
- `?today=` is the user's own date, so "due today" follows Lagos time, not the server's.
- Follow-up suggestions come from: a keep-in-touch plan that's overdue, a favourite with no contact for 30+ days, someone you talked to 3+ times who has gone quiet for 60+ days, and new contacts (last 14 days) with no history.

### Duplicates and merging

Pairs are matched by phone (last 10 digits), email, the same name (ignoring order, capitals, accents and titles like Dr, Chief, Alhaji), a name plus a middle name, or a one- or two-letter typo. Merging keeps the chosen contact, fills its empty fields from the others, combines groups, extra fields, history and reminders, saves a different phone or email as "Other phone"/"Other email", then deletes the others.

### Error responses

- `400` – validation failed:
  ```json
  { "message": "Validation failed", "errors": [{ "field": "phone", "message": "Please enter a valid phone number" }] }
  ```
- `401` – not logged in, or the token is invalid or expired
- `404` – contact or route not found (including another user's contact)
- `409` – email already registered
- `413` – too much data in one request (a very large photo or import)
- `500` – server error

## Project structure

```
server/
├── app.js                       # Express app (middleware + routes)
├── server.js                    # Loads .env, connects DB, starts server
├── config/db.js                 # MongoDB connection
├── models/User.js               # user accounts (hashed passwords)
├── models/Contact.js            # contacts, each with an owner
├── controllers/authController.js
├── controllers/contactController.js
├── routes/authRoutes.js
├── routes/contactRoutes.js
├── utils/generateToken.js       # creates JWTs
└── middleware/
    ├── auth.js                  # protect: checks the JWT
    ├── validateAuth.js          # sign-up / login rules
    ├── validateContact.js       # express-validator rules
    └── errorHandler.js          # 404 + central error handler
```
