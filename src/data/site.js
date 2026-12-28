// Single source of facts for the site: shops, menu, reviews, jobs. The social and review
// automations copy their prices and hours from here (by hand), so change them here first.

export const SITE = 'https://www.blessed.cafe';

export const SOCIAL = {
  instagram: 'https://www.instagram.com/blessedcoffee2024/',
  facebook: 'https://www.facebook.com/profile.php?id=61569255849766',
};

export const RATING = { score: 4.8, count: '100+', url: 'https://maps.app.goo.gl/LaRvUkWyq7bKAcDt5' };

// Background music for the screens in the shops (/tv/...), per shop: only the Kamatero screen
// plays, so Patisia has no play button at all. `list` is the id after "list=" in a playlist's URL,
// and more than one station for a shop puts a picker on its panel.
//
// The one below is a public cafe playlist, so the button works out of the box. Swap it for a
// playlist saved in the shop's own YouTube account and sign that account in on the TV, or Premium
// does not apply and the ads come back. Save the mix you want rather than linking it: YouTube's
// auto-generated mixes (RD...) are built for its own apps and usually refuse to play in an embed.
//
// A screen can also be set up from the screen: open it once with ?list=... and it keeps that
// playlist for good, and ?list=off hands it back to this file.
export const MUSIC = {
  stations: {
    kamatero: [{ name: 'Deep House', list: 'PLf9EfwAHBK3Sjq9iT2j1fsVciUsfUT3Wn' }],
    patisia: [],
  },
  shuffle: true,
};

// Whole days both shops are closed (Athens dates): the pills say so, the schema lists them as special hours.
export const CLOSED = ['2027-01-01']; // New Year's Day only (owners, 2026-12-17)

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
    delivery: [ // TODO: Wolt when it opens
      { name: 'e-food', url: 'https://www.e-food.gr/delivery/kamatero/blessed-coffee-kai-cocktails-9529062' },
      { name: 'Box', url: 'https://box.gr/delivery/kamatero/blessed-coffee-and-spirits-kamatero' },
    ],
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

// Menu, from the printed menus of the two shops (2026-12-16). Both shops pour the same coffee and
// drinks; the food differs, so a section with `only: <shop id>` is shown for that shop alone
// (hidden by the shop switch). A section holds `items`, or `groups` when the printed menu splits it.
// A row is [name, price] — or [name, price, price] when the section has two price columns, and the
// last element may be a description. Names and descriptions are a plain string when they read the
// same in both languages, or L(greek, english). A third argument, L(greek, english, shop id), on an
// item's name or a note shows that row or note for that shop alone.
const L = (el, en, only) => ({ el, en, only });

