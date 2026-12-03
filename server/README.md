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

### Request body (POST / PUT)

```json
{
  "name": "Ada Lovelace",
  "phone": "+234 801 234 5678",
  "email": "ada@example.com"
}
```

`name` and `phone` are required; `email` is optional.

### Error responses

- `400` – validation failed:
  ```json
  { "message": "Validation failed", "errors": [{ "field": "phone", "message": "Please enter a valid phone number" }] }
  ```
- `401` – not logged in, or the token is invalid or expired
- `404` – contact or route not found (including another user's contact)
- `409` – email already registered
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
