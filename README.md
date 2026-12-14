# Khataflow — personal finance

Khataflow combines everyday cashflow tracking, wallets and budgets with a person-to-person Khatabook. The backend stores currency as integer minor units (paise for INR); a positive party balance means that person owes you (`To receive`), a negative balance means you owe them (`To pay`), and zero means `Settled`.

## Structure

```text
server/
  src/config/       MongoDB connection
  src/middleware/   JWT auth, validation, async and error handling
  src/models/       User, Account, Party, Transaction and Budget
  src/routes/       Auth, overview, accounts, parties, transactions, budgets, analytics
  src/services/     Atomic transaction effects and reversals
  tests/            Transaction validation and balance-effect tests
client/
  src/api/          Fetch client
  src/context/      Auth state and token persistence
  src/components/   Shared layout and page components
  src/pages/        Auth, overview, Khatabook, passbook, analytics, accounts
```


## Technologies Used

### Frontend
- React.js
- React Router
- Vite
- JavaScript (ES6+)
- CSS3

### Backend
- Node.js
- Express.js
- JWT Authentication
- Express Middleware

### Database
- MongoDB
- Mongoose ODM

### Development Tools
- Git & GitHub
- npm
- MongoDB Compass
- VS Code

### API & Security
- RESTful APIs
- JSON Web Tokens (JWT)
- CORS
- Environment Variables (.env)


## Requirements and setup

- Node.js 20 or newer and npm.
- MongoDB configured as a replica set. MongoDB multi-document transactions are required for changes that affect wallet or party balances; a standalone MongoDB server will not support these operations. For local development, create a single-node replica set and use a URI such as `mongodb://127.0.0.1:27017/expense-khata?replicaSet=rs0`.

1. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, and `CLIENT_ORIGIN` as appropriate.
2. Install dependencies with `npm --prefix server install` and `npm --prefix client install`.
3. In one terminal run `npm --prefix server run dev`; in another run `npm --prefix client run dev`.
4. Open the Vite URL (normally `http://localhost:5173`). To point the browser app at another API host, set `VITE_API_URL` in the client environment (the default is `http://localhost:5000/api`).

## Checks

- `npm --prefix server test` — validates integer amounts, transfer balance deltas/reversal, khata wallet toggles, and the party-balance sign convention. A live MongoDB replica set is needed to exercise persistence/rollback end to end.
- `npm --prefix client run build` — creates the production client bundle in `client/dist`.

Manually exercise registration and login, opening balances, income/expense updates, both directions of khata entries with and without wallet effects, insufficient-funds rejection, transfer between distinct accounts, edits/deletes and reversals, user-scoped access, date/type/category/account/party/search filters, budget progress, monthly analytics, and the URL-encoded WhatsApp reminder. An account cannot be debited below zero by a new money-out transaction; transfer entries do not count as income or expense.


# AI development experience –using Code0.
I used Code0 to explore unfamiliar parts of the codebase and quickly find the files and functions related to a feature.
I used it to trace how changes flow across the app, such as from the user interface through the API and data layer.
I worked with Code0 to implement and refine features or bug fixes, keeping changes focused on the existing code patterns.
I used it to investigate errors and validate changes, including identifying relevant tests and reviewing the resulting code.


## Notes

The initial release provides local account tracking only: it does not connect to banks or payment services, convert currencies, or deploy itself. JWTs are stored in browser local storage. MongoDB must be backed up using the operator's usual backup process.
