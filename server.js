const express = require('express');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const app = express();
const PORT = process.env.PORT || 3001;
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}
const crypto = require('crypto');
const db = new Database(path.join(dataDir, 'shop.sqlite'));
const mode = db.pragma('journal_mode = DELETE', { simple: true });
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', session_hash TEXT UNIQUE, session_expires INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, brand TEXT NOT NULL, summary TEXT NOT NULL, description TEXT NOT NULL, price INTEGER NOT NULL CHECK(price >= 0), category TEXT NOT NULL, image TEXT NOT NULL, featured INTEGER DEFAULT 0, sort_order INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS cart (id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, guest_id TEXT, product_id INTEGER NOT NULL REFERENCES products(id), quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 100), created_at TEXT DEFAULT CURRENT_TIMESTAMP, CHECK((user_id IS NULL) != (guest_id IS NULL)), UNIQUE(user_id, product_id), UNIQUE(guest_id, product_id));
CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id), name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, delivery TEXT NOT NULL, address TEXT NOT NULL, payment TEXT NOT NULL, total INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS order_items (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE, product_id INTEGER NOT NULL REFERENCES products(id), quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 100), price INTEGER NOT NULL CHECK(price >= 0), UNIQUE(order_id, product_id));
`);
const catalogItems = [
    {
        "slug": "kilian-black",
        "title": "Парфюм Kilian",
        "summary": "Тайна полуночи",
        "description": "Глубокий древесный аромат с благородным тёплым шлейфом создаёт ощущение таинственности. Сдержанная композиция подчёркивает индивидуальность и уверенность. Особенно выразительно звучит в вечернем образе.",
        "price": 32900,
        "category": "Духи",
        "image": "/assets/catalog/perfume/06_sacred_wood.opt-35d8c74677.webp",
        "featured": 1,
        "sort_order": 1
    },
    {
        "slug": "good-girl-gone-bad",
        "title": "Парфюм Good Girl Gone Bad",
        "summary": "Искусство соблазна",
        "description": "Изысканная цветочная композиция раскрывается туберозой и жасмином. Нежные оттенки постепенно приобретают чувственное, объёмное звучание. Аромат подчёркивает элегантность и оставляет запоминающееся впечатление.",
        "price": 29500,
        "category": "Духи",
        "image": "/assets/catalog/perfume/04_good_girl_gone_bad.opt-55ef5535e8.webp",
        "featured": 1,
        "sort_order": 2
    },
    {
        "slug": "kilian-love-dont-be-shy",
        "title": "Kilian Love, Don't Be Shy",
        "summary": "Сладкое искушение",
        "description": "Сладкий аромат с нежным нероли и мягкими гурманскими оттенками напоминает о беззаботных моментах. Воздушная цветочная композиция соединяется с обволакивающей сладостью. Подходит для образа, в котором хочется подчеркнуть романтичность.",
        "price": 27900,
        "category": "Духи",
        "image": "/assets/catalog/perfume/05_love_dont_be_shy.opt-8d929eaf96.webp",
        "featured": 1,
        "sort_order": 3
    },
    {
        "slug": "kilian-smoking-hot",
        "title": "Kilian Smoking Hot",
        "summary": "Дымная страсть",
        "description": "Выразительный аромат соединяет табачные и пряные аккорды с мягкой сладостью. Тёплая композиция создаёт атмосферу камерного вечера. Насыщенное звучание подчёркивает характер и индивидуальность.",
        "price": 29500,
        "category": "Духи",
        "image": "/assets/catalog/perfume/01_smoking_hot.opt-1d67fddd9e.webp",
        "featured": 0,
        "sort_order": 4
    },
    {
        "slug": "jm-cypress-grapevine",
        "title": "Jo Malone Cypress & Grapevine",
        "summary": "Древесная элегантность",
        "description": "Строгая древесная композиция сочетает выразительный кипарис и виноградную лозу. Её зелёный характер напоминает о прогулке среди деревьев. Сдержанное звучание органично дополняет повседневный и вечерний образ.",
        "price": 24900,
        "category": "Духи",
        "image": "/assets/catalog/perfume/07_cypress_grapevine.opt-c67c424b2f.webp",
        "featured": 0,
        "sort_order": 5
    },
    {
        "slug": "jm-wood-sage",
        "title": "Jo Malone Wood Sage & Sea Salt",
        "summary": "Свежесть побережья",
        "description": "Свежий аромат морской соли и шалфея переносит к ветреному побережью. Минеральные и травянистые оттенки создают ощущение свободы и лёгкости. Ненавязчивая композиция подходит для повседневного использования.",
        "price": 18900,
        "category": "Духи",
        "image": "/assets/catalog/perfume/08_wood_sage_sea_salt.opt-0e9f60d822.webp",
        "featured": 0,
        "sort_order": 6
    },
    {
        "slug": "jm-velvet-rose-oud",
        "title": "Jo Malone Velvet Rose & Oud",
        "summary": "Бархатная роза",
        "description": "Насыщенная роза встречается с глубокими древесными оттенками уда. Контраст цветочной мягкости и выразительного древесного характера создаёт чувственную композицию. Аромат добавляет образу загадочности и благородства.",
        "price": 26500,
        "category": "Духи",
        "image": "/assets/catalog/perfume/09_velvet_rose_oud.opt-993da07f63.webp",
        "featured": 0,
        "sort_order": 7
    },
    {
        "slug": "jm-ginger-biscuit",
        "title": "Jo Malone Ginger Biscuit",
        "summary": "Пряное наслаждение",
        "description": "Пряная композиция с имбирём, корицей и мягкими гурманскими оттенками напоминает о домашней выпечке. Тёплое звучание создаёт ощущение уюта и праздничного настроения. Аромат станет выразительным дополнением прохладных дней.",
        "price": 21900,
        "category": "Духи",
        "image": "/assets/catalog/perfume/02_ginger_biscuit.opt-13f764e040.webp",
        "featured": 0,
        "sort_order": 8
    },
    {
        "slug": "angels-share-on-the-rocks",
        "title": "Kilian Angels' Share On The Rocks",
        "summary": "Ледяная роскошь",
        "description": "Прохладная интерпретация тёплого пряного аромата построена на контрасте свежести и глубины. Композиция напоминает о бокале изысканного напитка со льдом. Необычное звучание подчёркивает индивидуальность вечернего образа.",
        "price": 32900,
        "category": "Духи",
        "image": "/assets/catalog/perfume/10_angels_share_on_the_rocks.opt-3c6abd5eb4.webp",
        "featured": 0,
        "sort_order": 9
    },
    {
        "slug": "angels-share",
        "title": "Kilian Angels' Share",
        "summary": "Искусство соблазна",
        "description": "Гурманская композиция соединяет коньячные, пряные и ванильные оттенки. Тёплый обволакивающий характер напоминает об уютном вечере. Выразительный шлейф добавляет образу глубины и чувственности.",
        "price": 35000,
        "category": "Духи",
        "image": "/assets/catalog/perfume/11_angels_share.opt-572b2e0f09.webp",
        "featured": 0,
        "sort_order": 10
    },
    {
        "slug": "angels-share-paradis",
        "title": "Kilian Angels' Share Paradis",
        "summary": "Райское наслаждение",
        "description": "Богатая гурманская композиция отличается насыщенным характером и тёплым шлейфом. Её мягкое звучание создаёт ощущение роскоши и комфорта. Аромат подходит для особенных моментов и выразительных вечерних образов.",
        "price": 35900,
        "category": "Духи",
        "image": "/assets/catalog/perfume/12_angels_share_paradis.opt-900a3cccb9.webp",
        "featured": 0,
        "sort_order": 11
    },
    {
        "slug": "kilian-old-fashioned",
        "title": "Kilian Old Fashioned",
        "summary": "Благородная классика",
        "description": "Благородный аромат с тёплыми древесными аккордами напоминает об атмосфере камерного бара. Сдержанная композиция раскрывает глубину и характер. Подходит тем, кто ценит элегантное и выразительное звучание.",
        "price": 31900,
        "category": "Духи",
        "image": "/assets/catalog/perfume/03_old_fashioned.opt-2ef88773e8.webp",
        "featured": 0,
        "sort_order": 12
    },
    {
        "slug": "vanilla-scotch",
        "title": "Jo Malone Vanilla & Scotch",
        "summary": "Ванильное очарование",
        "description": "Ванильное очарование этой композиции создаёт ощущение тепла и мягкости. Название напоминает о спокойном вечере с бокалом любимого напитка. Аромат добавляет повседневному образу уютный акцент.",
        "price": 18900,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/12_vanilla_scotch.opt-47e93edcad.webp",
        "featured": 0,
        "sort_order": 1
    },
    {
        "slug": "mini-cologne-intense-set",
        "title": "Набор миниатюр Jo Malone Cologne Intense Collection",
        "summary": "Коллекция насыщенных ароматов",
        "description": "Набор миниатюр объединяет насыщенные ароматы коллекции Cologne Intense. Компактный формат позволяет знакомиться с разными композициями и выбирать звучание под настроение. Подборка станет красивым подарком любителю парфюмерии.",
        "price": 29500,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/01_cologne_intense_collection.opt-88a52a8bd6.webp",
        "featured": 0,
        "sort_order": 2
    },
    {
        "slug": "mini-golden-ball",
        "title": "Парфюм в прозрачном флаконе с золотым шаром",
        "summary": "Золотое искушение",
        "description": "Парфюм в прозрачном флаконе с золотистым шаром привлекает внимание изысканным оформлением. Его эстетика подчёркивает ощущение праздничности и утончённости. Компактный флакон удобно хранить в личной коллекции ароматов.",
        "price": 27900,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/02_myrrh_tonka.opt-4be9204f31.webp",
        "featured": 0,
        "sort_order": 3
    },
    {
        "slug": "mini-cologne-set",
        "title": "Набор миниатюр Jo Malone Cologne Collection",
        "summary": "Праздничная подборка",
        "description": "Праздничная коллекция миниатюр знакомит с разнообразием ароматов Jo Malone. Каждый флакон позволяет подобрать композицию под настроение или повод. Набор подходит для знакомства с брендом и в качестве подарка.",
        "price": 19900,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/09_cologne_collection.opt-f4d6a7dc37.webp",
        "featured": 0,
        "sort_order": 4
    },
    {
        "slug": "mini-vanilla-anise-bow",
        "title": "Jo Malone Vanilla & Anise",
        "summary": "Ванильное очарование",
        "description": "Миниатюра Vanilla & Anise сочетает мягкое ванильное настроение с пряным характером аниса. Компактный флакон с декоративным бантом подчёркивает подарочную эстетику. Аромат удобно брать с собой на каждый день.",
        "price": 18900,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/03_orange_bitters_bow.opt-8837169778.webp",
        "featured": 0,
        "sort_order": 5
    },
    {
        "slug": "mini-wood-sage-slim",
        "title": "Jo Malone Wood Sage & Sea Salt",
        "summary": "Свежесть побережья",
        "description": "Свежая миниатюра Wood Sage & Sea Salt напоминает о морском воздухе и прогулках вдоль берега. Травянистые и солоноватые оттенки создают лёгкое звучание. Узкий флакон удобно носить с собой.",
        "price": 9800,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/04_sea_salt_bergamot.opt-6781f82b5d.webp",
        "featured": 0,
        "sort_order": 6
    },
    {
        "slug": "mini-orange-bitters-duo",
        "title": "Набор миниатюр Jo Malone Orange Bitters Duo",
        "summary": "Цитрусовое настроение",
        "description": "Набор Orange Bitters Duo посвящён яркому цитрусовому настроению. Компактные миниатюры позволяют наслаждаться знакомой композицией дома и в дороге. Элегантное оформление делает набор приятным подарком.",
        "price": 12900,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/05_sea_salt_duo.opt-c9fee6b026.webp",
        "featured": 0,
        "sort_order": 7
    },
    {
        "slug": "mini-myrrh-tonka",
        "title": "Jo Malone Myrrh & Tonka",
        "summary": "Восточная глубина",
        "description": "Myrrh & Tonka раскрывает тёплый восточный характер через образ смолистой мирры и мягкой сладости бобов тонка. Обволакивающая композиция создаёт ощущение уюта. Миниатюрный формат удобен для путешествий.",
        "price": 12500,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/10_whisky_cedarwood.opt-f6fdf3b82e.webp",
        "featured": 0,
        "sort_order": 8
    },
    {
        "slug": "mini-orange-bitters",
        "title": "Jo Malone Orange Bitters",
        "summary": "Солнечный цитрус",
        "description": "Orange Bitters передаёт солнечное настроение цитрусовой композиции. Её выразительный характер добавляет образу свежести и праздничности. Компактная миниатюра позволяет брать любимый аромат с собой.",
        "price": 11900,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/06_orange_bitters.opt-9894ac9034.webp",
        "featured": 0,
        "sort_order": 9
    },
    {
        "slug": "mini-scarlet-poppy",
        "title": "Jo Malone Scarlet Poppy",
        "summary": "Бархатный аккорд",
        "description": "Scarlet Poppy ассоциируется с бархатной мягкостью и выразительной цветочной эстетикой. Композиция подчёркивает чувственность и индивидуальность. Миниатюра станет элегантным дополнением личной коллекции.",
        "price": 12900,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/07_scarlet_poppy.opt-615983204a.webp",
        "featured": 0,
        "sort_order": 10
    },
    {
        "slug": "mini-vanilla-anise",
        "title": "Jo Malone Vanilla & Anise",
        "summary": "Тёплая ваниль",
        "description": "Vanilla & Anise объединяет уютное ванильное настроение и пряный характер аниса. Мягкое звучание напоминает о спокойных вечерах. Небольшой флакон удобен для повседневного использования.",
        "price": 11900,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/08_velvety_butternut.opt-2c122f303e.webp",
        "featured": 0,
        "sort_order": 11
    },
    {
        "slug": "mini-wood-sage",
        "title": "Jo Malone Wood Sage & Sea Salt",
        "summary": "Морская гармония",
        "description": "Wood Sage & Sea Salt передаёт свежесть морского побережья через солоноватые и травянистые оттенки. Лёгкая композиция создаёт ощущение пространства и свободы. Миниатюру удобно брать в поездки.",
        "price": 9800,
        "category": "Миниатюры духов",
        "image": "/assets/catalog/mini/11_wood_sage_sea_salt.opt-38c1958485.webp",
        "featured": 0,
        "sort_order": 12
    },
    {
        "slug": "candle-black-kilian",
        "title": "Чёрная ароматическая свеча Kilian",
        "summary": "Магия ночи",
        "description": "Чёрная ароматическая свеча Kilian создаёт атмосферу камерного вечера. Выразительное оформление добавляет интерьеру графичности и глубины. Свеча станет стильным акцентом в зоне отдыха.",
        "price": 12500,
        "category": "Свечи",
        "image": "/assets/catalog/candles/04_tabac_kentucky.opt-cc96743c87.webp",
        "featured": 1,
        "sort_order": 1
    },
    {
        "slug": "candle-myrrh-tonka",
        "title": "Свеча Jo Malone Myrrh & Tonka",
        "summary": "Тёплая загадочность",
        "description": "Свеча Myrrh & Tonka наполняет пространство тёплым настроением мирры и бобов тонка. Мягкая композиция располагает к спокойному отдыху. Элегантное оформление дополняет уютный интерьер.",
        "price": 11900,
        "category": "Свечи",
        "image": "/assets/catalog/candles/09_myrrh_tonka.opt-f3077ca34e.webp",
        "featured": 0,
        "sort_order": 2
    },
    {
        "slug": "candle-wood-sage",
        "title": "Свеча Jo Malone Wood Sage & Sea Salt",
        "summary": "Морская свежесть",
        "description": "Свеча Wood Sage & Sea Salt напоминает о свежем морском воздухе и травянистых просторах побережья. Лёгкое звучание создаёт ощущение свободы и спокойствия. Свеча органично вписывается в домашнюю обстановку.",
        "price": 9800,
        "category": "Свечи",
        "image": "/assets/catalog/candles/10_wood_sage_sea_salt.opt-9548b0eb4e.webp",
        "featured": 0,
        "sort_order": 3
    },
    {
        "slug": "candle-lavender-moonflower",
        "title": "Свеча Jo Malone Lavender & Moonflower",
        "summary": "Лавандовое спокойствие",
        "description": "Свеча Lavender & Moonflower сочетает лавандовое настроение с нежной цветочной эстетикой. Композиция создаёт атмосферу тихого вечера и гармонии. Она станет красивым дополнением пространства для отдыха.",
        "price": 12500,
        "category": "Свечи",
        "image": "/assets/catalog/candles/11_lavender_moonflower_blue.opt-0a5ea4d1a2.webp",
        "featured": 0,
        "sort_order": 4
    },
    {
        "slug": "candle-mini-set",
        "title": "Набор свечей Jo Malone Mini Candle Collection",
        "summary": "Коллекция уютных ароматов",
        "description": "Коллекция миниатюрных свечей предлагает несколько ароматических настроений для дома. Небольшие форматы позволяют выбирать композицию в зависимости от обстановки. Набор подойдёт для знакомства с ароматами и подарка.",
        "price": 15900,
        "category": "Свечи",
        "image": "/assets/catalog/candles/06_three_candles.opt-d20ca0096f.webp",
        "featured": 0,
        "sort_order": 5
    },
    {
        "slug": "jm-basil-neroli",
        "title": "Свеча Jo Malone Basil & Neroli",
        "summary": "Атмосфера гармонии",
        "description": "Изысканная ароматическая свеча, сочетающая свежесть базилика с нежными цветочными оттенками нероли. Лёгкая цитрусовая композиция наполняет пространство атмосферой уюта, гармонии и спокойствия. Элегантный стеклянный флакон делает свечу стильным дополнением любого интерьера.",
        "price": 9800,
        "category": "Свечи",
        "image": "/assets/catalog/candles/01_basil_neroli.opt-8970831efc.webp",
        "featured": 1,
        "sort_order": 6
    },
    {
        "slug": "candle-peony-blush-suede",
        "title": "Свеча Jo Malone Peony & Blush Suede",
        "summary": "Цветочная нежность",
        "description": "Свеча Peony & Blush Suede создаёт нежное цветочное настроение с бархатистым характером. Композиция напоминает о свежем букете и уютном пространстве. Элегантное оформление подчёркивает мягкую эстетику интерьера.",
        "price": 9800,
        "category": "Свечи",
        "image": "/assets/catalog/candles/02_peony_blush_suede.opt-f55cee011e.webp",
        "featured": 0,
        "sort_order": 7
    },
    {
        "slug": "candle-pomegranate-noir",
        "title": "Свеча Jo Malone Pomegranate Noir",
        "summary": "Таинственная роскошь",
        "description": "Свеча Pomegranate Noir передаёт загадочное настроение насыщенной фруктовой композиции. Её выразительный характер добавляет пространству глубины. Свеча подходит для создания камерной вечерней атмосферы.",
        "price": 10500,
        "category": "Свечи",
        "image": "/assets/catalog/candles/05_pomegranate_noir.opt-d9dff44330.webp",
        "featured": 0,
        "sort_order": 8
    },
    {
        "slug": "candle-ceramic-ribbed",
        "title": "Свеча Jo Malone Ceramic Edition",
        "summary": "Утончённый уют",
        "description": "Ароматическая свеча Ceramic Edition сочетает домашний уют с выразительной керамической эстетикой. Сдержанное оформление подчёркивает внимание к деталям. Свеча станет декоративным акцентом в современном интерьере.",
        "price": 12900,
        "category": "Свечи",
        "image": "/assets/catalog/candles/07_white_jar_ribbed_top.opt-b6568854f2.webp",
        "featured": 0,
        "sort_order": 9
    },
    {
        "slug": "candle-ivory-edition",
        "title": "Свеча Jo Malone Ivory Edition",
        "summary": "Искусство минимализма",
        "description": "Свеча Ivory Edition привлекает лаконичным светлым оформлением. Её эстетика помогает создать спокойную и гармоничную обстановку. Такой предмет органично дополняет минималистичный интерьер.",
        "price": 11500,
        "category": "Свечи",
        "image": "/assets/catalog/candles/08_white_jar_ribbed_body.opt-82f8fbfdfb.webp",
        "featured": 0,
        "sort_order": 10
    },
    {
        "slug": "candle-ribbed-ceramic",
        "title": "Свеча Jo Malone Ribbed Ceramic",
        "summary": "Тихая гармония",
        "description": "Свеча Ribbed Ceramic отличается фактурным оформлением и сдержанной эстетикой. Она добавляет пространству ощущение тепла и внимания к деталям. Подходит для оформления уютного уголка дома.",
        "price": 12500,
        "category": "Свечи",
        "image": "/assets/catalog/candles/12_white_jar_last.opt-92343afce9.webp",
        "featured": 0,
        "sort_order": 11
    },
    {
        "slug": "candle-diffuser",
        "title": "Диффузор Jo Malone Pomegranate Noir",
        "summary": "Атмосфера уюта",
        "description": "Диффузор Pomegranate Noir создаёт выразительное фруктовое настроение в домашнем пространстве. Формат с ароматическими палочками позволяет ароматизировать помещение без зажигания свечи. Элегантное оформление дополняет интерьер.",
        "price": 10900,
        "category": "Свечи",
        "image": "/assets/catalog/candles/03_diffuser.opt-d7ac1ac898.webp",
        "featured": 0,
        "sort_order": 12
    },
    {
        "slug": "gel-love-kilian",
        "title": "Гель для душа Love by Kilian",
        "summary": "Ритуал любви",
        "description": "Гель для душа Love by Kilian превращает повседневный уход в маленький ароматический ритуал. Романтичная эстетика композиции подчёркивает чувственность. Выразительный красный флакон добавляет яркий акцент ванной комнате.",
        "price": 8900,
        "category": "Гели",
        "image": "/assets/catalog/gels/03_love_by_kilian_red_lotion.opt-d7dbc5316d.webp",
        "featured": 1,
        "sort_order": 1
    },
    {
        "slug": "gel-angels-amber",
        "title": "Kilian Angels' Share Body Lotion",
        "summary": "Искусство элегантности",
        "description": "Лосьон Angels' Share Body Lotion продолжает атмосферу тёплой гурманской коллекции Kilian. Ароматический уход дополняет ежедневные ритуалы. Янтарное оформление подчёркивает благородный характер линейки.",
        "price": 9500,
        "category": "Гели",
        "image": "/assets/catalog/gels/04_angels_share_amber_lotion.opt-577e4d63e3.webp",
        "featured": 0,
        "sort_order": 2
    },
    {
        "slug": "gel-angels-pink",
        "title": "Лосьон Angels' Share",
        "summary": "Прикосновение роскоши",
        "description": "Лосьон Angels' Share в розовом оформлении привносит в уход мягкое и чувственное настроение. Его эстетика сочетает элегантность и ощущение роскоши. Флакон станет красивым дополнением ванной комнаты.",
        "price": 9500,
        "category": "Гели",
        "image": "/assets/catalog/gels/05_love_kilian_pink_lotion.opt-77fa59a905.webp",
        "featured": 0,
        "sort_order": 3
    },
    {
        "slug": "gel-angels-white",
        "title": "Kilian Angels' Share Body Lotion",
        "summary": "Атмосфера гармонии",
        "description": "Лосьон Angels' Share Body Lotion в светлом оформлении создан для эстетичного ежедневного ухода. Сдержанный дизайн подчёркивает чистоту и гармонию образа. Средство дополняет ароматический ритуал коллекции.",
        "price": 9800,
        "category": "Гели",
        "image": "/assets/catalog/gels/01_good_girl_gone_bad_lotion.opt-9b184c1562.webp",
        "featured": 0,
        "sort_order": 4
    },
    {
        "slug": "gel-angels-vanilla",
        "title": "Kilian Angels' Share Body Lotion",
        "summary": "Ванильная нежность",
        "description": "Лосьон Angels' Share Body Lotion передаёт уютное ванильное настроение коллекции. Мягкая эстетика делает ежедневный уход более приятным. Элегантное оформление органично дополняет личную коллекцию средств.",
        "price": 8900,
        "category": "Гели",
        "image": "/assets/catalog/gels/06_good_girl_gone_bad_clear_lotion.opt-f38aeacc6d.webp",
        "featured": 0,
        "sort_order": 5
    },
    {
        "slug": "gel-angels-aqua",
        "title": "Kilian Angels' Share Body Lotion",
        "summary": "Освежающая прохлада",
        "description": "Лосьон Angels' Share Body Lotion в прохладной цветовой гамме привлекает свежим оформлением. Он добавляет разнообразие ежедневному ароматическому ритуалу. Лаконичный флакон станет стильным акцентом ванной комнаты.",
        "price": 8500,
        "category": "Гели",
        "image": "/assets/catalog/gels/07_secret_dew_aqua_lotion.opt-70c98961a3.webp",
        "featured": 0,
        "sort_order": 6
    },
    {
        "slug": "gel-taif-green",
        "title": "Jo Malone Taif Rose – Emerald Edition",
        "summary": "Изумрудная свежесть",
        "description": "Taif Rose Emerald Edition соединяет розовую тематику с выразительной изумрудной эстетикой. Ароматический уход помогает придать ежедневному ритуалу особенное настроение. Глубокий оттенок флакона подчёркивает характер коллекции.",
        "price": 6900,
        "category": "Гели",
        "image": "/assets/catalog/gels/08_jo_malone_taif_rose_green.opt-8b6c24f9b0.webp",
        "featured": 0,
        "sort_order": 7
    },
    {
        "slug": "gel-sapphire-oud",
        "title": "Jo Malone Sapphire Oud",
        "summary": "Сапфировая глубина",
        "description": "Sapphire Oud передаёт загадочное древесное настроение через благородную эстетику уда. Средство дополняет ежедневный ароматический уход. Сапфировое оформление добавляет коллекции выразительности.",
        "price": 8500,
        "category": "Гели",
        "image": "/assets/catalog/gels/02_jo_malone_sapphire_oud.opt-5336178ee1.webp",
        "featured": 0,
        "sort_order": 8
    },
    {
        "slug": "gel-cypress-grapevine",
        "title": "Jo Malone Cypress & Grapevine",
        "summary": "Древесная элегантность",
        "description": "Cypress & Grapevine привносит древесную и зелёную эстетику в ежедневный уход. Композиция напоминает о спокойной прогулке на природе. Средство станет гармоничным дополнением одноимённого ароматического ритуала.",
        "price": 7900,
        "category": "Гели",
        "image": "/assets/catalog/gels/09_jo_malone_cypress_grapevine.opt-21b0510558.webp",
        "featured": 0,
        "sort_order": 9
    },
    {
        "slug": "gel-wood-sage",
        "title": "Jo Malone Wood Sage & Sea Salt",
        "summary": "Морской бриз",
        "description": "Wood Sage & Sea Salt напоминает о свежести побережья и свободе морского воздуха. Средство переносит это лёгкое настроение в ежедневный уход. Сдержанная эстетика подходит для лаконичной коллекции средств.",
        "price": 7500,
        "category": "Гели",
        "image": "/assets/catalog/gels/10_jo_malone_wood_sage_sea_salt.opt-f772e660c8.webp",
        "featured": 0,
        "sort_order": 10
    },
    {
        "slug": "gel-taif-red",
        "title": "Jo Malone Taif Rose – Ruby Edition",
        "summary": "Алая роза",
        "description": "Taif Rose Ruby Edition подчёркивает выразительный цветочный характер розовой коллекции. Ароматический уход создаёт ощущение особенного ежедневного ритуала. Рубиновое оформление добавляет яркий акцент.",
        "price": 7900,
        "category": "Гели",
        "image": "/assets/catalog/gels/11_jo_malone_taif_rose_red.opt-27733ad264.webp",
        "featured": 0,
        "sort_order": 11
    },
    {
        "slug": "gel-basil-gold",
        "title": "Jo Malone Taif Rose – Golden Edition",
        "summary": "Золотое сияние",
        "description": "Taif Rose Golden Edition сочетает цветочную эстетику розы с праздничным золотистым оформлением. Средство дополняет ежедневный уход и создаёт настроение утончённости. Элегантный флакон станет выразительной деталью интерьера.",
        "price": 9900,
        "category": "Гели",
        "image": "/assets/catalog/gels/12_jo_malone_basil_neroli_gold.opt-73af341774.webp",
        "featured": 0,
        "sort_order": 12
    }
];
const seed = db.prepare(`INSERT OR IGNORE INTO products (slug,title,brand,summary,description,price,category,image,featured,sort_order) VALUES (@slug,@title,@brand,@summary,@description,@price,@category,@image,@featured,@sort_order)`);
db.transaction(() => catalogItems.forEach(item => seed.run({ ...item, brand: /Jo Malone/i.test(item.title) || item.category === 'Миниатюры духов' ? 'Jo Malone' : 'Kilian' })))();
const previousDescriptions = {
    "kilian-black": "Глубокий древесный аромат с тёплым благородным шлейфом.",
    "good-girl-gone-bad": "Цветочная композиция с туберозой и жасмином.",
    "kilian-love-dont-be-shy": "Сладкий аромат с нероли и гурманскими нотами.",
    "kilian-smoking-hot": "Табачные и пряные аккорды с мягкой сладостью.",
    "jm-cypress-grapevine": "Кипарис и виноградная лоза в строгой древесной композиции.",
    "jm-wood-sage": "Морская соль и ароматный шалфей.",
    "jm-velvet-rose-oud": "Насыщенная роза и глубокие древесные ноты уда.",
    "jm-ginger-biscuit": "Имбирь, корица и мягкие гурманские оттенки.",
    "angels-share-on-the-rocks": "Прохладная интерпретация тёплого пряного аромата.",
    "angels-share": "Коньячные, пряные и ванильные оттенки.",
    "angels-share-paradis": "Богатый гурманский аромат с тёплым шлейфом.",
    "kilian-old-fashioned": "Благородная композиция с тёплыми древесными аккордами.",
    "vanilla-scotch": "Ванильное очарование",
    "mini-cologne-intense-set": "Коллекция насыщенных ароматов",
    "mini-golden-ball": "Золотое искушение",
    "mini-cologne-set": "Праздничная подборка",
    "mini-vanilla-anise-bow": "Ванильное очарование",
    "mini-wood-sage-slim": "Свежесть побережья",
    "mini-orange-bitters-duo": "Цитрусовое настроение",
    "mini-myrrh-tonka": "Восточная глубина",
    "mini-orange-bitters": "Солнечный цитрус",
    "mini-scarlet-poppy": "Бархатный аккорд",
    "mini-vanilla-anise": "Тёплая ваниль",
    "mini-wood-sage": "Морская гармония",
    "candle-black-kilian": "Магия ночи",
    "candle-myrrh-tonka": "Тёплая загадочность",
    "candle-wood-sage": "Морская свежесть",
    "candle-lavender-moonflower": "Лавандовое спокойствие",
    "candle-mini-set": "Коллекция уютных ароматов",
    "jm-basil-neroli": "Изысканная ароматическая свеча, сочетающая свежесть базилика с нежными цветочными оттенками нероли. Лёгкая цитрусовая композиция наполняет пространство атмосферой уюта, гармонии и спокойствия. Элегантный стеклянный флакон делает свечу стильным дополнением любого интерьера.",
    "candle-peony-blush-suede": "Цветочная нежность",
    "candle-pomegranate-noir": "Таинственная роскошь",
    "candle-ceramic-ribbed": "Утончённый уют",
    "candle-ivory-edition": "Искусство минимализма",
    "candle-ribbed-ceramic": "Тихая гармония",
    "candle-diffuser": "Атмосфера уюта",
    "gel-love-kilian": "Ритуал любви",
    "gel-angels-amber": "Искусство элегантности",
    "gel-angels-pink": "Прикосновение роскоши",
    "gel-angels-white": "Атмосфера гармонии",
    "gel-angels-vanilla": "Ванильная нежность",
    "gel-angels-aqua": "Освежающая прохлада",
    "gel-taif-green": "Изумрудная свежесть",
    "gel-sapphire-oud": "Сапфировая глубина",
    "gel-cypress-grapevine": "Древесная элегантность",
    "gel-wood-sage": "Морской бриз",
    "gel-taif-red": "Алая роза",
    "gel-basil-gold": "Золотое сияние"
};
const updateDescription = db.prepare('UPDATE products SET description = ? WHERE slug = ? AND description = ?');
db.transaction(() => {
    for (const item of catalogItems) {
        updateDescription.run(item.description, item.slug, previousDescriptions[item.slug]);
    }
    const basil = catalogItems.find(item => item.slug === 'jm-basil-neroli');
    updateDescription.run(basil.description, basil.slug, 'Атмосфера гармонии');
})();
const optimizedAssets = require('./optimized-assets.json');
const migrateImage = db.prepare('UPDATE products SET image = ? WHERE image = ?');
db.transaction(() => {
    for (const [oldPath, newPath] of Object.entries(optimizedAssets)) {
        if (fs.existsSync(path.join(__dirname, 'public', newPath))) {
            migrateImage.run(newPath, oldPath);
        }
    }
})();
app.get('/catalog.html', (req, res) => res.redirect(302, '/catalog-perfume.html'));
app.use(express.json());
function escapeMarkup(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
}
function renderCatalogCard(item) {
    const href = `/product.html?slug=${encodeURIComponent(item.slug)}`;
    const title = escapeMarkup(item.title);
    const price = `${new Intl.NumberFormat('ru-RU').format(item.price)} ₽`;
    return `<article class="product-card">
        <a class="product-image" href="${href}">
            <img src="${escapeMarkup(item.image)}" alt="${title}" class="asset-image" loading="lazy" decoding="async">
        </a>
        <h3><a href="${href}">${title}</a></h3>
        <p>${escapeMarkup(item.summary)}</p>
        <strong>${price}</strong>
    </article>`;
}
const catalogPages = {
    '/catalog-perfume.html': 'Духи',
    '/catalog-mini.html': 'Миниатюры духов',
    '/catalog-candles.html': 'Свечи',
    '/catalog-gels.html': 'Гели'
};
for (const [route, category] of Object.entries(catalogPages)) {
    const template = fs.readFileSync(path.join(__dirname, 'public', route), 'utf8');
    app.get(route, (req, res) => {
        const items = db.prepare('SELECT * FROM products WHERE category = ? ORDER BY sort_order ASC, id ASC').all(category);
        const signature = escapeMarkup(JSON.stringify(items.map(item => [item.slug, item.title, item.summary, item.price, item.image])));
        const cards = items.length ? items.map(renderCatalogCard).join('') : '<p class="empty">Товары появятся здесь после добавления фотографий.</p>';
        const html = template.replace(/(<div class="product-grid" data-category="[^"]+")><\/div>/, (match, opening) => `${opening} data-rendered="${signature}">${cards}</div>`);
        res.set('Cache-Control', 'no-cache').type('html').send(html);
    });
}
app.use(express.static(path.join(__dirname, 'public'), {
    setHeaders(res, filename) {
        if (/\.opt-[a-f0-9]{10}\.webp$/.test(filename)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (/\.(css|js)$/.test(filename)) {
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        }
    }
}));
app.get('/api/items', (req, res) => {
    const { category, search } = req.query;
    let sql = 'SELECT * FROM products WHERE 1=1';
    const params = [];
    if (category && category !== 'Все') {
        sql += ' AND category = ?';
        params.push(category);
    }
    if (search) {
        sql += ' AND (title LIKE ? OR summary LIKE ? OR brand LIKE ?)';
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ` ORDER BY
    CASE category
      WHEN 'Духи' THEN 1
      WHEN 'Миниатюры духов' THEN 2
      WHEN 'Свечи' THEN 3
      WHEN 'Гели' THEN 4
      ELSE 5
    END,
    sort_order ASC,
    id ASC`;
    res.json(db.prepare(sql).all(...params));
});
app.get('/api/items/:slug', (req, res) => {
    const item = db.prepare('SELECT * FROM products WHERE slug = ?').get(req.params.slug);
    if (!item) {
        return res.status(404).json({ error: 'Товар не найден' });
    }
    res.json(item);
});
const token = () => crypto.randomBytes(32).toString('hex');
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const cookie = (req, key) => (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith(key + '='))?.slice(key.length + 1) || '';
const cookieOptions = req => ({
    httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/'
});
const publicUser = u => u ? {
    id: u.id, name: u.name, email: u.email, phone: u.phone
} : null;
const fail = (res, message, status = 400) => res.status(status).json({ error: message });
const str = v => typeof v === 'string' ? v.trim() : '';
const emailOK = v => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const passwordHash = password => {
    const salt = token();
    return salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex');
};
function passwordOK(password, hash) {
    const [salt, expected] = hash.split(':');
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), crypto.scryptSync(password, salt, 64));
}
app.use('/api', (req, res, next) => {
    const session = cookie(req, 'olf_session');
    req.user = session ? db.prepare('SELECT * FROM users WHERE session_hash=? AND session_expires>?').get(digest(session), Date.now()) : null;
    let guest = cookie(req, 'olf_guest');
    if (!/^[a-f0-9]{64}$/.test(guest)) {
        guest = token();
        res.cookie('olf_guest', guest, { ...cookieOptions(req), maxAge: 30 * 86400000 });
    }
    req.guest = digest(guest);
    res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers.origin && req.headers.origin !== `${req.protocol}://${req.get('host')}`)
        return fail(res, 'Недопустимый источник запроса', 403);
    next();
});
const scope = req => req.user ? ['user_id', req.user.id] : ['guest_id', req.guest];
function cartRows(req) {
    const [key, value] = scope(req);
    return db.prepare(`SELECT product_id,quantity FROM cart WHERE ${key}=?`).all(value);
}
const cartObject = req => req.user ? Object.fromEntries(cartRows(req).map(r => [r.product_id, r.quantity])) : {};
function signIn(req, res, user) {
    const session = token();
    db.transaction(() => {
        db.prepare('UPDATE users SET session_hash=?,session_expires=? WHERE id=?').run(digest(session), Date.now() + 7 * 86400000, user.id);
        const guests = db.prepare('SELECT product_id,quantity FROM cart WHERE guest_id=?').all(req.guest);
        const merge = db.prepare('INSERT INTO cart(user_id,product_id,quantity) VALUES(?,?,?) ON CONFLICT(user_id,product_id) DO UPDATE SET quantity=min(100,cart.quantity+excluded.quantity)');
        guests.forEach(r => merge.run(user.id, r.product_id, r.quantity));
        db.prepare('DELETE FROM cart WHERE guest_id=?').run(req.guest);
    })();
    req.user = user;
    res.cookie('olf_session', session, { ...cookieOptions(req), maxAge: 7 * 86400000 });
    res.json({ user: publicUser(user), cart: cartObject(req) });
}
app.post('/api/auth/register', (req, res) => {
    const name = str(req.body?.name), email = str(req.body?.email).toLowerCase(), password = req.body?.password;
    if (name.length < 2 || name.length > 100 || !emailOK(email) || typeof password !== 'string' || password.length < 6 || password.length > 128)
        return fail(res, 'Проверьте имя, почту и пароль');
    if (db.prepare('SELECT id FROM users WHERE email=?').get(email))
        return fail(res, 'Такая почта уже зарегистрирована', 409);
    const id = db.prepare('INSERT INTO users(name,email,password_hash) VALUES(?,?,?)').run(name, email, passwordHash(password)).lastInsertRowid;
    signIn(req, res, db.prepare('SELECT * FROM users WHERE id=?').get(id));
});
app.post('/api/auth/login', (req, res) => {
    const email = str(req.body?.email), password = req.body?.password;
    const user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
    if (!user || typeof password !== 'string' || password.length > 128 || !passwordOK(password, user.password_hash))
        return fail(res, 'Неверная электронная почта или пароль', 401);
    signIn(req, res, user);
});
app.post('/api/auth/logout', (req, res) => {
    if (req.user)
        db.prepare('UPDATE users SET session_hash=NULL,session_expires=NULL WHERE id=?').run(req.user.id);
    req.user = null;
    res.clearCookie('olf_session', cookieOptions(req));
    res.json({ user: null, cart: cartObject(req) });
});
app.get('/api/profile', (req, res) => res.json({ user: publicUser(req.user), cart: cartObject(req) }));
app.patch('/api/profile', (req, res) => {
    if (!req.user)
        return fail(res, 'Войдите в аккаунт', 401);
    const name = str(req.body?.name), email = str(req.body?.email).toLowerCase(), phone = str(req.body?.phone);
    if (name.length < 2 || name.length > 100 || !emailOK(email) || (phone && !/^[+\d\s()\-]{7,20}$/.test(phone)))
        return fail(res, 'Проверьте контактные данные');
    if (db.prepare('SELECT id FROM users WHERE email=? AND id<>?').get(email, req.user.id))
        return fail(res, 'Почта уже используется', 409);
    db.prepare('UPDATE users SET name=?,email=?,phone=? WHERE id=?').run(name, email, phone, req.user.id);
    res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)) });
});
app.get('/api/cart', (req, res) => res.json(cartObject(req)));
app.put('/api/cart', (req, res) => {
    if (!req.user) {
        return fail(res, 'Войдите или зарегистрируйтесь', 401);
    }
    const cart = req.body;
    if (!cart || typeof cart !== 'object' || Array.isArray(cart) || Object.keys(cart).length > 200)
        return fail(res, 'Некорректная корзина');
    const rows = Object.entries(cart);
    if (rows.some(([id, q]) => !/^\d+$/.test(id) || !Number.isSafeInteger(q) || q < 1 || q > 100 || !db.prepare('SELECT id FROM products WHERE id=?').get(id)))
        return fail(res, 'Некорректный товар или количество');
    const [key, value] = scope(req);
    db.transaction(() => {
        db.prepare(`DELETE FROM cart WHERE ${key}=?`).run(value);
        const insert = db.prepare(`INSERT INTO cart(${key},product_id,quantity) VALUES(?,?,?)`);
        rows.forEach(([id, q]) => insert.run(value, id, q));
    })();
    res.json(cartObject(req));
});
app.post('/api/orders', (req, res) => {
    if (!req.user) {
        return fail(res, 'Войдите или зарегистрируйтесь', 401);
    }
    const name = str(req.body?.name), email = str(req.body?.email), phone = str(req.body?.phone), delivery = str(req.body?.delivery), address = str(req.body?.address), payment = str(req.body?.payment);
    if (name.length < 2 || name.length > 100 || !emailOK(email) || !/^[+\d\s()\-]{7,20}$/.test(phone) || delivery !== 'Доставка по России' || !address || address.length > 500 || !['card', 'delivery'].includes(payment))
        return fail(res, 'Проверьте данные заказа');
    const result = db.transaction(() => {
        const rows = cartRows(req).map(r => ({ ...r, price: db.prepare('SELECT price FROM products WHERE id=?').get(r.product_id).price }));
        if (!rows.length)
            return null;
        const total = rows.reduce((sum, r) => sum + r.price * r.quantity, 0);
        const id = db.prepare('INSERT INTO orders(user_id,name,email,phone,delivery,address,payment,total) VALUES(?,?,?,?,?,?,?,?)').run(req.user?.id || null, name, email, phone, delivery, address, payment, total).lastInsertRowid;
        const insert = db.prepare('INSERT INTO order_items(order_id,product_id,quantity,price) VALUES(?,?,?,?)');
        rows.forEach(r => insert.run(id, r.product_id, r.quantity, r.price));
        const [key, value] = scope(req);
        db.prepare(`DELETE FROM cart WHERE ${key}=?`).run(value);
        return { id, total };
    })();
    if (!result)
        return fail(res, 'Корзина пуста');
    res.status(201).json(result);
});
app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'Not found' });
    }
    res.status(404).sendFile(path.join(__dirname, 'public/404.html'));
});
app.listen(PORT, () => {
    console.log(`http://localhost:${PORT}`);
});
