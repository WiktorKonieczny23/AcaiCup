/**
 * Konfigurator Burger Builder.
 *
 * Przepływ: rozmiar → bułka i mięso → ser i warzywa → sosy → dodatki
 * → podsumowanie → wysłanie zamówienia → ekran potwierdzenia z numerem do odbioru.
 * Cały stan wyboru trzyma jeden obiekt `state`; po każdej zmianie
 * wywołujemy render(), który odświeża krok, burgera, cenę i wartości odżywcze.
 *
 * Dane: najpierw próbujemy API (api/menu.php). Jeśli nie odpowiada
 * (np. backend jeszcze nie gotowy), używamy pliku mock-menu.json
 * o identycznym kształcie danych.
 *
 * Bezpieczeństwo: wszystkie teksty z danych wstawiamy przez textContent,
 * nigdy przez innerHTML (ochrona przed XSS).
 *
 * UWAGA: cena liczona tutaj to tylko PODGLĄD. Przy zapisie zamówienia
 * serwer przelicza wszystko od nowa z bazy (src/pricing.php) i ignoruje
 * ceny z przeglądarki.
 */

import { renderBurger, photoUrl } from './burger.js';
import { apiRequest, ApiError } from './api.js';
import { h, plural, money } from './dom.js';

// Zdjęcie główne (gotowy burger) – pierwszy krok konfiguratora.
const HERO = {
    url: 'https://images.pexels.com/photos/15007048/pexels-photo-15007048.jpeg',
    author: 'Thomas Mertens',
    source: 'https://www.pexels.com/photo/15007048/',
};

// Zdjęcia, z których wycięto warstwy podglądu burgera (assets/img/layers/).
// Lista z opisem, co skąd pochodzi: docs/zdjecia-warstw.md.
const LAYER_SOURCES = [
    ['bułka maślana, cheddar', 'Jonathan Borba', 19247575],
    ['dolna bułka z sezamem, pomidor, cebula, gouda, sosy', 'Jonathan Borba', 19247581],
    ['bułka pełnoziarnista', 'Jonathan Borba', 18713429],
    ['górna bułka z sezamem', 'Ron Lach', 8879362],
    ['kotlet wołowy i roślinny', 'Ivan Georgiev', 29689736],
    ['kurczak w panierce, sałata', 'ramon rangel', 34407503],
    ['sałata', 'Israel Albornoz', 12034622],
    ['szarpana wieprzowina', 'Valeria Boltneva', 18580155],
    ['ser pleśniowy', 'Towfiqu barbhuiya', 8860297],
    ['ogórek', 'RDNE Stock project', 10432461],
    ['bekon', 'Polina Tankilevitch', 4110377],
].map(([name, author, id]) => [`Podgląd – ${name}`, { author, source: `https://www.pexels.com/photo/${id}/` }]);

const API_URL = 'api/menu.php';
const MOCK_URL = 'assets/js/mock-menu.json';
const ORDERS_URL = 'api/orders.php';
const STATUS_URL = 'api/order-status.php';
const SOON_PAGE = 'platnosc-wkrotce.html';
const DRAFT_KEY = 'burger-draft';        // szkic burgera w sessionStorage na czas strony „wkrótce”
const STATUS_REFRESH_MS = 15000;         // co ile odświeżać status na ekranie potwierdzenia

const STEPS = [
    { id: 'size',     label: 'Rozmiar',       title: 'Wybierz rozmiar' },
    { id: 'base',     label: 'Bułka i mięso', title: 'Bułka i mięso' },
    { id: 'toppings', label: 'Ser i warzywa', title: 'Ser i warzywa' },
    { id: 'sauces',   label: 'Sosy',          title: 'Wybierz sosy' },
    { id: 'extras',   label: 'Dodatki',       title: 'Dodatki płatne' },
    { id: 'summary',  label: 'Podsumowanie',  title: 'Podsumowanie' },
];

const state = {
    menu: null,          // dane z API lub mocka
    sizeCode: null,      // 'S' | 'D' | 'T'
    bun: null,           // id bułki
    patties: [],         // id kotletów, indeks 0 = kotlet na dole (mogą się powtarzać)
    cheese: null,        // id sera albo null (bez sera)
    veggies: [],         // id warzyw (kolejność wyboru)
    sauces: [],          // id sosów (kolejność wyboru)
    extras: [],          // kody dodatków płatnych, np. ['bacon']
    payment: 'cash',     // 'cash' | 'online'
    step: 0,             // indeks w STEPS
    maxStep: 0,          // najdalszy odblokowany krok
    sending: false,      // trwa wysyłanie zamówienia (blokuje podwójne kliknięcie)
    order: null,         // odpowiedź API po złożeniu zamówienia → ekran potwierdzenia
};

