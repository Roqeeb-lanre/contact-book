# Contact Book API (MERN backend)

REST API for the Contact Book app, built with Node.js, Express, MongoDB and Mongoose.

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
| `NODE_ENV`   | `development`                             | Hides error stack traces in `production` |

## Endpoints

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
- `404` – contact or route not found
- `500` – server error

## Project structure

```
server/
├── app.js                       # Express app (middleware + routes)
├── server.js                    # Loads .env, connects DB, starts server
├── config/db.js                 # MongoDB connection
├── models/Contact.js            # Mongoose schema
├── controllers/contactController.js
├── routes/contactRoutes.js
└── middleware/
    ├── validateContact.js       # express-validator rules
    └── errorHandler.js          # 404 + central error handler
```
