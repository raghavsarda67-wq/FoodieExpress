const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const dbPath = path.join(__dirname, "foodapp.db");
const db = new sqlite3.Database(dbPath);

function run(query, params = []) {
  return new Promise((resolve, reject) => {
    db.run(query, params, function onRun(err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

function all(query, params = []) {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

function get(query, params = []) {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

async function initializeDatabase() {
  await run(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      image TEXT
    )
  `);

    await run(`
      CREATE TABLE IF NOT EXISTS app_settings (
        setting_key TEXT PRIMARY KEY,
        setting_value TEXT NOT NULL
      )
    `);

    await run(
      "INSERT OR IGNORE INTO app_settings (setting_key, setting_value) VALUES (?, ?)",
      ["upi_id", process.env.UPI_ID || "7741884888@ybl"]
    );

    await run(
      "INSERT OR IGNORE INTO app_settings (setting_key, setting_value) VALUES (?, ?)",
      ["upi_name", process.env.UPI_NAME || "Foodie Express"]
    );

  await run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      total_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const orderColumns = await all("PRAGMA table_info(orders)");

  if (!orderColumns.some((column) => column.name === "payment_method")) {
    await run('ALTER TABLE orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT "Cash on Delivery"');
  }

  if (!orderColumns.some((column) => column.name === "payment_status")) {
    await run('ALTER TABLE orders ADD COLUMN payment_status TEXT NOT NULL DEFAULT "Pending"');
  }

  await run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      menu_item_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      item_price REAL NOT NULL,
      FOREIGN KEY(order_id) REFERENCES orders(id),
      FOREIGN KEY(menu_item_id) REFERENCES menu_items(id)
    )
  `);

  const existingMenuCount = await get("SELECT COUNT(*) AS count FROM menu_items");

  if (existingMenuCount.count === 0) {
    const seedItems = [
      ["Margherita Pizza", "Classic cheese and tomato pizza", 249, "https://images.unsplash.com/photo-1604382355076-af4b0eb60143?w=800"],
      ["Veg Burger", "Grilled veggie patty with fresh lettuce", 129, "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800"],
      ["Pasta Alfredo", "Creamy white sauce pasta with herbs", 199, "https://images.unsplash.com/photo-1621996346565-e3dbc353d2e5?w=800"],
      ["French Fries", "Crispy salted potato fries", 99, "https://images.unsplash.com/photo-1518013431117-eb1465fa5752?w=800"],
      ["Chocolate Shake", "Rich chilled chocolate milkshake", 149, "https://images.unsplash.com/photo-1579954115545-a95591f28bfc?w=800"]
    ];

    for (const item of seedItems) {
      await run(
        "INSERT INTO menu_items (name, description, price, image) VALUES (?, ?, ?, ?)",
        item
      );
    }
  }
}

async function getSetting(settingKey, defaultValue = null) {
  const row = await get("SELECT setting_value FROM app_settings WHERE setting_key = ?", [settingKey]);
  return row ? row.setting_value : defaultValue;
}

async function setSetting(settingKey, settingValue) {
  await run(
    `
      INSERT INTO app_settings (setting_key, setting_value)
      VALUES (?, ?)
      ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value
    `,
    [settingKey, settingValue]
  );
}

async function getSettings(settingKeys) {
  const placeholders = settingKeys.map(() => "?").join(", ");
  const rows = await all(
    `SELECT setting_key, setting_value FROM app_settings WHERE setting_key IN (${placeholders})`,
    settingKeys
  );

  return rows.reduce((accumulator, row) => {
    accumulator[row.setting_key] = row.setting_value;
    return accumulator;
  }, {});
}

module.exports = {
  db,
  run,
  all,
  get,
  initializeDatabase,
  getSetting,
  setSetting,
  getSettings
};