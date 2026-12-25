# Cement Distributor ERP - Implementation Plan (v4)
### Stack: Electron + React + Node.js + PostgreSQL

---

## Confirmed Decisions

| Question | Answer |
|---|---|
| GST on bills | No GST |
| Bill / Invoice PDF | REMOVED - bills created in Tally for audit |
| Bill number format | AA/JV + YEAR/MONTH/TypeCode+Serial e.g. JV/2026/07/CT01 |
| Classification per entry | AA or JV (Internal classification) - selected on every sale/purchase |
| Bag size | Variable per brand/type |
| Stock management | REMOVED |
| Company header on ledger | Logo (preloaded Amsam_logo.png) + Amsam Agency + Address |
| Customer/Supplier codes | JVC0001, JVC0002... |
| WhatsApp ledger sharing | Quick Ledger + Detailed Ledger buttons, customizable phone config |
| Quantity on entries | Both bags AND tons |
| Report filters | Calendar Year + Financial Year (Apr-Mar) |
| Notes field on entries | Optional notes per sale/purchase |
| Outstanding in WhatsApp | Included in WhatsApp message text |
| One-click backup button | In Settings tab |
| Added by field | Internal only |
| Wrong password alerts | Silent log to Owner + Admin only |
| Tally integration | Not needed |
| Opening Balances | Manually entered directly in the Customer creation/edit form |

---

## Role Access Matrix

| Feature / Module | Owner | Admin | Team |
|---|:---:|:---:|:---:|
| Analysis Dashboard | Full | Full | Basic |
| Products (view) | Yes | Yes | Yes |
| Products (add/edit) | Yes | Yes | No |
| Suppliers (view) | Yes | Yes | Yes |
| Suppliers (add/edit) | Yes | Yes | No |
| Customers (view) | Yes | Yes | Yes |
| Customers (add/edit) | Yes | Yes | No |
| Create Sale Entry | Yes | Yes | Yes |
| Create Purchase Entry | Yes | Yes | Yes |
| Edit / Delete Entry | Yes | Yes | No |
| Transaction Tab | Yes | Yes | Yes |
| Ledger (view + send) | Yes | Yes | No |
| Monthly Reports + Export | Yes | Yes | No |
| Manage Users | Yes | Yes | No |
| Settings | Yes | Yes | No |
| View Cost / Profit | Yes | Yes | No |

---

## Full Tab Structure (11 Tabs)

```
[Analysis] [Products] [Suppliers] [Customers] [Sales] [Purchase]
[Transactions] [Ledger] [Reports] [Users] [Settings]

Team Member sees: Analysis, Products(view), Suppliers(view),
                  Customers(view), Sales, Purchase, Transactions
Admin + Owner: All tabs
```

---

## AA / JV Classification - How It Works

This is a core classification applied to every sale and purchase entry.

### On Every Sale / Purchase Form:
```
Classification: ( ) JV    ( ) AA   <- required field
```

### Effect on Entry Numbers:
| Classification | Sale Number | Purchase Number |
|---|---|---|
| JV | JV/2026/07/CT01 | JV/2026/07/P001 |
| AA | AA/2026/07/CT01 | AA/2026/07/P001 |

Serial numbers are separate per classification:
- JV series: JV/CT01, JV/CT02... (independent)
- AA series: AA/CT01, AA/CT02... (independent)

### Classification Filter - Available on:
- Sales list
- Purchase list
- Transactions list
- Ledger
- Reports
- Analysis dashboard

### NOT on:
- Customers (no classification)
- Suppliers (no classification)
- Products / Brands (no classification)

---

## Tab 1: Analysis Dashboard

### Owner + Admin:
- Today sales total - filterable by AA / JV / All
- Today purchases total
- Money received today (from Transactions)
- Outstanding balance total across all customers
- Sales trend chart last 30 days
- Brand-wise sales bar chart
- Top customers by purchase value
- JV vs AA volume comparison this month

### Team (basic view):
- Today sales count
- Today purchases count
- Quick buttons: New Sale, New Purchase, New Transaction

---

## Tab 2: Products
- All brands and types
- Columns: Brand | Type | Bag Size (kg) | Bags per Ton | Price per bag | Price per ton
- No stock column
- Add/edit: Owner + Admin only
- Filter by brand

---

## Tab 3: Suppliers
- List with JVC#### codes
- Editable: name, phone, city, GSTIN, brands, notes
- Search by name or code

---

## Tab 4: Customers
- List with JVC#### codes
- Editable: name, phone, address, type, credit limit, notes, **Opening Balance** (manually entered when starting/editing)
- Current balance shown per customer (Opening Balance + sales minus transactions)
- Search by name or code

---

## Tab 5: Sales

### New Sale Form:
```
Classification: (JV) (AA)          <- required
Customer:       [Search JVC####]
Date:           [auto today]

Brand    | Type   | Bags | Tons  | Rate  | Amount
UltraTech  OPC43   500    25 T    380     1,90,000
[+ Add item]

Notes:    [optional]
Added by: Ravi (auto-filled)
Entry No: JV/2026/07/CT01 (auto)
[Save Entry]
```

