/**
 * Built-in blocklist of known IP grabber and IP logger services.
 *
 * Every entry covers the domain itself and all of its subdomains
 * (`iplogger.org` also covers `www.iplogger.org`).
 *
 * Domains are written in punycode: `xn--yotu-1ra.be`, not `yoütu.be`. That is
 * the form Chrome uses internally and `declarativeNetRequest` expects. Convert
 * with `node -p "require('url').domainToASCII('yoütu.be')"`.
 *
 * `service` is the brand name shown on the warning page. It is deliberately
 * not translated. Leave it empty when the operator is unknown.
 *
 * Want to add a domain? Open an issue or a pull request, ideally with a
 * public source showing the domain is used for IP logging.
 */
export const BLOCKLIST = [
  // --- Grabify (main domains and the alias domains it offers) -----------------
  { domain: 'grabify.link', service: 'Grabify' },
  { domain: 'grabify.org', service: 'Grabify' },
  { domain: 'bmwforum.co', service: 'Grabify' },
  { domain: 'leancoding.co', service: 'Grabify' },
  { domain: 'spottyfly.com', service: 'Grabify' },
  { domain: 'stopify.co', service: 'Grabify' },
  { domain: 'xn--yotu-1ra.be', service: 'Grabify' }, // yoütu.be
  { domain: 'xn--discrd-zxa.com', service: 'Grabify' }, // discörd.com
  { domain: 'xn--minecrft-5za.com', service: 'Grabify' }, // minecräft.com
  { domain: 'xn--disordapp-s3a.com', service: 'Grabify' }, // disçordapp.com
  { domain: 'freegiftcards.co', service: 'Grabify' },
  { domain: 'fortnight.space', service: 'Grabify' },
  { domain: 'fortnitechat.site', service: 'Grabify' },
  { domain: 'joinmy.site', service: 'Grabify' },
  { domain: 'curiouscat.club', service: 'Grabify' },
  { domain: 'catsnthings.fun', service: 'Grabify' },
  { domain: 'catsnthing.com', service: 'Grabify' },
  { domain: 'gaming-at-my.best', service: 'Grabify' },
  { domain: 'gamingfun.me', service: 'Grabify' },
  { domain: 'progaming.monster', service: 'Grabify' },
  { domain: 'headshot.monster', service: 'Grabify' },
  { domain: 'yourmy.monster', service: 'Grabify' },
  { domain: 'mypic.icu', service: 'Grabify' },
  { domain: 'myprivate.pics', service: 'Grabify' },
  { domain: 'screenshare.pics', service: 'Grabify' },
  { domain: 'screenshot.best', service: 'Grabify' },
  { domain: 'photospace.life', service: 'Grabify' },
  { domain: 'ps3cfw.com', service: 'Grabify' },
  { domain: 'shrekis.life', service: 'Grabify' },
  { domain: 'otherhalf.life', service: 'Grabify' },
  { domain: 'datingforme.life', service: 'Grabify' },
  { domain: 'dateing.club', service: 'Grabify' },
  { domain: 'lovebird.guru', service: 'Grabify' },
  { domain: 'trulove.guru', service: 'Grabify' },
  { domain: 'quickmessage.us', service: 'Grabify' },
  { domain: 'sportshub.bar', service: 'Grabify' },
  { domain: 'locations.quest', service: 'Grabify' },

  // --- IPLogger (main domains and link shorteners) -----------------------------
  { domain: 'iplogger.org', service: 'IPLogger' },
  { domain: 'iplogger.com', service: 'IPLogger' },
  { domain: 'iplogger.ru', service: 'IPLogger' },
  { domain: 'iplogger.co', service: 'IPLogger' },
  { domain: 'iplogger.info', service: 'IPLogger' },
  { domain: 'iplogger.be', service: 'IPLogger' },
  { domain: 'iplogger.cn', service: 'IPLogger' },
  { domain: 'iplogger.name', service: 'IPLogger' },
  { domain: 'iplogger.pw', service: 'IPLogger' },
  { domain: 'iplogger.online', service: 'IPLogger' },
  { domain: '2no.co', service: 'IPLogger' },
  { domain: 'iplis.ru', service: 'IPLogger' },
  { domain: 'ipgraber.ru', service: 'IPLogger' },
  { domain: 'ipgrabber.ru', service: 'IPLogger' },
  { domain: 'yip.su', service: 'IPLogger' },
  { domain: '02ip.ru', service: 'IPLogger' },

  // --- Other IP loggers ----------------------------------------------------------
  { domain: 'blasze.com', service: 'Blasze' },
  { domain: 'blasze.tk', service: 'Blasze' },
  { domain: 'whatstheirip.com', service: "What's Their IP" },
  { domain: 'iploggers.org', service: 'IP Logger' },
  { domain: 'ip-logger.org', service: 'IP Logger' },
  { domain: 'ipgrab.io', service: 'IP Grab' },
  { domain: 'ipgrabber.org', service: 'IP Grabber' },
  { domain: 'trulyhentai.com', service: '' },
  { domain: 'imgur.com.de', service: '' } // typosquat of imgur.com
];

/** All built-in domains as a flat list. */
export const BLOCKED_DOMAINS = BLOCKLIST.map((entry) => entry.domain);

const SERVICE_BY_DOMAIN = new Map(BLOCKLIST.map((entry) => [entry.domain, entry.service]));

/**
 * Brand name of the service behind a built-in blocked domain.
 *
 * @param {string} domain
 * @returns {string} empty string when unknown
 */
export function serviceNameFor(domain) {
  return SERVICE_BY_DOMAIN.get(domain) || '';
}

/**
 * @param {string} domain
 * @returns {boolean} true when the domain is on the built-in list
 */
export function isBuiltIn(domain) {
  return SERVICE_BY_DOMAIN.has(domain);
}
