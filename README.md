# 🔐 Secure File Sharing & Document Management System

**Created by: Ronit Sharma, Vivek Jaglan, Vidhan Tyagi**

A full-stack secure file sharing and document management application built with Spring Boot and React.

---

## 🏗️ Tech Stack

| Layer       | Technology                                          |
|-------------|-----------------------------------------------------|
| Frontend    | React 18, Material UI v5, React Router v6, Axios   |
| Backend     | Spring Boot 3.2, Spring Security, Spring Data JPA   |
| Security    | JWT (JJWT), BCrypt password hashing                |
| Database    | MySQL 8 (PostgreSQL also supported)                 |
| File Store  | Local server storage (extensible to AWS S3)         |

---

## 📁 Project Structure

```
secure-file-sharing/
├── backend/                          # Spring Boot application
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/securefiles/
│       │   ├── SecureFileSharingApplication.java
│       │   ├── config/
│       │   │   └── SecurityConfig.java       # CORS, JWT filter chain, BCrypt
│       │   ├── controller/
│       │   │   ├── AuthController.java       # /auth/register, /auth/login
│       │   │   ├── FileController.java       # /files/** (upload, download, share)
│       │   │   ├── AdminController.java      # /admin/** (admin-only)
│       │   │   └── UserController.java       # /users/me
│       │   ├── dto/
│       │   │   ├── AuthDtos.java
│       │   │   ├── FileDtos.java
│       │   │   └── UserDtos.java
│       │   ├── entity/
│       │   │   ├── User.java                 # User entity with roles
│       │   │   ├── FileEntity.java           # Uploaded file metadata
│       │   │   ├── SharedFile.java           # Share tokens & settings
│       │   │   └── ActivityLog.java          # Audit trail
│       │   ├── exception/
│       │   │   ├── GlobalExceptionHandler.java
│       │   │   ├── ResourceNotFoundException.java
│       │   │   ├── UnauthorizedException.java
│       │   │   ├── FileStorageException.java
│       │   │   └── BadRequestException.java
│       │   ├── filter/
│       │   │   └── JwtAuthenticationFilter.java
│       │   ├── repository/
│       │   │   ├── UserRepository.java
│       │   │   ├── FileRepository.java
│       │   │   ├── SharedFileRepository.java
│       │   │   └── ActivityLogRepository.java
│       │   ├── security/
│       │   │   ├── JwtUtils.java
│       │   │   └── UserDetailsServiceImpl.java
│       │   └── service/
│       │       ├── AuthService.java
│       │       ├── FileService.java
│       │       ├── UserService.java
│       │       └── ActivityLogService.java
│       └── resources/
│           └── application.properties
│
└── frontend/                         # React application
    ├── package.json
    └── src/
        ├── App.js                    # Routing setup
        ├── index.js
        ├── context/
        │   └── AuthContext.js        # Global auth state + JWT storage
        ├── services/
        │   └── api.js                # Axios instance with JWT interceptors
        ├── components/
        │   ├── shared/
        │   │   ├── Layout.js         # Sidebar + Navbar
        │   │   └── ProtectedRoute.js # Route guards
        │   └── dashboard/
        │       ├── FileCard.js       # Individual file card UI
        │       └── ShareDialog.js    # Share link creation & management
        └── pages/
            ├── LoginPage.js
            ├── RegisterPage.js
            ├── DashboardPage.js      # Main file management view
            ├── FileUploadPage.js     # Drag & drop upload
            └── AdminPage.js          # User management & audit logs
```

---

## ⚡ Quick Start

### Prerequisites
- Java 17+
- Node.js 18+
- MySQL 8+ (running on localhost:3306)
- Maven 3.8+

---

### 1. Database Setup

```sql
-- Run in MySQL client
CREATE DATABASE secure_files_db;
CREATE USER 'securefiles'@'localhost' IDENTIFIED BY 'yourpassword';
GRANT ALL PRIVILEGES ON secure_files_db.* TO 'securefiles'@'localhost';
FLUSH PRIVILEGES;
```

---

### 2. Backend Setup (Spring Boot)

```bash
cd secure-file-sharing/backend

# Edit application.properties — update DB credentials:
# spring.datasource.username=securefiles
# spring.datasource.password=yourpassword

# Build and run
mvn clean install -DskipTests
mvn spring-boot:run
```

The backend starts at **http://localhost:8080/api**

> Hibernate will auto-create all tables on first run (`ddl-auto=update`).

---

### 3. Frontend Setup (React)

```bash
cd secure-file-sharing/frontend

npm install
npm start
```

The frontend starts at **http://localhost:3000**

---

### 4. Create First Admin User

After the app starts, register via the UI or API:

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "email": "admin@example.com",
    "password": "Admin@123",
    "firstName": "Admin",
    "lastName": "User"
  }'
```

Then manually update the role in MySQL:

```sql
UPDATE users SET role = 'ADMIN' WHERE username = 'admin';
```

---

## 🔌 API Documentation

**Base URL:** `http://localhost:8080/api`  
**Auth Header:** `Authorization: Bearer <JWT_TOKEN>`

---

### 🔑 Authentication

| Method | Endpoint           | Auth | Description              |
|--------|--------------------|------|--------------------------|
| POST   | `/auth/register`   | ❌   | Register new user        |
| POST   | `/auth/login`      | ❌   | Login, returns JWT token |
| GET    | `/auth/health`     | ❌   | API health check         |

**Register Request:**
```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "Secret123",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Login Request:**
```json
{
  "usernameOrEmail": "johndoe",
  "password": "Secret123"
}
```

**Auth Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "tokenType": "Bearer",
  "username": "johndoe",
  "email": "john@example.com",
  "role": "USER",
  "firstName": "John",
  "lastName": "Doe"
}
```

