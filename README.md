# AI Code Review Platform

A full-stack AI-assisted code review workspace built with React, Express, and Node.js.

## Features
- Paste or upload code snippets for analysis
- Review complexity, functions, classes, and maintainability issues
- Inspect repository metadata from GitHub URLs
- Receive a structured AI review summary
- Keep a local history of recent reviews

## Run locally
1. Install dependencies: npm install
2. Start the app: npm run dev
3. Open http://localhost:5173

## API
- GET /api/health
- POST /api/analyze
- POST /api/review
- GET /api/repositories

## Testing
- npm test
