<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Foodie Express - Payment Settings</title>
    <link rel="stylesheet" href="/styles.css" />
  </head>
  <body>
    <header class="top-bar">
      <h1>Payment Settings</h1>
      <div class="admin-actions">
        <a href="/admin" class="admin-link">Orders Dashboard</a>
        <a href="/admin/menu" class="admin-link">Manage Menu</a>
        <a href="/admin/logout" class="admin-link admin-link-danger">Logout</a>
        <a href="/" class="admin-link">Back to App</a>
      </div>
    </header>

    <main class="admin-container">
      <section class="settings-card">
        <h2>UPI QR Configuration</h2>
        <p class="hint-text">Update the UPI ID used to generate QR payments for customer checkout.</p>

        <form id="payment-settings-form" class="settings-form">
          <label for="upi-id-input">UPI ID</label>
          <input id="upi-id-input" type="text" placeholder="7741884888@ybl" required />
          <button type="submit">Save Settings</button>
        </form>

        <p id="settings-message" class="order-message"></p>
      </section>
    </main>

    <script src="/admin-settings.js"></script>
  </body>
</html>