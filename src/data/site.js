// Single source of facts for the site: shops, menu, reviews, jobs. The social and review
// automations copy their prices and hours from here (by hand), so change them here first.

export const SITE = 'https://www.blessed.cafe';

export const SOCIAL = {
  instagram: 'https://www.instagram.com/blessedcoffee2024/',
  facebook: 'https://www.facebook.com/profile.php?id=61569255849766',
};

export const RATING = { score: 4.8, count: '100+', url: 'https://maps.app.goo.gl/LaRvUkWyq7bKAcDt5' };

// hours: null = not published yet, delivery: [] = no delivery links yet. Both render as "coming soon".
export const SHOPS = [
  {
    id: 'patisia',
    name: 'Blessed Coffee 2024',
    nick: { el: 'Πατήσια, το πρώτο', en: 'Patisia, the original' },
    area: { el: 'Κάτω Πατήσια', en: 'Kato Patisia' },
    street: { el: 'Ρόδου 68', en: 'Rodou 68' },
    locality: { el: 'Αθήνα', en: 'Athens' },
    postal: '104 45',
    phones: ['+302112181815', '+306932917800'],
    hours: { opens: '06:00', closes: '22:00' },
    geo: { lat: 38.0039997, lng: 23.7243728 },
    query: 'Blessed Coffee, Ρόδου 68, Αθήνα 104 45',
    embed: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3143.848258999412!2d23.72437279554395!3d38.00399970171721!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14a1a2d0879e2663%3A0xae1b9a8dccbf3a7e!2zzqHPjM60zr_PhSA2OCwgzpHOuM6uzr3OsSAxMDQgNDU!5e0!3m2!1sel!2sgr!4v1779614962924!5m2!1sel!2sgr',
    delivery: [
      { name: 'e-food', url: 'https://www.e-food.gr/delivery/athina/blessed-coffee-kai-coctails-7652934' },
      { name: 'Wolt', url: 'https://wolt.com/en/grc/athens/restaurant/blessed-coffee-ro-do' },
      { name: 'Box', url: 'https://box.gr/delivery/kato-patisia/blessed-coffee-and-spirits' },
    ],
    isNew: false,
  },
  {
    id: 'kamatero',
    name: 'Blessed Coffee Kamatero',
    nick: { el: 'Καματερό, το καινούριο', en: 'Kamatero, the new one' },
    area: { el: 'Καματερό', en: 'Kamatero' },
    street: { el: 'Κωστή Παλαμά 17Α', en: 'Kosti Palama 17A' },
    locality: { el: 'Καματερό', en: 'Kamatero' },
    postal: '134 51',
    phones: ['+302102388812'],
    hours: { opens: '06:00', closes: '22:00' },
    opening: '2026-12-14', // opening day (Athens date): until then pills and the home hero say so, see shop.js
    geo: null,
    query: 'Κωστή Παλαμά 17Α, Καματερό 134 51',
    embed: `https://www.google.com/maps?q=${encodeURIComponent('Κωστή Παλαμά 17Α, Καματερό 134 51')}&output=embed`,
    delivery: [], // TODO: Kamatero e-food / Wolt / Box links
    isNew: true,
  },
];

// Our own espresso blend. Facts from the owner's description sheet and the roaster's profile sheet (2026-11-28).
// The social renders (social/render.mjs) read the wheel and profile from here too.
const ORIGINS = { el: ['Βραζιλία', 'Γουατεμάλα', 'Κόστα Ρίκα', 'Κολομβία', 'Αιθιοπία'], en: ['Brazil', 'Guatemala', 'Costa Rica', 'Colombia', 'Ethiopia'],
  codes: ['br', 'gt', 'cr', 'co', 'et'] }; // codes: flag files in src/assets/flags
