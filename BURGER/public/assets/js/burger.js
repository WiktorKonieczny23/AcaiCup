/**
 * Podgląd burgera w SVG – widok „rozbity”: każdy składnik osobno,
 * jeden nad drugim, z odstępami, na czarnym tle.
 *
 * renderBurger(svg, model) rysuje burgera od nowa przy każdej zmianie wyboru.
 * model = {
 *   sizeCode: 'S' | 'D' | 'T' | null,
 *   patties:  liczba kotletów w rozmiarze (0, gdy nie wybrano rozmiaru),
 *   bun:      { name, color, image, layer } | null,
 *   pattyList:[{ ... } | null, ...]   // indeks 0 = kotlet na dole
 *   cheese:   { ... } | null,
 *   extras:   [{ code, name, color, image, layer }, ...],
 *   veggies:  [{ ... }, ...],
 *   sauces:   [{ ... }, ...],
 * }
 * layer = { url, top } – wycięte zdjęcie składnika z przezroczystym tłem
 *         (top: osobne zdjęcie górnej bułki) albo null.
 *
 * Kolejność od dołu: dolna bułka, kotlety, ser, dodatki płatne, warzywa,
 * sosy, górna bułka.
 *
 * Każda warstwa to wycięte zdjęcie (pliki w assets/img/layers/). Gdy produkt
 * nie ma takiego zdjęcia (np. nowy produkt dodany przez kierownika) albo plik
 * się nie wczyta, rysujemy kształt warstwy wypełniony zwykłym zdjęciem
 * produktu albo jego kolorem.
 *
 * Teksty wstawiamy przez textContent – nigdy przez innerHTML (ochrona przed XSS).
 */

const NS = 'http://www.w3.org/2000/svg';

const VIEW_W = 300;
const VIEW_H = 440;
const CENTER = VIEW_W / 2;
const MAX_STACK = 400;          // tyle miejsca w pionie ma cały burger

/*
 * Ramka każdej warstwy (szerokość × wysokość w jednostkach rysunku).
 * Pliki w assets/img/layers/ mają te same proporcje (np. górna bułka 600×275),
 * więc zdjęcie wypełnia ramkę bez zniekształceń.
 */
const BOX = {
    bunTop:    { w: 236, h: 108 },
    bunBottom: { w: 236, h: 58 },
    patty:     { w: 228, h: 60 },
    cheese:    { w: 236, h: 40 },
    extra:     { w: 228, h: 44 },
    veggie:    { w: 240, h: 44 },
    sauce:     { w: 210, h: 26 },
};
const GAP = 10;                 // odstęp między warstwami (przed skalowaniem)

/**
 * Adres zdjęcia przycięty do zadanego rozmiaru po stronie serwisu
 * (Pexels i Unsplash kadrują zdjęcie z parametrów w adresie).
 * Inne adresy, np. własne pliki z assets/img, zwraca bez zmian.
 */
export function photoUrl(image, width, height) {
    if (!image || !image.url) return null;
    const { url } = image;
    if (url.startsWith('https://images.unsplash.com/')) {
        return `${url}?w=${width}&h=${height}&fit=crop&crop=entropy&auto=format&q=70`;
    }
    if (url.startsWith('https://images.pexels.com/')) {
        return `${url}?auto=compress&cs=tinysrgb&w=${width}&h=${height}&fit=crop`;
    }
    return url;
}

/** Tworzy element SVG z atrybutami. */
function el(tag, attrs = {}, text = null) {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
        node.setAttribute(key, String(value));
    }
    if (text !== null) {
        node.textContent = text;
    }
    return node;
}

/** Falista linia od x1 do x2 (liść sałaty, strużka sosu). */
function wave(x1, x2, y, amp, step) {
    let d = '';
    let up = true;
    for (let x = x1; x < x2; x += step) {
        d += ` Q ${x + step / 2} ${y + (up ? -amp : amp)} ${Math.min(x + step, x2)} ${y}`;
        up = !up;
    }
    return d;
}

/*
 * Kształty zastępcze (gdy brak wyciętego zdjęcia). Każda funkcja dostaje
 * ramkę warstwy: lewy górny róg (x, y), szerokość w i wysokość h.
 */
