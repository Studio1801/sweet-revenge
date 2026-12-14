// Sweet Revenge menu, sizes and pickup slots. One source for the site and the dashboard.
// Holiday items, sizes and the 8 pickup slots are copied from the live holiday pre-order store.
// Anything marked `guess` still needs Kathy to confirm the price. Weekly items are a sample until she sends her real list.

export const LOCATIONS = {
  kitchen: { id: 'kitchen', name: 'Kitchen', long: 'Sweet Revenge Kitchen', address: '979 Robello Ln, Honolulu, HI 96817', note: 'Our kitchen on Robello Lane.' },
  kaiser: { id: 'kaiser', name: 'Kaiser Mapunapuna', long: 'Kaiser Mapunapuna', address: '2828 Paa St, Honolulu, HI 96819', note: '' },
  stfrancis: { id: 'stfrancis', name: 'St. Francis', long: 'St. Francis Hospital', address: 'Address to confirm', note: '' },
  // Old stops, no longer on the schedule; kept so earlier saved orders still show their place.
  finfactors: { id: 'finfactors', name: 'Finance Factors', long: 'Finance Factors, Bishop St', address: 'Bishop St, address to confirm', note: '', old: true },
  anchor: { id: 'anchor', name: 'Anchor Church Kaneohe', long: 'Anchor Church Kaneohe', address: 'Kaneohe, address to confirm', note: '', old: true },
  fortst: { id: 'fortst', name: 'Fort Street Mall', long: 'Fort Street Mall Market', address: 'Fort Street Mall, downtown Honolulu', note: 'Weekday market downtown, look for the pink truck.' },
  hal: { id: 'hal', name: 'Hawaiian Airlines', long: 'Hawaiian Airlines', address: 'Address to confirm', note: '' },
  blaisdell: { id: 'blaisdell', name: 'Blaisdell Farmers Market', long: 'Blaisdell Farmers Market', address: '777 Ward Ave, Honolulu, HI 96814', note: 'Farmers market, look for the pink truck.' }
};

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const dateFor = (m, d) => new Date(m <= 6 ? 2027 : 2026, m - 1, d);
export const dayLabel = (m, d, long) => (long ? DOWL : DOW)[dateFor(m, d).getDay()] + (long ? ', ' : ' ') + MON[m - 1] + ' ' + d;
export const money = (n) => '$' + (Number.isInteger(n) ? n : Number(n).toFixed(2));

const slot = (menu, m, d, loc, from, to) => ({ id: `${menu[0]}${m}-${d}-${loc}`, menu, m, d, loc, from, to, on: true });
export const slotWindow = (s) => (s.to ? `${s.from} to ${s.to}` : s.from);
export const slotLabel = (s, long) => `${dayLabel(s.m, s.d, long)} · ${LOCATIONS[s.loc].name} · ${slotWindow(s)}`;

export const START_SLOTS = [
  slot('holiday', 12, 23, 'kitchen', '10:30am', '1:30pm'),
  slot('holiday', 12, 23, 'kaiser', '10am', '1pm'),
  slot('holiday', 12, 23, 'blaisdell', '4pm', '7pm'),
  slot('holiday', 12, 24, 'kitchen', '10am', '1pm'),
  slot('holiday', 12, 30, 'kitchen', '10:30am', '1:30pm'),
  slot('holiday', 12, 30, 'kaiser', '11am', ''),
  slot('holiday', 12, 30, 'blaisdell', '4pm', '7pm'),
  slot('holiday', 12, 31, 'kitchen', '10am', '1pm'),
  // Weekly stops from the Where to Find Us calendar and the weekly order form (week of Dec 15).
  // Kitchen pickup runs Tue to Sat, 10am to 2pm. Delivery is Fridays only.
  slot('weekly', 12, 15, 'stfrancis', '10am', '1pm'),
  slot('weekly', 12, 16, 'kaiser', '10am', '1pm'),
  slot('weekly', 12, 16, 'blaisdell', '4pm', '7pm'),
  slot('weekly', 12, 18, 'fortst', '10am', '1pm'),
  slot('weekly', 12, 15, 'kitchen', '10am', '2pm'),
  slot('weekly', 12, 16, 'kitchen', '10am', '2pm'),
  slot('weekly', 12, 17, 'kitchen', '10am', '2pm'),
  slot('weekly', 12, 18, 'kitchen', '10am', '2pm'),
  slot('weekly', 12, 19, 'kitchen', '10am', '2pm')
];

