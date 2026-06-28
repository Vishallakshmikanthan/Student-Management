# 🎓 Student & Internship Management System (SIMS)

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)

An industry-grade, full-stack platform designed to streamline student administration, track attendance (including barcode scanning), and manage the entire lifecycle of student internships from project assignment to offer letter generation and completion.

---

## ✨ Key Features

- **👨‍🎓 Student Management**: Complete student records including department and organization affiliation. Bulk import capabilities via CSV.
- **📅 Attendance Tracking**: Daily attendance logs, bulk updates, and batch barcode scanning for rapid entry.
- **💼 Internship Lifecycle**: End-to-end management (Pending ➔ Active ➔ Completed) for internships.
- **📄 Document Generation & Storage**: Automated PDF generation for offer letters, AWS S3 integration for secure document storage, and tracking of signed offers.
- **🏢 Organizational Control**: Manage multiple departments and organizations/colleges natively.
- **🔐 Secure Authentication**: JWT-based secure access for administration.

---

## 🏗️ High-Level Architecture

The system utilizes a decoupled, modern architecture: a React-based SPA consuming a high-performance Python REST API. 

```mermaid
graph TD
    %% Define Nodes
    Client((Web Client))
    
    subgraph Frontend [Next.js App Router]
        UI[React UI Components]
        Tailwind[Tailwind CSS v4]
        Hooks[Custom Hooks/Services]
    end
    
    subgraph Backend [FastAPI Server]
        API[RESTful Endpoints]
        Auth[JWT Auth Middleware]
        Services[Business Logic & S3/PDF]
        DBClient[Psycopg2 DB Client]
    end
    
    subgraph Storage [Persistent Storage]
        DB[(PostgreSQL)]
        S3[AWS S3 Bucket]
    end

    %% Connections
    Client -->|HTTP/HTTPS| UI
    UI --> Hooks
    Hooks -->|Fetch/Axios| API
    
    API --> Auth
    Auth --> Services
    Services --> DBClient
    Services -->|Boto3 API| S3
    
    DBClient -->|Raw SQL Queries| DB
    
    classDef client fill:#f9f,stroke:#333,stroke-width:2px;
    classDef frontend fill:#e1f5fe,stroke:#0288d1,stroke-width:2px;
    classDef backend fill:#e8f5e9,stroke:#388e3c,stroke-width:2px;
    classDef db fill:#fff3e0,stroke:#f57c00,stroke-width:2px;
    
    class Client client;
    class UI,Tailwind,Hooks frontend;
    class API,Auth,Services,DBClient backend;
    class DB,S3 db;
```

---

## 🗄️ Database Entity-Relationship (ER) Diagram

A highly normalized SQL database schema engineered for scalability and strict referential integrity.

```mermaid
erDiagram
    USERS {
        int id PK
        string email
        string password
    }
    DEPARTMENTS {
        int id PK
        string Deptname
        string Deptcode
    }
    ORGANIZATION {
        int id PK
        string collegename
    }
    STUDENT {
        int id PK
        string name
        string regno UK
        string idno UK
        string email
        int passoutyear
        int deptid FK
        int collegename FK
    }
    ATTENDANCE {
        int id PK
        int student FK
        date date
        boolean status
    }
    PROJECTS {
        int id PK
        string project_name
        boolean project_status
    }
    INTERNSHIPS {
        int id PK
        int project_id FK
        boolean stipend
        boolean status
        date start_date
        date end_date
        int student FK
        string state "enum: pending/active/completed"
        string offer_letter_url
        string signed_offer_url
    }
    INTERNSHIP_EXTENSIONS {
        int id PK
        int internship_id FK
        date previous_end_date
        date new_end_date
        string reason
    }
    
    STUDENT }o--|| DEPARTMENTS : "belongs to"
    STUDENT }o--|| ORGANIZATION : "studies at"
    STUDENT ||--o{ ATTENDANCE : "tracks"
    STUDENT ||--o{ INTERNSHIPS : "undertakes"
    PROJECTS ||--o{ INTERNSHIPS : "assigned to"
    INTERNSHIPS ||--o{ INTERNSHIP_EXTENSIONS : "may have"
```

