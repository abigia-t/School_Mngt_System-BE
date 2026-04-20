# Database Setup Guide - MySQL with Prisma

This guide explains how to create and manage the database using Prisma ORM.

---

## Prerequisites

1. **MySQL Server** installed and running
2. **Node.js** and npm installed
3. **Prisma CLI** installed (included in project dependencies)

---

## Step 1: Install MySQL

### Windows
```bash
# Download from https://dev.mysql.com/downloads/mysql/
# Or use Chocolatey
choco install mysql
```

### macOS
```bash
# Using Homebrew
brew install mysql
brew services start mysql
```

### Linux (Ubuntu/Debian)
```bash
sudo apt-get update
sudo apt-get install mysql-server
sudo systemctl start mysql
```

---

## Step 2: Create MySQL User and Database

### Connect to MySQL
```bash
mysql -u root -p
# Enter your root password
```

### Create Database and User
```sql
-- Create database
CREATE DATABASE school_system;

-- Create user
CREATE USER 'school_user'@'localhost' IDENTIFIED BY 'secure_password_123';

-- Grant privileges
GRANT ALL PRIVILEGES ON school_system.* TO 'school_user'@'localhost';

-- Flush privileges
FLUSH PRIVILEGES;

-- Exit MySQL
EXIT;
```

---

## Step 3: Configure Environment Variables

### Create `.env` file in `school_system_back/`

```env
# Database Configuration
DATABASE_URL="mysql://school_user:secure_password_123@localhost:3306/school_system"

# JWT Configuration
JWT_SECRET_KEY=your-super-secret-key-at-least-32-characters-long-for-security
REFRESH_TOKEN_SECRET=your-refresh-token-secret-at-least-32-characters-long

# Server Configuration
NODE_ENV=development
PORT=14217

# Logging Configuration
LOG_LEVEL=INFO

# CORS Configuration
CORS_ORIGINS=http://localhost:3000,http://localhost:3001
STAGING_FRONTEND_URL=https://staging.example.com
PRODUCTION_FRONTEND_URL=https://example.com

# School Configuration
SCHOOL_NAME=Your School Name
```

### Important Notes
- Replace `secure_password_123` with a strong password
- Replace `your-super-secret-key...` with a random 32+ character string
- Update `SCHOOL_NAME` with your school name

---

## Step 4: Install Dependencies

```bash
cd school_system_back
npm install
```

---

## Step 5: Run Prisma Migrations

### Generate Prisma Client
```bash
npx prisma generate
```

### Create Database Schema
```bash
npx prisma migrate dev --name init
```

This command will:
1. Create all tables defined in `schema.prisma`
2. Generate Prisma Client
3. Create a migration file

### Output
```
✔ Your database has been created at mysql://school_user:***@localhost:3306/school_system

✔ Prisma Migrate created the following migration:

  migrations/
    └─ 20240415000000_init/
      └─ migration.sql

✔ Run `npx prisma migrate deploy` to apply the migration
✔ Run `npx prisma migrate dev` to create a new migration and apply it
✔ Run `npx prisma studio` to browse your data in Prisma Studio
```

---

## Step 6: Verify Database Creation

### Option 1: Using Prisma Studio (Recommended)
```bash
npx prisma studio
```

This opens a web interface at `http://localhost:5555` where you can:
- View all tables
- Browse data
- Create/edit/delete records
- Run queries

### Option 2: Using MySQL CLI
```bash
mysql -u school_user -p school_system

# Show tables
SHOW TABLES;

# Describe a table
DESCRIBE User;

# Exit
EXIT;
```

### Option 3: Using MySQL Workbench
1. Open MySQL Workbench
2. Create new connection with:
   - Hostname: localhost
   - Port: 3306
   - Username: school_user
   - Password: secure_password_123
3. Connect and browse the `school_system` database

---

## Step 7: Seed Database (Optional)

### Create Seed File

Create `school_system_back/prisma/seed.js`:

```javascript
const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('../lib/crypto');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create admin user
  const adminPassword = await hashPassword('Admin@123');
  const admin = await prisma.user.create({
    data: {
      email: 'admin@school.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  console.log('Admin user created:', admin.email);

  // Create teacher user
  const teacherPassword = await hashPassword('Teacher@123');
  const teacher = await prisma.user.create({
    data: {
      email: 'teacher@school.com',
      password: teacherPassword,
      role: 'TEACHER',
    },
  });

  console.log('Teacher user created:', teacher.email);

  // Create parent user
  const parentPassword = await hashPassword('Parent@123');
  const parent = await prisma.user.create({
    data: {
      email: 'parent@school.com',
      password: parentPassword,
      role: 'PARENT',
    },
  });

  console.log('Parent user created:', parent.email);

  // Create student user
  const studentPassword = await hashPassword('Student@123');
  const student = await prisma.user.create({
    data: {
      email: 'student@school.com',
      password: studentPassword,
      role: 'STUDENT',
    },
  });

  console.log('Student user created:', student.email);

  console.log('Database seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

### Update `package.json`

Add seed script to `package.json`:

```json
{
  "scripts": {
    "dev": "nodemon app.js",
    "start": "node app.js",
    "test": "jest --detectOpenHandles",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "prisma:seed": "node prisma/seed.js",
    "prisma:studio": "prisma studio"
  }
}
```

### Run Seed
```bash
npm run prisma:seed
```

---

## Step 8: Start the Application

```bash
npm run dev
```

You should see:
```
✓ Environment configuration validated successfully
=== Configuration Summary ===
Environment: development
Port: 14217
Log Level: INFO
CORS Origins: http://localhost:3000
Database: Configured
JWT Secret: Configured
=============================

