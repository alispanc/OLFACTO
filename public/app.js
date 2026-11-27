const page = document.body.dataset.page;
const money = value => `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[char]));

function getCart() {
  try {
    return JSON.parse(localStorage.getItem('olfacto-cart') || '{}');
  } catch {
    return {};
  }
}

function setCart(cart) {
  localStorage.setItem('olfacto-cart', JSON.stringify(cart));
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  document.querySelectorAll('[data-cart-count]').forEach(node => {
    node.textContent = count;
  });
}

function addToCart(id, quantity = 1) {
  const cart = getCart();
  cart[id] = (cart[id] || 0) + quantity;
  setCart(cart);
  showToast('Товар добавлен в корзину');
}

function showToast(message) {
  const node = document.querySelector('#toast');
  if (!node) {
    return;
  }
  node.textContent = message;
  node.classList.add('visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => node.classList.remove('visible'), 2200);
}

async function api(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Ошибка сервера');
  }
  return data;
}

function productMeta(item) {
  if (item.slug === 'jm-basil-neroli') {
    return {
      type: 'Свеча масленная',
      size: '50 мг',
      description: 'Изысканная ароматическая свеча, сочетающая свежесть базилика с нежными цветочными оттенками нероли. Лёгкая цитрусовая композиция наполняет пространство атмосферой уюта, гармонии и спокойствия. Элегантный стеклянный флакон делает свечу стильным дополнением любого интерьера.',
      notes: [
        ['ВЕРХНИЕ НОТЫ', 'Базилик'],
        ['НОТЫ СЕРДЦА', 'Нероли'],
        ['БАЗОВЫЕ НОТЫ', 'Белый мускус']
      ]
    };
  }

  if (item.category === 'Свечи') {
    return {
      type: 'Ароматическая свеча',
      size: '200 г',
      notes: [
        ['ВЕРХНИЕ НОТЫ', 'Свежие аккорды'],
        ['НОТЫ СЕРДЦА', 'Цветочные ноты'],
        ['БАЗОВЫЕ НОТЫ', 'Белый мускус']
      ]
    };
  }

  if (item.category === 'Гели') {
    return {
      type: 'Гель для душа',
      size: '150 мл',
      notes: [
        ['ВЕРХНИЕ НОТЫ', 'Цитрус'],
        ['НОТЫ СЕРДЦА', 'Цветочные ноты'],
        ['БАЗОВЫЕ НОТЫ', 'Мускус']
      ]
    };
  }

  if (item.category === 'Миниатюры' || item.category === 'Миниатюры духов') {
    return {
      type: 'Парфюмерная миниатюра',
      size: '9 мл',
      notes: [
        ['ВЕРХНИЕ НОТЫ', 'Бергамот'],
        ['НОТЫ СЕРДЦА', 'Цветочные ноты'],
        ['БАЗОВЫЕ НОТЫ', 'Древесный аккорд']
      ]
    };
  }

  return {
    type: 'Парфюмерная вода',
    size: '50 мл',
    notes: [
      ['ВЕРХНИЕ НОТЫ', 'Бергамот'],
      ['НОТЫ СЕРДЦА', 'Цветочные ноты'],
      ['БАЗОВЫЕ НОТЫ', 'Белый мускус']
    ]
  };
}

function cardHtml(item) {
  return `<article class="product-card">
    <a class="product-image" href="/product.html?slug=${encodeURIComponent(item.slug)}">
      <img src="${item.image}" alt="${escapeHtml(item.title)}" class="asset-image">
    </a>
    <h3><a href="/product.html?slug=${encodeURIComponent(item.slug)}">${escapeHtml(item.title)}</a></h3>
    <p>${escapeHtml(item.summary)}</p>
    <strong>${money(item.price)}</strong>
    <button type="button" class="text-button" data-add-id="${item.id}">В корзину</button>
  </article>`;
}

async function renderCatalogProducts() {
  const groups = document.querySelectorAll('[data-category]');
  if (!groups.length) {
    return;
  }

  try {
    const items = await api('/api/items');
    groups.forEach(group => {
      const category = group.dataset.category;
      const categoryItems = items.filter(item => item.category === category || (category === 'Миниатюры' && item.category === 'Миниатюры духов'));
      group.innerHTML = categoryItems.length
        ? categoryItems.map(cardHtml).join('')
        : '<p class="empty">Товары появятся здесь после добавления фотографий.</p>';
    });
  } catch (error) {
    groups.forEach(group => {
      group.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    });
  }
}

async function renderProductPage() {
  const slug = new URLSearchParams(location.search).get('slug');
  const node = document.querySelector('#product-detail');
  if (!node) {
    return;
  }
  if (!slug) {
    node.innerHTML = '<p class="error">Товар не выбран</p>';
    return;
  }

  try {
    const item = await api(`/api/items/${encodeURIComponent(slug)}`);
    const meta = productMeta(item);
    document.title = `${item.title} — OLFACTO`;
    node.innerHTML = `
      <nav class="breadcrumbs product-breadcrumbs">
        <a href="/">ГЛАВНАЯ</a><span>/</span><a href="/catalog-perfume.html">КАТАЛОГ</a><span>/</span><strong>${escapeHtml(item.title.toUpperCase())}</strong>
      </nav>
      <div class="product-reference-layout">
        <div class="product-reference-image">
          <img src="${item.image}" alt="${escapeHtml(item.title)}">
        </div>
        <div class="product-reference-content">
          <p class="product-reference-summary">${escapeHtml(item.summary)}</p>
          <h1>${escapeHtml(item.title)}</h1>
          <p class="product-reference-type">${escapeHtml(meta.type)}</p>
          <div class="product-reference-price">
            <strong>${money(item.price)}</strong>
            <span></span>
            <b>${escapeHtml(meta.size)}</b>
          </div>
          <p class="product-reference-description">${escapeHtml(meta.description || item.description)}</p>
          <div class="product-notes">
            ${meta.notes.map(note => `<div class="product-note-row"><span>${escapeHtml(note[0])}</span><strong>${escapeHtml(note[1])}</strong></div>`).join('')}
          </div>
          <div class="product-reference-actions">
            <div class="quantity product-quantity">
              <button type="button" data-product-qty="1">+</button>
              <span data-product-count>1</span>
              <button type="button" data-product-qty="-1">−</button>
            </div>
            <button class="button product-add-button" type="button" data-product-add="${item.id}">Добавить в корзину</button>
          </div>
        </div>
      </div>`;

    let quantity = 1;
    node.addEventListener('click', event => {
      const quantityButton = event.target.closest('[data-product-qty]');
      if (quantityButton) {
        quantity = Math.max(1, quantity + Number(quantityButton.dataset.productQty));
        node.querySelector('[data-product-count]').textContent = quantity;
      }

      const addButton = event.target.closest('[data-product-add]');
      if (addButton) {
        addToCart(Number(addButton.dataset.productAdd), quantity);
      }
    });
  } catch (error) {
    node.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
  }
}

async function renderCartPage() {
  const node = document.querySelector('#cart-content');
  if (!node) {
    return;
  }

  async function paint() {
    const cart = getCart();
    if (!Object.keys(cart).length) {
      node.innerHTML = '<div class="empty-state"><p>В корзине пусто</p><a class="button" href="/catalog-perfume.html">В каталог</a></div>';
      return;
    }

    try {
      const items = await api('/api/items');
      const lines = items.filter(item => cart[item.id]).map(item => ({ ...item, quantity: cart[item.id] }));
      if (!lines.length) {
        setCart({});
        node.innerHTML = '<div class="empty-state"><p>Корзина пуста</p><a class="button" href="/catalog-perfume.html">В каталог</a></div>';
        return;
      }

      const total = lines.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const itemCount = lines.reduce((sum, item) => sum + item.quantity, 0);
      node.innerHTML = `
        <div class="cart-reference-layout">
          <div class="cart-reference-main">
            <div class="cart-reference-head">
              <span>ТОВАР</span>
              <span>ЦЕНА</span>
              <span>КОЛИЧЕСТВО</span>
              <span>СУММА</span>
            </div>
            <div class="cart-reference-items">
              ${lines.map(item => {
                const meta = productMeta(item);
                return `<article class="cart-reference-item">
                  <button class="cart-reference-remove" type="button" data-remove="${item.id}" aria-label="Удалить">×</button>
                  <div class="cart-reference-product">
                    <a href="/product.html?slug=${encodeURIComponent(item.slug)}" class="cart-reference-image"><img src="${item.image}" alt="${escapeHtml(item.title)}"></a>
                    <div class="cart-reference-copy">
                      <h2><a href="/product.html?slug=${encodeURIComponent(item.slug)}">${escapeHtml(item.title)}</a></h2>
                      <p>${escapeHtml(item.summary)}</p>
                      <small>${escapeHtml(meta.type)}, ${escapeHtml(meta.size)}</small>
                    </div>
                  </div>
                  <div class="cart-reference-price">${money(item.price)}</div>
                  <div class="quantity cart-reference-quantity">
                    <button type="button" data-change="1" data-id="${item.id}">+</button>
                    <span>${item.quantity}</span>
                    <button type="button" data-change="-1" data-id="${item.id}">−</button>
                  </div>
                  <div class="cart-reference-sum">${money(item.price * item.quantity)}</div>
                </article>`;
              }).join('')}
            </div>
          </div>
          <aside class="cart-reference-summary">
            <h2>ИТОГО</h2>
            <p><span>Товаров:</span><strong>${itemCount}</strong></p>
            <p><span>Сумма:</span><strong>${money(total)}</strong></p>
            <a class="button" href="/checkout.html">Оформить заказ</a>
          </aside>
        </div>`;
    } catch (error) {
      node.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    }
  }

  node.addEventListener('click', event => {
    const change = event.target.closest('[data-change]');
    const remove = event.target.closest('[data-remove]');
    if (!change && !remove) {
      return;
    }

    const cart = getCart();
    const id = change?.dataset.id || remove.dataset.remove;
    if (remove) {
      delete cart[id];
    } else {
      cart[id] = Math.max(0, (cart[id] || 0) + Number(change.dataset.change));
      if (!cart[id]) {
        delete cart[id];
      }
    }
    setCart(cart);
    paint();
  });

  paint();
}

async function renderCheckoutPage() {
  const node = document.querySelector('#checkout-content');
  if (!node) {
    return;
  }

  const cart = getCart();
  if (!Object.keys(cart).length) {
    node.innerHTML = '<div class="empty-state"><p>Корзина пуста</p><a class="button" href="/catalog-perfume.html">В каталог</a></div>';
    return;
  }

  try {
    const items = await api('/api/items');
    const lines = items.filter(item => cart[item.id]).map(item => ({ ...item, quantity: cart[item.id] }));
    const total = lines.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const itemCount = lines.reduce((sum, item) => sum + item.quantity, 0);
    node.innerHTML = `
      <div class="checkout-reference-layout">
        <form id="checkout-form" class="checkout-reference-form">
          <section>
            <h2>КОНТАКТНЫЕ ДАННЫЕ</h2>
            <div class="checkout-field-row">
              <input name="name" placeholder="Ваше имя" required>
              <input name="email" type="email" placeholder="Электронная почта" required>
            </div>
            <input name="phone" type="tel" placeholder="Телефон" required>
          </section>
          <section>
            <h2>ДОСТАВКА</h2>
            <select name="delivery" aria-label="Доставка">
              <option>Доставка по России</option>
            </select>
            <input name="address" placeholder="Адрес доставки">
          </section>
          <section class="checkout-payment">
            <h2>ОПЛАТА</h2>
            <label><input type="radio" name="payment" value="card" checked> Оплата картой онлайн</label>
            <label><input type="radio" name="payment" value="delivery"> При получении</label>
          </section>
          <button class="checkout-hidden-submit" type="submit" aria-label="Оформить заказ"></button>
          <p class="form-status"></p>
        </form>
        <aside class="checkout-reference-summary">
          <h2>ВАШ ЗАКАЗ</h2>
          <div class="checkout-reference-items">
            ${lines.map(item => {
              const meta = productMeta(item);
              return `<article class="checkout-reference-item">
                <img src="${item.image}" alt="${escapeHtml(item.title)}">
                <div class="checkout-reference-copy">
                  <h3>${escapeHtml(item.title)}</h3>
                  <p>${escapeHtml(item.summary)}</p>
                  <small>${escapeHtml(meta.type)}, ${escapeHtml(meta.size)}</small>
                </div>
                <span>× ${item.quantity}</span>
                <strong>${money(item.price * item.quantity)}</strong>
              </article>`;
            }).join('')}
          </div>
          <div class="checkout-reference-totals">
            <p><span>Товары (${itemCount})</span><strong>${money(total)}</strong></p>
            <p><span>Доставка</span><strong>Бесплатно</strong></p>
            <p class="checkout-reference-total"><span>Итого</span><strong>${money(total)}</strong></p>
          </div>
        </aside>
      </div>`;

    document.getElementById('checkout-form').addEventListener('submit', async event => {
      event.preventDefault();
      const form = event.target;
      const status = form.querySelector('.form-status');
      status.textContent = 'Оформляем...';
      try {
        const body = {
          ...Object.fromEntries(new FormData(form)),
          items: lines.map(item => ({ id: item.id, quantity: item.quantity }))
        };
        const result = await api('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        setCart({});
        node.innerHTML = `<div class="success-state"><h2>Спасибо!</h2><p>Заказ №${result.id} на сумму ${money(result.total)} оформлен.</p><a class="button" href="/catalog-perfume.html">В каталог</a></div>`;
      } catch (error) {
        status.textContent = error.message;
      }
    });
  } catch (error) {
    node.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setCart(getCart());

  const toggle = document.querySelector('.menu-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      document.querySelector('.main-nav')?.classList.toggle('open', open);
    });
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-add-id]');
    if (button) {
      addToCart(Number(button.dataset.addId));
    }
  });

  if (page === 'catalog' || page === 'catalog-category') {
    renderCatalogProducts();
  }

  if (page === 'home') {
    const featured = document.getElementById('featured-products');
    if (featured) {
      api('/api/items')
        .then(items => {
          featured.innerHTML = items.slice(0, 4).map(cardHtml).join('');
        })
        .catch(error => {
          featured.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
        });
    }
  }

  if (page === 'cart') {
    renderCartPage();
  }

  if (page === 'product') {
    renderProductPage();
  }

  if (page === 'checkout') {
    renderCheckoutPage();
  }
});