- Bags and Tons auto-convert by brand bag size
- Saving adds to customer outstanding balance
- Filters: Date | Customer | Brand | JV/AA/All | Added By
- Export to Excel

---

## Tab 6: Purchase

### New Purchase Form:
```
Classification: (JV) (AA)          <- required
Supplier:       [Search JVC####]
Date:           [auto today]

Brand    | Type   | Bags | Tons  | Cost  | Amount
UltraTech  OPC43   500    25 T    340     1,70,000
[+ Add item]

Notes:    [optional]
Added by: Ravi (auto-filled)
Entry No: JV/2026/07/P001 (auto)
[Save Entry]
```

- Filters: Date | Supplier | Brand | JV/AA/All | Added By
- Export to Excel

---

## Tab 7: Transactions (NEW)

Records money received from customers.
Every entry automatically subtracts from that customer's balance.

### New Transaction Form:
```
Customer:       [Search JVC####]
Date:           [auto today]
Amount:         [Rs ________]
Mode:           (NEFT) (Cash) (Cheque)
Reference:      [UTR / cheque no - optional]
Notes:          [optional]
Added by:       Ravi (auto)
Classification: (JV) (AA)
[Save Transaction]
```

### Balance Update Example:
```
Sharma Constructions
Before: Rs 2,35,000 outstanding
Transaction: Rs 1,00,000 NEFT received
After:  Rs 1,35,000 outstanding
```

### List Columns:
Date | Customer | Amount | Mode | Reference | Balance After | Classification | Added By

Filters: Date | Customer | Mode | JV/AA/All | Added By
Export to Excel

---

## Tab 8: Ledger (Admin + Owner only)

Two views available:

---

### Quick Ledger - Last 8 Days

Used for daily sharing with customers via WhatsApp.

```
AMSAM AGENCY
123 Main Road, City - Phone: 9876543210
[LOGO]

LEDGER STATEMENT
Customer: Sharma Constructions (JVC0001)
Period: 03-Jul-2026 to 11-Jul-2026

Date        | Description              | Amount      | Balance
Opening     | Balance before 03-Jul    |             | 45,000 [ORANGE]
04-Jul      | UltraTech OPC            | +1,90,000   | 2,35,000 [ORANGE]
            | 500 bags @ Rs380         |             |
06-Jul      | ACC Gold                 | +36,500     | 2,71,500 [ORANGE]
            | 100 bags @ Rs365         |             |
08-Jul [GREEN] | Received - NEFT       | -1,00,000   | 1,71,500 [ORANGE]
10-Jul      | Chettinad OPC            | +76,000     | 2,47,500 [ORANGE]
            | 200 bags @ Rs380         |             |
            | Current Balance          |             | 2,47,500 [ORANGE]
```

Color coding:
- ORANGE: all balance amounts
- GREEN: money received rows (NEFT / Cash / Cheque)

---

### Detailed Ledger - Custom Date Range

Same format but:
- User picks From date and To date
- Shows all entries in that period
- Opening balance = balance before From date
- Closing balance = balance on To date

---

### WhatsApp Sharing:

Two buttons per customer:
```
[Send Quick Ledger - 8 days]    [Send Detailed Ledger]
```

WhatsApp message format:
```
*AMSAM AGENCY*
Ledger for: Sharma Constructions
Period: 03-Jul to 11-Jul-2026

04-Jul | UltraTech 500 bags | +1,90,000 | Bal: 2,35,000
06-Jul | ACC Gold 100 bags  | +36,500   | Bal: 2,71,500
08-Jul | Received NEFT      | -1,00,000 | Bal: 1,71,500
10-Jul | Chettinad 200 bags | +76,000   | Bal: 2,47,500

*Current Outstanding: Rs 2,47,500*
```

Also available: Download PDF with logo + colors, Share PDF via WhatsApp

---

### Send Ledger Button After Entry:

After every sale or transaction is saved:
```
Entry saved successfully!
[Send Quick Ledger to Sharma Const. on WhatsApp]
```

---

## Tab 9: Reports (Admin + Owner)

Filters:
- Classification: All | JV | AA
- Period: Calendar Year or Financial Year (Apr-Mar)
- Custom date range

Reports:
| Report | Description |
|---|---|
| Monthly Sales Summary | Brand-wise bags, tons, value, cost, profit |
| Monthly Purchase Summary | Supplier-wise bags, tons, cost |
| Customer Outstanding | All customers with current balance |
| Transaction History | All money received by customer and date |
| JV vs AA Comparison | Volume and value side by side |

All exportable to Excel.

---

## Tab 10: Users (Owner + Admin)

- Owner: add/edit/remove Admin and Team
- Admin: add/edit/remove Team only
- Each user: Name, Username, Role, Last Login, Status
- Reset password

---

## Tab 11: Settings (Owner + Admin)

