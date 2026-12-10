# Intake Management Frontend

Next.js frontend for the Intake Management portal.

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Create a local env file:

```bash
copy .env.example .env.local
```

The frontend expects the Laravel API base URL in `NEXT_PUBLIC_API_BASE_URL`.
Local default: `http://localhost:8000`.

3. Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Backend connection

This app calls the existing Laravel API endpoints, including:

- `POST /api/login`
- `POST /api/register`

Make sure the API is running and allows requests from the frontend origin (CORS).