let statusTimer = null;  // odświeżanie statusu na ekranie potwierdzenia

const products = new Map();     // id → produkt (szybkie wyszukiwanie)
const categories = new Map();   // kod kategorii → kategoria z zasadami (min, max) i produktami
const extrasByCode = new Map(); // kod dodatku → dodatek

const $ = (id) => document.getElementById(id);
const grams = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 });

/* ------------------------------------------------------------------ */
/* Dane i obliczenia                                                   */
/* ------------------------------------------------------------------ */

async function loadMenu() {
    try {
        return { data: await apiRequest(API_URL), source: 'api' };
    } catch {
        const response = await fetch(MOCK_URL, { cache: 'no-cache' }); // zawsze sprawdź, czy plik się nie zmienił
        const json = await response.json();
        return { data: json.data, source: 'mock' };
    }
}

/** Zapisuje menu w stanie i w mapach (id → produkt, kod → kategoria, kod → dodatek). */
function useMenu(data) {
    state.menu = data;
    products.clear();
    categories.clear();
    extrasByCode.clear();
    data.categories.forEach((category) => {
        categories.set(category.code, category);
        category.products.forEach((product) => products.set(product.id, product));
    });
    data.extras.forEach((extra) => extrasByCode.set(extra.code, extra));
}

function currentSize() {
    return state.menu.sizes.find((size) => size.code === state.sizeCode) ?? null;
}

/** Ile składników z kategorii trzeba / można wybrać: { min, max }. */
function limits(code) {
    const category = categories.get(code);
    if (category.count_from_size) {
        const n = currentSize()?.patties ?? 0;
        return { min: n, max: n };
    }
    return { min: category.min, max: category.max };
}

/** Wszystkie wybrane pozycje (składniki i dodatki) do sumowania. */
function selectedItems() {
    const ids = [state.bun, ...state.patties, state.cheese, ...state.veggies, ...state.sauces].filter(Boolean);
    return [
        ...ids.map((id) => products.get(id)),
        ...state.extras.map((code) => extrasByCode.get(code)),
    ].filter(Boolean);
}

function totals() {
    const size = currentSize();
    const items = selectedItems();
    const sum = (key) => items.reduce((acc, item) => acc + item[key], 0);
    const extrasPrice = state.extras.reduce((acc, code) => acc + (extrasByCode.get(code)?.price ?? 0), 0);

    const allergens = [];
    items.forEach((item) => item.allergens.forEach((name) => {
        if (!allergens.includes(name)) allergens.push(name);
    }));

    return {
        price: size ? size.price + extrasPrice : null,
        kcal: sum('kcal'),
        protein: sum('protein_g'),
        carbs: sum('carbs_g'),
        fat: sum('fat_g'),
        allergens,
    };
}

/** Czy krok jest kompletny? Zwraca komunikat błędu albo null. */
function stepError(stepId) {
    const size = currentSize();
    switch (stepId) {
        case 'size':
            return size ? null : 'Wybierz rozmiar burgera.';
        case 'base': {
            if (!size) return 'Wybierz rozmiar burgera.';
            if (!state.bun) return 'Wybierz bułkę.';
            const missing = [];
            for (let i = 0; i < size.patties; i++) {
                if (!state.patties[i]) missing.push(i + 1);
            }
            if (!missing.length) return null;
            return size.patties === 1 ? 'Wybierz mięso na kotlet.' : `Wybierz mięso dla kotleta: ${missing.join(', ')}.`;
        }
        default:
            return null; // ser, warzywa, sosy i dodatki są opcjonalne
    }
}

/* ------------------------------------------------------------------ */
/* Akcje użytkownika                                                   */
/* ------------------------------------------------------------------ */

function chooseSize(code) {
    state.sizeCode = code;
    // Mniejszy rozmiar: usuń kotlety, które się nie mieszczą.
    state.patties = state.patties.slice(0, currentSize().patties);
    render();
}

function chooseBun(productId) {
    state.bun = productId;
    render();
}

function choosePatty(index, productId) {
    state.patties[index] = productId;
    render();
}