### Section 1 - Entry Number Config
```
Primary Prefix (JV):   [JV]    <- editable
Secondary Prefix (AA): [AA]    <- editable
Serial padding:        [2 digits]

Cement Type Codes:
  Chettinad OPC 43  -> [CT]
  UltraTech PPC     -> [UTC]
  [+ Add type code]
```

### Section 2 - Company Info (on ledger header)
```
Company Name:    [ Amsam Agency ]
Address Line 1:  [ Door no.: 32, Thangasalai street ]
Address Line 2:  [ Punjai Pulliampatti - 638459 ]
Phone:           [ ____________ ]
Logo:            [ Amsam_logo.png (preloaded) / Custom Upload ]
```

### Section 3 - WhatsApp Settings
```
WhatsApp sharing:              Enabled
Include outstanding in msg:    Yes
Quick ledger days:             [8]  <- editable
WhatsApp Phone Configuration:  [ Staff Own Device (Default) / Configured Sender Phone ]
                               (Option in settings and user profiles to configure number settings)
```

### Section 4 - Backup Settings
```
Local backup folder:  [D:\Backups\]
Backup time:          [11:00 PM]
Keep last N days:     [30]
Cloud folder path:    [Google Drive path]
[Backup Now]   [Test Last Backup]
```

### Section 5 - App Preferences
```
Date format: [DD-MM-YYYY]
Theme:       [Blue]
```

---

## Database - Key Tables

```
users            -> id, username, name, role, is_active
brands           -> id, name, bill_code
cement_types     -> id, brand_id, type_name, bag_size_kg, bags_per_ton
prices           -> id, cement_type_id, price_per_bag, price_per_ton, date

customers        -> id, code(JVC####), name, phone, address, gstin,
                    type, credit_limit, notes, is_active
suppliers        -> id, code(JVC####), name, phone, address, gstin,
                    notes, is_active

sales            -> id, classification(AA/JV), entry_no, customer_id,
                    date, total_amount, notes, created_by, created_at
sale_items       -> id, sale_id, cement_type_id, qty_bags, qty_tons,
                    rate_per_bag, subtotal

purchases        -> id, classification(AA/JV), entry_no, supplier_id,
                    date, total_amount, notes, created_by, created_at
purchase_items   -> id, purchase_id, cement_type_id, qty_bags, qty_tons,
                    cost_per_bag, subtotal

transactions     -> id, classification(AA/JV), customer_id, date,
                    amount, mode(NEFT/Cash/Cheque), reference,
                    notes, created_by, created_at

customer_balance -> id, customer_id, balance
audit_log        -> id, user_id, action, details, timestamp
settings         -> id, key, value
```

---

## Entry Number Format

### Sales:
```
[Classification]/[YEAR]/[MONTH]/[TypeCode][Serial]

JV/2026/07/CT01  <- JV, July, Chettinad, 1st
JV/2026/07/CT02  <- JV, July, Chettinad, 2nd
AA/2026/07/CT01  <- AA has own independent series
```

### Purchases:
```
[Classification]/[YEAR]/[MONTH]/P[Serial]

JV/2026/07/P001
AA/2026/07/P001  <- AA has own series
```

Serial resets to 001 every new month, per classification per type.

---

## Phase 1 - Build Plan (6 Weeks)

### Week 1: Foundation
- Electron + React + Node.js + PostgreSQL setup
- Login with 3 roles
- Blue theme, all tab shells

### Week 2: Master Data
- Products (brands + types + bag size)
- Suppliers with JVC#### codes
- Customers with JVC#### codes and live balance

### Week 3: Sales + Purchase
- Sale entry (AA/JV, bags/tons, auto entry number)
- Purchase entry (AA/JV, bags/tons, auto entry number)
- Classification filter on all lists

### Week 4: Transactions + Balance
- Transaction tab (money received, auto-deduct balance)
- Customer balance auto-calculation
- Filters on transaction list

### Week 5: Ledger + WhatsApp
- Quick Ledger 8-day view with color coding
- Detailed Ledger with custom date range
- WhatsApp share text + PDF
- Send Ledger button after new entry

### Week 6: Reports + Settings + exe
- Monthly reports with Calendar and FY filters
- JV vs AA comparison report
- All Settings sections
- Backup button
- Electron exe build and test on 6-8 PCs

---

## Resolved Decisions

1. **Company Details**: Amsam Agency, Door no.: 32, Thangasalai street, Punjai Pulliampatti - 638459. Preloaded logos (`Amsam_logo.png`, `Amsam_logo_square.png`, `Amsam_logo_transparent.png`) are in the project folder.
2. **WhatsApp Sharing**: Add configuration settings in Settings & User Profiles for selecting device / sender phone number options.
3. **AA & JV**: Selected on every sales or purchase entry, prepended to entry numbers (`JV/2026/...` or `AA/2026/...`).
4. **Opening Balances**: Manually editable field added inside the Customer profile/add/edit section.
