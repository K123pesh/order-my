# My Order Manager

## Run the app

1. Copy `.env.example` to `.env` and set `MONGODB_URI` to your MongoDB connection string.
2. Install dependencies with `npm install`.
3. Start the app and API together with `npm run dev`.

The Vite development server proxies `/api` requests to the MongoDB API on port 3001.
The API stores orders in the `orders` collection in the database named by `MONGODB_DB`
(default: `my_order_manager`). Orders are loaded from MongoDB on startup; nothing is
seeded or imported automatically. Excel imports via the Orders page are added
explicitly and never overwrite existing order IDs.

Wallet balance, transactions, and cycles are kept in browser storage. Dashboard
figures are calculated from live data only. Use **Clear all data** on the dashboard
to permanently delete MongoDB orders and reset wallet, cycle, and browser-stored data.