const NOTES = { el: ['Βερίκοκο', 'μαύρο φραγκοστάφυλο', 'βανίλια', 'μέλι'], en: ['Apricot', 'black currant', 'vanilla', 'honey'] };
export const BLEND = {
  // false hides the blend everywhere on the site (blend page, nav, home strip, menu note, marquee, cup and bean copy).
  // Live since the owners approved it, 2026-12-03.
  live: true,
  name: 'Blessed Espresso Blend',
  origins: ORIGINS,
  // The home page strip: the basics only.
  basics: [
    [{ el: 'Ποικιλία', en: 'Bean' }, { el: '100% Arabica', en: '100% Arabica' }],
    [{ el: 'Προελεύσεις', en: 'Origins' }, { el: ORIGINS.el.join(', '), en: ORIGINS.en.join(', ') }],
    [{ el: 'Νότες', en: 'Notes' }, { el: NOTES.el.join(', '), en: NOTES.en.join(', ') }],
  ],
  // The roaster's profile sheet, word for word from their corrected version (2026-11-30), in full on the blend page.
  profile: [
    [{ el: 'Άρωμα', en: 'Flavour' }, { el: 'Γλυκές νότες βανίλιας και σοκολάτας', en: 'Sweet notes of vanilla and chocolate' }],
    [{ el: 'Οξύτητα', en: 'Acidity' }, { el: 'Μέτρια, ευχάριστη', en: 'Medium, pleasant' }],
    [{ el: 'Γεύση', en: 'Mouthfeel' }, { el: 'Βερίκοκο, μέλι και μαύρο φραγκοστάφυλο', en: 'Apricot, honey and black currant' }],
    [{ el: 'Σώμα', en: 'Body' }, { el: 'Πλούσιο και ισορροπημένο', en: 'Rich and balanced' }],
    [{ el: 'Επίγευση', en: 'Aftertaste' }, { el: 'Μακράς διάρκειας, με νότες σοκολάτας, μελάσας, βανίλιας και ξηρών καρπών', en: 'Long, with notes of chocolate, molasses, vanilla and nuts' }],
  ],
  // The roaster's wheel, clockwise from the top: [label, value on its 10-ring scale, colour]. Labels stay in English in
  // both languages, as on the roaster's chart (owners, 2026-12-03). Body, nutty and fruity level; acidity, sweetness and
  // floral a touch higher (reference chart, 2026-11-30). Colours sampled from it.
  wheel: [
    [{ el: 'Acidity', en: 'Acidity' }, 7.5, '#849E71'],
    [{ el: 'Fruity', en: 'Fruity' }, 7, '#C85D53'],
    [{ el: 'Sweetness', en: 'Sweetness' }, 7.5, '#E0BBC8'],
    [{ el: 'Floral', en: 'Floral' }, 7.5, '#6C6078'],
    [{ el: 'Nutty', en: 'Nutty' }, 7, '#D7B17B'],
    [{ el: 'Body', en: 'Body' }, 7, '#A1905D'],
  ],
};

export const shop = (id) => SHOPS.find((s) => s.id === id);

// +302112181815 -> 211 218 1815
export const phoneText = (p) => p.replace('+30', '').replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');

export const address = (s, lang) => `${s.street[lang]}, ${s.locality[lang]} ${s.postal}`;

