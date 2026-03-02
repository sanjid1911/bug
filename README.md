# QA Bug Tracker

A full-stack QA bug tracking application built with React (frontend) and Express + MongoDB (backend).

---

## Project Structure

```
qa-bug-tracker/
├── backend/      # Express REST API
├── frontend/     # React + Vite SPA
└── .env          # Environment variables (never commit this)
```

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [MongoDB](https://www.mongodb.com/) (local) **or** a [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

---

## Environment Setup

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Set `NODE_ENV` in `.env` to control which DB and URLs are used:

| `NODE_ENV`    | Database         | Frontend URL              |
|---------------|------------------|---------------------------|
| `development` | MongoDB Atlas    | http://localhost:5173      |
| `production`  | Local MongoDB    | http://localhost:5000      |

---

## Backend

### Install & Run

```bash
cd backend
npm install
npm run dev        # development (nodemon)
npm start          # production
npm run seed       # seed the database
npm run both       # run backend + frontend concurrently
```

### Dependencies

| Package         | Version        | Purpose                                      |
|-----------------|----------------|----------------------------------------------|
| `express`       | ^4.18.2        | Web framework / REST API server              |
| `mongoose`      | ^7.6.3         | MongoDB ODM — schema modeling & queries      |
| `mongodb`       | ^7.1.0         | Native MongoDB driver (used by mongoose)     |
| `dotenv`        | ^16.3.1        | Loads `.env` variables into `process.env`    |
| `cors`          | ^2.8.5         | Cross-Origin Resource Sharing middleware     |
| `bcryptjs`      | ^2.4.3         | Password hashing                             |
| `jsonwebtoken`  | ^9.0.2         | JWT generation and verification              |
| `multer`        | ^1.4.5-lts.1   | Multipart form-data / file upload handling   |

### Dev Dependencies

| Package         | Version   | Purpose                                      |
|-----------------|-----------|----------------------------------------------|
| `nodemon`       | ^3.0.1    | Auto-restarts server on file changes         |
| `concurrently`  | ^8.2.1    | Runs backend and frontend scripts together   |

---

## Frontend

### Install & Run

```bash
cd frontend
npm install
npm run dev        # start Vite dev server (http://localhost:5173)
npm run build      # build for production → dist/
npm run preview    # preview production build locally
```

### Dependencies

| Package            | Version    | Purpose                                          |
|--------------------|------------|--------------------------------------------------|
| `react`            | ^18.2.0    | UI library                                       |
| `react-dom`        | ^18.2.0    | React DOM renderer                               |
| `react-router-dom` | ^6.18.0    | Client-side routing                              |
| `recharts`         | ^3.7.0     | Chart and dashboard data visualizations          |
| `lucide-react`     | ^0.575.0   | Icon library (SVG icons as React components)     |

### Dev Dependencies

| Package               | Version    | Purpose                                      |
|-----------------------|------------|----------------------------------------------|
| `vite`                | ^4.4.5     | Fast build tool and dev server               |
| `@vitejs/plugin-react`| ^4.0.3     | Vite plugin for React (JSX + Fast Refresh)   |
| `tailwindcss`         | ^3.4.19    | Utility-first CSS framework                  |
| `postcss`             | ^8.5.6     | CSS transformer (required by Tailwind)       |
| `autoprefixer`        | ^10.4.27   | Adds vendor prefixes to CSS automatically    |
| `@types/react`        | ^18.2.15   | TypeScript types for React                   |
| `@types/react-dom`    | ^18.2.7    | TypeScript types for React DOM               |

---

## Quick Start (Both Together)

```bash
# 1. Install backend deps
cd backend && npm install

# 2. Install frontend deps
cd ../frontend && npm install

# 3. Set up environment
cd .. && cp .env.example .env
# Edit .env with your credentials

# 4. Run both dev servers
cd backend && npm run both
```

Backend → http://localhost:5000  
Frontend → http://localhost:5173
