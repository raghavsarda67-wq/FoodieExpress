<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Foodie Express - Admin Dashboard</title>
    <link rel="stylesheet" href="/styles.css" />
  </head>
  <body>
    <header class="top-bar">
      <h1>Admin Dashboard</h1>
      <div class="admin-actions">
        <a href="/admin/menu" class="admin-link">Manage Menu</a>
        <a href="/admin/settings" class="admin-link">Payment Settings</a>
        <a href="/admin/logout" class="admin-link admin-link-danger">Logout</a>
        <a href="/" class="admin-link">Back to App</a>
      </div>
    </header>

    <main class="admin-container">
      <section>
        <h2>All Orders</h2>
        <button id="refresh-btn" class="refresh-btn">Refresh Orders</button>
        <div id="orders-list" class="orders-list"></div>
      </section>
    </main>

    <script src="/admin.js"></script>
  </body>
</html>