export const directions = (s) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.query)}`;

// '2026-12-14' -> 'Δευτέρα 14 Δεκεμβρίου' / 'Monday 14 December'
export const dayText = (iso, lang) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

export const price = (n) => (n == null ? '' : `${n.toFixed(2)}€`);

// Menu. Rows are [name, price] or [name, price, price] when the section has two price columns.
// only: shop id, the section is shown for that shop only (hidden by the shop switch).
export const MENU = [
  {
    id: 'coffee', title: { el: 'Καφές', en: 'Coffee' },
    note: BLEND.live ? { el: 'Τα espresso με το δικό μας Blessed Espresso Blend, 100% Arabica.', en: 'Espresso drinks made with our own Blessed Espresso Blend, 100% Arabica.' } : undefined,
    items: [
      ['Freddo Espresso', 2.3], ['Freddo Cappuccino', 2.6], ['Cappuccino', 2.6],
      ['Espresso', 1.8], ['Cappuccino Latte', 2.6], ['Macchiato', 2], ['NES', 1.8],
      ['Frappe', 1.8], ['Φίλτρου', 2], ['Ελληνικός', 1.8], ['Americano', 2],
    ],
  },
  {
    id: 'hot', title: { el: 'Ροφήματα', en: 'Hot drinks & juice' },
    note: { el: 'Σιρόπια +0.30€, κρέμα +0.60€, σαντιγί +0.80€', en: 'Syrups +€0.30, cream +€0.60, whipped cream +€0.80' },
    items: [
      ['Φυσικός χυμός', 3], ['Σοκολάτα λευκή', 2.8], ['Σοκολάτα γάλακτος', 2.6], ['Σοκολάτα premium', 2.5],
      ['Σοκολάτα stevia', 2.5], ['Σοκολάτα πραλίνα', 2.6], ['Τσάι, όλες οι γεύσεις', 1.5],
    ],
  },
  {
    id: 'pastries', title: { el: 'Σφολιάτες', en: 'Pastries' },
    items: [
      ['Τυρόπιτα', 1.6], ['Τυρόπιτα Κουρού', 1.9], ['Φλογέρα Philadelphia', 2.8], ['Μπουγάτσα Κρέμα', 2.8],
      ['Πίτσα', 2.8], ['Ζαμπονοτυρόπιτα', 2.9], ['Πεϊνιρλί', 2.8], ['Κρουασάν', 2.5], ['Λουκανικόπιτα', 2.5],
      ['Σπανακόπιτα με Τυρί', 2.5],
    ],
  },
  {
    id: 'sandwiches', title: { el: 'Sandwiches', en: 'Sandwiches' }, only: 'patisia',
    items: [
      ['Γαλλική μπαγκέτα φιλέτο κοτόπουλο', 2.9], ['Γαλλική μπαγκέτα γαλοπούλα', 2.6],
      ['Σικάλεως με γαλοπούλα', 2.6], ['Βιεννέζικο με ζαμπόν', 2.9], ['Αραβική πίτα με ζαμπόν', 2.7],
      ['Αραβική με γαλοπούλα', 2.7], ['Αραβική με κοτόπουλο', 2.9], ['Hamburger με μπιφτέκι', 3],
      ['Τριπλό τοστ σικάλεως', 3],
    ],
  },
  {
    id: 'sweets', title: { el: 'Γλυκά (Ζάγκας)', en: 'Desserts (Zagkas)' },
    items: [['Banoffee', 2.9], ['Cheesecake', 2.9], ['Προφιτερόλ', 2.9], ['Sweet Dubai', 3.2], ['Black Forest', 3.2]],
  },
  {
    id: 'snacks', title: { el: 'Γλυκά snacks (Red Almond)', en: 'Sweet snacks (Red Almond)' },
    items: [
      ['Mini Soft Cookies Βανίλια 100γρ', 2.7], ['Mini Brownies Σοκολάτα 100γρ', 2.7],
      ['Mini Γκοφρετάκια 100γρ', 2.7], ['Mini Γκοφρετάκια Φράουλα 100γρ', 2.7],
      ['Κριτσινοκούλουρο Ηλιόσπορος 100γρ', 2.7], ['Κριτσινάκι με Επικάλυψη Σοκολάτας', 2.7],
    ],
  },
  {
    id: 'drinks', title: { el: 'Αναψυκτικά', en: 'Soft drinks' },
    items: [
      ['Coca Cola Κουτί 330ml', 1.5], ['Λουξ', 1.5], ['Monster', 2.5], ['Amita', 1.4], ['Amita Motion', 1.8],
      ['Hell', 1.5], ['Red Bull', 2.5], ['Σόδα Schweppes Κουτί 330ml', 1.5], ['Sprite Κουτί 330ml', 1.5],
      ['Fanta 330ml', 1.5], ['Τσάι Λεμόνι', 1.5], ['Τσάι Ροδάκινο', 1.5], ['Νερό', 0.5],
    ],
  },
  {
    id: 'beer', title: { el: 'Μπύρες', en: 'Beer' }, cols: { el: ['Τραπέζι', 'Take away'], en: ['Table', 'Take away'] },
    items: [['Amstel', 4, 3], ['Alfa', 4, 3], ['Heineken', 4, 3.5], ['Corona', 4, 3.5], ['Kaiser', 4, 3.5], ['Fischer', 4, 3.5]],
  },
];

// Real Google reviews of the Patisia shop (translations are ours).
export const REVIEWS = [
  { name: 'Martha Grigoriou', el: 'Ωραίος καφές και κάτι για τη λιγούρα, είναι ό,τι πρέπει, όταν συνοδεύεται από γρήγορη και ευγενική εξυπηρέτηση!', en: "Nice coffee and something for cravings, it's a must, when accompanied by fast and polite service!" },
  { name: 'Ninaki Euangelou', el: 'Τα παιδιά είναι καταπληκτικά, πολύ ομαδικά σε όλες τις βάρδιες, εξυπηρετικότατα κ αμεσότατα! Καθαρά, περιποιημένα, νόστιμα, ο καφές φοβερός κ από ποιότητα κ από τεχνική! Ευχαριστούμε πολύ για την απόλαυση!', en: 'The guys are amazing, very teamy in all shifts, very helpful and direct! Clean, well-groomed, delicious, the coffee is awesome in terms of quality and technique! Thank you very much for the enjoyment!' },
  { name: 'Blackoni Chris', el: 'Το μοναδικό μαγαζί που είδα στο ντελίβερι να σου στέλνουν ποτηράκι με πάγο για το energy drink. Δεν θα πω κάτι άλλο, μπράβο στους μερακλήδες που έχουν όρεξη για δουλειά και αγαπάνε αυτό που κάνουν.', en: "The only shop I've seen on delivery that sends you a glass of ice for the energy drink. I won't say anything else, bravo to the enthusiasts who have an appetite for work and love what they do." },
  { name: 'Mourati', el: 'Απ’ τους καλύτερους καφέδες που έχω δοκιμάσει, ευγενέστατο προσωπικό και πολύ εξυπηρετικό, ευέλικτος χώρος μέσα και έξω για όσους είναι καπνιστές. Θα το πρότεινα σε όλους όσους θέλουν να κάτσουν για καφέ στην πλατεία.', en: 'One of the best coffees I have tasted, very polite and helpful staff, flexible space inside and outside for smokers. I would recommend it to everyone who wants to sit down for coffee in the square.' },
  { name: 'Κορλεόνε Γλυνός', el: 'Συγχαρητήρια, εξαιρετικός καφές παιδιά, μπράβο σας! Είχα καιρό να απολαύσω έτσι καφέ! Έτυχε να παραγγείλω μέσω πλατφόρμας και έμεινα πολύ ικανοποιημένος 🙏🏻💙', en: 'Congratulations, excellent coffee guys, well done! It had been a long time since I enjoyed coffee like this! I happened to order through a platform and was very satisfied 🙏🏻💙' },
];

export const JOBS = [
  { el: { title: 'Barista', desc: 'Ζητάμε barista με πάθος για τον καφέ και εμπειρία σε specialty. Πλήρης ή μερική απασχόληση.', tags: ['Πλήρης', 'Μερική', 'Με εμπειρία'] },
    en: { title: 'Barista', desc: 'We are looking for a barista with a passion for coffee and specialty experience. Full or part time.', tags: ['Full time', 'Part time', 'Experience required'] } },
  { el: { title: 'Διανομέας', desc: 'Αναζητούμε υπεύθυνο διανομέα για πρωινές και βραδινές βάρδιες.', tags: ['Ευέλικτο ωράριο', 'Δίπλωμα οδήγησης'] },
    en: { title: 'Delivery driver', desc: 'We need a reliable delivery driver for morning and evening shifts.', tags: ['Flexible hours', 'Driving licence'] } },
];
