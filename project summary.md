Build a professional **North Fits Business Management System** using HTML, CSS, and Vanilla JavaScript only.

### 1. Project Requirements
- Frontend-only application.
- NO backend, NO server, NO API, NO cloud database.
- Store all business data locally using IndexedDB or LocalStorage.
- The application must work completely offline after setup.
- Professional, modern, premium dashboard UI.
- Fully responsive for desktop, laptop, tablet, and mobile.
- Use a clean sidebar navigation with icons.
- All records must remain saved after closing and reopening the browser.

### 2. Login System
Create a professional North Fits login page.

Login credentials:
- Username: adminbilal123
- Password: bilalnorthfits

Requirements:
- Login and logout functionality.
- Keep the user logged in until logout.
- Protect all internal pages from unauthorized access.
- Never display the password on the dashboard.

### 3. Main Dashboard
Create an overview dashboard showing:

- Total Purchases Amount
- Total Stock Value
- Total Sales Amount
- Total Expenses
- Total Profit
- Total Customer Orders
- Pending Orders
- Completed Orders
- Available Stock Items

Include:
- Sales and purchases charts.
- Recent transactions.
- Recent orders.
- Monthly business performance.
- Overall financial summary.

All figures must update automatically whenever a transaction is added, edited, or deleted.

### 4. Purchases Management
Create a dedicated Purchases page where I can record anything purchased for North Fits, including trousers, fabric, raw materials, and other products.

Purchase fields:
- Purchase Date
- Supplier Name
- Product Name
- Category
- Quantity
- Unit
- Size
- Color
- Purchase Price
- Total Amount
- Payment Status (Paid / Unpaid / Partial)
- Notes

Features:
- Automatically calculate total purchase amount.
- Add, edit, and delete purchases.
- Search and filter purchases.
- Maintain supplier records.
- Track outstanding supplier payments.

### 5. Stock / Inventory Management
Create a complete inventory management page.

Stock fields:
- Product Name
- Product SKU
- Category
- Size
- Color
- Quantity
- Purchase Cost
- Selling Price
- Total Stock Value

Features:
- Add new stock manually.
- Automatically increase stock when purchased items are added, where applicable.
- Automatically decrease stock when customer orders are confirmed.
- Update stock when orders are cancelled or returned.
- Low-stock alerts.
- Out-of-stock alerts.
- Search and filter by product, size, and color.
- Maintain a complete stock movement history.

Important: Stock must be tracked separately for each product, size, and color.

### 6. Orders / Sales Management
Create a professional Orders page.

Customer Information:
- Customer Name
- Order Number (Automatically generated, but editable)
- Contact Number
- WhatsApp Number
- Address

Order Information:
- Product Name
- Size
- Color
- Quantity
- Selling Price
- Discount (%)
- DC / Delivery Charges
- Order Date
- Payment Status (Paid / Unpaid / Partial)
- Order Status (Pending / Confirmed / Dispatched / Delivered / Cancelled / Returned)

Automatic Calculation System:

- Subtotal = Quantity × Selling Price
- Discount Amount = Subtotal × Discount Percentage / 100
- Total = Subtotal - Discount Amount + Delivery Charges
- Balance = Total - Amount Received

Features:
- Add multiple products to one order.
- Automatically calculate all amounts.
- Automatically update stock.
- Generate unique order numbers.
- Print professional customer invoices.
- Search orders by customer name, order number, and contact number.
- Edit and delete orders.
- Maintain complete order history.

### 7. Expenses Management
Create an Expenses page.

Expense categories:
- Petrol / Fuel
- Transportation
- Packaging
- Electricity
- Internet
- Office Expenses
- Salaries
- Marketing
- Other Expenses

Fields:
- Expense Date
- Expense Category
- Description
- Amount
- Payment Method
- Notes

Features:
- Add, edit, and delete expenses.
- Monthly and yearly expense reports.
- Automatically update dashboard calculations.

### 8. Accounts / Financial Reports
Create a complete financial reporting section.

Show:
- Total Purchase Amount
- Total Sales Revenue
- Cost of Goods Sold (COGS)
- Gross Profit
- Total Expenses
- Net Profit
- Cash Received
- Outstanding Customer Payments
- Outstanding Supplier Payments
- Current Inventory Value

Provide:
- Daily reports
- Weekly reports
- Monthly reports
- Yearly reports
- Date-wise filtering

Important: Calculate actual profit using product purchase cost, not simply total sales minus total purchases.

### 9. Additional Features
- Global search.
- Export reports to Excel/CSV.
- Print invoices and reports.
- Backup all data as JSON.
- Restore data from JSON backup.
- Confirmation before deleting records.
- Proper validation for all input fields.
- Professional notifications and error messages.
- Empty states when no records exist.

### 10. Design Requirements
Brand: NORTH FITS

Design direction:
- Premium business management software.
- Dark sidebar with a clean light dashboard.
- Modern typography.
- Professional cards, tables, charts, and forms.
- Smooth animations and transitions.
- Consistent spacing and colors.
- Easy navigation and user-friendly interface.

### 11. Important Development Instructions
- Keep the code clean and modular.
- Separate HTML, CSS, and JavaScript files.
- Use a proper project folder structure.
- No unnecessary libraries or frameworks.
- Do not use any backend or external database.
- Every button and feature must actually work.
- All calculations must be accurate.
- All data must persist locally.
- Make sure all pages work together and share the same data.

Build the complete working application, not just a UI design or static prototype.

Before finishing, test the complete workflow: Login → Purchase → Stock → Customer Order → Stock Deduction → Expenses → Dashboard → Financial Reports → Backup and Restore.