/** Ser: 0 albo 1 – drugie kliknięcie w ten sam ser go odznacza. */
function toggleCheese(productId) {
    state.cheese = state.cheese === productId ? null : productId;
    render();
}

/** Warzywa i sosy: kilka różnych, najwyżej tyle, ile pozwala kategoria. */
function toggleMany(key, code, productId) {
    const list = state[key];
    const { max } = limits(code);
    const index = list.indexOf(productId);

    if (index >= 0) {
        list.splice(index, 1);
    } else if (list.length < max) {
        list.push(productId);
    } else {
        $('step-error').textContent = `${categories.get(code).name}: możesz wybrać najwyżej ${max}. Odznacz jeden, żeby wybrać inny.`;
        return;
    }
    render();
}

function toggleExtra(code) {
    const index = state.extras.indexOf(code);
    if (index >= 0) {
        state.extras.splice(index, 1);
    } else {
        state.extras.push(code);
    }
    render();
}

/** Pierwszy krok, który nie jest kompletny (albo null, gdy wszystko wybrane). */
function firstIncompleteStep() {
    const index = STEPS.findIndex((step) => stepError(step.id) !== null);
    return index === -1 ? null : index;
}

function goTo(step) {
    state.step = step;
    state.maxStep = Math.max(state.maxStep, step);
    render();
    $('step-title').focus();
}

function next() {
    const current = STEPS[state.step];
    const error = stepError(current.id);
    if (error) {
        $('step-error').textContent = error;
        return;
    }
    if (current.id === 'summary') {
        submitOrder();
        return;
    }
    goTo(state.step + 1);
}

/* ------------------------------------------------------------------ */
/* Zamówienie                                                          */
/* ------------------------------------------------------------------ */

/** Dane wysyłane do POST /api/orders.php – same wybory, bez cen. */
function orderPayload() {
    return {
        size: state.sizeCode,
        choices: {
            bun: state.bun ? [state.bun] : [],
            patty: state.patties.slice(0, currentSize().patties),
            cheese: state.cheese ? [state.cheese] : [],
            veggie: [...state.veggies],
            sauce: [...state.sauces],
        },
        extras: [...state.extras],
        payment_method: state.payment,
    };
}

async function submitOrder() {
    if (state.sending) return;

    // Walidacja w przeglądarce: czy wszystkie kroki są kompletne.
    const incomplete = firstIncompleteStep();
    if (incomplete !== null) {
        goTo(incomplete);
        $('step-error').textContent = stepError(STEPS[incomplete].id);
        return;
    }

    state.sending = true;
    $('btn-next').disabled = true;
    $('btn-next').textContent = 'Wysyłam…';
    $('step-error').textContent = '';

    try {
        state.order = await apiRequest(ORDERS_URL, { method: 'POST', body: orderPayload() });
        state.sending = false;
        render();
        startStatusRefresh();
        $('step-title').focus();
    } catch (error) {
        state.sending = false;
        await handleOrderError(error);
    }
}

/** Reakcja na błąd z API: każda sytuacja ma czytelny komunikat. */
async function handleOrderError(error) {
    const code = error instanceof ApiError ? error.code : 'ERROR';

    if (code === 'PAYMENT_UNAVAILABLE') {
        // Płatność online jeszcze nie działa: zapamiętaj burgera i pokaż stronę „wkrótce”.
        saveDraft();
        window.location.href = SOON_PAGE;
        return;
    }

    const message = error.message || 'Nie udało się złożyć zamówienia. Spróbuj ponownie.';

    if (['PRODUCT_UNAVAILABLE', 'PRODUCT_NOT_FOUND', 'EXTRA_UNAVAILABLE', 'INVALID_EXTRA'].includes(code)) {
        // Ktoś z personelu właśnie oznaczył produkt jako niedostępny – pobierz świeże menu,
        // usuń z burgera to, czego już nie ma, i wróć do kroku, który trzeba poprawić.
        try {
            const { data } = await loadMenu();
            useMenu(data);
            dropUnavailableChoices();
        } catch { /* zostaje stare menu */ }
        const incomplete = firstIncompleteStep();
        if (incomplete !== null) {
            goTo(incomplete);
        } else {
            render();
        }
    } else {
        render();
    }
    $('step-error').textContent = message;
}

