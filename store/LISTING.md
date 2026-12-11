# Chrome Web Store listing

Copy-paste source for the developer dashboard. The **summary** is not edited in the dashboard: it comes from `extDescription` in `_locales/<lang>/messages.json`, so it updates with the package.

## Store listing tab

**Category:** Privacy & Security
**Language:** English (default) + Dutch (add the Dutch text under the language picker)

### Description, English

```
IP Protection stops IP grabber links before they load.

IP grabbers (also called IP loggers) are link services such as Grabify and IPLogger. Whoever opens such a link has their IP address, approximate location, browser and device logged, and is then forwarded to an innocent-looking page. The links are usually disguised as YouTube, Discord or image links, and get passed around in chats, games and forums.

WHAT IT DOES
• Blocks known IP grabber and IP logger domains, including dozens of look-alike domains (yoütu.be, discörd.com and the like).
• Shows a clear warning page instead of the link: which service it is, which domain and the full link.
• Also blocks grabber links hidden inside a page as an invisible image, script or background request.
• Lets you decide: go back, open the link once in that tab, or always allow the domain. Both ask for confirmation first.
• Your own blocklist: add any domain you don't trust from the popup.
• Counter of blocked requests, and one switch to turn protection off.
• Light and dark mode. Available in English, Dutch, German, French, Spanish, Italian, Portuguese (Brazil), Polish, Japanese and Chinese (Simplified).

PRIVATE BY DESIGN
• No account, no analytics, no server. The extension makes no network requests of its own.
• It does not read page content and stores no browsing history. Only your settings, your two domain lists and one number (the counter) are kept, on your own device.
• Blocking is done by Chrome itself, using declarativeNetRequest rules.

OPEN SOURCE
The full source code is on GitHub: https://github.com/Held-IT/IP-Protection
Know a grabber domain that isn't blocked yet? Use "Report a domain" in the popup or open an issue.

LIMITATIONS
Protection is list-based. A grabber on a brand-new or self-hosted domain is blocked once it has been added to the list.
```

### Beschrijving, Nederlands

```
IP Protection houdt IP-grabberlinks tegen voordat ze laden.

IP-grabbers (ook wel IP-loggers) zijn linkdiensten zoals Grabify en IPLogger. Wie zo'n link opent, krijgt zijn IP-adres, globale locatie, browser en apparaat vastgelegd en wordt daarna doorgestuurd naar een onschuldig ogende pagina. De links zijn meestal vermomd als YouTube-, Discord- of afbeeldingslinks en gaan rond in chats, games en forums.

WAT HET DOET
• Blokkeert bekende IP-grabber- en IP-loggerdomeinen, inclusief tientallen lookalike-domeinen (yoütu.be, discörd.com en dergelijke).
• Toont een duidelijke waarschuwingspagina in plaats van de link: welke dienst, welk domein en de volledige link.
• Blokkeert ook grabberlinks die verstopt zitten in een pagina, als onzichtbare afbeelding, script of achtergrondverzoek.
• Jij beslist: terug, de link eenmalig openen in dat tabblad, of het domein altijd toestaan. Beide vragen eerst om bevestiging.
• Je eigen blokkeerlijst: voeg vanuit de popup elk domein toe dat je niet vertrouwt.
• Teller van geblokkeerde verzoeken en één schakelaar om de bescherming uit te zetten.
• Lichte en donkere modus. Beschikbaar in het Nederlands, Engels, Duits, Frans, Spaans, Italiaans, Portugees (Brazilië), Pools, Japans en Chinees (vereenvoudigd).

PRIVACY VOOROP
• Geen account, geen analytics, geen server. De extensie doet zelf geen enkel netwerkverzoek.
• Ze leest geen pagina-inhoud en slaat geen browsegeschiedenis op. Alleen je instellingen, je twee domeinlijsten en één getal (de teller) worden bewaard, op je eigen apparaat.
• Het blokkeren doet Chrome zelf, met declarativeNetRequest-regels.

OPEN SOURCE
De volledige broncode staat op GitHub: https://github.com/Held-IT/IP-Protection
Ken je een grabberdomein dat nog niet wordt geblokkeerd? Gebruik "Domein melden" in de popup of open een issue.

BEPERKINGEN
De bescherming werkt met een lijst. Een grabber op een gloednieuw of zelfgehost domein wordt geblokkeerd zodra het aan de lijst is toegevoegd.
```

### Images

| Field | File |
| --- | --- |
| Store icon (128×128) | `store/icon-store-128.png` |
| Screenshots EN (1280×800) | `store/screenshot-1-warning.png`, `store/screenshot-2-popup.png`, `store/screenshot-3-custom.png` |
| Screenshots NL | the same names with `.nl.png` |
| Small promo tile (440×280) | `store/promo-small-440x280.png` (`.nl.png` for Dutch) |
| Marquee promo tile (1400×560) | `store/promo-marquee-1400x560.png` (`.nl.png` for Dutch) |

**Homepage URL:** https://github.com/Held-IT/IP-Protection
**Support URL:** https://github.com/Held-IT/IP-Protection/issues

## Privacy tab

**Single purpose:**

```
Protect users from IP grabber and IP logger links by blocking known IP logging domains and showing a warning page instead.
```

**Permission justification, declarativeNetRequest:**

```
Used to block all requests to known IP grabber domains (and domains the user adds to their own blocklist), including hidden images and scripts. Chrome evaluates the rules; the extension never sees the requests.
```

**Permission justification, webNavigation:**

```
Used to detect when a tab is about to open a blocked IP grabber domain, so the extension can show its warning page instead of a browser error. The URL is only compared with the blocklist and is not stored.
```

**Permission justification, storage:**

```
Stores the on/off setting, the number of blocked requests and the user's own blocklist and allowlist, locally on the device.
```

**Remote code:** No, I am not using remote code.

**Data usage:** tick none of the data types. Certify all three statements (not sold, not used for unrelated purposes, not used for creditworthiness).

**Privacy policy URL:** https://github.com/Held-IT/IP-Protection/blob/main/PRIVACY.md

## Note on the update

Version 1.1.0 removes the `declarativeNetRequestFeedback` permission and adds none, so existing users get the update without a new permission prompt.
