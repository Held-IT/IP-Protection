/* Fills the store images with copy in the language given by ?lang= (en, nl). */

const COPY = {
  en: {
    warningHeadline: 'Stops IP grabber links before they load',
    warningSub:
      'Grabify, IPLogger and dozens of look-alike domains are blocked before a single request goes out. You see what was blocked and decide what happens next.',
    popupHeadline: 'Everything at a glance',
    popupSub: 'See what was blocked, switch protection off with one click and manage your exceptions.',
    customHeadline: 'Your rules, your device',
    customSub:
      'Add domains you don’t trust. No account, no tracking, nothing leaves your browser. And the code is open source.',
    tagline: 'Blocks IP grabber links before they load.',
    taglineLong: 'Blocks Grabify, IPLogger and other IP grabber links before they load. Open source, nothing leaves your browser.'
  },
  nl: {
    warningHeadline: 'Houdt IP-grabberlinks tegen voordat ze laden',
    warningSub:
      'Grabify, IPLogger en tientallen lookalike-domeinen worden geblokkeerd voordat er ook maar één verzoek de deur uit gaat. Je ziet wat er is tegengehouden en beslist zelf wat er gebeurt.',
    popupHeadline: 'Alles in één oogopslag',
    popupSub: 'Zie wat er is geblokkeerd, zet de bescherming met één klik uit en beheer je uitzonderingen.',
    customHeadline: 'Jouw regels, jouw apparaat',
    customSub:
      'Voeg domeinen toe die je niet vertrouwt. Geen account, geen tracking, er verlaat niets je browser. En de code is open source.',
    tagline: 'Blokkeert IP-grabberlinks voordat ze laden.',
    taglineLong: 'Blokkeert Grabify, IPLogger en andere IP-grabberlinks voordat ze laden. Open source, er verlaat niets je browser.'
  }
};

const lang = new URLSearchParams(location.search).get('lang') === 'nl' ? 'nl' : 'en';
document.documentElement.lang = lang;

for (const element of document.querySelectorAll('[data-t]')) {
  element.textContent = COPY[lang][element.dataset.t];
}

for (const frame of document.querySelectorAll('iframe[data-src]')) {
  const url = new URL(frame.dataset.src, location.href);
  url.searchParams.set('lang', lang);
  frame.src = url.href;
}
