const express = require("express");
const path = require("path");
const session = require("express-session");
const QRCode = require("qrcode");
const { all, get, run, initializeDatabase, getSetting, setSetting } = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
const UPI_NAME = process.env.UPI_NAME || "Foodie Express";

app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "foodie-express-admin-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true
    }
  })
);

function isAdminAuthenticated(req) {
  return Boolean(req.session && req.session.isAdminAuthenticated);
}

function requireAdminAuth(req, res, next) {
  if (isAdminAuthenticated(req)) {
    return next();
  }

  if (req.originalUrl.startsWith("/api/")) {
    return res.status(401).json({ message: "Admin authentication required" });
  }

  if (req.accepts("html")) {
    return res.redirect("/admin/login");
  }

  return res.status(401).json({ message: "Admin authentication required" });
}

app.use((req, res, next) => {
  if ((req.path === "/admin.html" || req.path === "/manage-menu.html") && !isAdminAuthenticated(req)) {
    return res.redirect("/admin/login");
  }

  next();
});

app.use(express.static(path.join(__dirname, "public")));

app.get("/admin/login", (req, res) => {
  if (isAdminAuthenticated(req)) {
    return res.redirect("/admin");
  }

  res.sendFile(path.join(__dirname, "public", "admin-login.html"));
});

app.post("/admin/login", (req, res) => {
  const { username, password } = req.body;

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    req.session.isAdminAuthenticated = true;
    req.session.adminUsername = username;
    return res.json({ message: "Login successful" });
  }

  return res.status(401).json({ message: "Invalid admin credentials" });
});

app.get("/admin/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/admin/login");
  });
});

app.get("/api/admin/session", (req, res) => {
  res.json({
    authenticated: isAdminAuthenticated(req),
    username: req.session?.adminUsername || null
  });
});

