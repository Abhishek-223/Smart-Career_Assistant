# Smart Career Assistant

AI-powered career prep platform that helps users practice role-specific tests and improve resumes with actionable feedback. Built as a full-stack app with a React + Vite frontend and a Node/Express + MongoDB backend.

**Highlights**
- Role-based test generation with scoring and explanations
- Resume review with keyword matching and improvement suggestions
- JWT authentication and protected routes
- Clean dashboard for activity history and results

**Tech Stack**
- Frontend: React, Vite, Tailwind CSS, React Router, Axios, Lucide Icons
- Backend: Node.js, Express, MongoDB, Mongoose, JWT, Multer
- AI/NLP: Google Gemini for test generation, local NLP for resume analysis with fallback handling

**Product Tour**
- Create an account and log in
- Generate an AI test by role and difficulty
- Take the test and review detailed results
- Upload a resume and optionally a job description
- Get a summarized analysis, strengths, gaps, and keyword matches

**Architecture**
- `frontend/` single-page app with protected routes and API service layer
- `backend/` REST API with auth, tests, and resume review modules
- File uploads stored under `backend/uploads`

**Getting Started**
Prerequisites
- Node.js 16+
- MongoDB running locally or accessible via connection string
- A Google Gemini API key

Install
1. `cd backend`
2. `npm install`
3. `cd ../frontend`
4. `npm install`

Environment Variables
Backend (`backend/.env`)
```
GEMINI_API_KEY=your_gemini_api_key
MONGODB_URL=mongodb://localhost:27017/smart-career-assistant
JWT_SECRET=your_jwt_secret
FRONTEND_ORIGIN=http://localhost:5173
BACKEND_URL=http://localhost:5000
PORT=5000
```

Frontend (`frontend/.env`)
```
VITE_API_URL=http://localhost:5000/api
```

Run Locally
1. `cd backend`
2. `npm run dev`
3. `cd ../frontend`
4. `npm run dev`

App URLs
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`

**API Overview**
Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/profile`

Tests
- `POST /api/tests/create`
- `POST /api/tests/:id/start`
- `POST /api/tests/submit`
- `GET /api/tests/history`

Resume Review
- `POST /api/resume/review`
- `GET /api/resume/history`
- `GET /api/resume/:id`

**Project Structure**
```
Smart Career Assistant/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── uploads/
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── pages/
│   │   └── services/
│   └── index.html
└── README.md
```

**Scripts**
Backend
- `npm run dev` starts the API with nodemon
- `npm start` starts the API in production mode

Frontend
- `npm run dev` starts Vite dev server
- `npm run build` builds the production bundle
- `npm run preview` previews the production build

**Notes**
- Resume analysis uses a local NLP pipeline and can run without external AI access.
- Test generation uses Gemini with a local fallback question set if the AI call fails.

**License**
MIT
