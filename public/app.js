const page = document.body.dataset.page;
const money = value => `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[char]));
let currentCart = {};
let currentUser = null;
let sessionReady = false;
let cartQueue = Promise.resolve();
function getCart() {
    return { ...currentCart };
}
function paintCart(cart) {
    currentCart = Object.fromEntries(Object.entries(cart || {}).map(([id, quantity]) => [id, Number(quantity)]).filter(([, quantity]) => Number.isInteger(quantity) && quantity > 0));
    const count = Object.values(currentCart).reduce((sum, quantity) => sum + quantity, 0);
    document.querySelectorAll('[data-cart-count]').forEach(node => {
        node.textContent = count > 0 ? String(count) : '';
        node.hidden = count === 0;
        node.closest('.cart-link')?.setAttribute('aria-label', count ? `Корзина: ${count}` : 'Корзина');
    });
}
function jsonOptions(method, body) {
    return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}
function changeCart(update) {
    const task = cartQueue.then(async () => {
        await initialSession;
        if (!sessionReady)
            applySession(await api('/api/profile'));
        if (!currentUser) {
            throw new Error('Войдите или зарегистрируйтесь');
        }
        const cart = getCart();
        update(cart);
        paintCart(await api('/api/cart', jsonOptions('PUT', cart)));
    });
    cartQueue = task.catch(() => {
    });
    return task;
}
function showCartError(error, button) {
    const host = button?.closest('.product-reference-content, .product-card, #cart-content') || document.querySelector('main');
    if (!host)
        return;
    let status = host.querySelector('.cart-inline-error');
    if (!status) {
        status = document.createElement('p');
        status.className = 'error cart-inline-error';
        status.setAttribute('role', 'status');
        host.append(status);
    }
    status.textContent = error.message;
}
function promptCartLogin() {
    openDrawer('profile-drawer');
    renderProfileLogin('login');
    document.getElementById('profile-form-error').textContent = 'Войдите или зарегистрируйтесь, чтобы добавить товары в корзину.';
}
async function addToCart(id, quantity = 1, button) {
    await initialSession;
    if (!sessionReady) {
        try {
            applySession(await api('/api/profile'));
        } catch (error) {
            showCartError(error, button);
            return;
        }
    }
    if (!currentUser) {
        promptCartLogin();
        return;
    }
    return changeCart(cart => {
        cart[id] = Math.min(100, (cart[id] || 0) + quantity);
    }).catch(error => {
        if (error.status === 401) {
            applySession({ user: null, cart: {} });
            promptCartLogin();
        } else {
            showCartError(error, button);
        }
    });
}
function applySession(data) {
    currentUser = data.user;
    paintCart(data.cart);
    sessionReady = true;
}
const initialSession = api('/api/profile').then(data => {
    applySession(data);
    localStorage.removeItem('olfacto-profile-user');
    localStorage.removeItem('olfacto-profile-session');
    localStorage.removeItem('olfacto-cart');
}).catch(error => {
    console.error(error);
});
window.addEventListener('pageshow', event => {
    if (event.persisted) {
        cartQueue = cartQueue.then(() => api('/api/profile')).then(data => {
            applySession(data);
            if (page === 'cart') {
                renderCartPage();
            } else if (page === 'checkout') {
                renderCheckoutPage();
            }
        }).catch(error => console.error(error));
    }
});
async function api(url, options) {
    const response = await fetch(url, options);
    const data = await response.json();
    if (!response.ok) {
        const error = new Error(data.error || 'Ошибка сервера');
        error.status = response.status;
        throw error;
    }
    return data;
}
function productMeta(item) {
    if (item.slug === 'jm-basil-neroli') {
        return {
            type: 'Свеча масленная',
            size: '50 мг',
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
      <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="asset-image" loading="lazy" decoding="async">
    </a>
    <h3><a href="/product.html?slug=${encodeURIComponent(item.slug)}">${escapeHtml(item.title)}</a></h3>
    <p>${escapeHtml(item.summary)}</p>
    <strong>${money(item.price)}</strong>
  </article>`;
}
function catalogSignature(items) {
    return JSON.stringify(items.map(item => [item.slug, item.title, item.summary, item.price, item.image]));
}
async function renderCatalogProducts() {
    const groups = document.querySelectorAll('[data-category]');
    if (!groups.length) {
        return;
    }
    try {
        const items = await api('/api/items');
        groups.forEach(group => {
            const requestedCategory = group.dataset.category;
            const category = requestedCategory === 'Миниатюры' ? 'Миниатюры духов' : requestedCategory;
            const categoryItems = items.filter(item => item.category === category);
            const signature = catalogSignature(categoryItems);
            if (group.dataset.rendered !== signature) {
                group.innerHTML = categoryItems.length
                    ? categoryItems.map(cardHtml).join('')
                    : '<p class="empty">Товары появятся здесь после добавления фотографий.</p>';
                group.dataset.rendered = signature;
            }
            revealOnScroll(group.querySelectorAll('.product-card'));
        });
    }
    catch (error) {
        groups.forEach(group => {
            if (!group.children.length) {
                group.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
            }
        });
    }
}
function productReturnPath(value) {
    try {
        if (!value)
            return null;
        const url = new URL(value, location.origin);
        if (url.origin !== location.origin || !/^\/(?:index\.html|about\.html|contacts\.html|cart\.html|catalog(?:-(?:perfume|mini|candles|gels))?\.html)?$/.test(url.pathname))
            return null;
        return url.pathname + url.search + url.hash;
    }
    catch {
        return null;
    }
}
function productBackPath(item) {
    return productReturnPath(new URLSearchParams(location.search).get('from')) ||
        productReturnPath(document.referrer) ||
        ({ 'Свечи': '/catalog-candles.html', 'Гели': '/catalog-gels.html', 'Миниатюры духов': '/catalog-mini.html' })[item.category] || '/catalog-perfume.html';
}
function initProductOrigin() {
    const source = productReturnPath(location.href);
    if (!source)
        return;
    const scan = () => document.querySelectorAll('a[href^="/product.html?"]').forEach(link => {
        const url = new URL(link.href);
        if (url.searchParams.get('from') === source)
            return;
        url.searchParams.set('from', source);
        link.href = url.pathname + url.search + url.hash;
    });
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
}
document.addEventListener('DOMContentLoaded', initProductOrigin);
async function renderProductPage() {
    const slug = new URLSearchParams(location.search).get('slug');
    const node = document.querySelector('#product-detail');
    if (!node) {
        return;
    }
    if (!slug) {
        node.setAttribute('aria-busy', 'false');
        node.innerHTML = '<p class="error">Товар не выбран</p>';
        return;
    }
    try {
        const item = await api(`/api/items/${encodeURIComponent(slug)}`);
        node.setAttribute('aria-busy', 'false');
        const meta = productMeta(item);
        document.title = `${item.title} – OLFACTO`;
        node.innerHTML = `
      <a class="mobile-back" href="${escapeHtml(productBackPath(item))}" aria-label="Вернуться назад"><img src="/assets/forward-arrow.opt-b8de5623ed.webp" alt=""></a>
      <nav class="breadcrumbs product-breadcrumbs">
        <a href="/">ГЛАВНАЯ</a><span>/</span><a href="/catalog-perfume.html">КАТАЛОГ</a><span>/</span><strong>${escapeHtml(item.title.toUpperCase())}</strong>
      </nav>
      <div class="product-reference-layout">
        <div class="product-reference-image">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}">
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
          <details class="product-mobile-panel" open><summary>Описание</summary><p class="product-reference-description">${escapeHtml(item.description)}</p></details>
          <details class="product-mobile-panel" open><summary>Ароматные ноты</summary><div class="product-notes">
            ${meta.notes.map(note => `<div class="product-note-row"><span>${escapeHtml(note[0])}</span><strong>${escapeHtml(note[1])}</strong></div>`).join('')}
          </div>
          </details>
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
        revealOnScroll(node.querySelectorAll('.product-reference-image, .product-reference-content'));
        const mobileProduct = window.matchMedia("(max-width: 760px)");
        const syncProductPanels = () => node.querySelectorAll(".product-mobile-panel").forEach(panel => {
            panel.open = !mobileProduct.matches;
        });
        syncProductPanels();
        mobileProduct.addEventListener("change", syncProductPanels);
        let quantity = 1;
        node.addEventListener('click', event => {
            const quantityButton = event.target.closest('[data-product-qty]');
            if (quantityButton) {
                quantity = Math.min(100, Math.max(1, quantity + Number(quantityButton.dataset.productQty)));
                node.querySelector('[data-product-count]').textContent = quantity;
            }
            const addButton = event.target.closest('[data-product-add]');
            if (addButton) {
                addToCart(Number(addButton.dataset.productAdd), quantity, addButton);
            }
        });
    }
    catch (error) {
        node.setAttribute('aria-busy', 'false');
        node.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    }
}
async function renderCartPage() {
    const node = document.querySelector('#cart-content');
    if (!node) {
        return;
    }
    let paintRevision = 0;
    let animated = false;
    async function paint() {
        const revision = ++paintRevision;
        const cart = getCart();
        if (!Object.keys(cart).length) {
            node.innerHTML = '<div class="empty-state"><p>В корзине пусто</p><a class="button" href="/catalog-perfume.html">В каталог</a></div>';
            return;
        }
        try {
            const items = await api('/api/items');
            if (revision !== paintRevision)
                return;
            const lines = items.filter(item => cart[item.id]).map(item => ({ ...item, quantity: cart[item.id] }));
            if (!lines.length) {
                paintCart({});
                node.innerHTML = '<div class="empty-state"><p>В корзине пусто</p><a class="button" href="/catalog-perfume.html">В каталог</a></div>';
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
                    <a href="/product.html?slug=${encodeURIComponent(item.slug)}" class="cart-reference-image"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}"></a>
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
            if (!animated) {
                revealOnScroll(node.querySelectorAll('.cart-reference-main, .cart-reference-summary'));
                animated = true;
            }
        }
        catch (error) {
            node.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
        }
    }
    node.onclick = async event => {
        const change = event.target.closest('[data-change]');
        const remove = event.target.closest('[data-remove]');
        if (!change && !remove) {
            return;
        }
        const id = change?.dataset.id || remove.dataset.remove;
        try {
            await changeCart(cart => {
                if (remove) {
                    delete cart[id];
                }
                else {
                    cart[id] = Math.min(100, Math.max(0, (cart[id] || 0) + Number(change.dataset.change)));
                    if (!cart[id])
                        delete cart[id];
                }
            });
            await paint();
        }
        catch (error) {
            showCartError(error);
        }
    };
    paint();
}
async function renderCheckoutPage() {
    const node = document.querySelector('#checkout-content');
    if (!node) {
        return;
    }
    const cart = getCart();
    if (!Object.keys(cart).length) {
        node.innerHTML = '<div class="empty-state"><p>В корзине пусто</p><a class="button" href="/catalog-perfume.html">В каталог</a></div>';
        return;
    }
    try {
        const items = await api('/api/items');
        const lines = items.filter(item => cart[item.id]).map(item => ({ ...item, quantity: cart[item.id] }));
        const total = lines.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const itemCount = lines.reduce((sum, item) => sum + item.quantity, 0);
        node.innerHTML = `
      <div class="checkout-reference-layout">
        <form id="checkout-form" class="checkout-reference-form" novalidate>
          <section>
            <h2>КОНТАКТНЫЕ ДАННЫЕ</h2>
            <div class="checkout-field-row">
              <div class="field-group">
                <input name="name" placeholder="Ваше имя" autocomplete="name">
                <p class="field-error" data-error-for="name"></p>
              </div>
              <div class="field-group">
                <input name="email" type="email" placeholder="Электронная почта" autocomplete="email">
                <p class="field-error" data-error-for="email"></p>
              </div>
            </div>
            <div class="field-group">
              <input name="phone" type="tel" placeholder="Телефон" autocomplete="tel">
              <p class="field-error" data-error-for="phone"></p>
            </div>
          </section>
          <section>
            <h2>ДОСТАВКА</h2>
            <div class="field-group">
              <select name="delivery" aria-label="Доставка">
                <option value="" selected>Выберите способ доставки</option>
                <option value="Доставка по России">Доставка по России</option>
              </select>
              <p class="field-error" data-error-for="delivery"></p>
            </div>
            <div class="field-group">
              <input name="address" placeholder="Адрес доставки" autocomplete="street-address">
              <p class="field-error" data-error-for="address"></p>
            </div>
          </section>
          <section class="checkout-payment">
            <h2>ОПЛАТА</h2>
            <label><input type="radio" name="payment" value="card"> Оплата картой онлайн</label>
            <label><input type="radio" name="payment" value="delivery"> При получении</label>
            <p class="field-error payment-error" data-error-for="payment"></p>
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
                <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}">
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
          <button class="checkout-submit-button" type="submit" form="checkout-form">Заказать</button>
        </aside>
      </div>`;
        revealOnScroll(node.querySelectorAll('.checkout-reference-form, .checkout-reference-layout > aside'));
        const form = document.getElementById('checkout-form');
        if (currentUser)
            for (const key of ['name', 'email', 'phone'])
                form.elements[key].value = currentUser[key] || '';
        const validators = {
            name: value => value.trim().length >= 2 ? '' : 'Введите имя – минимум 2 символа.',
            email: value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : 'Введите корректную электронную почту.',
            phone: value => value.replace(/\D/g, '').length >= 10 ? '' : 'Введите корректный номер телефона.',
            delivery: value => value ? '' : 'Выберите способ доставки.',
            address: value => value.trim().length >= 5 ? '' : 'Введите адрес доставки.'
        };
        const validateField = field => {
            const errorNode = form.querySelector(`[data-error-for="${field.name}"]`);
            const validator = validators[field.name];
            if (!validator || !errorNode) {
                return true;
            }
            const message = validator(field.value);
            errorNode.textContent = message;
            field.classList.toggle('is-invalid', Boolean(message));
            return !message;
        };
        form.querySelectorAll('input:not([type="radio"]), select').forEach(field => {
            field.addEventListener('input', () => validateField(field));
            field.addEventListener('change', () => validateField(field));
        });
        form.querySelectorAll('input[name="payment"]').forEach(field => {
            field.addEventListener('change', () => {
                const errorNode = form.querySelector('[data-error-for="payment"]');
                if (errorNode) {
                    errorNode.textContent = '';
                }
            });
        });
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            const status = form.querySelector('.form-status');
            const fields = [...form.querySelectorAll('input[name], select[name]')].filter(field => field.type !== 'radio');
            let isValid = true;
            fields.forEach(field => {
                if (!validateField(field)) {
                    isValid = false;
                }
            });
            const payment = form.querySelector('input[name="payment"]:checked');
            const paymentError = form.querySelector('[data-error-for="payment"]');
            if (paymentError) {
                paymentError.textContent = payment ? '' : 'Выберите способ оплаты.';
            }
            if (!payment) {
                isValid = false;
            }
            if (!isValid) {
                status.textContent = '';
                status.classList.remove('error-status');
                form.querySelector('.is-invalid')?.focus();
                return;
            }
            status.textContent = 'Оформляем заказ...';
            status.classList.remove('error-status');
            const submitButton = document.querySelector('.checkout-submit-button');
            submitButton.disabled = true;
            try {
                const body = {
                    ...Object.fromEntries(new FormData(form)),
                    items: lines.map(item => ({ id: item.id, quantity: item.quantity }))
                };
                await cartQueue;
                await api('/api/orders', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                });
                paintCart({});
                node.innerHTML = `<div class="empty-state">
          <p>Ваш заказ успешно оформлен</p>
          <a class="button" href="/catalog-perfume.html">Вернуться в каталог</a>
        </div>`;
            }
            catch (error) {
                status.textContent = error.message;
                status.classList.add('error-status');
                submitButton.disabled = false;
            }
        });
    }
    catch (error) {
        node.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    }
}
document.addEventListener('DOMContentLoaded', () => {
    paintCart(getCart());
    const header = document.querySelector('.site-header');
    const updateHeaderState = () => {
        if (page === 'home' && header) {
            header.classList.toggle('is-scrolled', window.scrollY > 24);
        }
    };
    updateHeaderState();
    window.addEventListener('scroll', updateHeaderState, { passive: true });
    const path = location.pathname;
    document.querySelectorAll('.main-nav a').forEach(link => {
        link.removeAttribute('aria-current');
        const href = link.getAttribute('href') || '';
        const isCatalog = href.includes('catalog-perfume') && path.includes('catalog-');
        const isHome = href === '/' && (path === '/' || path.endsWith('/index.html'));
        const isExact = !isCatalog && !isHome && href === path;
        if (isCatalog || isHome || isExact) {
            link.setAttribute('aria-current', 'page');
        }
    });
    document.addEventListener('click', event => {
        const button = event.target.closest('[data-add-id]');
        if (button) {
            addToCart(Number(button.dataset.addId), 1, button);
        }
    });
    if (page === 'catalog' || page === 'catalog-category') {
        renderCatalogProducts();
    }
    if (page === 'home') {
        api('/api/items').then(items => {
            const bySlug = new Map(items.map(item => [item.slug, item]));
            document.querySelectorAll('.product-card').forEach(card => {
                const link = card.querySelector('.product-image');
                if (!link)
                    return;
                const item = bySlug.get(new URL(link.href).searchParams.get('slug'));
                if (!item)
                    return;
                const image = link.querySelector('img');
                if (image) {
                    if (image.getAttribute('src') !== item.image)
                        image.src = item.image;
                    image.alt = item.title;
                }
                const title = card.querySelector('h3 a');
                const summary = card.querySelector('p');
                const price = card.querySelector('strong');
                if (title)
                    title.textContent = item.title;
                if (summary)
                    summary.textContent = item.summary;
                if (price)
                    price.textContent = money(item.price);
            });
        }).catch(error => console.error(error));
    }
    if (page === 'cart') {
        initialSession.then(renderCartPage);
    }
    if (page === 'product') {
        renderProductPage();
    }
    if (page === 'checkout') {
        initialSession.then(renderCheckoutPage);
    }
});
function getStoredProfile() {
    return currentUser;
}
function isProfileLoggedIn() {
    return !!currentUser;
}
function profileFieldError(input, message = '') {
    const group = input.closest('.profile-field');
    const node = group?.querySelector('.profile-field-error');
    input.classList.toggle('is-invalid', Boolean(message));
    if (node) {
        node.textContent = message;
    }
    return !message;
}
function validateProfileEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
function createGlobalDrawers() {
    if (document.querySelector('.global-drawer-layer')) {
        return;
    }
    const layer = document.createElement('div');
    layer.className = 'global-drawer-layer';
    layer.innerHTML = `
    <div class="drawer-backdrop" data-drawer-close></div>
    <aside class="side-drawer menu-drawer" id="menu-drawer" aria-hidden="true">
      <button class="drawer-close" type="button" aria-label="Закрыть меню" data-drawer-close>×</button>
      <h2>МЕНЮ</h2>
      <nav class="drawer-menu-links" aria-label="Мобильная навигация"></nav>
    </aside>
    <aside class="side-drawer search-drawer" id="search-drawer" aria-hidden="true">
      <button class="drawer-close" type="button" aria-label="Закрыть" data-drawer-close>×</button>
      <h2>ПОИСК</h2>
      <div class="search-drawer-field">
        <input type="text" id="site-search-input" placeholder="Название или бренд" autocomplete="off">
      </div>
      <div class="search-results" id="site-search-results">
        <p class="drawer-muted">Начните вводить название товара.</p>
      </div>
    </aside>
    <aside class="side-drawer profile-drawer" id="profile-drawer" aria-hidden="true">
      <button class="drawer-close" type="button" aria-label="Закрыть" data-drawer-close>×</button>
      <div id="profile-drawer-content"></div>
    </aside>`;
    document.body.append(layer);
    const menu = layer.querySelector(".drawer-menu-links");
    document.querySelectorAll(".main-nav a").forEach(link => menu.append(link.cloneNode(true)));
    layer.addEventListener('click', event => {
        if (event.target.closest('[data-drawer-close]')) {
            closeDrawers();
        }
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            closeDrawers();
        }
    });
}
function openDrawer(id) {
    createGlobalDrawers();
    document.querySelectorAll('.side-drawer').forEach(drawer => {
        const active = drawer.id === id;
        drawer.classList.toggle('is-open', active);
        drawer.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    document.querySelector('.global-drawer-layer')?.classList.add('is-open');
    document.body.classList.add('drawer-open');
    document.querySelector('.menu-toggle')?.setAttribute('aria-expanded', String(id === 'menu-drawer'));
    document.getElementById(id)?.querySelector('.drawer-close')?.focus();
}
function closeDrawers() {
    document.querySelectorAll('.side-drawer').forEach(drawer => {
        drawer.classList.remove('is-open');
        drawer.setAttribute('aria-hidden', 'true');
    });
    document.querySelector('.global-drawer-layer')?.classList.remove('is-open');
    document.body.classList.remove('drawer-open');
    const toggle = document.querySelector('.menu-toggle');
    if (toggle?.getAttribute('aria-expanded') === 'true') {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
    }
}
let searchItemsCache = null;
async function getSearchItems() {
    if (!searchItemsCache) {
        searchItemsCache = api('/api/items').catch(error => {
            searchItemsCache = null;
            throw error;
        });
    }
    return searchItemsCache;
}
function searchResultHtml(item) {
    return `<a class="search-result-item" href="/product.html?slug=${encodeURIComponent(item.slug)}">
    <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}">
    <span>
      <strong>${escapeHtml(item.title)}</strong>
      <small>${escapeHtml(item.summary || item.category || '')}</small>
      <b>${money(item.price)}</b>
    </span>
  </a>`;
}
function normalizeSearch(value) {
    return String(value || '').toLowerCase().normalize('NFKD')
        .replace(/ё/g, 'е').replace(/\p{M}/gu, '')
        .replace(/[’'`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
        .replace(/джо малон(?:е)?/g, 'jo malone').replace(/килиан|килиян|кильян/g, 'kilian');
}
function findSearchItems(items, query) {
    const normalized = normalizeSearch(query);
    if (!normalized)
        return [];
    const words = normalized.split(' ');
    return items.map(item => {
        const title = normalizeSearch(item.title);
        const brand = /kilian|angels share|good girl gone bad/.test(title) ? 'kilian' : '';
        const haystack = normalizeSearch([item.title, item.summary, item.category, item.slug, item.brand, brand].join(' '));
        return { item, matches: words.every(word => haystack.includes(word)), score: title === normalized ? 3 : title.includes(normalized) ? 2 : words.every(word => title.includes(word)) ? 1 : 0 };
    }).filter(result => result.matches).sort((a, b) => b.score - a.score).map(result => result.item);
}
function initSearchDrawer() {
    const input = document.getElementById('site-search-input');
    const results = document.getElementById('site-search-results');
    if (!input || !results)
        return;
    let revision = 0;
    const render = async () => {
        const current = ++revision;
        const query = input.value.trim();
        if (!query) {
            results.innerHTML = '<p class="drawer-muted">Начните вводить название или бренд товара.</p>';
            return;
        }
        results.innerHTML = '<p class="drawer-muted">Поиск…</p>';
        try {
            const items = await getSearchItems();
            if (current !== revision)
                return;
            const found = findSearchItems(items, query);
            results.innerHTML = found.length ? found.map(searchResultHtml).join('')
                : '<p class="drawer-muted">Ничего не найдено.</p>';
        }
        catch (error) {
            if (current === revision)
                results.innerHTML = `<p class="profile-form-error">${escapeHtml(error.message)}</p>`;
        }
    };
    input.oninput = render;
    render();
}
function renderProfileLogin(mode = 'login') {
    const node = document.getElementById('profile-drawer-content');
    if (!node) {
        return;
    }
    const isRegister = mode === 'register';
    node.innerHTML = `
    <h2 class="profile-title">ПРОФИЛЬ</h2>
    <div class="profile-tabs">
      <button type="button" class="profile-tab ${!isRegister ? 'active' : ''}" data-profile-mode="login">ВХОД</button>
      <button type="button" class="profile-tab ${isRegister ? 'active' : ''}" data-profile-mode="register">РЕГИСТРАЦИЯ</button>
    </div>
    <form class="profile-form" id="profile-auth-form" novalidate>
      ${isRegister ? `<label class="profile-field"><input name="name" placeholder="Ваше имя"><span class="profile-field-error"></span></label>` : ''}
      <label class="profile-field"><input name="email" type="email" placeholder="Электронная почта"><span class="profile-field-error"></span></label>
      <label class="profile-field"><input name="password" type="password" placeholder="Пароль"><span class="profile-field-error"></span></label>
      ${isRegister ? `<label class="profile-field"><input name="confirm" type="password" placeholder="Подтвердите пароль"><span class="profile-field-error"></span></label>` : ''}
      <p class="profile-form-error" id="profile-form-error"></p>
      <button class="profile-primary-button" type="submit">${isRegister ? 'ЗАРЕГИСТРИРОВАТЬСЯ' : 'ВОЙТИ'}</button>
      ${isRegister
        ? '<p class="profile-switch">Уже есть аккаунт? <button type="button" data-profile-mode="login">Войти</button></p>'
        : '<button class="profile-forgot" type="button" id="profile-forgot">Забыли пароль?</button>'}
    </form>`;
    node.querySelectorAll('[data-profile-mode]').forEach(button => {
        button.addEventListener('click', () => renderProfileLogin(button.dataset.profileMode));
    });
    const form = node.querySelector('#profile-auth-form');
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        let valid = true;
        const fields = Object.fromEntries([...form.querySelectorAll('input[name]')].map(input => [input.name, input]));
        if (isRegister) {
            valid = profileFieldError(fields.name, data.name.trim().length >= 2 ? '' : 'Введите имя.') && valid;
        }
        valid = profileFieldError(fields.email, validateProfileEmail(data.email) ? '' : 'Введите корректную электронную почту.') && valid;
        valid = profileFieldError(fields.password, data.password.length >= 6 ? '' : 'Пароль должен содержать не менее 6 символов.') && valid;
        if (isRegister) {
            valid = profileFieldError(fields.confirm, data.confirm === data.password ? '' : 'Пароли не совпадают.') && valid;
        }
        if (!valid) {
            return;
        }
        const errorNode = node.querySelector('#profile-form-error');
        const submit = form.querySelector('[type=submit]');
        submit.disabled = true;
        try {
            await cartQueue;
            const result = await api('/api/auth/' + (isRegister ? 'register' : 'login'), jsonOptions('POST', data));
            applySession(result);
            renderProfileAccount();
            if (page === 'cart' || page === 'checkout')
                location.reload();
        }
        catch (error) {
            errorNode.textContent = error.message;
        }
        finally {
            submit.disabled = false;
        }
    });
    const forgot = node.querySelector('#profile-forgot');
    forgot?.addEventListener('click', () => {
        const errorNode = node.querySelector('#profile-form-error');
        errorNode.classList.remove('error');
        errorNode.textContent = 'Восстановление пароля пока недоступно.';
    });
}
function renderProfileAccount() {
    const node = document.getElementById('profile-drawer-content');
    const user = getStoredProfile();
    if (!node || !user) {
        renderProfileLogin('login');
        return;
    }
    node.innerHTML = `
    <h2 class="profile-title">ПРОФИЛЬ</h2>
    <div class="profile-identity">
      <div class="profile-avatar"><img src="/assets/profile-avatar.opt-239825535d.webp" alt=""></div>
      <div><strong>${escapeHtml(user.name || 'Пользователь')}</strong><span>${escapeHtml(user.email || '')}</span></div>
    </div>
    <div class="profile-divider"></div>
    <div class="profile-action active"><img src="/assets/profile-data-icon.opt-80690abad5.webp" alt="">Мои данные</div>
    <button class="profile-action logout" id="profile-logout" type="button"><img src="/assets/logout-icon.opt-a291725462.webp" alt="">Выйти</button>
    <form class="profile-form profile-account-form" id="profile-account-form" novalidate>
      <label class="profile-field profile-labeled-field"><span>Имя</span><input name="name" value="${escapeHtml(user.name || '')}"><span class="profile-field-error"></span></label>
      <label class="profile-field profile-labeled-field"><span>Электронная почта</span><input name="email" type="email" value="${escapeHtml(user.email || '')}"><span class="profile-field-error"></span></label>
      <label class="profile-field profile-labeled-field"><span>Телефон</span><input name="phone" value="${escapeHtml(user.phone || '')}" placeholder="+7 (___) ___-__-__"><span class="profile-field-error"></span></label>
      <p class="profile-save-status" id="profile-save-status"></p>
      <button class="profile-primary-button" type="submit">СОХРАНИТЬ</button>
    </form>`;
    node.querySelector('#profile-logout').addEventListener('click', async () => {
        try {
            await cartQueue;
            applySession(await api('/api/auth/logout', jsonOptions('POST', {})));
            renderProfileLogin('login');
            if (page === 'cart' || page === 'checkout')
                location.reload();
        }
        catch (error) {
            showCartError(error);
        }
    });
    const form = node.querySelector('#profile-account-form');
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        const nameInput = form.elements.name;
        const emailInput = form.elements.email;
        const phoneInput = form.elements.phone;
        let valid = true;
        valid = profileFieldError(nameInput, data.name.trim().length >= 2 ? '' : 'Введите имя.') && valid;
        valid = profileFieldError(emailInput, validateProfileEmail(data.email) ? '' : 'Введите корректную электронную почту.') && valid;
        const phoneOk = !data.phone.trim() || /^[+\d\s()\-]{7,20}$/.test(data.phone.trim());
        valid = profileFieldError(phoneInput, phoneOk ? '' : 'Введите корректный телефон.') && valid;
        if (!valid) {
            return;
        }
        const status = node.querySelector('#profile-save-status');
        try {
            currentUser = (await api('/api/profile', jsonOptions('PATCH', data))).user;
        }
        catch (error) {
            status.textContent = error.message;
            return;
        }
        status.textContent = 'Данные сохранены';
        setTimeout(() => {
            status.textContent = '';
        }, 1800);
        const identity = node.querySelector('.profile-identity');
        identity.querySelector('strong').textContent = data.name.trim();
        identity.querySelector('span').textContent = data.email.trim();
    });
}
function initGlobalInteractions() {
    const header = document.querySelector(".header-inner");
    if (header && !header.querySelector(".menu-toggle")) {
        header.insertAdjacentHTML("afterbegin", '<button class="menu-toggle" type="button" aria-label="Открыть меню" aria-expanded="false"><span></span><span></span><span></span></button>');
    }
    createGlobalDrawers();
    const toggle = header?.querySelector('.menu-toggle');
    toggle?.setAttribute('aria-controls', 'menu-drawer');
    toggle?.addEventListener('click', () => openDrawer('menu-drawer'));
    window.matchMedia('(max-width: 760px)').addEventListener('change', event => {
        if (!event.matches && document.getElementById('menu-drawer')?.classList.contains('is-open'))
            closeDrawers();
    });
    document.querySelectorAll('.search-trigger').forEach(button => {
        button.removeAttribute('disabled');
        button.addEventListener('click', () => {
            openDrawer('search-drawer');
            initSearchDrawer();
            setTimeout(() => document.getElementById('site-search-input')?.focus(), 80);
        });
    });
    document.querySelectorAll('.account-link').forEach(button => {
        button.removeAttribute('disabled');
        button.addEventListener('click', async () => {
            await initialSession;
            openDrawer('profile-drawer');
            if (isProfileLoggedIn()) {
                renderProfileAccount();
            }
            else {
                renderProfileLogin('login');
            }
        });
    });
}
function initParallax() {
    const targets = [
        document.querySelector('.home-hero .hero-bg'),
        ...document.querySelectorAll('.catalog-hero img')
    ].filter(Boolean);
    if (!targets.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
    }
    let ticking = false;
    const update = () => {
        targets.forEach(image => {
            const container = image.closest('.home-hero, .catalog-hero');
            if (!container)
                return;
            const rect = container.getBoundingClientRect();
            const home = container.classList.contains('home-hero');
            const maxShift = Math.min(64, rect.height * (home ? 0.09 : 0.075));
            const shift = Math.max(-maxShift, Math.min(0, -window.scrollY * 0.18));
            image.style.setProperty('--parallax-y', `${shift}px`);
        });
        ticking = false;
    };
    const requestUpdate = () => {
        if (!ticking) {
            requestAnimationFrame(update);
            ticking = true;
        }
    };
    update();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
}
document.addEventListener('DOMContentLoaded', initParallax);
document.addEventListener('DOMContentLoaded', initGlobalInteractions);
document.addEventListener('click', event => {
    const link = event.target.closest('a.mobile-back');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
    if (history.length > 1 && productReturnPath(document.referrer) === productReturnPath(link.href) && productReturnPath(link.href)) {
        event.preventDefault();
        history.back();
    }
});
function revealOnScroll(elements) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
        return;
    }
    const observer = new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
            if (!isIntersecting) {
                continue;
            }
            observer.unobserve(target);
            target.classList.remove('editorial-reveal-pending');
            target.classList.add('editorial-reveal-active');
        }
    }, { threshold: 0.08 });
    for (const element of elements) {
        if (element.classList.contains('editorial-reveal')) {
            continue;
        }
        element.classList.add('editorial-reveal');
        if (element.getBoundingClientRect().top < innerHeight && element.getBoundingClientRect().bottom > 0) {
            element.classList.add('editorial-reveal-active');
        } else {
            element.classList.add('editorial-reveal-pending');
            observer.observe(element);
        }
    }
}
function initEditorialReveal() {
    revealOnScroll(document.querySelectorAll('.about-photo, .about-copy, .contact-photo, .contact-copy, .category-card, .category-pill, .editorial-banner, .section-title, .catalog-section-title, .product-card, body[data-page="cart"] .page-title, body[data-page="checkout"] .page-title'));
}
document.addEventListener('DOMContentLoaded', initEditorialReveal);