---

### 📁 Files

| Method | Endpoint                        | Auth | Description                        |
|--------|---------------------------------|------|------------------------------------|
| POST   | `/files/upload`                 | ✅   | Upload a file (multipart/form-data)|
| GET    | `/files`                        | ✅   | List user's files (paginated)      |
| GET    | `/files/{id}/download`          | ✅   | Download a file                    |
| GET    | `/files/{id}/preview`           | ✅   | Preview inline (images, PDFs)      |
| DELETE | `/files/{id}`                   | ✅   | Delete a file                      |
| POST   | `/files/share`                  | ✅   | Create share link                  |
| GET    | `/files/{id}/shares`            | ✅   | List shares for a file             |
| DELETE | `/files/share/{shareId}`        | ✅   | Revoke a share link                |
| GET    | `/files/shared/{token}/info`    | ❌   | Get shared file metadata           |
| GET    | `/files/shared/{token}/download`| ❌   | Download via share link            |

**File List Query Params:**
```
GET /files?query=report&page=0&size=12
```

**Share Request:**
```json
{
  "fileId": 42,
  "sharedEmail": "colleague@example.com",
  "expiryHours": 48,
  "maxDownloads": 5,
  "isPublic": true
}
```

**Share Response:**
```json
{
  "id": 7,
  "shareToken": "a1b2c3d4...",
  "shareLink": "http://localhost:8080/api/files/shared/a1b2c3d4.../download",
  "sharedEmail": "colleague@example.com",
  "expiresAt": "2024-12-15T10:00:00",
  "maxDownloads": 5,
  "downloadCount": 0,
  "isPublic": true,
  "isActive": true,
  "createdAt": "2024-12-13T10:00:00"
}
```

---

### 👤 User

| Method | Endpoint   | Auth | Description             |
|--------|------------|------|-------------------------|
| GET    | `/users/me`| ✅   | Get current user profile|

---

### 🛡️ Admin (ADMIN role required)

| Method | Endpoint                          | Auth  | Description               |
|--------|-----------------------------------|-------|---------------------------|
| GET    | `/admin/users`                    | ADMIN | List all users (paginated)|
| GET    | `/admin/users/{id}`               | ADMIN | Get user by ID            |
| PATCH  | `/admin/users/{id}/role`          | ADMIN | Update user role          |
| PATCH  | `/admin/users/{id}/toggle-status` | ADMIN | Enable/disable user       |
| DELETE | `/admin/users/{id}`               | ADMIN | Delete a user             |
| GET    | `/admin/logs`                     | ADMIN | View all activity logs    |

---

## 🔐 Security Features

| Feature                   | Implementation                                    |
|---------------------------|---------------------------------------------------|
| Authentication            | JWT (HS256), 24h expiry                           |
| Password hashing          | BCrypt with strength 12                           |
| Role-based access         | Spring Security `@PreAuthorize`, roles: USER/ADMIN|
| File type validation      | MIME type whitelist + size limit (50 MB)          |
| Unique filenames          | UUID-based stored names, prevents path traversal  |
| File hash                 | SHA-256 computed on upload                        |
| Share token security      | 64-char cryptographically random UUID tokens      |
| Share expiry              | Time-based and download-count-based limits        |
| CORS                      | Configured per `app.cors.allowed-origins`         |
| Input validation          | Jakarta Bean Validation on all DTOs               |
| Global error handling     | `@RestControllerAdvice` with structured errors    |
| Audit trail               | Async activity logging for all file operations    |

---

## 📧 Allowed File Types

| Type     | MIME                                                                  |
|----------|-----------------------------------------------------------------------|
| PDF      | application/pdf                                                       |
| Word     | application/msword, application/vnd.openxmlformats-officedocument...  |
| Images   | image/jpeg, image/png, image/gif                                      |
| Text     | text/plain                                                            |
| ZIP      | application/zip                                                       |

---

## 🗄️ Database Schema

```
users
  id, username (unique), email (unique), password (bcrypt),
  role (USER|ADMIN), enabled, first_name, last_name,
  created_at, updated_at

files
  id, original_name, stored_name (uuid, unique), file_path,
  content_type, size, file_hash, encrypted, status (ACTIVE|DELETED|QUARANTINED),
  owner_id (FK→users), uploaded_at, last_accessed

shared_files
  id, file_id (FK→files), shared_by_id (FK→users), shared_with_id (FK→users),
  share_token (unique), shared_email, expires_at, download_count,
  max_downloads, is_public, is_active, created_at

activity_logs
  id, user_id (FK→users), action, resource_type, resource_id,
  ip_address, user_agent, details, success, created_at
```

---

## 🔧 Configuration Reference (`application.properties`)

```properties
# File storage location
file.upload.dir=./uploads

# Max file size (bytes) — 50 MB
file.max-size=52428800

# JWT token validity (ms) — 24 hours
jwt.expiration=86400000

# Share token validity (ms) — 7 days
jwt.share-token-expiration=604800000

# Allowed CORS origins
app.cors.allowed-origins=http://localhost:3000
```

---

## 🚀 Extending to AWS S3

To replace local storage with S3:

1. Add dependency: `spring-cloud-aws-starter-s3`
2. Create `S3FileStorageService` implementing a `FileStorageService` interface
3. Inject `S3Client` with your bucket config
4. Update `FileService` to delegate to the S3 service

---

## 👥 Authors

This project was created by:

- **Ronit Sharma**
- **Vivek Jaglan**
- **Vidhan Tyagi**

---

## 📄 License

MIT License — free to use and modify for educational and commercial purposes.