### Database Schema Highlights:
- **Strict Constraints**: Unique constraints on student `regno` and `idno`.
- **Cascading Deletes**: Automatic cleanup of attendance and internships when a student is deleted.
- **State Management**: Internships enforce rigid state transitions (`pending`, `active`, `completed`) via CHECK constraints.
- **Complex Aggregations**: Raw SQL operations via `psycopg2` ensure highly optimized dashboard querying.

---

## ⚙️ Backend Data Flow Architecture

The FastAPI backend uses a layered architecture, abstracting database queries from the router logic and separating third-party integrations (S3, PDF generation).

```mermaid
sequenceDiagram
    participant C as Web Client
    participant R as FastAPI Router
    participant A as Auth Middleware
    participant S as Services (PDF/S3)
    participant D as Database (Psycopg2)
    participant DB as PostgreSQL
    participant AWS as AWS S3

    C->>R: POST /internships/{id}/offer-letter
    R->>A: Validate JWT
    A-->>R: Authorized
    R->>D: Fetch Student & Internship details
    D->>DB: SELECT query
    DB-->>D: Return Data
    D-->>R: Return Data
    R->>S: Generate PDF Offer
    S-->>R: Return PDF Buffer
    R->>S: Upload to S3
    S->>AWS: PutObject
    AWS-->>S: Return S3 URL
    S-->>R: Return Object URL
    R->>D: Update internship_offer_letter_url
    D->>DB: UPDATE query
    DB-->>D: Ack
    D-->>R: Ack
    R-->>C: 200 OK + Presigned URL
```

---

## 🚀 Getting Started

### 📋 Prerequisites

- **Python**: 3.10+
- **Node.js**: v20+
- **Database**: PostgreSQL 14+
- **Cloud**: AWS Account (S3 Buckets)

### 💻 Backend Setup (FastAPI)

1. **Navigate to Backend**
   ```bash
   cd Backend
   ```
2. **Create and Activate Virtual Environment**
   ```bash
   python -m venv venv
   source venv/bin/activate # Windows: venv\Scripts\activate
   ```
3. **Install Dependencies**
   ```bash
   pip install -r Requirements.txt
   ```
4. **Environment Variables**
   Create a `.env` file from `.env.example`:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=student_db
   DB_USER=postgres
   DB_PASSWORD=your_password
   AWS_ACCESS_KEY_ID=xxx
   AWS_SECRET_ACCESS_KEY=xxx
   S3_BUCKET_NAME=your_bucket
   ```
5. **Run the Server**
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```
   > **Note:** API documentation is auto-generated and available at `http://localhost:8000/docs`.

### 🖥️ Frontend Setup (Next.js)

1. **Navigate to Frontend**
   ```bash
   cd Frontend/stic-student
   ```
2. **Install Dependencies**
   ```bash
   npm install
   ```
3. **Run Development Server**
   ```bash
   npm run dev
   ```
   > The application will be running at `http://localhost:3000`.

---

## 📖 API Documentation Summary

The backend exposes a highly RESTful API interface. Here are the core modules:

- **`/auth`**: Login and JWT token generation.
- **`/students`**: CRUD for students, Bulk CSV import, Search (Typeahead), and `with-internship` aggregation.
- **`/projects`**: Create and manage projects, view students assigned to specific projects.
- **`/internships`**: State-driven internship lifecycle (Activate, Complete), Offer letter generation, signed offer uploads, and extensions.
- **`/attendance`**: Daily tracking, Batch Barcode Scanning, and bulk operations.

---

## 🛠️ Tech Stack Deep-Dive

### Backend
- **FastAPI**: Chosen for its async capabilities and automatic OpenAPI (Swagger) documentation generation via Pydantic models.
- **Psycopg2 (RealDictCursor)**: Provides high-performance, raw SQL query capabilities mapping results directly to dictionaries.
- **PyMuPDF / ReportLab**: For dynamically injecting data into branded PDF offer letters.
- **Boto3**: Seamless integration with AWS S3 for saving generated documents and receiving signed uploads.

### Frontend
- **Next.js (App Router)**: Utilizing server-side rendering (SSR) and modern React features for optimal performance and SEO.
- **Tailwind CSS v4**: Utility-first CSS framework for rapid, responsive UI development.
- **Lucide React**: Crisp, customizable SVG icon set.

---
*Built with ❤️ for modern academic and organizational management.*
