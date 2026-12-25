# 🚀 Amsam Agency ERP — Local Laptop Setup Guide

Follow this guide to get the Cement Distributor ERP software running on your personal testing PC.

---

## 🛠️ Step 1 — Prerequisites to Install on Your Laptop

Before running the code, install these two core software engines on your Windows laptop:

### 1. Node.js (LTS v20 or v22)
Your current system has Node.js `v14.17.0` which is too old for modern libraries (causes syntax crashes).
- **Download Link:** [nodejs.org](https://nodejs.org/en)
- **What to install:** Download the **LTS** installer (Recommended for most users).
- **Check installation:** Open Command Prompt and type:
  ```cmd
  node -v
  npm -v
  ```
  *(Make sure it displays `v20.x` or `v22.x`)*

### 2. PostgreSQL Database (v15 or v16)
This is the database where all transaction logs, customers, suppliers, and ledger entries are stored.
- **Download Link:** [postgresql.org/download/windows](https://www.postgresql.org/download/windows/)
- **Installation steps:**
  1. Download the interactive installer and run it.
  2. Set a **Password** during installation (e.g., `admin123`). **Remember this password!**
  3. Keep the default port as `5432`.
  4. Once installed, open **pgAdmin** (included in the installer), right-click "Servers", connect using your password, and create a new database named:
     ```
     amsam_db
     ```

---

## 📂 Step 2 — Configure the Connection Password

1. Open this project folder in your editor (e.g., VS Code).
2. Open the backend configuration file located at: `D:\Anti-Gravity\Amsam_software\backend\.env`
3. Edit the `DATABASE_URL` line and replace `YOUR_DB_PASSWORD` with the database password you chose during PostgreSQL installation:

```env
# Example if password is "admin123"
DATABASE_URL="postgresql://postgres:admin123@localhost:5432/amsam_db?schema=public"
```

---

## 🏃 Step 3 — Launch the Application

Open a command terminal (Command Prompt, PowerShell, or VS Code terminal) pointing to the root workspace directory `D:\Anti-Gravity\Amsam_software\` and run the following three commands:

### 1. Install All Dependencies
This will install all packages for the root runner, frontend, and backend automatically:
```cmd
npm run install:all
```

### 2. Create the Database Tables
This command creates all the tables (customers, sales, transactions) inside your local PostgreSQL database:
```cmd
cd backend
npx prisma db push
cd ..
```

### 3. Run Development Mode
Start the live system (it concurrently launches Node.js API + React frontend + Electron window):
```cmd
npm run dev
```

The Electron desktop window will automatically pop open on your screen with the blue theme and the 11 functional tabs!

---

## 📁 Workspace File Map

Here is what has been set up in your folder:
```
D:\Anti-Gravity\Amsam_software\
├── package.json               # Root config (runs concurrent front/back/electron)
├── implementation_plan.md     # Saved copy of your specifications
├── electron/
│   ├── main.js                # Shell logic (loads dev server or dist builds)
│   └── preload.js             # Secure desktop-to-web API bridge
├── frontend/
│   ├── package.json           # React configs (Ant Design UI, Axios, Recharts)
│   ├── index.html
│   ├── vite.config.js         # Path base configs for Electron loading
│   └── src/
│       ├── main.jsx           # App entry point
│       ├── index.css          # Custom scrollbars, blue theme colors
│       ├── App.jsx            # Interactive frontend prototype (11 tabs)
│       └── assets/            # Project logos
└── backend/
    ├── package.json           # Node API configs
    ├── server.js              # Express routing middleware
    ├── .env                   # DB connection config file
    └── prisma/
        └── schema.prisma      # PostgreSQL Database schemas (users, sales, ledgers)
```