/** Usuwa z wyborów produkty i dodatki, które zniknęły z menu albo są niedostępne. */
function dropUnavailableChoices() {
    const ok = (id) => products.get(id)?.available === true;
    if (state.bun && !ok(state.bun)) state.bun = null;
    state.patties = state.patties.map((id) => (ok(id) ? id : null));
    if (state.cheese && !ok(state.cheese)) state.cheese = null;
    state.veggies = state.veggies.filter(ok);
    state.sauces = state.sauces.filter(ok);
    state.extras = state.extras.filter((code) => extrasByCode.get(code)?.available === true);
}

/** Ekran potwierdzenia co 15 s pyta serwer o status („Gotowe do odbioru”). */
function startStatusRefresh() {
    clearInterval(statusTimer);
    statusTimer = setInterval(async () => {
        if (!state.order) return clearInterval(statusTimer);
        try {
            const status = await apiRequest(`${STATUS_URL}?code=${encodeURIComponent(state.order.order_code)}`);
            state.order.status = status.status;
            state.order.status_label = status.status_label;
            state.order.payment_status = status.payment_status;
            renderOrderStatus();
            if (['collected', 'cancelled'].includes(status.status)) clearInterval(statusTimer);
        } catch { /* chwilowy brak sieci – spróbujemy za 15 s */ }
    }, STATUS_REFRESH_MS);
}

/** „Złóż kolejne zamówienie” – czysty konfigurator od pierwszego kroku. */
function resetOrder() {
    clearInterval(statusTimer);
    Object.assign(state, {
        sizeCode: null, bun: null, patties: [], cheese: null, veggies: [], sauces: [], extras: [],
        payment: 'cash', step: 0, maxStep: 0, order: null,
    });
    render();
    $('step-title').focus();
}

/* Szkic burgera na czas wizyty na stronie „płatność online wkrótce” ------- */

function saveDraft() {
    try {
        const { sizeCode, bun, patties, cheese, veggies, sauces, extras } = state;
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ sizeCode, bun, patties, cheese, veggies, sauces, extras }));
    } catch { /* tryb prywatny / brak pamięci – klient po prostu wybierze od nowa */ }
}

/** Po powrocie ze strony „wkrótce” (?powrot=platnosc) odtwarza burgera i otwiera podsumowanie. */
function restoreDraft() {
    let draft = null;
    try {
        draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null');
        sessionStorage.removeItem(DRAFT_KEY);
    } catch { /* brak szkicu */ }

    const returning = new URLSearchParams(window.location.search).get('powrot') === 'platnosc';
    if (returning) history.replaceState(null, '', window.location.pathname); // czysty adres
    if (!returning || !draft || !state.menu.sizes.some((s) => s.code === draft.sizeCode)) return;

    const list = (value) => (Array.isArray(value) ? value : []);
    Object.assign(state, {
        sizeCode: draft.sizeCode,
        bun: draft.bun ?? null,
        patties: list(draft.patties),
        cheese: draft.cheese ?? null,
        veggies: list(draft.veggies),
        sauces: list(draft.sauces),
        extras: list(draft.extras),
        payment: 'cash',
    });
    dropUnavailableChoices();

    const incomplete = firstIncompleteStep();
    state.step = incomplete ?? STEPS.length - 1;
    state.maxStep = STEPS.length - 1;
}

/* ------------------------------------------------------------------ */
/* Widoki kroków                                                       */
/* ------------------------------------------------------------------ */

/** Karta wyboru (przycisk z aria-pressed). */
function optionCard({ selected, disabled, onClick, swatch, title, meta, extra }) {
    return h('button', {
        type: 'button',
        class: `option-card${selected ? ' is-selected' : ''}`,
        'aria-pressed': selected ? 'true' : 'false',
        disabled,
        onClick,
    },
        swatch ? productSwatch(swatch) : null,
        h('span', { class: 'option-text' },
            h('span', { class: 'option-title' }, title),
            meta ? h('span', { class: 'option-meta' }, meta) : null,
            extra ? h('span', { class: 'option-extra' }, extra) : null,
        ),
    );
}

/** Miniatura zdjęcia składnika; kolor produktu jest tłem, dopóki zdjęcie się nie wczyta. */
function productSwatch(item) {
    const swatch = h('span', { class: 'swatch', 'aria-hidden': 'true' });
    swatch.style.backgroundColor = item.color ?? '#f3e9dc'; // przez CSSOM – zgodne z CSP
    const thumb = photoUrl(item.image, 112, 112);
    if (thumb) swatch.style.backgroundImage = `url("${thumb}")`;
    return swatch;
}

