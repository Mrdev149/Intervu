# Intervu

Intervu is a full-stack AI-powered mock interview platform. It creates resume-based interview questions, supports text and voice answers, evaluates responses, and presents detailed interview reports.

## Features

- User registration and JWT-based authentication
- PDF and DOCX resume upload
- Resume text extraction and AI-assisted parsing
- Resume-based technical, behavioral, and mixed interviews
- Configurable interview difficulty and question count
- Text answers and browser voice recording
- AI-generated question, answer, and final report evaluation
- Interview history, reports, and performance analytics
- Anti-cheat event tracking during interviews
- Responsive React interface

## Technology Stack

### Frontend

- React 18
- Vite 5
- React Router
- Axios
- Tailwind CSS
- Recharts
- Lucide icons

### Backend

- Node.js
- Express
- MongoDB with Mongoose
- JWT authentication
- bcrypt password hashing
- Multer file uploads
- pdf-parse and Mammoth resume text extraction
- Google Gemini API

## Project Structure

```text
ai-interviewer-final/
├── frontend/
│   ├── src/
│   │   ├── components/       # Shared UI components
│   │   ├── context/          # Authentication context
│   │   ├── hooks/            # Audio, speech, and anti-cheat hooks
│   │   ├── pages/            # Application pages and routes
│   │   ├── styles/           # Global styles
│   │   └── utils/api.js      # Axios API client
│   ├── .env.local.example
│   └── package.json
├── backend/
│   ├── config/               # Gemini configuration
│   ├── middleware/           # JWT authentication
│   ├── models/               # MongoDB schemas
│   ├── routes/               # Express API routes
│   ├── services/             # AI, parsing, evaluation, and TTS services
│   ├── uploads/              # Temporary resume upload directory
│   ├── .env.example
│   └── package.json
└── README.md
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB local instance or MongoDB Atlas
- Google Gemini API key
- A modern browser with microphone permissions for voice interviews

## Local Setup

### 1. Install dependencies

From the repository root:

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure the backend

Create `backend/.env` from the example:

```bash
cd backend
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Set these values:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=mongodb://127.0.0.1:27017/ai-interviewer

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRE=7d

GEMINI_API_KEY=your_gemini_api_key

FRONTEND_URL=http://localhost:3000
```

For MongoDB Atlas, replace `MONGODB_URI` with your Atlas connection string.

### 3. Configure the frontend

Create `frontend/.env.local` from the example:

```bash
cd frontend
cp .env.local.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.local.example .env.local
```

The local value is:

```env
VITE_API_URL=http://localhost:5000
```

`VITE_API_URL` is the backend origin. It is read by Vite at build time.

### 4. Start the application

Start the backend:

```bash
cd backend
npm run dev
```

Start the frontend in another terminal:

```bash
cd frontend
npm run dev
```

Open:

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`
- Health check: `http://localhost:5000/health`

## Environment Variables

### Backend

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Backend port. Defaults to `5000`. |
| `NODE_ENV` | No | Runtime environment, such as `development` or `production`. |
| `MONGODB_URI` | Yes for deployment | MongoDB connection string. |
| `JWT_SECRET` | Yes | Secret used to sign authentication tokens. |
| `JWT_EXPIRE` | No | Token lifetime. Defaults to `7d`. |
| `GEMINI_API_KEY` | Yes for AI features | Google Gemini API key. |
| `FRONTEND_URL` | Yes for deployment | Exact frontend origin allowed by CORS. |

### Frontend

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes for deployment | Backend origin, without an `/api` suffix. |

## Application Flow

1. A user registers or logs in.
2. The user uploads a PDF or DOCX resume.
3. Multer stores the upload temporarily in `backend/uploads`.
4. The backend extracts text from the resume.
5. Gemini parses the text; keyword fallback parsing is used when Gemini is unavailable.
6. Extracted text and parsed resume data are stored in MongoDB.
7. The temporary resume file is deleted after processing.
8. The user creates a resume-based interview.
9. The application generates questions and collects text or voice answers.
10. The backend evaluates answers and creates a final report.

The original PDF/DOCX binary is not stored in MongoDB. MongoDB stores resume metadata, extracted text, and parsed resume data.

## API Overview

The backend exposes routes under `/api`:

| Route group | Purpose |
| --- | --- |
| `/api/auth` | Registration, login, current user, and token refresh |
| `/api/user` | Profile retrieval and updates |
| `/api/resume` | Resume upload, status, listing, retrieval, and deletion |
| `/api/interview` | Interview creation, questions, answers, audio, and completion |
| `/api/evaluation` | Interview reports and aggregate statistics |

## Production Build

Build the frontend:

```bash
cd frontend
npm run build
```

The production files are written to `frontend/dist`.

Start the backend in production:

```bash
cd backend
npm start
```

## Deployment Notes

- Deploy the frontend and backend as separate services.
- Set `VITE_API_URL` to the deployed backend URL before building the frontend.
- Set `FRONTEND_URL` on the backend to the exact deployed frontend origin.
- Use a MongoDB Atlas connection string in production.
- Use a strong, unique `JWT_SECRET`.
- Use HTTPS for the frontend. Browser microphone capture requires a secure context.
- Configure the hosting provider to run `npm start` from the `backend` directory.
- Configure the frontend hosting provider to serve `frontend/dist` and route unknown paths to `index.html` for React Router.

## Useful Commands

### Frontend

```bash
cd frontend
npm run dev
npm run build
npm run preview
```

### Backend

```bash
cd backend
npm run dev
npm start
```

## Troubleshooting

### MongoDB connection fails

- Confirm `MONGODB_URI` is correct.
- For Atlas, allow the deployment host in the Atlas network settings.
- Confirm the database user and password are valid.

### Frontend cannot reach the backend

- Confirm `VITE_API_URL` includes the backend origin only, without `/api`.
- Rebuild the frontend after changing `VITE_API_URL`.
- Confirm `FRONTEND_URL` matches the frontend origin exactly.

### Gemini features fail

- Confirm `GEMINI_API_KEY` is valid.
- Check Gemini account quota and request limits.
- Resume parsing and question generation include fallback behavior when Gemini is unavailable.

### Microphone does not work

- Grant microphone permission in the browser.
- Use HTTPS in production or `localhost` in development.
