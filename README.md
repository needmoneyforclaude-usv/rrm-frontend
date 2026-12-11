# rrm-frontend

Frontend for Research Resource Manager. React + Vite.

Backend: https://github.com/needmoneyforclaude-usv/rrm-backend

## Requirements

- Node.js 18+
- rrm-backend running on http://localhost:8000

## Setup

```
npm install
```

## Run

```
npm run dev
```

App runs on http://localhost:5173. Requests to `/api` and `/static` are proxied to the backend at `http://127.0.0.1:8000`.

When calling the backend directly (scripts, Swagger), use `http://127.0.0.1:8000` instead of `localhost:8000`: uvicorn listens on IPv4 only, and on Windows `localhost` is tried first as IPv6 (`::1`), which adds about 2 seconds to every request.

## Build

```
npm run build
```

## End-to-end tests (Cypress)

Start the backend and the frontend first, then run:

```
npm run test:e2e
```

or open the Cypress UI with `npm run cy:open`.

The maintenance test (`cypress/e2e/mentenanta.cy.js`) runs once for every data set in `cypress/fixtures/mentenanta.json`. To test another case, add an object to that file: the resource, the reservations to create (Team Lead, hours, approved or not), the maintenance interval and the expected result (how many reservations are cancelled and the final status of each one, or `"invalid": true`).
