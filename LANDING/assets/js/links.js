/**
 * Adresy obu aplikacji – jedyne miejsce do zmiany po wdrożeniu.
 *
 * Produkcja (SEOHOST, 12.2026): każda aplikacja na własnej subdomenie.
 * Lokalnie w XAMPP: '/ACAI/public/' i '/BURGER/public/'.
 * Linki w index.html mają te same adresy jako wartości awaryjne,
 * a ten skrypt nadpisuje je według APPS:
 *   data-app="acai"        → konfigurator Acai Cup
 *   data-app="acai-panel"  → panel personelu Acai Cup
 *   data-app="burger"      → konfigurator Burger Builder
 *   data-app="burger-panel"→ panel personelu Burger Builder
 */
const APPS = {
    acai: 'https://acai.mikawi.pl/',
    burger: 'https://burger.mikawi.pl/',
};

for (const link of document.querySelectorAll('a[data-app]')) {
    const [app, part] = link.dataset.app.split('-');
    if (APPS[app]) {
        link.href = APPS[app] + (part === 'panel' ? 'panel/' : '');
    }
}
