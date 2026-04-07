const ordersList = document.getElementById("orders-list");
const refreshBtn = document.getElementById("refresh-btn");

const statusOptions = ["Pending", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];

async function loadOrders() {
  ordersList.innerHTML = "<p>Loading orders...</p>";

  try {
    const response = await fetch("/api/admin/orders");

    if (response.status === 401) {
      window.location.href = "/admin/login";
      return;
    }

    const orders = await response.json();

    if (!response.ok) {
      throw new Error("Unable to load orders");
    }

    renderOrders(orders);
  } catch (error) {
    ordersList.innerHTML = `<p style=\"color:#dc2626\">${error.message}</p>`;
  }
}

function renderOrders(orders) {
  if (!orders.length) {
    ordersList.innerHTML = "<p>No orders found.</p>";
    return;
  }

  ordersList.innerHTML = "";

  orders.forEach((order) => {
    const card = document.createElement("div");
    card.className = "order-card";

    const itemLines = order.items
      .map((item) => `${item.item_name} x ${item.quantity} (Rs ${(item.item_price * item.quantity).toFixed(2)})`)
      .join("<br>");

    const options = statusOptions
      .map((status) => `<option value=\"${status}\" ${status === order.status ? "selected" : ""}>${status}</option>`)
      .join("");

    card.innerHTML = `
      <h3>Order #${order.id}</h3>
      <p><strong>Customer:</strong> ${order.customer_name} (${order.customer_phone})</p>
      <p><strong>Total:</strong> Rs ${Number(order.total_amount).toFixed(2)}</p>
      <p><strong>Payment:</strong> ${order.payment_method} (${order.payment_status})</p>
      <p><strong>Placed At:</strong> ${new Date(order.created_at).toLocaleString()}</p>
      <div class="order-items">${itemLines}</div>
      <div class="order-actions">
        <select class="status-select">${options}</select>
        <button class="update-btn">Update Status</button>
      </div>
    `;

    const select = card.querySelector(".status-select");
    const updateBtn = card.querySelector(".update-btn");

    updateBtn.addEventListener("click", () => updateStatus(order.id, select.value));

    ordersList.appendChild(card);
  });
}

async function updateStatus(orderId, status) {
  try {
    const response = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });

    if (response.status === 401) {
      window.location.href = "/admin/login";
      return;
    }

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || "Failed to update status");
    }

    await loadOrders();
  } catch (error) {
    alert(error.message);
  }
}

refreshBtn.addEventListener("click", loadOrders);

loadOrders();