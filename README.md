# Backend - NestJS Authentication Module

## Installation

```bash
npm install
```

## Environment Variables

Create a `.env` file with the following variables:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=ecommerce

JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d

PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:4200
```

## Running the Application

```bash
# Development
npm run start:dev

# Production
npm run build
npm run start:prod
```

## API Documentation

Swagger documentation is available at: **`http://localhost:3000/api`**

The Swagger UI provides interactive API documentation with:
- Complete endpoint descriptions
- Request/response schemas with examples
- Try-it-out functionality
- JWT Bearer authentication support

## API Endpoints

- `POST /auth/register` - Register new user
- `POST /auth/login` - Login
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` - Logout
- `GET /auth/me` - Get current user
- `GET /auth/admin-only` - Admin-only endpoint (requires ADMIN role)