function allergenText(item) {
    return item.allergens.length ? `Alergeny: ${item.allergens.join(', ')}` : 'Bez alergenów z listy UE';
}

function productCard(product, selected, onClick) {
    return optionCard({
        selected,
        disabled: !product.available,
        onClick,
        swatch: product,
        title: product.name,
        meta: product.available ? `${product.portion_g} g · ${Math.round(product.kcal)} kcal` : 'chwilowo niedostępne',
        extra: product.available ? allergenText(product) : null,
    });
}

/** Grupa kart z nagłówkiem (fieldset + legend – czytelne dla czytników ekranu). */
function group(legend, cards, note = null) {
    return h('fieldset', { class: 'layer-group' },
        h('legend', {}, legend),
        note ? h('p', { class: 'option-meta mb-2' }, note) : null,
        h('div', { class: 'option-grid' }, cards),
    );
}

function viewSize() {
    const heroImg = h('img', { src: photoUrl(HERO, 1200, 520), alt: 'Burger z sałatą, pomidorem i serem na ciemnym tle', width: '1200', height: '520' });
    const hero = h('figure', { class: 'hero-photo' }, heroImg);
    heroImg.addEventListener('error', () => { hero.hidden = true; }); // bez internetu: bez pustej ramki
    return [hero, h('div', { class: 'option-grid option-grid-3' },
        state.menu.sizes.map((size) => optionCard({
            selected: size.code === state.sizeCode,
            onClick: () => chooseSize(size.code),
            title: size.name,
            meta: plural(size.patties, 'kotlet', 'kotlety', 'kotletów'),
            extra: money.format(size.price),
        })),
    )];
}

function viewBase() {
    const size = currentSize();
    const buns = categories.get('bun');
    const patties = categories.get('patty');
    const blocks = [group(buns.name, buns.products.map((product) => productCard(
        product, state.bun === product.id, () => chooseBun(product.id),
    )))];
    for (let i = 0; i < size.patties; i++) {
        const legend = size.patties === 1 ? patties.name : `${patties.name} · kotlet ${i + 1}${i === 0 ? ' (na dole)' : ''}`;
        blocks.push(group(legend, patties.products.map((product) => productCard(
            product, state.patties[i] === product.id, () => choosePatty(i, product.id),
        ))));
    }
    return blocks;
}

function viewToppings() {
    const cheese = categories.get('cheese');
    const veggies = categories.get('veggie');
    return [
        group(cheese.name, cheese.products.map((product) => productCard(
            product, state.cheese === product.id, () => toggleCheese(product.id),
        )), 'Opcjonalnie, jeden plaster. Kliknij jeszcze raz, żeby odznaczyć.'),
        group(veggies.name, veggies.products.map((product) => productCard(
            product, state.veggies.includes(product.id), () => toggleMany('veggies', 'veggie', product.id),
        )), `Opcjonalnie, najwyżej ${veggies.max} różne.`),
    ];
}

function viewSauces() {
    const sauces = categories.get('sauce');
    return group(sauces.name, sauces.products.map((product) => productCard(
        product, state.sauces.includes(product.id), () => toggleMany('sauces', 'sauce', product.id),
    )), `Opcjonalnie, najwyżej ${sauces.max} różne.`);
}

function viewExtras() {
    if (!state.menu.extras.length) return h('p', { class: 'text-secondary' }, 'Dodatki są obecnie niedostępne.');
    return h('div', { class: 'option-grid option-grid-2' },
        state.menu.extras.map((extra) => optionCard({
            selected: state.extras.includes(extra.code),
            disabled: !extra.available,
            onClick: () => toggleExtra(extra.code),
            swatch: extra,
            title: extra.name,
            meta: extra.available
                ? `+${money.format(extra.price)} · ${extra.portion_g} g · ${Math.round(extra.kcal)} kcal`
                : 'chwilowo niedostępne',
            extra: extra.available ? allergenText(extra) : null,
        })),
    );
}