const SHAPES = {
    bunTop: (x, y, w, h) =>
        `M ${x} ${y + h * 0.82} C ${x} ${y - h * 0.2}, ${x + w} ${y - h * 0.2}, ${x + w} ${y + h * 0.82}`
        + ` Q ${x + w} ${y + h} ${x + w - 14} ${y + h} H ${x + 14} Q ${x} ${y + h} ${x} ${y + h * 0.82} Z`,
    bunBottom: (x, y, w, h) =>
        `M ${x + 6} ${y + h * 0.25} Q ${x + w / 2} ${y - h * 0.15} ${x + w - 6} ${y + h * 0.25}`
        + ` Q ${x + w} ${y + h * 0.3} ${x + w - 4} ${y + h * 0.75} Q ${x + w - 10} ${y + h} ${x + w / 2} ${y + h}`
        + ` Q ${x + 10} ${y + h} ${x + 4} ${y + h * 0.75} Q ${x} ${y + h * 0.3} ${x + 6} ${y + h * 0.25} Z`,
    patty: (x, y, w, h) =>
        `M ${x + 10} ${y + h * 0.3} Q ${x + w / 2} ${y - h * 0.12} ${x + w - 10} ${y + h * 0.3}`
        + ` Q ${x + w + 2} ${y + h / 2} ${x + w - 10} ${y + h * 0.78} Q ${x + w / 2} ${y + h * 1.08} ${x + 10} ${y + h * 0.78}`
        + ` Q ${x - 2} ${y + h / 2} ${x + 10} ${y + h * 0.3} Z`,
    cheese: (x, y, w, h) =>
        `M ${x + 8} ${y + h * 0.2} H ${x + w - 8} L ${x + w} ${y + h * 0.5} L ${x + w - 22} ${y + h * 0.55}`
        + ` L ${x + w - 30} ${y + h} L ${x + w - 40} ${y + h * 0.55} H ${x + 70} L ${x + 58} ${y + h * 0.9}`
        + ` L ${x + 48} ${y + h * 0.55} L ${x} ${y + h * 0.5} Z`,
    extra: (x, y, w, h) =>
        `M ${x + 12} ${y + h * 0.25} Q ${x + w / 2} ${y} ${x + w - 12} ${y + h * 0.25}`
        + ` Q ${x + w} ${y + h / 2} ${x + w - 12} ${y + h * 0.75} Q ${x + w / 2} ${y + h} ${x + 12} ${y + h * 0.75}`
        + ` Q ${x} ${y + h / 2} ${x + 12} ${y + h * 0.25} Z`,
    veggie: (x, y, w, h) =>
        `M ${x} ${y + h * 0.4}${wave(x, x + w, y + h * 0.4, 6, 20)} L ${x + w - 8} ${y + h * 0.75}`
        + ` Q ${x + w / 2} ${y + h * 1.05} ${x + 8} ${y + h * 0.75} Z`,
    sauce: (x, y, w, h) =>
        `M ${x} ${y + h * 0.35}${wave(x, x + w, y + h * 0.35, 4, 16)} L ${x + w} ${y + h * 0.7}`
        + ` Q ${x + w / 2} ${y + h} ${x} ${y + h * 0.7} Z`,
};

/**
 * Wzór (pattern) ze zwykłym zdjęciem produktu – do kształtu zastępczego.
 * Zwraca wartość do atrybutu fill: url(#id) albo sam kolor, gdy brak zdjęcia.
 */
function texture(defs, id, item, box) {
    const href = photoUrl(item.image, Math.round(box.w * 2), Math.round(box.h * 2));
    if (!href) return item.color;

    const pattern = el('pattern', { id, patternUnits: 'userSpaceOnUse', x: box.x, y: box.y, width: box.w, height: box.h });
    pattern.append(el('rect', { width: box.w, height: box.h, fill: item.color }));
    const image = el('image', { width: box.w, height: box.h, preserveAspectRatio: 'xMidYMid slice' });
    image.setAttribute('href', href);
    image.addEventListener('error', () => image.remove()); // zostaje sam kolor
    pattern.append(image);
    defs.append(pattern);
    return `url(#${id})`;
}

/** Kształt zastępczy: zdjęcie/kolor + cieniowanie, żeby warstwa miała objętość. */
function drawFallback(group, defs, shape, item, box, index) {
    const d = SHAPES[shape](box.x, box.y, box.w, box.h);
    group.append(el('path', { d, fill: texture(defs, `tex-${index}`, item, box), class: 'burger-fallback' }));
    group.append(el('path', { d, fill: 'url(#burger-shade)', class: 'burger-fallback-shade' }));
    if (shape === 'bunTop') {
        // Sezam na górnej bułce.
        for (let i = 0; i < 14; i++) {
            const sx = box.x + 34 + ((i * 47) % (box.w - 68));
            const sy = box.y + 18 + ((i * 29) % Math.round(box.h * 0.45));
            group.append(el('ellipse', { cx: sx, cy: sy, rx: 3.2, ry: 1.6, class: 'burger-seed', transform: `rotate(${(i * 37) % 60 - 30} ${sx} ${sy})` }));
        }
    }
}

/** Jedna warstwa: wycięte zdjęcie, a gdy go brak lub się nie wczyta – kształt zastępczy. */
function drawLayer(parent, defs, shape, item, box, index) {
    const group = el('g', { class: `burger-part burger-${shape}` });
    // Opóźnienie animacji przez CSSOM – atrybut style zablokowałby CSP.
    group.style.setProperty('--i', String(index));
    group.append(el('title', {}, item.name));
    parent.append(group);

    const url = shape === 'bunTop' ? (item.layer?.top ?? null) : (item.layer?.url ?? null);
    if (!url) {
        drawFallback(group, defs, shape, item, box, index);
        return;
    }
    const image = el('image', {
        x: box.x, y: box.y, width: box.w, height: box.h,
        preserveAspectRatio: 'xMidYMid meet', class: 'burger-photo',
    });
    image.setAttribute('href', url);
    image.addEventListener('error', () => {
        image.remove();
        drawFallback(group, defs, shape, item, box, index);
    });
    group.append(image);
}

