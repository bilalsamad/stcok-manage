# NORTH FITS — Business Management System

A complete, professional, offline business management application built with **HTML, CSS and Vanilla JavaScript only**.

No backend. No server. No API. No external libraries. All data is stored locally in the browser using `localStorage` and remains saved after closing and reopening the browser.

---

## 1. How to run

1. Open the folder `north-fits`.
2. Double-click `index.html` (works in Chrome / Edge).
3. Log in with the credentials below.

> For the most reliable browser storage behaviour, you can also serve the folder locally, e.g.
> `python -m http.server 8000` and open `http://localhost:8000`.

### Login credentials

| Field | Value |
|---|---|
| Username | `adminbilal123` |
| Password | `bilalnorthfits` |

The password is never shown anywhere in the dashboard. You stay logged in until you click **Logout**.

---

## 2. What is included

### Dashboard
- Total purchases, stock value, sales, expenses, profit
- Total / pending / completed customer orders
- Available stock items and low-stock alerts
- Sales & purchases chart, monthly performance table
- Recent transactions and recent orders
- Overall financial summary and CSV export

### Purchases
- Use this section to record buying costs such as fabric, raw material, packaging and other purchases
- Full purchase form with automatic total calculation
- Predefined categories: Fabric & Raw Material, Finished Products, Packaging Material, Branding & Printing, Marketing Material, Other Purchases
- Payment status (Paid / Unpaid / Partial) with amount paid and balance
- Add, edit, delete, search and filter
- Supplier records with outstanding payment tracking
- **Also add this purchase to Stock** is optional and unchecked by default — sale products are normally added directly in Stock

### Stock / Inventory
- Add products for sale here, with **multiple colors and sizes at once**
- Each **product + color + size** combination has its own quantity, purchase cost, selling price, SKU and stock value
- Edit or delete each variant independently; add more variants later
- Orders use this stock only — purchases never appear in an order unless they were added to Stock
- Automatic increase on purchase, decrease on confirmed order, restore on cancellation / return
- Low-stock and out-of-stock alerts (configurable threshold)
- Complete movement history with export

### Orders / Sales
- Customer details, auto-generated editable order number
- Roomy two-row product cards instead of a cramped single row
- Product dropdown shows only products available in Stock
- Cascading Color and Size dropdowns show only available combinations for the selected product
- Live availability display and strict validation: **Unavailable in Stock** / **Insufficient Stock**
- Requested quantities above availability cannot be saved or confirmed
- Multiple products per order
- Subtotal, discount %, delivery charges, total, received amount and balance calculated automatically
- Order statuses: Pending / Confirmed / Dispatched / Delivered / Cancelled / Returned
- Stock deducted only when an order is Confirmed, Dispatched or Delivered, and restored on Cancel / Return
- Edit, delete, search, filter and professional printable invoices

### Expenses
- All requested categories, payment methods and notes
- Add, edit, delete, search and filter
- Monthly / yearly totals, category breakdown and trend chart

### Accounts & Financial Reports
- Purchase total, sales revenue, COGS, gross profit, expenses, net profit
- Cash received, customer dues, supplier dues and inventory value
- Daily / weekly / monthly / yearly / custom date range reports
- Profit calculated using actual product purchase cost (not sales minus purchases)
- CSV export and printable report

### Additional
- Global search across all modules (Ctrl / Cmd + K)
- CSV export on every list page
- Full JSON backup and restore
- Sample data loader (optional) and clear-all-data tool
- Custom confirmation dialogs, toast notifications, input validation and empty states

---

## 3. Project structure

```
north-fits/
├── index.html                 App shell, login page and SVG icon sprite
├── README.md                  This file
├── css/
│   └── styles.css             Complete responsive design system
└── js/
    ├── utils.js               Formatting, validation, toasts, confirm dialogs, CSV
    ├── store.js               LocalStorage persistence, auth, backup / restore
    ├── engine.js              Calculations, stock effects, COGS and financial logic
    ├── ui.js                  Modals and reusable markup helpers
    ├── charts.js              Dependency-free SVG charts
    ├── app.js                 Login, navigation, badges and global search
    └── pages/
        ├── dashboard.js
        ├── purchases.js
        ├── stock.js
        ├── orders.js
        ├── expenses.js
        ├── reports.js
        └── settings.js
```

---

## 4. Data and privacy

- Data key: `northfits_data_v1` in browser `localStorage`
- Session key: `northfits_session_v1`
- Nothing is sent anywhere; the app works completely offline after opening
- Use **Data & Backup → Download JSON Backup** regularly
- Restore replaces all current data after confirmation

---

## 5. Recommended first test workflow

1. Log in.
2. Go to **Stock → Add Stock** and add one product with several colors and sizes in one form. These are the products that appear in orders.
3. Go to **Purchases → Add Purchase** to record fabric or other buying costs. Leave **Also add this purchase to Stock** unchecked unless you also want it in Stock.
4. Open **Orders → New Order** and notice the roomy product cards and product → color → size cascading dropdowns, all sourced from Stock.
5. Try a quantity higher than available — it will be blocked with **Insufficient Stock**. Then enter a valid quantity, set status to **Confirmed** and save.
6. Recheck **Stock** — that variant's quantity should be deducted. Edit the order to **Cancelled** and confirm it is restored.
7. Add an **Expense**.
8. Review **Dashboard** and **Accounts & Reports**.
9. Print an invoice from the Orders page.
10. Download a JSON backup from **Data & Backup**, then restore it.