function viewSummary() {
    const size = currentSize();
    const names = (ids) => ids.map((id) => products.get(id).name).join(', ') || 'brak';
    const rows = [
        ['Rozmiar', `${size.name} · ${money.format(size.price)}`],
        ['Bułka', products.get(state.bun).name],
        [size.patties === 1 ? 'Kotlet' : 'Kotlety', names(state.patties.slice(0, size.patties))],
        ['Ser', state.cheese ? products.get(state.cheese).name : 'bez sera'],
        ['Warzywa', names(state.veggies)],
        ['Sosy', names(state.sauces)],
        ['Dodatki', state.extras.map((code) => {
            const extra = extrasByCode.get(code);
            return `${extra.name} (+${money.format(extra.price)})`;
        }).join(', ') || 'brak'],
    ];

    const payment = (value, title, meta) => optionCard({
        selected: state.payment === value,
        onClick: () => { state.payment = value; render(); },
        title,
        meta,
    });

    return [
        h('dl', { class: 'summary-list' },
            rows.map(([label, value]) => h('div', {}, h('dt', {}, label), h('dd', {}, value))),
        ),
        h('h2', { class: 'h6 mt-4 mb-2' }, 'Płatność'),
        h('div', { class: 'option-grid option-grid-2' },
            payment('cash', 'Przy kasie', 'Płacisz przy odbiorze, podając numer zamówienia'),
            payment('online', 'Online', 'Przelewy24 – wkrótce dostępne'),
        ),
    ];
}

/** Nazwa miejsca w burgerze dla slotu z API, np. patty_2 → „Kotlet 2”. */
function slotLabel(slot) {
    const [code, number] = slot.split('_');
    const labels = { bun: 'Bułka', patty: 'Kotlet', cheese: 'Ser', veggie: 'Warzywo', sauce: 'Sos' };
    return code === 'bun' || code === 'cheese' ? labels[code] : `${labels[code]} ${number}`;
}

/** Ekran po złożeniu zamówienia: numer do odbioru, status, kwota, skład. */
function viewConfirmation() {
    const order = state.order;
    const sizeName = state.menu.sizes.find((s) => s.code === order.size)?.name ?? order.size;
    const rows = [['Rozmiar', sizeName]];
    order.items.forEach((item) => rows.push([slotLabel(item.slot), item.name]));
    rows.push(['Dodatki', order.extras.length ? order.extras.join(', ') : 'brak']);

    return [
        h('div', { class: 'order-code-box' },
            h('span', { class: 'order-code-label' }, 'Twój numer zamówienia'),
            h('strong', { class: 'order-code', id: 'order-code' }, order.order_code),
            h('span', { class: 'order-status', id: 'order-status', 'aria-live': 'polite' }, order.status_label),
        ),
        h('p', { class: 'mt-3 mb-1' },
            'Do zapłaty przy kasie: ', h('strong', {}, money.format(order.total_price)), '.'),
        h('p', { class: 'text-secondary' },
            'Podaj ten numer przy ladzie. Status na tej stronie odświeża się sam – gdy zobaczysz „Gotowe do odbioru”, burger czeka na Ciebie.'),
        h('dl', { class: 'summary-list' },
            rows.map(([label, value]) => h('div', {}, h('dt', {}, label), h('dd', {}, value))),
        ),
        h('button', { type: 'button', class: 'btn btn-main mt-4', onClick: resetOrder }, 'Złóż kolejne zamówienie'),
    ];
}

/** Aktualizuje tylko status na ekranie potwierdzenia (bez rysowania całości). */
function renderOrderStatus() {
    const node = $('order-status');
    if (!node || !state.order) return;
    node.textContent = state.order.status_label;
    node.dataset.status = state.order.status;
}

const VIEWS = { size: viewSize, base: viewBase, toppings: viewToppings, sauces: viewSauces, extras: viewExtras, summary: viewSummary };

function hintFor(stepId) {
    const size = currentSize();
    switch (stepId) {
        case 'size': return 'Rozmiar decyduje o liczbie kotletów. Cena zależy od rozmiaru i dodatków płatnych.';
        case 'base': return size.patties === 1
            ? 'Wybierz bułkę i mięso na kotlet.'
            : `Wybierz bułkę i mięso dla każdego z ${size.patties} kotletów – mogą być takie same albo różne.`;
        case 'toppings': return 'Ser i warzywa są w cenie rozmiaru.';
        case 'sauces': return 'Sosy są w cenie rozmiaru.';
        case 'extras': return 'Opcjonalnie: każdy dodatek dolicza się do ceny burgera.';
        default: return 'Sprawdź skład i wybierz płatność. Cenę i tak przeliczy serwer.';
    }
}

/* ------------------------------------------------------------------ */
/* Render całości                                                      */
/* ------------------------------------------------------------------ */

