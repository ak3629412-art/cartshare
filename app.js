
let currentRoom = "";
let currentUser = "Guest";
let cart = [];
let activities = [];

const $ = (id) => document.getElementById(id);

function storageKey() {
    return "cartshare_room_" + currentRoom;
}

function saveData() {
    if (!currentRoom) return;

    localStorage.setItem(storageKey(), JSON.stringify({
        cart,
        activities
    }));
}

function loadData() {
    if (!currentRoom) return;

    try {
        const saved = JSON.parse(localStorage.getItem(storageKey())) || {};
        cart = saved.cart || [];
        activities = saved.activities || [];
    } catch {
        cart = [];
        activities = [];
    }

    renderCart();
    renderActivities();
}

function createRoom() {
    currentRoom = "CS" + Math.random().toString(36).substring(2, 7).toUpperCase();

    localStorage.setItem("cartshare_active_room", currentRoom);
    cart = [];
    activities = [];

    $("roomDisplay").textContent = "Your Room Code: " + currentRoom;

    saveData();
    addActivity("created this room");

    alert("Room created successfully! Code: " + currentRoom);
}

function showJoinRoom() {
    const code = prompt("Please enter your Room Code:");

    if (!code || !code.trim()) return;

    $("joinCode").value = code.trim().toUpperCase();
    joinRoom();
}

function joinRoom() {
    const code = $("joinCode").value.trim().toUpperCase();

    if (!code) {
        alert("Please enter a room code.");
        return;
    }

    currentRoom = code;
    localStorage.setItem("cartshare_active_room", currentRoom);

    $("roomDisplay").textContent = "Joined Room: " + currentRoom;

    loadData();

    if (window.bootstrap && $("roomModal")) {
        const modal = bootstrap.Modal.getInstance($("roomModal"));
        if (modal) modal.hide();
    }

    addActivity("joined the room");

    alert("Successfully joined room " + currentRoom);
}

function setUser() {
    const name = $("userName").value.trim();

    if (!name) {
        alert("Please enter your name.");
        return;
    }

    currentUser = name;
    localStorage.setItem("cartshare_user", currentUser);

    $("currentUser").textContent = "Logged in as: " + currentUser;

    addActivity("updated their name");
}

function addItem() {
    if (!currentRoom) {
        alert("Please create or join a room first.");
        return;
    }

    const name = $("itemName").value.trim();
    const price = Number($("itemPrice").value);
    const qty = Number($("itemQty").value);

    if (!name || !Number.isFinite(price) || price <= 0 ||
        !Number.isInteger(qty) || qty < 1) {
        alert("Enter a valid item name, price and quantity.");
        return;
    }

    const item = {
        id: Date.now() + Math.random(),
        name,
        price,
        qty,
        addedBy: currentUser
    };

    cart.push(item);

    $("itemName").value = "";
    $("itemPrice").value = "";
    $("itemQty").value = 1;

    addActivity("added " + name);
    renderCart();
}

function removeItem(id) {
    const item = cart.find(product => product.id === id);

    if (!item) return;

    cart = cart.filter(product => product.id !== id);

    addActivity("removed " + item.name);
    renderCart();
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function renderCart() {
    const container = $("cartItems");

    if (!cart.length) {
        container.innerHTML =
            '<p class="empty">Your shared cart is empty. Add your first item!</p>';
    } else {
        container.innerHTML = cart.map(item => `
            <div class="cart-item">
                <div>
                    <h6>${escapeHTML(item.name)}</h6>
                    <small>₹${item.price.toFixed(2)} × ${item.qty} · Added by ${escapeHTML(item.addedBy)}</small>
                </div>
                <div class="text-end">
                    <strong>₹${(item.price * item.qty).toFixed(2)}</strong>
                    <button class="btn btn-sm btn-outline-danger ms-2"
                    onclick="removeItem(${item.id})">Remove</button>
                </div>
            </div>
        `).join("");
    }

    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const count = cart.reduce((sum, item) => sum + item.qty, 0);

    $("totalAmount").textContent = "₹" + total.toFixed(2);
    $("cartCount").textContent = count + " Items";

    saveData();
}

function addActivity(message) {
    if (!currentRoom) return;

    activities.unshift({
        text: currentUser + " " + message,
        time: new Date().toLocaleTimeString()
    });

    activities = activities.slice(0, 20);

    renderActivities();
    saveData();
}

function renderActivities() {
    const container = $("activityLog");

    if (!activities.length) {
        container.innerHTML = '<p class="empty">No activity yet.</p>';
        return;
    }

    container.innerHTML = activities.map(activity => `
        <div class="activity">
            <div>${escapeHTML(activity.text)}</div>
            <small>${escapeHTML(activity.time)}</small>
        </div>
    `).join("");
}

function printReceipt() {
    if (!currentRoom || !cart.length) {
        alert("Please create a room and add items first.");
        return;
    }

    const receipt = window.open("", "_blank");

    if (!receipt) {
        alert("Please allow pop-ups to print receipt.");
        return;
    }

    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    const rows = cart.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>${item.qty}</td>
            <td>₹${item.price.toFixed(2)}</td>
            <td>₹${(item.price * item.qty).toFixed(2)}</td>
            <td>${escapeHTML(item.addedBy)}</td>
        </tr>
    `).join("");

    receipt.document.write(`
        <html>
        <head>
            <title>CartShare Receipt</title>
            <style>
                body { font-family: Arial; padding: 30px; }
                h1, p { text-align: center; }
                table { width: 100%; border-collapse: collapse; margin-top: 25px; }
                th, td { border: 1px solid #ccc; padding: 12px; }
                h2 { text-align: right; margin-top: 25px; }
            </style>
        </head>
        <body>
            <h1>CartShare Shopping Receipt</h1>
            <p>Room Code: ${escapeHTML(currentRoom)}</p>
            <p>Date: ${new Date().toLocaleString()}</p>
            <table>
                <tr><th>Item</th><th>Quantity</th><th>Price</th><th>Subtotal</th><th>Added By</th></tr>
                ${rows}
            </table>
            <h2>Total: ₹${total.toFixed(2)}</h2>
            <p>Thank you for shopping together!</p>
            <script>window.onload = function(){ window.print(); };<\/script>
        </body>
        </html>
    `);

    receipt.document.close();
}

window.addEventListener("storage", event => {
    if (currentRoom && event.key === storageKey()) {
        loadData();
    }
});

window.addEventListener("DOMContentLoaded", () => {
    currentUser = localStorage.getItem("cartshare_user") || "Guest";
    $("currentUser").textContent = "Logged in as: " + currentUser;

    const savedRoom = localStorage.getItem("cartshare_active_room");

    if (savedRoom) {
        currentRoom = savedRoom;
        $("roomDisplay").textContent = "Room: " + currentRoom;
        loadData();
    }
});