/** Miejsce do wybrania (np. kotlet bez mięsa): przerywany kontur z podpisem. */
function drawEmpty(parent, shape, box, text) {
    parent.append(el('path', { d: SHAPES[shape](box.x, box.y, box.w, box.h), class: 'burger-layer-empty' }));
    if (text) {
        parent.append(el('text', {
            x: CENTER, y: box.y + box.h / 2 + 4, 'text-anchor': 'middle', class: 'burger-slot-label',
        }, text));
    }
}

/** Lista warstw od dołu: [kształt, składnik albo null, napis zastępczy]. */
function buildLayers(model) {
    const layers = [['bunBottom', model.bun, 'bułka']];
    for (let i = 0; i < model.patties; i++) {
        layers.push(['patty', model.pattyList[i] ?? null, model.patties > 1 ? `kotlet ${i + 1}` : 'kotlet']);
    }
    if (model.cheese) layers.push(['cheese', model.cheese, '']);
    model.extras.forEach((extra) => layers.push(['extra', extra, '']));
    model.veggies.forEach((veggie) => layers.push(['veggie', veggie, '']));
    model.sauces.forEach((sauce) => layers.push(['sauce', sauce, '']));
    layers.push(['bunTop', model.bun, 'bułka']);
    return layers;
}

/** Wspólne definicje: cień pod warstwami i gradient cieniowania kształtów zastępczych. */
function addDefs(svg) {
    const defs = el('defs');
    const shadow = el('filter', { id: 'burger-drop', x: '-20%', y: '-20%', width: '140%', height: '160%' });
    shadow.append(el('feDropShadow', { dx: 0, dy: 6, stdDeviation: 5, 'flood-color': '#000', 'flood-opacity': 0.75 }));
    defs.append(shadow);

    const shade = el('linearGradient', { id: 'burger-shade', x1: 0, y1: 0, x2: 0, y2: 1 });
    [['0', '#fff', 0.35], ['0.45', '#fff', 0], ['1', '#000', 0.45]].forEach(([offset, color, opacity]) => {
        shade.append(el('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }));
    });
    defs.append(shade);

    const glow = el('radialGradient', { id: 'burger-glow', cx: 0.5, cy: 0.5, r: 0.5 });
    glow.append(el('stop', { offset: 0, 'stop-color': '#3a2414', 'stop-opacity': 0.9 }));
    glow.append(el('stop', { offset: 1, 'stop-color': '#000', 'stop-opacity': 0 }));
    defs.append(glow);

    svg.append(defs);
    return defs;
}

export function renderBurger(svg, model) {
    // Wyczyść poprzedni rysunek, zostaw <title> dla czytników ekranu.
    [...svg.childNodes].forEach((node) => {
        if (node.nodeName !== 'title') node.remove();
    });
    svg.setAttribute('viewBox', `0 0 ${VIEW_W} ${VIEW_H}`);

    const defs = addDefs(svg);
    svg.append(el('ellipse', { cx: CENTER, cy: VIEW_H / 2, rx: 150, ry: 210, fill: 'url(#burger-glow)' })); // lekka poświata

    const layers = model.patties
        ? buildLayers(model)
        : [['bunBottom', null, ''], ['patty', null, ''], ['bunTop', null, '']];

    // Wysokość całości; gdy się nie mieści, najpierw zmniejszamy odstępy, potem skalujemy.
    const parts = layers.reduce((sum, [shape]) => sum + BOX[shape].h, 0);
    let gap = GAP;
    if (parts + gap * (layers.length - 1) > MAX_STACK) {
        gap = Math.max(3, (MAX_STACK - parts) / (layers.length - 1));
    }
    const stack = parts + gap * (layers.length - 1);
    const scale = Math.min(1, MAX_STACK / stack);
    const bottom = VIEW_H / 2 + (stack * scale) / 2; // dół burgera, całość na środku

    const group = el('g', {
        transform: `translate(${CENTER} ${bottom}) scale(${scale}) translate(${-CENTER} ${-bottom})`,
        filter: 'url(#burger-drop)',
    });
    svg.append(group);

    let y = bottom; // dół aktualnej warstwy; idziemy w górę
    layers.forEach(([shape, item, placeholder], index) => {
        const { w, h } = BOX[shape];
        const box = { x: CENTER - w / 2, y: y - h, w, h };
        if (item) {
            drawLayer(group, defs, shape, item, box, index);
        } else {
            drawEmpty(group, shape, box, placeholder);
        }
        y -= h + gap;
    });

    if (!model.patties) {
        svg.append(el('text', { x: CENTER, y: 36, 'text-anchor': 'middle', class: 'burger-empty-label' }, 'Wybierz rozmiar'));
    }
}