app.get("/api/payments/qr", async (req, res) => {
  const amount = Number(req.query.amount);
  const note = typeof req.query.note === "string" && req.query.note.trim() ? req.query.note.trim() : "Food order payment";

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ message: "Please provide a valid payment amount" });
  }

  try {
    const paymentUpiId = await getSetting("upi_id", process.env.UPI_ID || "7741884888@ybl");
    const paymentUpiName = await getSetting("upi_name", UPI_NAME);
    const upiUrl = `upi://pay?pa=${encodeURIComponent(paymentUpiId)}&pn=${encodeURIComponent(paymentUpiName)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
    const qrCodeDataUrl = await QRCode.toDataURL(upiUrl, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 280
    });

    res.json({
      amount: amount.toFixed(2),
      merchantName: paymentUpiName,
      upiId: paymentUpiId,
      paymentUrl: upiUrl,
      qrCodeDataUrl
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to generate payment QR code" });
  }
});

app.get("/api/admin/menu", requireAdminAuth, async (req, res) => {
  try {
    const menuItems = await all("SELECT * FROM menu_items ORDER BY id DESC");
    res.json(menuItems);
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch menu" });
  }
});

app.post("/api/admin/menu", requireAdminAuth, async (req, res) => {
  const { name, description, price, image } = req.body;

  if (!name || !Number.isFinite(Number(price)) || Number(price) <= 0) {
    return res.status(400).json({ message: "Name and valid price are required" });
  }

  try {
    const result = await run(
      "INSERT INTO menu_items (name, description, price, image) VALUES (?, ?, ?, ?)",
      [name.trim(), (description || "").trim(), Number(price), (image || "").trim()]
    );

    res.status(201).json({
      message: "Menu item added",
      id: result.lastID
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to add menu item" });
  }
});

app.delete("/api/admin/menu/:id", requireAdminAuth, async (req, res) => {
  const { id } = req.params;

  try {
    const item = await get("SELECT id FROM menu_items WHERE id = ?", [id]);
    if (!item) {
      return res.status(404).json({ message: "Menu item not found" });
    }

    const usage = await get("SELECT COUNT(*) AS count FROM order_items WHERE menu_item_id = ?", [id]);
    if (usage.count > 0) {
      return res.status(400).json({ message: "Cannot delete item that exists in placed orders" });
    }

    await run("DELETE FROM menu_items WHERE id = ?", [id]);
    res.json({ message: "Menu item removed" });
  } catch (error) {
    res.status(500).json({ message: "Unable to remove menu item" });
  }
});

app.get("/api/menu", async (req, res) => {
  try {
    const menuItems = await all("SELECT * FROM menu_items ORDER BY id DESC");
    res.json(menuItems);
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch menu" });
  }
});

app.post("/api/orders", async (req, res) => {
  const { customerName, customerPhone, items, paymentMethod = "Cash on Delivery" } = req.body;
  const allowedPaymentMethods = ["Cash on Delivery", "UPI QR"];

  if (!customerName || !customerPhone || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "Please provide valid customer details and items" });
  }

  if (!allowedPaymentMethods.includes(paymentMethod)) {
    return res.status(400).json({ message: "Invalid payment method" });
  }

  try {
    let total = 0;

    for (const item of items) {
      const menuItem = await get("SELECT * FROM menu_items WHERE id = ?", [item.menuItemId]);
      if (!menuItem) {
        return res.status(400).json({ message: `Invalid menu item ID: ${item.menuItemId}` });
      }
      total += menuItem.price * item.quantity;
    }

    const paymentStatus = paymentMethod === "UPI QR" ? "Pending" : "Not Required";

    const orderResult = await run(
      "INSERT INTO orders (customer_name, customer_phone, total_amount, payment_method, payment_status) VALUES (?, ?, ?, ?, ?)",
      [customerName, customerPhone, total, paymentMethod, paymentStatus]
    );

    for (const item of items) {
      const menuItem = await get("SELECT price FROM menu_items WHERE id = ?", [item.menuItemId]);
      await run(
        "INSERT INTO order_items (order_id, menu_item_id, quantity, item_price) VALUES (?, ?, ?, ?)",
        [orderResult.lastID, item.menuItemId, item.quantity, menuItem.price]
      );
    }

    res.status(201).json({
      message: "Order placed successfully",
      orderId: orderResult.lastID,
      totalAmount: total,
      paymentMethod,
      paymentStatus
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to place order" });
  }
});

app.use("/api/admin", requireAdminAuth);

app.get("/api/admin/orders", requireAdminAuth, async (req, res) => {
  try {
    const orders = await all(`
      SELECT
        o.id,
        o.customer_name,
        o.customer_phone,
        o.total_amount,
        o.payment_method,
        o.payment_status,
        o.status,
        o.created_at
      FROM orders o
      ORDER BY o.created_at DESC
    `);

    const detailedOrders = [];
    for (const order of orders) {
      const items = await all(
        `
        SELECT
          oi.quantity,
          oi.item_price,
          m.name AS item_name
        FROM order_items oi
        JOIN menu_items m ON m.id = oi.menu_item_id
        WHERE oi.order_id = ?
      `,
        [order.id]
      );

      detailedOrders.push({ ...order, items });
    }

    res.json(detailedOrders);
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch orders" });
  }
});

app.put("/api/admin/orders/:id/status", requireAdminAuth, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowedStatuses = ["Pending", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  try {
    const order = await get("SELECT * FROM orders WHERE id = ?", [id]);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    await run("UPDATE orders SET status = ? WHERE id = ?", [status, id]);
    res.json({ message: "Order status updated" });
  } catch (error) {
    res.status(500).json({ message: "Unable to update order status" });
  }
});

app.get("/admin", requireAdminAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

app.get("/admin/menu", requireAdminAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "manage-menu.html"));
});

app.get("/admin/settings", requireAdminAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin-settings.html"));
});

app.get("/api/admin/payment-settings", requireAdminAuth, async (req, res) => {
  try {
    const upiId = await getSetting("upi_id", process.env.UPI_ID || "7741884888@ybl");
    const upiName = await getSetting("upi_name", UPI_NAME);

    res.json({ upiId, upiName });
  } catch (error) {
    res.status(500).json({ message: "Unable to load payment settings" });
  }
});

app.put("/api/admin/payment-settings", requireAdminAuth, async (req, res) => {
  const { upiId } = req.body;

  if (!upiId || typeof upiId !== "string" || !upiId.trim().includes("@")) {
    return res.status(400).json({ message: "Please provide a valid UPI ID" });
  }

  try {
    await setSetting("upi_id", upiId.trim());

    res.json({
      message: "Payment settings updated",
      upiId: upiId.trim()
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to update payment settings" });
  }
});

async function startServer() {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();