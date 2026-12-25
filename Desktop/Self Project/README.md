# MyCar Log - Complete Beginner Guide

MyCar Log is a personal car maintenance tracker. It helps a user record service history, fuel information, punctures, oil changes, coolant, custom cards, and custom tabs.

## 1. What is the app made of?

### Frontend

The frontend is in `frontend/`:

- React 19
- Vite
- React Router
- TanStack React Query
- Tailwind CSS
- lucide-react icons
- Sonner toasts

The frontend runs at `http://localhost:3000`.

### Backend

The backend is in `server/`:

- Node.js
- Express
- better-sqlite3
- bcryptjs
- JSON Web Tokens
- httpOnly cookies
- Zod validation
- express-rate-limit

The backend runs at `http://localhost:4000`.

### Database

The database is SQLite. The database file is:

```text
server/mycar.db
```

It is created automatically when the server starts. Foreign-key checks are enabled.

## 2. Folder structure

```text
Self Project/
  .gitignore
  README.md
  frontend/
    src/
      components/
      hooks/
      pages/
      services/
      utils/
      App.jsx
      main.jsx
      index.css
    index.html
    package.json
    vite.config.js
  server/
    db.js
    index.js
    mycar.db
    package.json
    .env
```

Only source code and package manifests should normally be committed. Do not commit `node_modules`, `.env`, `dist`, `frontend/build`, or `*.db`.

## 3. Install dependencies

Open PowerShell in the project folder.

Install frontend dependencies:

```powershell
cd frontend
npm.cmd install
```

Install backend dependencies:

```powershell
cd server
npm.cmd install
```

If SQLite reports a Node ABI mismatch, install or activate a compatible Node.js version, then reinstall server dependencies:

```powershell
cd server
npm.cmd install
```

## 4. Start the frontend

Open PowerShell:

```powershell
cd frontend
npm.cmd run dev
```

Open:

```text
http://localhost:3000
```

Vite proxies `/api` requests to `http://localhost:4000`.

## 5. Start the backend

Open another PowerShell window:

```powershell
cd server
npm.cmd run dev
```

This runs:

```text
node --watch index.js
```

The backend must stay running for sign-up, login, and data changes.

Backend health check:

```powershell
curl.exe http://localhost:4000/api/health
```

Expected response:

```json
{"ok":true}
```

## 6. Environment variables

The server reads `server/.env`.

```dotenv
JWT_SECRET=your-long-random-secret
PORT=4000
NODE_ENV=development
```

- `JWT_SECRET` signs login tokens.
- `PORT` changes the backend port.
- `NODE_ENV=production` makes the authentication cookie secure.
- Never share or commit `.env`.

## 7. Database tables

### users

Stores account information:

- `id`
- `name`
- `email`
- `password_hash`
- `car_name`
- `registration_year`
- `car_color`
- `created_at`

The email is unique.

### tabs

Organises cards:

- `id`
- `user_id`
- `name`
- `position`
- `created_at`

One user cannot use the same tab name twice.

### cards

Stores card headings:

- `id`
- `tab_id`
- `heading`
- `position`
- `created_at`
- `source_custom_card_id`

### fields

Stores fields inside cards:

- `id`
- `card_id`
- `label`
- `type`
- `value`
- `position`

Valid field types are `text`, `number`, and `date`.

### custom_cards

Stores reusable card templates for the logged-in user:

- `id`
- `user_id`
- `heading`
- `position`
- `created_at`

### custom_fields

Stores fields belonging to reusable custom cards:

- `id`
- `custom_card_id`
- `label`
- `type`
- `position`

Deleting a tab deletes its cards and fields. Deleting a card deletes its fields. Deleting a custom card can either remove only the inventory template or delete cards created from it, depending on the selected delete action.

## 8. Authentication

Passwords are:

- Validated on the backend
- Required to contain at least eight characters
- Hashed using bcrypt
- Never stored as plain text

After login or signup, the backend creates a JWT and stores it in an HTTP-only cookie named `mycar_token`.

HTTP-only means JavaScript in the browser cannot read the cookie. This reduces theft risk.

## 9. Frontend structure

### Pages

- `LoginPage.jsx`
- `SignupPage.jsx`
- `DashboardPage.jsx`
- `ProfilePage.jsx`

### Components

- Authentication form
- Protected route
- Tab bar
- Card grid
- Reusable card
- Editable field
- Add-field form
- Confirmation dialog
- Welcome dialog
- Empty states

### Hooks

- `useAuth.js`: authentication and current user
- `useTabs.js`: tab queries and mutations
- `useCards.js`: card, field, and custom-card queries and mutations

### Services

Only files in `services/` call the API. Components and pages do not contain raw fetch calls.

- `api.js`: shared fetch wrapper
- `authService.js`: authentication and profile API calls
- `tabService.js`: tab API calls
- `cardService.js`: card and custom-card API calls

## 10. URL and state routing

React Router controls page URLs:

- `/login`
- `/signup`
- `/`
- `/profile`

Inside the dashboard, tabs and dialogs use React state. Switching tabs changes `activeTabId`, not the browser URL.

Cards and fields use TanStack Query:

