/**
 * Adresy obu aplikacji – jedyne miejsce do zmiany po wdrożeniu.
 *
 * Domyślnie układ XAMPP: htdocs/ACAI i htdocs/BURGER obok siebie.
 * Linki w index.html mają te same adresy jako wartości awaryjne,
 * a ten skrypt nadpisuje je według APPS:
 *   data-app="acai"        → konfigurator Acai Cup
 *   data-app="acai-panel"  → panel personelu Acai Cup
 *   data-app="burger"      → konfigurator Burger Builder
 *   data-app="burger-panel"→ panel personelu Burger Builder
 */
const APPS = {
    acai: '/ACAI/public/',
    burger: '/BURGER/public/',
};

for (const link of document.querySelectorAll('a[data-app]')) {
    const [app, part] = link.dataset.app.split('-');
    if (APPS[app]) {
        link.href = APPS[app] + (part === 'panel' ? 'panel/' : '');
    }
}
