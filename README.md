# Food Ordering App (HTML/CSS/JS + SQLite)

This is a basic food ordering application with:
- Customer app (menu browsing, cart, place order)
- Admin dashboard (view orders and update status)
- SQLite database for persistent storage

## Tech Stack
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express
- Database: SQLite

## Project Structure
- `server.js` - API and static hosting
- `db.js` - SQLite initialization and helpers
- `foodapp.db` - SQLite database (auto-created on first run)
- `public/index.html` - Customer app
- `public/admin.html` - Admin dashboard
- `public/admin-login.html` - Admin login page
- `public/app.js` - Customer-side logic
- `public/admin.js` - Admin-side logic
- `public/styles.css` - Shared styles

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the server:
   ```bash
   npm start
   ```
3. Open:
   - Customer App: http://localhost:3000
   - Admin Login: http://localhost:3000/admin/login
   - Admin Dashboard (Orders): http://localhost:3000/admin
   - Admin Menu Management: http://localhost:3000/admin/menu

## Features
- Menu data is seeded automatically when the app starts for the first time.
- Customer can add items to cart and place orders.
- Admin can view all orders and change order status.
- Admin can add and remove menu items from the dashboard.
- Admin pages now require a login session.
- Customer checkout includes a QR-based UPI payment option.

## Notes
- Default local admin credentials are `admin` / `admin123` unless you override `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
- QR payments use `UPI_ID` and `UPI_NAME` environment variables when present.
- For production use, change the default admin credentials, add HTTPS, and harden validation/error handling.
