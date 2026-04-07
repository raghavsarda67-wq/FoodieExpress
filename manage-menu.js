<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Foodie Express - Manage Menu</title>
    <link rel="stylesheet" href="/styles.css" />
  </head>
  <body>
    <header class="top-bar">
      <h1>Manage Menu</h1>
      <div class="admin-actions">
        <a href="/admin" class="admin-link">Orders Dashboard</a>
        <a href="/admin/settings" class="admin-link">Payment Settings</a>
        <a href="/admin/logout" class="admin-link admin-link-danger">Logout</a>
        <a href="/" class="admin-link">Back to App</a>
      </div>
    </header>

    <main class="admin-container">
      <section class="menu-management">
        <h2>Add or Remove Food Items</h2>
        <form id="menu-form" class="menu-form">
          <input id="menu-name" type="text" placeholder="Food name" required />
          <input id="menu-description" type="text" placeholder="Description" />
          <input id="menu-price" type="number" placeholder="Price" min="1" step="0.01" required />
          <input id="menu-image" type="url" placeholder="Image URL (optional)" />
          <button type="submit">Add Food Item</button>
        </form>
        <p id="menu-message" class="order-message"></p>
        <div id="menu-list" class="menu-list"></div>
      </section>
    </main>

    <script src="/manage-menu.js"></script>
  </body>
</html>