function renderStepper() {
    $('stepper').replaceChildren(...STEPS.map((step, index) => {
        const isCurrent = index === state.step;
        const button = h('button', {
            type: 'button',
            class: 'stepper-btn',
            disabled: index > state.maxStep,
            onClick: () => goTo(index),
        }, h('span', { class: 'stepper-num' }, String(index + 1)), h('span', { class: 'stepper-label' }, step.label));
        if (isCurrent) button.setAttribute('aria-current', 'step');
        return h('li', { class: `stepper-item${isCurrent ? ' is-current' : ''}${index < state.step ? ' is-done' : ''}` }, button);
    }));
}

function renderPreview() {
    const size = currentSize();
    const pick = (id) => (id ? products.get(id) ?? null : null);

    renderBurger($('burger'), {
        sizeCode: state.sizeCode,
        patties: size?.patties ?? 0,
        bun: pick(state.bun),
        pattyList: state.patties.map(pick),
        cheese: pick(state.cheese),
        extras: state.extras.map((code) => extrasByCode.get(code)).filter(Boolean),
        veggies: state.veggies.map(pick).filter(Boolean),
        sauces: state.sauces.map(pick).filter(Boolean),
    });

    const t = totals();
    $('price').textContent = t.price === null ? '–' : money.format(t.price);
    $('n-kcal').textContent = Math.round(t.kcal);
    $('m-price').textContent = $('price').textContent;
    $('m-kcal').textContent = `${Math.round(t.kcal)} kcal`;
    $('n-protein').textContent = `${grams.format(t.protein)} g`;
    $('n-carbs').textContent = `${grams.format(t.carbs)} g`;
    $('n-fat').textContent = `${grams.format(t.fat)} g`;
    $('allergens').replaceChildren(...(t.allergens.length
        ? t.allergens.map((name) => h('span', { class: 'badge allergen' }, name))
        : [h('span', { class: 'text-secondary small' }, 'brak')]));
}

function render() {
    $('step-error').textContent = '';

    // Po złożeniu zamówienia: ekran potwierdzenia zamiast kroków.
    const done = state.order !== null;
    $('stepper').hidden = done;
    $('step-nav').hidden = done;
    if (done) {
        $('step-title').textContent = 'Dziękujemy! Zamówienie przyjęte';
        $('step-hint').textContent = '';
        $('step-body').replaceChildren(...viewConfirmation());
        renderOrderStatus();
        renderPreview();
        return;
    }

    const step = STEPS[state.step];
    $('step-title').textContent = step.title;
    $('step-hint').textContent = hintFor(step.id);
    $('step-body').replaceChildren(...[VIEWS[step.id]()].flat());

    $('btn-back').disabled = state.step === 0 || state.sending;
    $('btn-next').disabled = state.sending;
    $('btn-next').textContent = step.id === 'summary' ? 'Złóż zamówienie' : 'Dalej';

    renderStepper();
    renderPreview();
}

/** Lista autorów zdjęć w stopce (licencja Pexels nie wymaga podpisu, ale go docenia). */
function renderCredits() {
    const items = [
        ['Zdjęcie główne', HERO],
        ...[...products.values()].map((p) => [p.name, p.image]),
        ...state.menu.extras.map((e) => [e.name, e.image]),
        ...LAYER_SOURCES,
    ].filter((row) => row[1] && row[1].author);

    $('credits-list').replaceChildren(...items.map(([name, image]) => {
        const site = image.source?.includes('unsplash.com') ? 'Unsplash' : 'Pexels';
        const link = h('a', { href: image.source, target: '_blank', rel: 'noopener' }, `${image.author} / ${site}`);
        return h('li', {}, `${name}: `, link);
    }));
    $('credits').hidden = items.length === 0;
}

/* ------------------------------------------------------------------ */
/* Start                                                               */
/* ------------------------------------------------------------------ */

async function init() {
    $('btn-back').addEventListener('click', () => goTo(state.step - 1));
    $('btn-next').addEventListener('click', next);
    $('step-title').setAttribute('tabindex', '-1');

    try {
        const { data, source } = await loadMenu();
        useMenu(data);
        $('data-source').hidden = source !== 'mock';
        restoreDraft();
        renderCredits();
        render();
    } catch (error) {
        console.error(error);
        const box = $('load-error');
        box.textContent = 'Nie udało się wczytać menu. Odśwież stronę lub spróbuj za chwilę.';
        box.hidden = false;
    }
}

init();
