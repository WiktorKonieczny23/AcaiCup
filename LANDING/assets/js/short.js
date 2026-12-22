/**
 * Miejsce na film pionowy (shorts).
 *
 * Wystarczy wrzucić plik assets/video/short.mp4 – gdy przeglądarka go wczyta,
 * zamiast zaślepki „Tu pojawi się nasz film” pokazujemy odtwarzacz.
 * Bez pliku zostaje zaślepka.
 */
const shortBox = document.getElementById('short');
const shortVideo = shortBox ? shortBox.querySelector('video') : null;

if (shortVideo) {
    const show = () => shortBox.classList.add('has-video');
    if (shortVideo.readyState >= 1) {
        show();
    }
    shortVideo.addEventListener('loadedmetadata', show);
}
