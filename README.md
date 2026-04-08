# Finance Dashboard Backend

A production-ready REST API for a finance dashboard system with role-based access control, financial record management, and aggregated analytics.

---

## Tech Stack

| Layer          | Technology                        |
|----------------|-----------------------------------|
| Runtime        | Node.js (v18+)                    |
| Framework      | Express.js                        |
| Database       | MongoDB with Mongoose ODM         |
| Authentication | JWT (JSON Web Tokens)             |
| Validation     | express-validator                 |
| Testing        | Jest + Supertest                  |
| Rate Limiting  | express-rate-limit                |

---

## Project Structure

```
finance-dashboard-backend/
├── src/
│   ├── config/db.js              # MongoDB connection
│   ├── controllers/              # Route handlers / business logic
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── recordController.js
│   │   └── summaryController.js
│   ├── middleware/
│   │   ├── auth.js               # JWT verification + role guard
│   │   └── errorHandler.js       # Global error handler
│   ├── models/
│   │   ├── User.js               # User schema + password hashing
│   │   └── FinancialRecord.js    # Financial record schema
│   ├── routes/                   # Express routers
│   ├── validators/               # Input validation rules
│   └── app.js                    # Express app setup
├── tests/                        # Jest integration tests
├── .env.example
├── server.js
└── package.json
```

---

## Setup and Installation

### Prerequisites

- Node.js v18 or higher
- MongoDB running locally or a MongoDB Atlas URI

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/your-username/finance-dashboard-backend.git
cd finance-dashboard-backend

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env and fill in your values

# 4. Start the development server
npm run dev

# 5. Run tests
npm test
```

### Environment Variables

| Variable        | Description                          | Example                                       |
|-----------------|--------------------------------------|-----------------------------------------------|
| `PORT`          | Server port                          | `5000`                                        |
| `MONGO_URI`     | MongoDB connection string            | `mongodb://localhost:27017/finance_dashboard` |
| `JWT_SECRET`    | Secret key for JWT signing           | `your_super_secret_key`                       |
| `JWT_EXPIRES_IN`| JWT expiration duration              | `7d`                                          |
| `NODE_ENV`      | Environment mode                     | `development` or `production`                 |

---

## Role System

| Role       | Permissions                                                  |
|------------|--------------------------------------------------------------|
| `viewer`   | Read financial records, view recent activity                 |
| `analyst`  | Everything a viewer can do + access all summary/analytics    |
| `admin`    | Full access: create/update/delete records, manage users      |

Role enforcement is applied at the route level using the `authorize(...roles)` middleware.

---

## API Reference

### Base URL

```
http://localhost:5000/api
```

### Health Check

```
GET /health
```

---

### Authentication