const S2 = (p5, p9, extra = {}) => ({ sizes: [{ l: '5"', p: p5 }, { l: '9"', p: p9 }], ...extra });
const ONE = (p) => ({ sizes: [{ l: 'Each', p }] });

// tone: [crust/ring, filling, topping] for the pie illustrations until real photos are added
export const START_ITEMS = [
  { id: 'chicken-pot-pie', img: 'gen/bs-potpie', n: 'Chicken Pot Pie', cat: 'Savory', menu: 'holiday', ...ONE(15), cap: 60, tone: ['#E2B66F', '#F4DDA6', '#C98B3C'] },
  { id: 'butter-rolls', img: 'butter-rolls', n: 'Butter Rolls', cat: 'Bakery', menu: 'holiday', ...ONE(19), cap: 40, tone: ['#E8B866', '#F5D597', '#C98B3C'] },
  { id: 'french-apple-custard', img: 'apple-custard', n: 'French Apple Custard Pie', cat: 'Sweet', menu: 'holiday', ...S2(14, 38, { guess: true }), cap: 40, tone: ['#E6B97A', '#F6E4B8', '#C9863A'] },
  { id: 'apple-crumb', img: 'apple-crumb', n: 'Apple Crumb Pie', cat: 'Sweet', menu: 'holiday', ...S2(14, 38, { guess: true }), cap: 40, tone: ['#DDA85E', '#E9C27F', '#B9772D'] },
  { id: 'pumpkin-pie', img: 'pumpkin-pie', n: 'Pumpkin Pie', cat: 'Sweet', menu: 'holiday', ...S2(14, 38), cap: 40, tone: ['#D99A5B', '#D9772E', '#B8541C'], note: 'Made from scratch using local Aloun Farms pumpkins.' },
  { id: 'pumpkin-crunch', img: 'gen/bs-pumpkin', n: 'Pumpkin Crunch', cat: 'Sweet', menu: 'holiday', ...S2(14, 38, { guess: true }), cap: 30, tone: ['#E4B26B', '#E58B3D', '#F7ECD6'] },
  { id: 'mochi', img: 'mochi', n: 'Mochi', cat: 'Bakery', menu: 'holiday', sizes: [{ l: 'Box', p: 16 }], guess: true, cap: 40, tone: ['#F7C9DD', '#FFFFFF', '#E54CA8'] },
  { id: 'vanilla-bean-custard', img: 'vanilla-custard', n: 'Vanilla Bean Custard', cat: 'Sweet', menu: 'holiday', ...S2(14, 38, { guess: true }), cap: 30, tone: ['#E7C07B', '#F8E8B2', '#EFD28E'] },
  { id: 'cranberry-apple-crumb', img: 'cranberry-apple', n: 'Cranberry Apple Crumb Pie', cat: 'Sweet', menu: 'holiday', ...S2(14, 38, { guess: true }), cap: 30, tone: ['#D9A15A', '#B63A4B', '#E2B476'] },
  { id: 'quiche', img: 'quiche', n: 'Quiche', cat: 'Savory', menu: 'holiday', ...ONE(15), cap: 40, tone: ['#E3B46C', '#F3D77A', '#D8A64F'] },
  { id: 'cheese-puffs', img: 'cheese-puffs', n: 'Cheese Puffs', cat: 'Savory', menu: 'holiday', ...ONE(25), cap: 30, tone: ['#E9B35E', '#F3C97A', '#D79A3B'] },
  { id: 'sweet-potato-pie', n: 'Sweet Potato Pie', cat: 'Sweet', menu: 'holiday', ...S2(14, 38, { guess: true }), cap: 40, tone: ['#DDA95F', '#B65F9A', '#E8C28A'] },
  { id: 'chocolate-mac-nut-pie', img: 'gen/bs-macnut', n: 'Chocolate Mac Nut Pie', cat: 'Sweet', menu: 'holiday', ...S2(14, 38, { guess: true }), was: 15, cap: 30, tone: ['#DDA95F', '#4A2B22', '#E2C089'] },
  { id: 'fifty-fifty', n: 'Fifty Fifty', cat: 'Sweet', menu: 'holiday', ...S2(14, 38, { guess: true }), cap: 30, tone: ['#E1B56E', '#F7F0E6', '#4A2B22'] },
  { id: 'darkside', n: 'Darkside', cat: 'Sweet', menu: 'holiday', ...ONE(15), cap: 30, tone: ['#3A2530', '#241418', '#7A5565'] },
  { id: 'mac-nut-pie', img: 'mac-nut', n: 'Mac Nut Pie', cat: 'Sweet', menu: 'holiday', ...S2(14, 38, { guess: true }), was: 15, cap: 30, tone: ['#DDA95F', '#C98B3C', '#F0D9A7'] },
  { id: 'champagne-berries', n: 'Champagne & Berries', cat: 'Sweet', menu: 'holiday', ...S2(14, 38, { guess: true }), cap: 20, tone: ['#F3D4A0', '#F8E6C2', '#C8344E'] },

  // Weekly menu copied from the current weekly order form (names, prices and descriptions). Limits are placeholders.
  { id: 'w-chicken-pot-pie', img: 'gen/bs-potpie', n: "Chicken Pot Pie", cat: 'Savory', menu: 'weekly', ...ONE(15), cap: 30, tone: ['#E2B66F', '#F4DDA6', '#C98B3C'], note: "Chicken, gravy, carrots, and peas in our flaky butter crust." },
  { id: 'w-beef-stroganoff-pie', n: "Beef Stroganoff Pie", cat: 'Savory', menu: 'weekly', ...ONE(15), cap: 30, tone: ['#E2B66F', '#F4DDA6', '#C98B3C'], note: "Local beef stroganoff with mushrooms and egg noodles in a butter crust." },
  { id: 'w-frozen-beef-stroganoff-pie', n: "Frozen Beef Stroganoff Pie", cat: 'Savory', menu: 'weekly', ...ONE(15), cap: 30, tone: ['#E2B66F', '#F4DDA6', '#C98B3C'], note: "Frozen and sealed for you to bake at home." },
  { id: 'w-frozen-chicken-pot-pie', n: "Frozen Chicken Pot Pie", cat: 'Savory', menu: 'weekly', ...ONE(15), cap: 30, tone: ['#E2B66F', '#F4DDA6', '#C98B3C'], note: "Chicken, gravy, carrots and peas in our butter crust. Vacuum sealed and frozen for you to bake fresh at home." },
  { id: 'w-darkside-vegetarian', n: "Darkside (vegetarian)", cat: 'Savory', menu: 'weekly', ...ONE(15), cap: 30, tone: ['#E2B66F', '#F4DDA6', '#C98B3C'], note: "Quinoa, basmati, kale, roasted corn, caramelized onions, brussel sprouts and our quiche custard in a butter crust. Topped with crispies." },
  { id: 'w-quiche', img: 'quiche', n: "Quiche", cat: 'Savory', menu: 'weekly', ...ONE(15), cap: 30, tone: ['#E2B66F', '#F4DDA6', '#C98B3C'], note: "Assorted vegetables and gruyere, bacon and our rich quiche custard in a butter crust." },
  { id: 'w-meyer-lemon-meringue-pie', n: "Meyer Lemon Meringue Pie", cat: 'Sweet', menu: 'weekly', ...ONE(15), cap: 30, tone: ['#E8BF7A', '#F6E4B0', '#FFF6DA'], note: "Local Meyer lemon filling in a butter crust, topped with a mound of meringue. Torched to order." },
  { id: 'w-snickerdoodle', n: "Snickerdoodle", cat: 'Sweet', menu: 'weekly', ...ONE(14), cap: 30, tone: ['#E8BF7A', '#F6E4B0', '#FFF6DA'], note: "Gooey butter cake with a crispy cinnamon sugar top in a butter crust." },
  { id: 'w-chocolate-strawberry-pie', n: "Chocolate Strawberry Pie", cat: 'Sweet', menu: 'weekly', ...ONE(14), cap: 30, tone: ['#E8BF7A', '#F6E4B0', '#FFF6DA'], note: "Chocolate mousse in a butter crust with fresh strawberries, whipped cream and a drizzle of chocolate ganache." },
  { id: 'w-blueberry-vanilla-bean-custard-pie', n: "Blueberry Vanilla Bean Custard Pie", cat: 'Sweet', menu: 'weekly', ...ONE(14), cap: 30, tone: ['#E8BF7A', '#F6E4B0', '#FFF6DA'], note: "Vanilla bean custard baked with fresh blueberries in a butter crust." },
  { id: 'w-lilikoi-chiffon-pie', img: 'gen/bs-lilikoi', n: "Lilikoi Chiffon Pie", cat: 'Sweet', menu: 'weekly', ...ONE(14), cap: 30, tone: ['#E8BF7A', '#F6E4B0', '#FFF6DA'], note: "Light and fluffy lilikoi chiffon in a butter crust, finished with whipped cream." },
  { id: 'w-lilimansi', n: "Lilimansi", cat: 'Sweet', menu: 'weekly', ...ONE(15), cap: 30, tone: ['#E8BF7A', '#F6E4B0', '#FFF6DA'], note: "Fresh local calamansi and lilikoi baked in the style of a key lime pie in a graham crust, finished with whipped cream." },
  { id: 'w-pumpkin-crunch', img: 'pumpkin-crunch', n: "Pumpkin Crunch", cat: 'Sweet', menu: 'weekly', ...ONE(14), cap: 30, tone: ['#E8BF7A', '#F6E4B0', '#FFF6DA'], note: "Local Aloun Farms pumpkin mousse in a butter crust, topped with walnut butter crunch and whipped cream." },
  { id: 'w-mochi-bento', img: 'mochi', n: "Mochi Bento", cat: 'Bakery', menu: 'weekly', ...ONE(16), cap: 30, tone: ['#F7C9DD', '#FFFFFF', '#C22A8E'], note: "Six handmade pieces stuffed with different flavors." },
  { id: 'w-lilikoi-butter', n: "Lilikoi Butter", cat: 'Bakery', menu: 'weekly', ...ONE(15), cap: 30, tone: ['#F7C9DD', '#FFFFFF', '#C22A8E'], note: "A jar of our lilikoi butter." },
  { id: 'w-hot-buttered-rum-mix', n: "Hot Buttered Rum Mix", cat: 'Bakery', menu: 'weekly', ...ONE(16), cap: 30, tone: ['#F7C9DD', '#FFFFFF', '#C22A8E'], note: "A jar of our hot buttered rum mix. Does not contain alcohol." }
];

export const START_PRE = {
  open: true, cutoff: 'Sun, Dec 20', weeklyCutoff: 'Mon at noon',
  items: START_ITEMS.map((i) => ({ on: true, sold: 0, ...i })),
  slots: START_SLOTS
};

export const itemPrice = (it, size) => ((it.sizes.find((s) => s.l === size) || it.sizes[0]).p);
export const hasSizes = (it) => it.sizes.length > 1;
export const unitWord = (it) => it.unit || '';

/* ---- order helpers (shared by the site cart and the dashboard) ---- */
export const lineText = (l) => `${l.q} ${l.n}${l.size && l.size !== 'Each' ? ` (${l.size})` : ''}`;
export const itemText = (lines) => lines.map(lineText).join(', ');
export const totalOf = (lines) => lines.reduce((a, l) => a + l.p * l.q, 0);
export const pieCount = (o) => (o.lines || []).reduce((a, l) => a + l.q, 0);
export const slotIdOf = (kind, m, d, loc) => `${kind[0]}${m}-${d}-${loc}`;
export const pickupText = (o) => `${dayLabel(o.m, o.d, true)}, ${o.to ? `${o.time} to ${o.to}` : o.time}, ${LOCATIONS[o.loc].long}`;
