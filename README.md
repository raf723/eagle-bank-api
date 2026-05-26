# Eagle Bank API

A REST API for a fictional bank built with Node.js, TypeScript, Express, and Prisma.

## Stack

- **Runtime**: Node.js + TypeScript
- **Framework**: Express
- **Database**: PostgreSQL (Neon) via Prisma
- **Auth**: JWT (Bearer token) + bcrypt
- **Validation**: Zod

## Getting started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   ```bash
   cp .env.example .env
   ```

   Fill in `DATABASE_URL` and `JWT_SECRET`. See [Environment variables](#environment-variables) below.

3. **Run database migrations**

   ```bash
   npx prisma migrate dev
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   The API will be available at `http://localhost:3000`.

## Environment variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign JWT tokens |
| `PORT` | Port to listen on (default: `3000`) |
| `BCRYPT_ROUNDS` | bcrypt cost factor (default: `10`) |

## API

Full spec: [`openapi.yaml`](./openapi.yaml)

### Auth
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/v1/auth/login` | No | Returns a JWT token |

### Users
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/v1/users` | No | Create a user |
| GET | `/v1/users/:userId` | Yes | Fetch a user |
| PATCH | `/v1/users/:userId` | Yes | Update a user |
| DELETE | `/v1/users/:userId` | Yes | Delete a user |

### Accounts
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/v1/accounts` | Yes | Create an account |
| GET | `/v1/accounts` | Yes | List own accounts |
| GET | `/v1/accounts/:accountNumber` | Yes | Fetch an account |
| PATCH | `/v1/accounts/:accountNumber` | Yes | Update an account |
| DELETE | `/v1/accounts/:accountNumber` | Yes | Delete an account |

### Transactions
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/v1/accounts/:accountNumber/transactions` | Yes | Deposit or withdrawal |
| GET | `/v1/accounts/:accountNumber/transactions` | Yes | List transactions |
| GET | `/v1/accounts/:accountNumber/transactions/:transactionId` | Yes | Fetch a transaction |

## Authenticated requests

All endpoints except `POST /v1/users` and `POST /v1/auth/login` require a Bearer token:

```
Authorization: Bearer <token>
```

Obtain a token via `POST /v1/auth/login`.

## Example

**Create a user**
```bash
curl -X POST http://localhost:3000/v1/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane Smith",
    "email": "jane@example.com",
    "password": "password123",
    "phoneNumber": "+447911123456",
    "address": {
      "line1": "1 Main Street",
      "town": "London",
      "county": "Greater London",
      "postcode": "SW1A 1AA"
    }
  }'
```

**Login**
```bash
curl -X POST http://localhost:3000/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "jane@example.com", "password": "password123"}'
```