- Queries load database data.
- Mutations add, edit, or delete data.
- Successful mutations invalidate a query so the UI reloads the latest database state.

## 11. API routes

All non-auth routes require the login cookie.

### Authentication

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/signup` | Create account, profile details, starter tab, and starter cards |
| POST | `/api/auth/login` | Validate credentials and log in |
| POST | `/api/auth/logout` | Clear the login cookie |
| GET | `/api/auth/me` | Return the current user |
| PATCH | `/api/auth/profile` | Update name and car details |
| PATCH | `/api/auth/password` | Change password |

### Tabs

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/tabs` | List tabs |
| POST | `/api/tabs` | Create tab |
| PATCH | `/api/tabs/:id` | Rename tab |
| DELETE | `/api/tabs/:id` | Delete tab and descendants |

### Cards

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/tabs/:tabId/cards` | List cards and fields |
| POST | `/api/tabs/:tabId/cards` | Create card |
| PATCH | `/api/cards/:id` | Rename card |
| DELETE | `/api/cards/:id` | Delete card |

### Fields

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/cards/:cardId/fields` | Add field |
| PATCH | `/api/fields/:id` | Edit field label, type, or value |
| DELETE | `/api/fields/:id` | Delete field |

### Custom cards

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/custom-cards` | List reusable custom cards |
| POST | `/api/custom-cards` | Create reusable custom card |
| DELETE | `/api/custom-cards/:id/inventory` | Remove template only |
| DELETE | `/api/custom-cards/:id` | Delete template and every card created from it |

### Health

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Check that backend is running |

## 12. Security rules

Every private route:

1. Checks the authentication cookie.
2. Gets the user ID from the JWT.
3. Checks that the tab, card, or field belongs to that user.
4. Returns 404 for missing or unauthorized data.

SQL statements use parameterized values instead of string concatenation. Login and signup are rate-limited.

## 13. Starter data

New accounts receive:

- Tab: `My Car`
- Engine Service card
- Fuel card
- Puncture card
- Oil Change card
- Coolant card

Starter fields include dates, odometers, costs, litres, and service details.

## 14. Custom cards

The custom-card inventory is global to the whole app for that user.

There are two checkbox actions:

- Saving a card adds its heading and fields to the inventory.
- Removing it from inventory leaves already-created cards unchanged.

The bin action in the Custom Card menu removes the template and every card created from that template.

Before a global delete, the app asks for confirmation.

## 15. Car average calculation

The card gauge button calculates:

```text
(Closing Mileage - Mileage) / Litres
```

For the calculation to work:

- The starting field label must be exactly `Mileage` or `Odometer`.
- The closing field label must be exactly `Closing Mileage`.
- The fuel field label must be exactly `Litres`.
- The values must be numbers.
- Closing mileage must not be lower than mileage.
- Litres must be greater than zero.

If fields or values are missing, the UI reports that the average cannot be calculated.

## 16. Text formatting

Tab names, card headings, field labels, profile names, car names, and colors use title casing:

```text
engine oil change -> Engine Oil Change
```

Inline edits provide check and X buttons:

- Check saves the change.
- X cancels the change.
- Selecting another editable item cancels the old unsaved draft.

## 17. Dark mode

Dark mode is stored in browser `localStorage` under `mycar-theme`.

Dark-mode headings, card headings, field labels, field values, and active tab names use yellow-gold.

## 18. Terminal logging

The backend prints:

- Database initialization
- Server startup
- Every HTTP request
- HTTP status
- Request duration
- Signup and login
- Logout
- Profile updates
- Password changes
- Tab, card, field, and custom-card changes
- Server errors

Example:

```text
[2026-12-25T10:04:16.131Z] [INFO] Card added userId=3 cardId=28 heading="Petrol"
[2026-12-25T10:04:16.135Z] [INFO] POST /api/tabs/1/cards 201 4.2ms
```

Passwords and password hashes are not logged.

## 19. Builds and tests

Build frontend:

```powershell
cd frontend
npm.cmd run build
```

Preview frontend build:

```powershell
npm.cmd run preview
```

Run frontend tests:

```powershell
npm.cmd test
```

## 20. Common problems

### Better-sqlite3 says the Node ABI is different

Use Node.js 22 for the server:

```powershell
cd server
node index.js
```

Or:

```powershell
npm.cmd rebuild better-sqlite3
npm.cmd run dev
```

### Port 4000 is already in use

Stop the existing server process or change `PORT` in `server/.env`.

### Frontend cannot call the backend

Check that:

1. Frontend is running on port 3000.
2. Backend is running on port 4000.
3. `frontend/vite.config.js` proxies `/api` to port 4000.

### Login does not remain after refresh

The browser must allow cookies. The JWT cookie is HTTP-only and is sent with same-origin API requests.

### Database changes are missing

Check `server/mycar.db`. Restarting the server automatically runs table and column creation in `server/db.js`.

## 21. Daily development workflow

1. Open frontend terminal.
2. Run `npm.cmd run dev`.
3. Open backend terminal.
4. Run `npm.cmd run dev`.
5. Open `http://localhost:3000`.
6. Read backend messages in the backend terminal.
7. Stop servers with `Ctrl+C`.
