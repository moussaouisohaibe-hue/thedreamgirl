const whatsapp = "213557196465";

const SUPABASE_URL =
    "https://dhntljbltlhypqruzduo.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_1YHW1G-hTqn5jngNZjBHUw_hc_CLt8u";

const cart = [];
const grid = document.getElementById("product-grid");
const dialog = document.getElementById("cart-dialog");
const items = document.getElementById("cart-items");
const count = document.getElementById("cart-count");
const total = document.getElementById("cart-total");
const checkout = document.getElementById("checkout-btn");

function makeSelect(values) {
    const select = document.createElement("select");

    values.forEach(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        select.appendChild(option);
    });

    return select;
}

function renderCart() {
    items.replaceChildren();

    let sum = 0;
    let quantity = 0;

    cart.forEach((item, index) => {
        sum += item.price * item.qty;
        quantity += item.qty;

        const row = document.createElement("div");
        row.className = "cart-row";

        const name = document.createElement("p");
        name.textContent = `${item.name} — ${item.color}`;

        const qty = makeSelect(
            Array.from({ length: item.limit }, (_, i) => i + 1)
        );
        qty.value = item.qty;
        qty.setAttribute("aria-label", "Quantité");

        qty.addEventListener("change", () => {
            const otherQty = cart
                .filter(other => other !== item && other.id === item.id)
                .reduce((sum, other) => sum + other.qty, 0);

            if (Number(qty.value) + otherQty > item.stock) {
                alert("Stock insuffisant.");
                qty.value = item.qty;
                return;
            }

            item.qty = Number(qty.value);
            renderCart();
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Supprimer";
        remove.addEventListener("click", () => {
            cart.splice(index, 1);
            renderCart();
        });

        row.append(name, qty, remove);
        items.appendChild(row);
    });

    if (cart.length === 0) {
        items.textContent = "Votre panier est vide.";
    }

    count.textContent = quantity;
    total.textContent = `${sum} DA`;
    checkout.disabled = cart.length === 0;
}

function renderProduct(product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const img = document.createElement("img");
    img.src = product.image_url || "";
    img.alt = product.name;

    const title = document.createElement("h3");
    title.textContent = product.name;

    const price = document.createElement("p");
    price.textContent = `${product.price} DA`;

    // الألوان مؤقتًا حتى نضيفها لقاعدة البيانات
    const color = makeSelect(["Beige", "Noir"]);
    const limit = Math.min(10, product.stock);
    const qty = makeSelect(
        Array.from({ length: limit }, (_, i) => i + 1)
    );

    const colorLabel = document.createElement("label");
    colorLabel.textContent = "Couleur : ";
    colorLabel.appendChild(color);

    const qtyLabel = document.createElement("label");
    qtyLabel.textContent = "Quantité : ";
    qtyLabel.appendChild(qty);

    const add = document.createElement("button");
    add.type = "button";
    add.className = "btn";
    add.textContent = "Ajouter au panier";
    add.disabled = limit <= 0;

    if (limit <= 0) {
        add.textContent = "Rupture de stock";
    }

    add.addEventListener("click", () => {
        const amount = Number(qty.value);
        const inCart = cart
            .filter(item => item.id === product.id)
            .reduce((sum, item) => sum + item.qty, 0);

        if (inCart + amount > product.stock) {
            alert("Stock insuffisant.");
            return;
        }

        const existing = cart.find(item =>
            item.id === product.id && item.color === color.value
        );

        if (existing) {
            if (existing.qty + amount > limit) {
                alert("Maximum : 10 articles par couleur.");
                return;
            }
            existing.qty += amount;
        } else {
            cart.push({
                id: product.id,
                name: product.name,
                price: Number(product.price),
                color: color.value,
                qty: amount,
                stock: product.stock,
                limit: limit
            });
        }

        renderCart();
        add.textContent = "Ajouté ✓";
        setTimeout(() => {
            add.textContent = "Ajouter au panier";
        }, 1200);
    });

    card.append(img, title, price, colorLabel, qtyLabel, add);
    grid.appendChild(card);
}

async function loadProducts() {
    grid.textContent = "Chargement des produits...";

    try {
        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/dream_girl_products?select=id,name,price,image_url,stock&order=id.asc`,
            {
                headers: {
                    apikey: SUPABASE_ANON_KEY
                }
            }
        );

        if (!response.ok) {
            throw new Error(`Supabase: ${response.status}`);
        }

        const products = await response.json();
        grid.replaceChildren();

        if (products.length === 0) {
            grid.textContent = "Aucun produit pour le moment.";
            return;
        }

        products.forEach(renderProduct);
    } catch (error) {
        console.error(error);
        grid.textContent = "Impossible de charger les produits.";
    }
}

document.getElementById("cart-btn").addEventListener("click", () => {
    renderCart();
    dialog.showModal();
});

document.getElementById("close-cart").addEventListener("click", () => {
    dialog.close();
});

checkout.addEventListener("click", () => {
    if (cart.length === 0) return;

    const name = document.getElementById("customer-name").value.trim();
    const phone = document.getElementById("customer-phone").value.trim();
    const wilaya = document.getElementById("customer-wilaya").value.trim();
    const city = document.getElementById("customer-city").value.trim();

    if (!name || !phone || !wilaya || !city) {
        alert("Veuillez remplir toutes les informations de livraison.");
        return;
    }

    const lines = cart.map(item =>
        `${item.name} | ${item.color} | ` +
        `Quantité : ${item.qty} | ${item.price * item.qty} DA`
    );

    const message =
        "سلام، حابة نطلب من The Dream Girl:\n\n" +
        lines.join("\n") +
        `\n\nالمجموع: ${total.textContent}\n` +
        `الاسم: ${name}\n` +
        `الهاتف: ${phone}\n` +
        `الولاية: ${wilaya}\n` +
        `البلدية: ${city}`;

    const url = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
});

renderCart();
loadProducts();