export const MENU = [
  {
    id: 'morning', title: L('Morning pack', 'Morning pack'),
    note: [L('Κάθε μέρα από τις 06:00 ως τις 10:00.', 'Every day from 6am to 10am.')],
    items: [[L('Καφές της επιλογής σου, τυρόπιτα και νερό', 'Coffee of your choice, a cheese pie and water'), 3.5]],
  },
  {
    id: 'coffee', title: L('Καφές', 'Coffee'),
    note: [
      ...(BLEND.live ? [L('Τα espresso με το δικό μας Blessed Espresso Blend, 100% Arabica.', 'Espresso drinks made with our own Blessed Espresso Blend, 100% Arabica.')] : []),
      L('Γάλα 0.50€ · φυτική κρέμα +0.80€ · σιρόπι, φυτικό γάλα +0.50€', 'Milk €0.50 · plant cream +€0.80 · syrup, plant milk +€0.50', 'patisia'),
      L('Σαντιγί +0.60€ · φυτική κρέμα +0.80€ · σιρόπι, φυτικό γάλα, μέλι +0.30€', 'Whipped cream +€0.60 · plant cream +€0.80 · syrup, plant milk, honey +€0.30', 'kamatero'),
    ],
    groups: [
      {
        title: L('Ζεστά', 'Hot'),
        items: [
          ['Espresso', 2], ['Espresso Macchiato', 2.1], ['Cappuccino', 2.6], ['Cappuccino Latte', 2.8],
          ['Flat White', 2.6], ['Americano', 2], ['Nes Café', 2],
          [L('Καφές φίλτρου V60', 'Filter coffee V60'), 2.2], [L('Ελληνικός καφές', 'Greek coffee'), 1.8],
        ],
      },
      {
        title: L('Κρύα', 'Cold'),
        items: [
          ['Freddo Espresso', 2.3], ['Freddo Espresso XL', 3.5], ['Freddo Cappuccino', 2.6],
          [L('Freddo Cappuccino XL', 'Freddo Cappuccino XL', 'kamatero'), 3.7],
          ['Freddo Cappuccino Latte', 2.8], ['Flat White', 2.6], ['Frappé', 2],
        ],
      },
    ],
  },
  {
    id: 'hot', title: L('Ροφήματα', 'Hot & cold drinks'),
    groups: [
      {
        title: L('Σοκολάτα, ζεστή ή κρύα', 'Chocolate, hot or cold'),
        items: [['Milk Chocolate', 2.6], ['White Chocolate', 2.6], [L('Chocolulu salted caramel', 'Chocolulu salted caramel'), 3.2]],
      },
      {
        title: L('Τσάι', 'Tea'),
        items: [[L('Μαύρο', 'Black'), 1.7], [L('Πράσινο', 'Green'), 1.7], [L('Rooibos, βοτάνων, φρούτων', 'Rooibos, herbal, fruit'), 1.7]],
      },
      {
        title: L('Χυμοί', 'Juice'),
        items: [[L('Φυσικός χυμός πορτοκάλι', 'Fresh orange juice'), 3]],
      },
      {
        title: L('Special', 'Special'),
        items: [['Matcha Latte', 3.4], [L('Signature Blessed, εποχικό', 'Signature Blessed, seasonal'), 3.4]],
      },
    ],
  },
  {
    id: 'pastries', title: L('Σφολιάτες', 'Pastries'),
    items: [
      [L('Τυρόπιτα', 'Cheese pie'), 1.6], [L('Τυρόπιτα Κουρού', 'Kourou cheese pie'), 1.9],
      [L('Φλογέρα Philadelphia', 'Philadelphia cheese roll'), 2.8], [L('Μπουγάτσα Κρέμα', 'Cream bougatsa'), 2.8],
      [L('Πίτσα', 'Pizza'), 2.8], [L('Ζαμπονοτυρόπιτα', 'Ham and cheese pie'), 2.9], [L('Πεϊνιρλί', 'Peinirli'), 2.8],
      [L('Κρουασάν', 'Croissant'), 2.5], [L('Λουκανικόπιτα', 'Sausage pie'), 2.5],
      [L('Σπανακόπιτα με Τυρί', 'Spinach and cheese pie'), 2.5],
    ],
  },
  {
    id: 'sandwiches', title: L('Sandwiches', 'Sandwiches'), only: 'patisia',
    items: [
      [L('Γαλλική μπαγκέτα φιλέτο κοτόπουλο', 'French baguette with chicken fillet'), 2.9],
      [L('Γαλλική μπαγκέτα γαλοπούλα', 'French baguette with turkey'), 2.6],
      [L('Σικάλεως με γαλοπούλα', 'Rye bread with turkey'), 2.6],
      [L('Βιεννέζικο με ζαμπόν', 'Vienna roll with ham'), 2.9],
      [L('Αραβική πίτα με ζαμπόν', 'Pita wrap with ham'), 2.7],
      [L('Αραβική με γαλοπούλα', 'Pita wrap with turkey'), 2.7],
      [L('Αραβική με κοτόπουλο', 'Pita wrap with chicken'), 2.9],
      [L('Hamburger με μπιφτέκι', 'Hamburger with beef patty'), 3],
      [L('Τριπλό τοστ σικάλεως', 'Triple rye toastie'), 3],
    ],
  },
  {
    id: 'baguettes', title: L('Sandwiches', 'Sandwiches'), only: 'kamatero',
    items: [
      [L('Μπαγκέτα γαλοπούλα', 'Turkey baguette'), 3.2, L('Τυρί gouda, μαγιονέζα, λόλα, ντομάτα', 'Gouda, mayonnaise, lollo, tomato')],
      [L('Μπαγκέτα ζαμπόν', 'Ham baguette'), 3.2, L('Τυρί gouda, μαγιονέζα, λόλα, ντομάτα', 'Gouda, mayonnaise, lollo, tomato')],
      [L('Μπαγκέτα σαλάμι αέρος', 'Air-dried salami baguette'), 3.9, L('Γραβιέρα, μαγιονέζα, ντομάτα, λόλα', 'Graviera, mayonnaise, tomato, lollo')],
      [L('Μπαγκέτα σαλάμι αέρος', 'Air-dried salami baguette'), 3.9, L('Ρόκα, βαλσάμικο, φιλαδέλφεια, ντομάτα', 'Rocket, balsamic, Philadelphia, tomato')],
      [L('Μπαγκέτα κοτομπουκιές', 'Chicken strip baguette'), 4.1, L("Παρμεζάνα, λόλα, καλαμπόκι, Caesar's sauce", "Parmesan, lollo, corn, Caesar's sauce")],
      [L('Μπαγκέτα μορταδέλα', 'Mortadella baguette'), 4.6, L('Πέστο βασιλικού, παρμεζάνα, ντομάτα, λόλα', 'Basil pesto, parmesan, tomato, lollo')],
      [L('Αραβική πίτα', 'Pita wrap'), 3.2, L('Ζαμπόν ή γαλοπούλα, τυρί gouda, λόλα, ντομάτα', 'Ham or turkey, gouda, lollo, tomato')],
    ],
  },
  {
    id: 'club', title: L('Club sandwich', 'Club sandwich'), only: 'kamatero',
    note: [L('Όλα συνοδεύονται από πατάτες τηγανητές.', 'All served with fries.')],
    items: [
      [L('Club sandwich ζαμπόν', 'Ham club sandwich'), 7, L('Με gouda, ζαμπόν, μπέικον, ντομάτα, μαρούλι και μαγιονέζα', 'With gouda, ham, bacon, tomato, lettuce and mayonnaise')],
      [L('Club sandwich γαλοπούλα', 'Turkey club sandwich'), 7, L('Με gouda, γαλοπούλα, μπέικον, ντομάτα, μαρούλι και μαγιονέζα', 'With gouda, turkey, bacon, tomato, lettuce and mayonnaise')],
      [L('Club sandwich κοτόπουλο', 'Chicken club sandwich'), 8, L("Με gouda, κοτόπουλο, μπέικον, ντομάτα, λόλα και Caesar's sauce", "With gouda, chicken, bacon, tomato, lollo and Caesar's sauce")],
      [L('Club sandwich κοτομπουκιές', 'Chicken strip club sandwich'), 8, L("Με gouda, κοτομπουκιές, μπέικον, ντομάτα, λόλα και Caesar's sauce", "With gouda, chicken strips, bacon, tomato, lollo and Caesar's sauce")],
    ],
  },
  {
    id: 'burger', title: L('Burger', 'Burger'), only: 'kamatero',
    items: [
      [L('Smash Burger', 'Smash Burger'), 8.5, L('Διπλό smash 100% μπιφτέκι μοσχαρίσιο, cheddar, μαγιονέζα, πίκλες και λόλα. Συνοδεύεται από πατάτες τηγανητές.', 'Double smash 100% beef patty, cheddar, mayonnaise, pickles and lollo. Served with fries.')],
    ],
  },
  {
    id: 'crepes', title: L('My Crepa', 'My Crepa'), only: 'kamatero',
    note: [L('Φτιάξε τη δική σου κρέπα: φύλλο και όσα υλικά θέλεις.', 'Build your own crepe: the crepe plus any fillings you like.')],
    groups: [
      { title: L('Φύλλο', 'Crepe'), items: [[L('Φύλλο κρέπας, γλυκιά ή αλμυρή', 'Crepe, sweet or savoury'), 2.6]] },
      {
        title: L('Πραλίνες', 'Spreads'),
        items: [
          [L('Σοκολάτα γάλακτος', 'Milk chocolate'), 1.2], [L('Σοκολάτα λευκή', 'White chocolate'), 1.2],
          [L('Πραλίνα Bueno', 'Bueno praline'), 1.6],
        ],
      },
      {
        title: L('Γλυκά υλικά', 'Sweet fillings'),
        items: [
          [L('Μπισκότο', 'Biscuit'), 0.8], [L('Μπισκότο Oreo', 'Oreo'), 0.9], [L('Αμύγδαλο', 'Almond'), 0.9],
          [L('Φουντούκι', 'Hazelnut'), 0.9], [L('Καρύδι', 'Walnut'), 0.9], ['Caprice', 1.1],
          [L('Τρούφα σοκολάτα', 'Chocolate truffle'), 0.4], [L('Μπανάνα', 'Banana'), 0.7],
          ['Lila Pause', 1.3], ['Kinder Bueno', 1.3], [L('Σοκοφρέτα γάλακτος', 'Milk chocolate wafer'), 1.2],
        ],
      },
      {
        title: L('Αλμυρά υλικά', 'Savoury fillings'),
        items: [
          [L('Τυρί gouda', 'Gouda'), 1.2], [L('Τυρί edam', 'Edam'), 1.2], ['Cheddar', 1.3], ['Philadelphia', 1.3],
          [L('Ζαμπόν', 'Ham'), 0.7], [L('Γαλοπούλα', 'Turkey'), 0.8], [L('Μπέικον', 'Bacon'), 0.8],
          [L('Σαλάμι αέρος', 'Air-dried salami'), 0.8], [L('Φιλέτο κοτόπουλο', 'Chicken fillet'), 1.4],
          [L('Κοτομπουκιές', 'Breaded chicken strips'), 1.5], [L('Μπιφτέκι μοσχαρίσιο 100%', '100% beef patty'), 1.8], [L('Αυγό', 'Egg'), 0.9],
          [L('Ντομάτα', 'Tomato'), 0.5], [L('Λόλα', 'Lollo'), 0.4], [L('Ελιά ροδέλα', 'Sliced olives'), 0.4],
          [L('Καλαμπόκι', 'Corn'), 0.5], [L('Πιπεριά', 'Pepper'), 0.5], [L('Μαγιονέζα', 'Mayonnaise'), 0.4],
          [L('Κέτσαπ', 'Ketchup'), 0.2], [L('Μουστάρδα', 'Mustard'), 0.2], ["Caesar's sauce", 0.8],
          ['Rose sauce', 0.8], [L('Πατάτες τηγανητές', 'Fries'), 1],
        ],
      },
    ],
  },
  {
    id: 'sweets', title: L('Γλυκά (Ζάγκας)', 'Desserts (Zagkas)'),
    items: [['Banoffee', 2.9], ['Cheesecake', 2.9], [L('Προφιτερόλ', 'Profiterole'), 2.9], ['Sweet Dubai', 3.2], ['Black Forest', 3.2]],
  },
  {
    id: 'snacks', title: L('Γλυκά snacks (Red Almond)', 'Sweet snacks (Red Almond)'),
    items: [
      [L('Mini Soft Cookies Βανίλια 100γρ', 'Mini Soft Cookies, vanilla, 100g'), 2.7],
      [L('Mini Brownies Σοκολάτα 100γρ', 'Mini Brownies, chocolate, 100g'), 2.7],
      [L('Mini Γκοφρετάκια 100γρ', 'Mini wafers, 100g'), 2.7],
      [L('Mini Γκοφρετάκια Φράουλα 100γρ', 'Mini wafers, strawberry, 100g'), 2.7],
      [L('Κριτσινοκούλουρο Ηλιόσπορος 100γρ', 'Sunflower seed breadstick ring, 100g'), 2.7],
      [L('Κριτσινάκι με Επικάλυψη Σοκολάτας', 'Chocolate-coated breadstick'), 2.7],
    ],
  },
  {
    id: 'drinks', title: L('Αναψυκτικά', 'Soft drinks'),
    items: [
      [L('Λουξ', 'Loux'), 1.5], ['Monster', 2.5], ['Red Bull', 2.5], ['Hell', 1.5], ['Amita Motion', 1.8],
      ['Coca Cola', 1.5], [L('Σόδα Schweppes', 'Schweppes soda'), 1.5], ['Sprite', 1.5], ['Fanta', 1.5],
      [L('Τσάι Λεμόνι', 'Iced tea, lemon'), 1.5], [L('Τσάι Ροδάκινο', 'Iced tea, peach'), 1.5], [L('Νερό', 'Water'), 0.5],
    ],
  },
  {
    id: 'beer', title: L('Μπύρες', 'Beer'), cols: L(['Τραπέζι', 'Take away'], ['Table', 'Take away']),
    note: [L('Μπουκάλι 500ml.', 'Bottle, 500ml.')],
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
