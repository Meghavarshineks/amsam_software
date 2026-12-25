# 📖 Amsam Agency ERP — How the Software Works

This guide explains the architecture, directory structure, and coding concepts used to build your custom Cement Distributor ERP. It is designed to help you learn and understand how the parts connect.

---

## 🏗️ 1. High-Level Architecture (The 3 Pillars)

The software is split into three main layers that talk to each other:

```
┌────────────────────────────────────────────────────────┐
│                    1. ELECTRON SHELL                   │
│           (Turns the code into a Windows .exe)         │
│                                                        │
│   ┌────────────────────────────────────────────────┐   │
│   │               2. FRONTEND (React)              │   │
│   │       (The buttons, tabs, forms, and tables)   │   │
│   └───────────────────────┬────────────────────────┘   │
└───────────────────────────┼────────────────────────────┘
                            │ API Calls (JSON data)
                            ▼
    ┌────────────────────────────────────────────────┐
    │               3. BACKEND (Express)             │
    │         (The server, logic, and security)      │
    └───────────────────────┬────────────────────────┘
                            │ Prisma ORM (SQL Queries)
                            ▼
    ┌────────────────────────────────────────────────┐
    │              4. DATABASE (PostgreSQL)          │
    │             (Saves customers, sales, etc.)     │
    └────────────────────────────────────────────────┘
```

### Pillar A: The Frontend (React.js + Ant Design)
* **Folder:** `frontend/`
* **What it does:** This is the user interface. It draws the 12 tabs, fields, dropdowns, and buttons. 
* **Key Library:** We use **Ant Design (antd)**, which is an industry-standard UI toolkit. It provides pre-made, beautiful inputs, tables, menus, and layout frameworks so we don't have to code them from scratch.
* **How it compiles:** We use **Vite** to bundle this React code into fast, lightweight files.

### Pillar B: The Backend (Node.js + Express)
* **Folder:** `backend/`
* **What it does:** This is the "brain." It listens for data sent by the frontend, runs database logic, checks user credentials, computes internal discounts, and sends data back.
* **Key Tool:** **Prisma ORM**. An ORM (Object-Relational Mapper) lets us write database commands in normal JavaScript instead of complex SQL queries.

### Pillar C: The Database (PostgreSQL)
* **What it does:** This is the permanent memory. It stores your lists of customers, suppliers, transactions, and settings in structured tables. It runs as a background service on your Windows laptop.

### The Shell: Electron.js
* **Folder:** `electron/`
* **What it does:** Electron wraps your frontend website inside a native Windows application. It allows you to package the entire project into a single `.exe` file that starts up like Microsoft Teams or Slack.

---

## 📂 2. File-by-File Explanation

Here is the purpose of the key files in your workspace:

### 🗃️ Root Directory
* **`package.json`**: This is the orchestrator. It manages the dependencies for running the app. Its most important script is `"dev"`. It runs a utility called `concurrently` to start the backend API and frontend Vite server at the exact same time, then boots Electron once they are ready.

### 🖥️ `electron/` Folder
* **`main.js`**: The starting point of the desktop app. It instructs Electron to create a browser window (`BrowserWindow`), set the width and height, hide the default menu bar, and load the Vite developer URL (`http://localhost:5173`) on startup.
* **`preload.js`**: A security bridge. It isolates the frontend React code from the system's files for safety, allowing only specific messages to pass between the desktop OS and the React UI.

### 🎨 `frontend/src/` Folder
* **`main.jsx`**: Bootstraps your React app and wraps it in a `<ConfigProvider>` to apply the custom **Blue Theme** globally.
* **`index.css`**: Contains custom scrollbars and custom table row styling.
* **`App.jsx`**: The core component. It uses state variables to hold current active selections and controls the navigation logic. It contains modular blocks for:
  - **Dashboard:** Reads data arrays, runs mathematical sums (like totals), and flags alerts if any customer's balance exceeds their credit limit.
  - **Discounts Tab:** Let's you save campaigns.
  - **New Purchase Modal:** Has toggle selectors to apply discounts, calculate the net cost internally, and associate purchases with direct customer delivery.

### ⚙️ `backend/` Folder
* **`server.js`**: An Express server. It sets up middlewares (like `cors` to allow frontend connection, and `express.json()` to parse request bodies) and manages API endpoints (routes).
* **`.env`**: Stores the secret connection URL of your local database.
* **`prisma/schema.prisma`**: The blueprint of your database. It defines the models (tables) and relations. For example, it tells the database that a `Sale` must belong to a `Customer`, and that a `SaleItem` must belong to a `Sale`.

---

## 🔄 3. How Data Flows (Example: Saving a Sale)

Here is what happens step-by-step when a staff member creates a sale:

```
1. Staff selects Customer & Brand on the frontend, enters bags, and clicks "Save"
                                 ↓
2. React takes these inputs and sends an HTTP POST request to the API:
   POST http://localhost:3001/api/sales { customerId: 1, brand: 'UltraTech', bags: 100 }
                                 ↓
3. The Express Server receives the request and:
   a. Checks if the user is authorized.
   b. Auto-converts the bags to tons using the brand's bag size.
   c. Looks up the unit price for that brand.
   d. Computes the total cost.
                                 ↓
4. The server instructs Prisma to write this into the database:
   prisma.sale.create({ data: { ... } })
                                 ↓
5. Prisma runs the SQL queries to insert rows in the `sales` and `sale_items` tables.
                                 ↓
6. The database auto-updates the customer's live balance:
   New Balance = Old Balance + Total Sale Amount
                                 ↓
7. The database confirms the write was successful.
                                 ↓
8. Express sends a "Success" message back to the frontend.
                                 ↓
9. React displays a notification: "Sale saved successfully!" and refreshes the ledger.
```

---

## 💡 4. Coding Concepts to Study

If you want to modify or learn more from this code, study these topics:
1. **React State (`useState`)**: Used to temporarily hold form inputs, active tabs, and list arrays before sending them to the database.
2. **Ant Design Table (`<Table />`)**: Check how it maps arrays of objects to columns using the `dataSource` and `columns` attributes.
3. **Prisma Relations (`@relation`)**: Look at `schema.prisma` to see how the tables are connected. For example, how a `CementType` holds a reference to a `Brand`.
4. **Conditional Rendering**: Look at `App.jsx` (e.g. `{role !== 'Team' && ...}`) to see how tabs or profit figures are hidden depending on the active user role.
