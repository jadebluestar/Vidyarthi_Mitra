# Vidyarthi Mitra : Unified Campus ERP System
<img width="205" height="205" alt="image" src="https://github.com/user-attachments/assets/f4530e86-ba83-4872-b1f2-6b969dd3088a" />


A comprehensive full-stack student management system with separate portals for **students** and **administrators**, built with modern web technologies and best practices.

---

## Technology Stack

* **Backend:** Node.js, Express, TypeScript, MongoDB
* **Frontend (Student):** React, TypeScript, TailwindCSS, Framer Motion
* **Frontend (Admin):** React, TypeScript, TailwindCSS, Framer Motion
* **Database:** MongoDB with Mongoose ODM
* **Authentication:** JWT with refresh tokens
* **API Documentation:** Swagger UI
* **Containerization:** Docker & Docker Compose

---

## Features

### Student Portal ([http://localhost:3000](http://localhost:3000))

* **Dashboard:** Profile overview, notifications, and recent activity
* **Fee Management:** View dues, process payments, download receipts, and track payment history
* **Library System:** Browse books, search catalog, manage borrowings with QR code integration
* **Hostel Management:** Room allocation, service requests, and room change applications
* **Academics:** Access timetables, view results, and download transcripts
* **Placements:** Browse job listings, track applications, and upload resumes
* **Certificates:** Request certificates, download documents, and verify authenticity
* **Gamification:** Earn points, unlock badges, compete on leaderboards, and track achievements
* **Chatbot:** Integrated support via WhatsApp and Telegram

### Admin Panel ([http://localhost:3001/admin](http://localhost:3001/admin))

* **Dashboard:** System overview with statistics and real-time alerts
* **User Management:** Complete CRUD operations, bulk CSV import/export, and role management
* **Fee Management:** Create fee structures, track payments, generate reports, and process refunds
* **Library Management:** Manage book inventory, track borrowings, and handle fines
* **Hostel Management:** Allocate rooms, view occupancy reports, and manage service requests
* **Academic Management:** Create timetables, upload results, and manage courses
* **Placement Management:** Post job opportunities, review applications, and manage company partnerships
* **Certificate Management:** Issue certificates with QR codes and blockchain-backed verification
* **Gamification Controls:** Award points and badges, manage leaderboard rules
* **Analytics & Insights:** Comprehensive reporting with predictive analytics
* **System Administration:** File uploads, health monitoring, backup, and restore functionality

---

## Getting Started

### Prerequisites

* Node.js 18 or higher
* Docker & Docker Compose (recommended)
* MongoDB (or use Docker)

### Installation

#### 1. Clone the repository

```bash
git clone <repository-url>
cd student-portal
```

#### 2. Configure environment variables

```bash
cp .env.example .env
# Edit .env with your configuration
```

#### 3. Start with Docker (Recommended)

```bash
docker-compose up -d
```

#### 4. Manual setup (Alternative)

```bash
# Install dependencies for all services
cd backend && npm install
cd ../frontend-student && npm install
cd ../frontend-admin && npm install

# Start MongoDB (if not using Docker)
mongod

# Seed the database with initial data
cd backend && npm run seed

# Start all services in separate terminals
npm run dev              # Backend on port 5000
cd ../frontend-student && npm run dev  # Student portal on port 3000
cd ../frontend-admin && npm run dev    # Admin panel on port 3001
```

#### Default Admin Account

* **Email:** [admin@studentportal.com](mailto:admin@studentportal.com)
* **Password:** admin123
* **Role:** admin

---

## API Documentation

* **Swagger UI:** [http://localhost:5000/api-docs](http://localhost:5000/api-docs)
* **API Specification:** [http://localhost:5000/api-docs.json](http://localhost:5000/api-docs.json)
* **Health Check:** [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## Authentication System

**JWT Configuration**

* Access Token: 1-hour expiration
* Refresh Token: 7-day expiration
* User Roles: `student`, `admin`

**Authentication Endpoints**

* `POST /api/auth/register` — Create new user account
* `POST /api/auth/login` — Authenticate and receive tokens
* `POST /api/auth/refresh` — Refresh expired access token

---

## Testing

```bash
# Backend unit and integration tests
cd backend && npm test

# Frontend student portal tests
cd frontend-student && npm test

# Frontend admin panel tests
cd frontend-admin && npm test

# End-to-end tests
npm run test:e2e
```

---

## Project Structure

```
student-portal/
├── backend/                    # Node.js API server
│   ├── src/
│   │   ├── controllers/       # Request handlers
│   │   ├── middleware/        # Auth, validation, error handling
│   │   ├── models/            # MongoDB schemas
│   │   ├── routes/            # API endpoints
│   │   ├── services/          # Business logic layer
│   │   └── utils/             # Helper functions & seed scripts
│   └── tests/                  # Jest test suites
│
├── frontend-student/           # Student portal (React)
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── contexts/          # React context providers
│   │   ├── pages/             # Route components
│   │   ├── services/          # API integration
│   │   └── utils/             # Helper utilities
│   └── tests/                  # React Testing Library
│
├── frontend-admin/             # Admin panel (React)
│   └── src/                    # Mirror of student portal structure
│
├── docker-compose.yml          # Container orchestration
├── .env.example                # Environment configuration template
└── .github/workflows/          # CI/CD automation
```

---

## Available Scripts

### Backend

```bash
npm run dev      # Start development server with hot reload
npm run build    # Compile TypeScript to JavaScript
npm run start    # Start production server
npm run seed     # Populate database with sample data
npm test         # Run Jest test suite
npm run lint     # Check code quality with ESLint
```

### Frontend

```bash
npm run dev      # Start Vite development server
npm run build    # Create optimized production build
npm run preview  # Preview production build locally
npm test         # Run Vitest test suite
npm run lint     # Check code quality with ESLint
```

### Docker Management

```bash
docker-compose up -d            # Start all services in detached mode
docker-compose logs -f          # View real-time logs
docker-compose down             # Stop all services
docker-compose up --build       # Rebuild and restart services
docker-compose down -v          # Remove volumes and clean up
```

---

## Acceptance Criteria

* ✅ Seed script creates default admin user (`admin@studentportal.com / admin123`)
* ✅ Health check endpoint (`GET /api/health`) returns system status
* ✅ Swagger documentation (`/api-docs`) lists all available endpoints
* ✅ Admin can create users, bulk import from CSV, and manage fee structures
* ✅ Students can log in, view outstanding fees, process payments, and manage library books
* ✅ Certificate issuance generates PDF documents with QR code verification
* ✅ Leaderboard displays user points, badges, and achievements
* ✅ Analytics endpoints return aggregated insights and reports
* ✅ All unit tests and end-to-end tests pass successfully

---

## Development Guide

**Adding New Features**

1. Define data models in `backend/src/models/`
2. Create API routes in `backend/src/routes/`
3. Implement business logic in `backend/src/controllers/`
4. Build frontend interfaces in respective `src/pages/` directories
5. Write comprehensive tests in `tests/` directories
6. Update API documentation in Swagger annotations

---

## Environment Configuration

Refer to `.env.example` for all required environment variables. Key configurations include:

* Database connection strings
* JWT secrets and expiration times
* API keys for external services
* Port configurations
* File upload settings