#### Register User
```
POST /api/auth/register
```
**Body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "password123",
  "role": "admin"
}
```
**Response:**
```json
{
  "success": true,
  "data": {
    "token": "<jwt_token>",
    "user": { "name": "Jane Doe", "email": "...", "role": "admin" }
  }
}
```

#### Login
```
POST /api/auth/login
```
**Body:**
```json
{
  "email": "jane@example.com",
  "password": "password123"
}
```

#### Get Current User
```
GET /api/auth/me
Authorization: Bearer <token>
```

---

### User Management *(Admin only)*

| Method | Endpoint         | Description              |
|--------|------------------|--------------------------|
| GET    | /api/users       | List all users           |
| GET    | /api/users/:id   | Get user by ID           |
| PUT    | /api/users/:id   | Update role/status       |
| DELETE | /api/users/:id   | Deactivate user          |

**Query params for GET /api/users:**
- `role` — filter by role (`viewer`, `analyst`, `admin`)
- `isActive` — filter by status (`true`, `false`)
- `page` — page number (default: 1)
- `limit` — results per page (default: 20)

---

### Financial Records

| Method | Endpoint            | Role Required          | Description              |
|--------|---------------------|------------------------|--------------------------|
| POST   | /api/records        | admin                  | Create a record          |
| GET    | /api/records        | viewer, analyst, admin | List records with filters|
| GET    | /api/records/:id    | viewer, analyst, admin | Get record by ID         |
| PUT    | /api/records/:id    | admin                  | Update a record          |
| DELETE | /api/records/:id    | admin                  | Soft delete a record     |

**Query params for GET /api/records:**
- `type` — `income` or `expense`
- `category` — one of the supported categories
- `startDate` — ISO date (e.g., `2024-01-01`)
- `endDate` — ISO date
- `search` — full-text search in notes
- `page`, `limit` — pagination
- `sortBy` — field to sort by (default: `date`)
- `order` — `asc` or `desc` (default: `desc`)

**Record fields:**
```json
{
  "amount": 5000,
  "type": "income",
  "category": "salary",
  "date": "2024-11-01",
  "notes": "November salary payment"
}
```

**Supported categories:**
`salary`, `freelance`, `investment`, `rental`, `gift`, `food`, `transport`, `utilities`, `healthcare`, `entertainment`, `education`, `shopping`, `other`

---

### Dashboard Summary

| Method | Endpoint                       | Role Required        | Description                    |
|--------|--------------------------------|----------------------|--------------------------------|
| GET    | /api/summary/overview          | analyst, admin       | Total income, expenses, net    |
| GET    | /api/summary/by-category       | analyst, admin       | Totals grouped by category     |
| GET    | /api/summary/monthly-trends    | analyst, admin       | Monthly trends for a year      |
| GET    | /api/summary/recent            | viewer, analyst, admin | Recent transactions           |

**Query params for /api/summary/overview:**
- `startDate`, `endDate` — optional date range

**Query params for /api/summary/monthly-trends:**
- `year` — 4-digit year (default: current year)

**Sample overview response:**
```json
{
  "success": true,
  "data": {
    "overview": {
      "totalIncome": 85000,
      "totalExpenses": 32000,
      "netBalance": 53000,
      "incomeCount": 12,
      "expenseCount": 34
    }
  }
}
```

---

## Error Handling

All errors follow a consistent response format:

```json
{
  "success": false,
  "message": "Descriptive error message",
  "errors": [
    { "field": "email", "message": "Please provide a valid email" }
  ]
}
```

| Status Code | Meaning                              |
|-------------|--------------------------------------|
| 200         | Success                              |
| 201         | Resource created                     |
| 400         | Bad request / validation failed      |
| 401         | Unauthorized (missing/invalid token) |
| 403         | Forbidden (insufficient role)        |
| 404         | Resource not found                   |
| 409         | Conflict (e.g., duplicate email)     |
| 429         | Rate limit exceeded                  |
| 500         | Internal server error                |

---

## Running Tests

```bash
npm test
```

Tests cover:
- Auth registration and login flows
- Duplicate email rejection
- Role-based access control (403 assertions)
- Financial record CRUD
- Soft delete behavior
- Summary aggregation endpoints
- All 12 monthly trends returned

---

## Design Decisions and Assumptions

### Soft Deletes
Records are never permanently deleted. Instead, `isDeleted: true` is set along with `deletedAt`. A Mongoose pre-query hook automatically excludes soft-deleted records from all standard queries, keeping the API surface clean without extra filtering at the controller level.

### Role Assignment on Registration
For simplicity and testability, roles can be assigned during registration. In a real system, this would be restricted — only admins could assign the admin role to others.

### Password Security
Passwords are hashed using bcryptjs with a cost factor of 12 before storage. The `password` field is excluded from all query results via `select: false` on the schema.

### Aggregation Pipeline for Summaries
Dashboard summary endpoints use MongoDB aggregation pipelines directly for performance. This avoids loading records into memory for computation and scales well with large datasets.

### Input Validation
All input is validated using `express-validator` before reaching controller logic. Validation rules are isolated in the `validators/` directory to keep controllers clean.

### Rate Limiting
A rate limit of 100 requests per 15 minutes per IP is applied globally to all `/api` routes using `express-rate-limit`.

### No Permanent User Deletion
Users are deactivated (isActive: false) rather than deleted. This preserves audit trails for financial records created by that user.

---

## Possible Improvements (Out of Scope)

- Email verification on registration
- Refresh token mechanism
- Role change audit log
- CSV/PDF export of records
- Webhook notifications on large transactions
- Redis caching for summary endpoints
- Docker + docker-compose setup