app running at port 14217
```

---

## Common Prisma Commands

### View Database in Studio
```bash
npx prisma studio
```

### Create New Migration
```bash
npx prisma migrate dev --name add_new_field
```

### Apply Migrations
```bash
npx prisma migrate deploy
```

### Reset Database (⚠️ Deletes all data)
```bash
npx prisma migrate reset
```

### Generate Prisma Client
```bash
npx prisma generate
```

### Format Schema
```bash
npx prisma format
```

### Validate Schema
```bash
npx prisma validate
```

---

## Troubleshooting

### Error: "Can't reach database server"
```
Solution:
1. Verify MySQL is running: sudo systemctl status mysql
2. Check DATABASE_URL in .env
3. Verify credentials: mysql -u school_user -p
```

### Error: "Access denied for user"
```
Solution:
1. Verify username and password in DATABASE_URL
2. Check user privileges: SHOW GRANTS FOR 'school_user'@'localhost';
3. Recreate user if needed
```

### Error: "Unknown database"
```
Solution:
1. Create database: CREATE DATABASE school_system;
2. Grant privileges: GRANT ALL PRIVILEGES ON school_system.* TO 'school_user'@'localhost';
3. Run migration: npx prisma migrate dev
```

### Error: "Prisma Client not generated"
```
Solution:
npx prisma generate
```

### Error: "Migration failed"
```
Solution:
1. Check migration file for syntax errors
2. Verify database connection
3. Reset and retry: npx prisma migrate reset
```

---

## Database Schema Overview

The database includes the following tables:

### User
- id (UUID)
- email (String, unique)
- password (String, hashed)
- role (ADMIN, TEACHER, PARENT, STUDENT)
- loginAttemptCount (Int)
- lastLoginAttempt (DateTime)
- createdAt (DateTime)
- updatedAt (DateTime)

### RefreshToken
- id (UUID)
- token (String, unique)
- userId (UUID, foreign key)
- expiresAt (DateTime)
- revokedAt (DateTime, nullable)
- createdAt (DateTime)

### Student
- id (UUID)
- email (String, unique)
- name (String)
- userId (UUID, foreign key)
- createdAt (DateTime)
- updatedAt (DateTime)

### Teacher
- id (UUID)
- email (String, unique)
- name (String)
- userId (UUID, foreign key)
- createdAt (DateTime)
- updatedAt (DateTime)

### Parent
- id (UUID)
- email (String, unique)
- name (String)
- userId (UUID, foreign key)
- createdAt (DateTime)
- updatedAt (DateTime)

### Admin
- id (UUID)
- name (String)
- schoolName (String)
- userId (UUID, foreign key)
- createdAt (DateTime)
- updatedAt (DateTime)

### Payment
- id (UUID)
- studentId (UUID, foreign key)
- amount (Decimal)
- description (String)
- paymentDate (DateTime)
- status (PENDING, COMPLETED)
- createdAt (DateTime)
- updatedAt (DateTime)

---

## Test Database Connection

### Create Test Script

Create `school_system_back/test-db.js`:

```javascript
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Testing database connection...');
    
    // Test connection
    const result = await prisma.$queryRaw`SELECT 1`;
    console.log('✓ Database connection successful');
    
    // Count users
    const userCount = await prisma.user.count();
    console.log(`✓ Users in database: ${userCount}`);
    
    // List all users
    const users = await prisma.user.findMany({
      select: { id: true, email: true, role: true }
    });
    console.log('✓ Users:', users);
    
  } catch (error) {
    console.error('✗ Database connection failed:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
```

### Run Test
```bash
node test-db.js
```

---

## Production Database Setup

For production, use:

```env
DATABASE_URL="mysql://school_user:strong_password@prod-db-host:3306/school_system?sslaccept=strict"
```

### Additional Production Steps

1. **Enable SSL/TLS**
   ```env
   DATABASE_URL="mysql://user:pass@host/db?sslaccept=strict"
   ```

2. **Configure Connection Pool**
   ```env
   DATABASE_URL="mysql://user:pass@host/db?connection_limit=10&pool_timeout=0"
   ```

3. **Enable Query Logging**
   ```javascript
   const prisma = new PrismaClient({
     log: ['query', 'error', 'warn']
   });
   ```

4. **Backup Database**
   ```bash
   mysqldump -u school_user -p school_system > backup.sql
   ```

5. **Restore Database**
   ```bash
   mysql -u school_user -p school_system < backup.sql
   ```

---

## Next Steps

1. ✓ Create database with Prisma
2. ✓ Seed initial data (optional)
3. ✓ Start the backend server
4. ✓ Test API endpoints
5. ✓ Connect frontend to backend

---

## Support

For more information:
- Prisma Documentation: https://www.prisma.io/docs/
- MySQL Documentation: https://dev.mysql.com/doc/
- Schema File: `school_system_back/prisma/schema.prisma`
