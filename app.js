/* ---------- theme sync: viewer sets data-theme; Bootstrap reads data-bs-theme ---------- */
function syncTheme() {
  const t = document.documentElement.getAttribute('data-theme');
  const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
}
/* User toggle: Auto follows the viewer or OS; Light and Dark pin it. Remembered per browser. */
let themePref = 'auto'; try { themePref = localStorage.getItem('se-theme') || 'auto'; } catch (e) {}
function applyTheme() { if (themePref === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', themePref); syncTheme(); }
const THEME_UI = { auto: ['circle-half', 'Theme: Auto (follows system)'], light: ['sun', 'Theme: Light'], dark: ['moon-stars', 'Theme: Dark'] };
const themeButton = () => `<button class="topbar-icon-btn" type="button" title="${THEME_UI[themePref][1]}" aria-label="${THEME_UI[themePref][1]}" onclick="act.theme()"><i class="bi bi-${THEME_UI[themePref][0]}"></i></button>`;
applyTheme();
new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme);

/* ---------- helpers ---------- */
const TODAY = new Date(2026, 9, 26);
const DAY = 86400000;
const d = s => { if (s instanceof Date) return s; const [y,m,dd] = s.split('-').map(Number); return new Date(y, m-1, dd); };
const addDays = (dt, n) => { const x = new Date(d(dt)); x.setDate(x.getDate() + n); return x; };
const diffDays = (a, b) => Math.round((d(a) - d(b)) / DAY);
const iso = dt => { const x = d(dt); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmt = dt => { if (!dt) return '—'; const x = d(dt); const y = x.getFullYear() === TODAY.getFullYear() ? '' : ` ${x.getFullYear()}`; return `${MONTHS[x.getMonth()]} ${x.getDate()}${y}`; };
const fmtLong = dt => { const x = d(dt); return `${MONTHS[x.getMonth()]} ${x.getDate()}, ${x.getFullYear()}`; };
const sqft = n => n.toLocaleString('en-US') + ' sq ft';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const rel = dt => { const n = diffDays(dt, TODAY); if (n === 0) return 'today'; if (n === 1) return 'tomorrow'; if (n === -1) return 'yesterday'; return n > 0 ? `in ${n} days` : `${-n} days ago`; };

/* The hub stands alone on its own domain and address; nothing connects to the Wanke mail server (Nov 9).
   The name is a working name and the domain is not bought yet. `legacy` is the existing shared address, which forwards in. */
const HUB = { name:'Surface Edge Hub', domain:'surface-edge-hub.com', address:'orders@surface-edge-hub.com', legacy:'orders@surface-edge.com' };
const sendAs = k => `orders+${k}@${HUB.domain}`;
const pageUrl = custId => `${HUB.domain}/${custId}`;

/* ---------- editable constraints ----------
   Ocean transit by port: median days from departure to US port in Surface Edge's order history, 2022 to 2026.
   Everything else is still Ryan's napkin numbers (placeholders). */
const C = {
  production: 45, loadout: 21, loadoutUrgent: 10, clearance: 5, drayage: 3, bookingLead: 21, bookingBack: 5, pick: 2, ground: 4,
  ocean: { 'Los Angeles': 14, 'Long Beach': 14, 'Houston': 30, 'Savannah': 33, 'Charleston': 32, 'Miami': 32, 'Tampa': 32, 'Portland': 21, 'Tacoma': 18 },
  reminderDays: 7, stopUsDays: 10, standingEmailDays: 7,
};
/* How much history each ocean median rests on. Small samples are worth a second look from Ryan. */
const OCEAN_HISTORY = { 'Los Angeles':'16 shipments, LA and Long Beach together', 'Long Beach':'16 shipments, LA and Long Beach together', 'Houston':'87 shipments', 'Savannah':'916 shipments', 'Charleston':'5 shipments', 'Miami':'34 shipments, Florida ports together', 'Tampa':'34 shipments, Florida ports together', 'Portland':'67 shipments', 'Tacoma':'3 shipments, Tacoma and Seattle' };

/* ---------- sample data ---------- */
const customers = [
  { id:'ilg', name:'ILG Flooring Solutions', hq:'Houston, TX', contact:'Dana Whitfield', email:'dwhitfield@ilgfloors.com', rep:'Meredith', onboarded:true, showLeadTimes:true, notes:'Works in 35 states. ~15 salespeople each with their own customers. High contact turnover.', completeness:58, cos90:11 },
  { id:'tcc', name:'TCC Interiors', hq:'Atlanta, GA', contact:'Luis Ortega', email:'lortega@tccinteriors.com', rep:'Isaac', onboarded:true, showLeadTimes:true, notes:'Second-largest account. Usually gives first need-by; rarely the rest.', completeness:71, cos90:6 },
  { id:'fantasia', name:'Fantasia Development', hq:'Atlanta, GA', contact:'Priya Natarajan', email:'priya@fantasiadev.com', rep:'Alan', onboarded:true, showLeadTimes:false, notes:'Two large orders with no need-by dates. Jobs may not start until fall 2027.', completeness:25, cos90:2 },
  { id:'meridian', name:'Meridian Student Living', hq:'Boise, ID', contact:'Tom Beckett', email:'tbeckett@meridiansl.com', rep:'Alan', onboarded:false, showLeadTimes:true, notes:'New account. First PO arrived last night.', completeness:60, cos90:0 },
  { id:'northwind', name:'Northwind Senior Communities', hq:'Spokane, WA', contact:'Gail Munro', email:'gmunro@northwindsc.org', rep:'Meredith', onboarded:true, showLeadTimes:true, notes:'Small orders from Portland stock.', completeness:90, cos90:1 },
];
const cust = id => customers.find(c => c.id === id);

/* Vendors and customers are both companies; the role is what differs. */
const vendors = [
  { id:'daizhin', name:'Daizhin Flooring Co.', roles:['Factory'], hq:'Busan, Korea', notes:'Primary mill. 45-day production; holiday shutdown late Jan. Will produce everything you send, so send only what should be made.', constraint:'production' },
  { id:'vina', name:'Vina Floor Industries', roles:['Factory'], hq:'Ho Chi Minh City, Vietnam', notes:'Secondary mill for Summit Hickory overflow. No open shipments.', constraint:'production' },
  { id:'pacific-line', name:'Pacific Line Logistics', roles:['Freight forwarder','Customs broker'], hq:'Long Beach, CA', notes:'Books ocean freight and clears customs. A booking comes back 1 to 5 days after the request; the container sails 2 to 4 weeks after it.', constraint:'bookingLead' },
  { id:'gulf-dray', name:'Gulf Coast Drayage', roles:['Drayage carrier'], hq:'Houston, TX', notes:'Port of Houston to Texas job sites.', constraint:'drayage' },
  { id:'coastal-dray', name:'Coastal Drayage Services', roles:['Drayage carrier'], hq:'Savannah, GA', notes:'Savannah and Charleston ports to Georgia and the Carolinas.', constraint:'drayage' },
  { id:'west-dray', name:'Westline Intermodal', roles:['Drayage carrier'], hq:'Long Beach, CA', notes:'LA and Long Beach to the Mountain West.', constraint:'drayage' },
  { id:'cascade-ltl', name:'Cascade Freight Lines', roles:['LTL carrier'], hq:'Portland, OR', notes:'Third-party LTL for pallets out of Wanke warehouses. Small shipments cause the most customer-service pain.', constraint:'ground' },
  { id:'wanke-ga', name:'Mainline 3PL (Wanke Georgia)', roles:['Warehouse'], hq:'Savannah, GA', notes:'Third-party warehouse. Orders and shipments are booked in their portal, not in the Wanke system.', constraint:'pick' },
  { id:'wanke-pdx', name:'Wanke Cascade Portland', roles:['Warehouse'], hq:'Portland, OR', notes:'Own warehouse. Orders flow through the Wanke system. Always pallets, never containers.', constraint:'pick' },
];
const vendor = id => vendors.find(v => v.id === id);
const company = id => cust(id) || vendor(id);
const companyRoles = c => c.roles || ['Customer'];
const companyLink = c => `#${c.roles ? 'vendor' : 'customer'}-${c.id}`;

/* Contacts are people attached to a company. Primary = who the system emails first. */
const contacts = [
  { id:'ct1', company:'ilg', name:'Dana Whitfield', title:'Purchasing manager', email:'dwhitfield@ilgfloors.com', phone:'(713) 555-0142', status:'active', primary:true },
  { id:'ct2', company:'ilg', name:'Marcus Hale', title:'Project coordinator, Dallas', email:'mhale@ilgfloors.com', phone:'(214) 555-0188', status:'active' },
  { id:'ct3', company:'ilg', name:'Renee Castillo', title:'Purchasing lead', email:'rcastillo@ilgfloors.com', status:'left', note:'Left Sep 2026. Dates she gave on Lakeshore Flats are unverified.' },
  { id:'ct4', company:'tcc', name:'Luis Ortega', title:'Operations director', email:'lortega@tccinteriors.com', phone:'(404) 555-0119', status:'active', primary:true },
  { id:'ct5', company:'tcc', name:'Amber Shaw', title:'Accounts payable', email:'ashaw@tccinteriors.com', status:'active' },
  { id:'ct6', company:'fantasia', name:'Priya Natarajan', title:'Development manager', email:'priya@fantasiadev.com', phone:'(404) 555-0163', status:'active', primary:true },
  { id:'ct7', company:'meridian', name:'Tom Beckett', title:'Owner', email:'tbeckett@meridiansl.com', phone:'(208) 555-0127', status:'active', primary:true },
  { id:'ct8', company:'northwind', name:'Gail Munro', title:'Facilities', email:'gmunro@northwindsc.org', status:'active', primary:true },
  { id:'ct9', company:'daizhin', name:'Ji-ho Park', title:'Export sales manager', email:'jpark@daizhin.co.kr', status:'active', primary:true },
  { id:'ct10', company:'daizhin', name:'Soo-min Lee', title:'Production planning', email:'slee@daizhin.co.kr', status:'active' },
  { id:'ct11', company:'pacific-line', name:'Kevin Tran', title:'Account manager', email:'ktran@pacificline.com', phone:'(562) 555-0171', status:'active', primary:true },
  { id:'ct12', company:'gulf-dray', name:'Dispatch desk', title:'Dispatch', email:'dispatch@gulfcoastdray.com', phone:'(713) 555-0190', status:'active', primary:true },
  { id:'ct13', company:'coastal-dray', name:'Terrence Boyd', title:'Operations', email:'tboyd@coastaldray.com', status:'active', primary:true },
  { id:'ct14', company:'wanke-ga', name:'Shanice Bell', title:'Warehouse coordinator', email:'sbell@mainline3pl.com', phone:'(912) 555-0144', status:'active', primary:true },
  { id:'ct15', company:'wanke-pdx', name:'Marlene Ortiz', title:'Customer service', email:'marlene@wankecascade.com', phone:'(503) 555-0108', status:'active', primary:true },
  { id:'ct16', company:'cascade-ltl', name:'Dale Pruitt', title:'Dispatcher', email:'dale@cascadefreight.com', status:'active', primary:true },
];
const contact = id => contacts.find(c => c.id === id);
const contactsOf = companyId => contacts.filter(c => c.company === companyId);

const pos = [
  { id:'PO-4471', customer:'ilg', job:'The Fairway at Westchase', site:'Houston, TX', sqft:200000, product:'SE Harbor Oak 7" SPC, 20 mil', received:'2026-05-28', source:'PDF (ILG PO #88213)', rep:'Meredith',
    gate:[['package','New account package','Customer','done'],['credit','Credit approved','Credit','done'],['deposit','Deposit','Ops','na'],['prelim','Preliminary notice filed','Ops','done'],['tax','Tax status confirmed','Ops','done']],
    activity:[['2026-05-28','PO received by email from Dana Whitfield (ILG). Parsed: 4 shipments, need-by for the first only.'],['2026-05-28','Auto-reply sent: acknowledged, requested need-by for shipments 2–4.'],['2026-06-01','Container 1 placed with Daizhin.'],['2026-07-14','Customer set need-by Nov 20 and Jan 15 for Containers 2 and 3 via portal.'],['2026-09-16','Container 1 delivered to job site. Invoice #30417 sent.'],['2026-10-25','Change request received by email: push Container 3 to Feb 15.']] },
  { id:'PO-4495', customer:'ilg', job:'Lakeshore Flats', site:'Dallas, TX', sqft:100000, product:'SE Harbor Oak 7" SPC, 20 mil', received:'2026-08-20', source:'PDF (ILG PO #88402)', rep:'Isaac',
    gate:[['package','New account package','Customer','done'],['credit','Credit approved','Credit','done'],['deposit','Deposit','Ops','na'],['prelim','Preliminary notice filed','Ops','done'],['tax','Tax status confirmed','Ops','done']],
    activity:[['2026-08-20','PO received. Need-by Dec 5 for both shipments.'],['2026-08-24','Both shipments placed with Daizhin. Earliest planned delivery Dec 9; customer notified of 4-day gap.'],['2026-10-20','Ocean transit to Houston quoted 35 days; Container 1 now planned Dec 12.']] },
  { id:'PO-4488', customer:'tcc', job:'Peachtree Commons Phase 2', site:'Atlanta, GA', sqft:104000, product:'SE Summit Hickory 9" SPC, 22 mil', received:'2026-09-02', source:'PDF (TCC PO 2026-0415)', rep:'Isaac',
    gate:[['package','New account package','Customer','done'],['credit','Credit approved','Credit','done'],['deposit','Deposit','Ops','na'],['prelim','Preliminary notice filed','Ops','done'],['tax','Tax status confirmed','Ops','done']],
    activity:[['2026-09-02','PO received. 2 containers via Savannah plus a 4,000 sq ft balance from Wanke Georgia.'],['2026-09-08','Container 1 placed with Daizhin.'],['2026-10-24','Customer asked whether the balance could ship before the containers.']] },
  { id:'PO-4490', customer:'northwind', job:'Cedar Ridge Senior Living', site:'Spokane, WA', sqft:18000, product:'SE Harbor Oak 7" SPC, 20 mil (Portland stock)', received:'2026-10-14', source:'Email body (no attachment)', rep:'Meredith',
    gate:[['package','New account package','Customer','done'],['credit','Credit approved','Credit','done'],['deposit','Deposit','Ops','na'],['prelim','Preliminary notice filed','Ops','done'],['tax','Tax status confirmed','Ops','done']],
    activity:[['2026-10-14','PO received as email text. Parsed 18,000 sq ft, need-by Nov 3.'],['2026-10-22','Released to Wanke Portland for pick.']] },
  { id:'PO-4502', customer:'fantasia', job:'Midtown Lofts', site:'Atlanta, GA', sqft:150000, product:'SE Summit Hickory 9" SPC, 22 mil', received:'2026-10-02', source:'PDF (Fantasia PO F-1190)', rep:'Alan',
    gate:[['package','New account package','Customer','done'],['credit','Credit approved','Credit','done'],['deposit','Deposit (20%)','Customer','pending'],['prelim','Preliminary notice filed','Ops','pending'],['tax','Tax status confirmed','Ops','done']],
    activity:[['2026-10-02','PO received. No need-by dates. Customer said "fall 2027, maybe".'],['2026-10-02','Auto-reply sent: added to queue, requested need-by dates and deposit.'],['2026-10-16','Reminder sent. No click-through.']] },
  { id:'PO-4503', customer:'fantasia', job:'Buckhead Terrace', site:'Atlanta, GA', sqft:96000, product:'SE Harbor Oak 7" SPC, 20 mil', received:'2026-10-02', source:'PDF (Fantasia PO F-1191)', rep:'Alan',
    gate:[['package','New account package','Customer','done'],['credit','Credit approved','Credit','done'],['deposit','Deposit (20%)','Customer','pending'],['prelim','Preliminary notice filed','Ops','pending'],['tax','Tax status confirmed','Ops','done']],
    activity:[['2026-10-02','PO received. No need-by dates.'],['2026-10-16','Reminder sent. No click-through.']] },
  { id:'PO-4510', customer:'meridian', job:'Riverline Hall', site:'Boise, ID', sqft:62000, product:'SE Harbor Oak 7" SPC, 20 mil', received:'2026-10-25', source:'PDF (Meridian PO 00071)', rep:'Alan',
    gate:[['package','New account package','Customer','pending'],['credit','Credit approved','Credit','pending'],['deposit','Deposit','Ops','pending'],['prelim','Preliminary notice filed','Ops','pending'],['tax','Tax status confirmed','Ops','pending']],
    activity:[['2026-10-25','PO received 10:14 pm. Customer not found in customer list.'],['2026-10-25','Auto-reply sent: added to queue. Account package link sent to Tom Beckett.'],['2026-10-25','Credit department notified. Ops task opened for preliminary notice and tax status.']] },
  { id:'PO-4515', customer:'tcc', job:'Sugarloaf Student Housing', site:'Lawrenceville, GA', sqft:150000, product:'SE Summit Hickory 9" SPC, 22 mil', received:'2026-10-26', source:'PDF (TCC PO 2026-0502)', rep:'Isaac',
    gate:[['package','New account package','Customer','done'],['credit','Credit approved','Credit','done'],['deposit','Deposit','Ops','na'],['prelim','Preliminary notice filed','Ops','pending'],['tax','Tax status confirmed','Ops','done']],
    activity:[['2026-10-26','PO received 6:52 am, forwarded by Isaac rather than sent by the customer.'],['2026-10-26','Parsed: 3 shipments. Need-by Mar 1 for the first only. Ship-to address missing.'],['2026-10-26','Auto-reply sent to Luis Ortega: need ship-to address and need-by for shipments 2–3.']] },
  /* One email to Marlene with four TCC purchase orders attached (Alan's example, Nov 9). She forwards it in; the hub reads the four
     PDFs, opens four orders in the queue and sends one acknowledgement listing what each still needs. */
  ...[['PO-4516', 'Alder Park Apartments', 'Marietta, GA', 100000, '2026-0511', 'Two containers, both dated, ship-to and superintendent on the PO.'],
      ['PO-4517', 'Decatur Station Lofts', 'Decatur, GA', 50000, '2026-0512', 'One container. No need-by date and no delivery contact.'],
      ['PO-4518', 'Emory Point Student Housing', 'Atlanta, GA', 100000, '2026-0513', 'Two containers. Need-by for the first only; no delivery contact.'],
      ['PO-4519', 'Kennesaw Commons', 'Kennesaw, GA', 54000, '2026-0514', 'One container and a balance pallet, both dated. Ship-to address missing.']].map(([id, job, site, sq, custPO, parsed]) => (
    { id, customer:'tcc', job, site, sqft:sq, product:'SE Summit Hickory 9" SPC, 22 mil', received:'2026-10-26', source:`PDF (TCC PO ${custPO})`, rep:'Isaac',
      gate:[['package','New account package','Customer','done'],['credit','Credit approved','Credit','done'],['deposit','Deposit','Ops','na'],['prelim','Preliminary notice filed','Ops','pending'],['tax','Tax status confirmed','Ops','done']],
      activity:[['2026-10-26','PO received 8:12 am: one of four TCC purchase orders Luis Ortega sent to Marlene in one email. Marlene forwarded it in.'],['2026-10-26',`Parsed: ${parsed}`],['2026-10-26','Auto-reply sent to Luis Ortega: one acknowledgement for the four orders, listing what each still needs.']] })),
  { id:'PO-4441', customer:'ilg', job:'Bayou Crossing Apartments', site:'Houston, TX', sqft:100000, product:'SE Harbor Oak 7" SPC, 20 mil', received:'2026-03-02', source:'PDF (ILG PO #87740)', rep:'Meredith',
    gate:[['package','New account package','Customer','done'],['credit','Credit approved','Credit','done'],['deposit','Deposit','Ops','na'],['prelim','Preliminary notice filed','Ops','done'],['tax','Tax status confirmed','Ops','done']],
    activity:[['2026-03-02','PO received by email from Dana Whitfield (ILG). Parsed: 2 shipments, need-by Jun 15 and Jul 15.'],['2026-03-06','Both containers placed with Daizhin.'],['2026-06-12','Container 1 delivered to job site. Invoice #29880 sent.'],['2026-07-14','Container 2 delivered to job site. Invoice #30102 sent. Order complete.']] },
  { id:'PO-4460', customer:'northwind', job:'Maple Court Senior Living', site:'Spokane, WA', sqft:9000, product:'SE Harbor Oak 7" SPC, 20 mil (Portland stock)', received:'2026-06-08', source:'Email body (no attachment)', rep:'Meredith',
    gate:[['package','New account package','Customer','done'],['credit','Credit approved','Credit','done'],['deposit','Deposit','Ops','na'],['prelim','Preliminary notice filed','Ops','done'],['tax','Tax status confirmed','Ops','done']],
    activity:[['2026-06-08','PO received as email text. Parsed 9,000 sq ft, need-by Jun 22.'],['2026-06-15','Released to Wanke Portland for pick.'],['2026-06-19','Pallet 1 delivered. Invoice #29951 sent. Order complete.']] },
];
const po = id => pos.find(p => p.id === id);
/* Two more items every order needs before it goes to the factory, from the approved scope: the customer's signed acknowledgement and a delivery contact. [acknowledgement, delivery contact] */
const GATE_ADDED = { 'PO-4516':['pending','done'], 'PO-4441':['done','done'],'PO-4460':['done','done'], 'PO-4471':['done','done'], 'PO-4495':['done','done'], 'PO-4488':['done','done'], 'PO-4490':['done','done'], 'PO-4502':['done','pending'], 'PO-4503':['done','pending'], 'PO-4510':['pending','pending'], 'PO-4515':['pending','pending'] };
pos.forEach(p => { const [ack, dc] = GATE_ADDED[p.id] || ['pending', 'pending']; p.gate.push(['ack', 'Signed acknowledgement', 'Customer', ack], ['delivery', 'Delivery contact', 'Customer', dc]); });
/* Purchasing can enter an order in Navigator only once its SKUs exist there (Oct 28), and the cover-page checklist says to send new SKU details
   to purchasing first. An order with a new product or color carries this item until purchasing sets the SKU up. */
const SKU_NEEDED = { 'PO-4510': 'pending' };   // sample: Riverline Hall waits on a new SKU
Object.entries(SKU_NEEDED).forEach(([id, status]) => po(id).gate.push(['sku', 'SKU set up in Navigator', 'Purchasing', status]));

/* A shipment is the unit of tracking. `name` is free text the team chooses ("Container 1", "Pallet 1", "Balance").
   stage: index of last completed milestone; placedAt null = not yet placed/released; actual: {index: date} */
const shipments = [
  { id:'S1', po:'PO-4471', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Houston', dest:'Job site, Houston TX', needBy:'2026-09-15', placedAt:'2026-06-01', stage:5, actual:{1:'2026-07-14',2:'2026-07-23',3:'2026-08-28',4:'2026-09-02',5:'2026-09-16'}, invoiced:true },
  { id:'S2', po:'PO-4471', name:'Container 2', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Houston', dest:'Job site, Houston TX', needBy:'2026-11-20', placedAt:'2026-07-20', stage:2, actual:{1:'2026-09-02',2:'2026-09-14'} },
  { id:'S3', po:'PO-4471', name:'Container 3', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Houston', dest:'Job site, Houston TX', needBy:'2027-01-15', placedAt:'2026-09-20', stage:0, actual:{} },
  { id:'S4', po:'PO-4471', name:'Container 4', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Houston', dest:'Job site, Houston TX', needBy:null, placedAt:null, stage:-1, actual:{} },
  { id:'S5', po:'PO-4495', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Houston', dest:'ILG warehouse, Dallas TX', needBy:'2026-12-05', placedAt:'2026-08-24', stage:2, actual:{1:'2026-10-08',2:'2026-10-20'} },
  { id:'S6', po:'PO-4495', name:'Container 2', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Houston', dest:'ILG warehouse, Dallas TX', needBy:'2026-12-05', placedAt:'2026-08-24', stage:1, actual:{1:'2026-10-10'} },
  { id:'S7', po:'PO-4488', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Atlanta GA', needBy:'2026-12-20', placedAt:'2026-09-08', stage:0, actual:{} },
  { id:'S8', po:'PO-4488', name:'Container 2', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Atlanta GA', needBy:'2027-02-10', placedAt:null, stage:-1, actual:{} },
  { id:'S9', po:'PO-4488', name:'Balance pallet', type:'ltl', sqft:4000, origin:'Wanke Georgia', port:null, dest:'Job site, Atlanta GA', needBy:'2027-02-24', placedAt:null, stage:-1, actual:{} },
  { id:'S10', po:'PO-4490', name:'Pallet 1', type:'ltl', sqft:18000, origin:'Wanke Portland', port:null, dest:'Job site, Spokane WA', needBy:'2026-11-03', placedAt:'2026-10-22', stage:1, actual:{1:'2026-10-24'} },
  { id:'S11', po:'PO-4502', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Atlanta GA', needBy:null, placedAt:null, stage:-1, actual:{} },
  { id:'S12', po:'PO-4502', name:'Container 2', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Atlanta GA', needBy:null, placedAt:null, stage:-1, actual:{} },
  { id:'S13', po:'PO-4502', name:'Container 3', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Atlanta GA', needBy:null, placedAt:null, stage:-1, actual:{} },
  { id:'S14', po:'PO-4503', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Atlanta GA', needBy:null, placedAt:null, stage:-1, actual:{} },
  { id:'S15', po:'PO-4503', name:'Container 2', type:'container', sqft:46000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Atlanta GA', needBy:null, placedAt:null, stage:-1, actual:{} },
  { id:'S16', po:'PO-4510', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Long Beach', dest:'Job site, Boise ID', needBy:'2027-02-01', placedAt:null, stage:-1, actual:{} },
  { id:'S17', po:'PO-4510', name:'Pallet 1', type:'ltl', sqft:12000, origin:'Wanke Portland', port:null, dest:'Job site, Boise ID', needBy:'2027-02-01', placedAt:null, stage:-1, actual:{} },
  { id:'S18', po:'PO-4515', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Ship-to address missing', needBy:'2027-03-01', placedAt:null, stage:-1, actual:{} },
  { id:'S19', po:'PO-4515', name:'Container 2', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Ship-to address missing', needBy:null, placedAt:null, stage:-1, actual:{} },
  { id:'S20', po:'PO-4515', name:'Container 3', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Ship-to address missing', needBy:null, placedAt:null, stage:-1, actual:{} },
  { id:'S21', po:'PO-4441', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Houston', dest:'Job site, Houston TX', needBy:'2026-06-15', placedAt:'2026-03-06', stage:5, actual:{1:'2026-04-20',2:'2026-04-30',3:'2026-06-01',4:'2026-06-06',5:'2026-06-12'}, invoiced:true },
  { id:'S22', po:'PO-4441', name:'Container 2', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Houston', dest:'Job site, Houston TX', needBy:'2026-07-15', placedAt:'2026-03-06', stage:5, actual:{1:'2026-05-21',2:'2026-05-31',3:'2026-07-03',4:'2026-07-09',5:'2026-07-14'}, invoiced:true },
  { id:'S23', po:'PO-4460', name:'Pallet 1', type:'ltl', sqft:9000, origin:'Wanke Portland', port:null, dest:'Job site, Spokane WA', needBy:'2026-06-22', placedAt:'2026-06-15', stage:3, actual:{1:'2026-06-16',2:'2026-06-17',3:'2026-06-19'}, invoiced:true },
  { id:'S24', po:'PO-4516', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Marietta GA', needBy:'2027-03-15', placedAt:null, stage:-1, actual:{} },
  { id:'S25', po:'PO-4516', name:'Container 2', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Marietta GA', needBy:'2027-04-26', placedAt:null, stage:-1, actual:{} },
  { id:'S26', po:'PO-4517', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Decatur GA', needBy:null, placedAt:null, stage:-1, actual:{} },
  { id:'S27', po:'PO-4518', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Atlanta GA', needBy:'2027-04-05', placedAt:null, stage:-1, actual:{} },
  { id:'S28', po:'PO-4518', name:'Container 2', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Job site, Atlanta GA', needBy:null, placedAt:null, stage:-1, actual:{} },
  { id:'S29', po:'PO-4519', name:'Container 1', type:'container', sqft:50000, origin:'Daizhin, Korea', port:'Savannah', dest:'Ship-to address missing', needBy:'2027-05-10', placedAt:null, stage:-1, actual:{} },
  { id:'S30', po:'PO-4519', name:'Balance pallet', type:'ltl', sqft:4000, origin:'Wanke Georgia', port:null, dest:'Ship-to address missing', needBy:'2027-05-24', placedAt:null, stage:-1, actual:{} },
];
/* Need-by is not always a plain date. About half of Ryan's open factory POs say ASAP, some say "2 weeks after" another PO,
   and the date on a customer's PO can differ from the one we commit to on the acknowledgement (requested vs. committed). */
const NEED_BY_RULES = {
  S7:  { requested:'2026-12-15' },              // the PO asked for Dec 15; the acknowledgement committed to Dec 20
  S17: { asap:true },                           // pallet for the model units, as soon as it can ship
  S19: { needAfter:{ ship:'S18', days:42 } },   // six weeks after Container 1, the way multi-truck jobs are spaced
};
shipments.forEach(s => Object.assign(s, NEED_BY_RULES[s.id]));
po('PO-4515').activity.push(['2026-10-26', 'Luis Ortega replied: Container 2 follows six weeks after Container 1. Container 3 still unknown.']);
/* ASAP and relative need-bys get a working date before each render, so place-by, health, and the forecast treat them like any other date.
   ASAP: deliver as soon as possible (place today, or the current estimate once placed). Relative: the other shipment's delivery plus the gap. */
const isoNearest = dt => iso(new Date(d(dt).getTime() + DAY / 2));   // nearest calendar day, so an estimate that lands at 11 pm counts as the next day
function resolveNeedBy() {
  shipments.filter(s => s.asap).forEach(s => { s.needBy = null; s.needBy = isoNearest(eta(s)); });
  shipments.filter(s => s.needAfter).forEach(s => { const ref = ship(s.needAfter.ship); s.needBy = ref.needBy ? isoNearest(addDays(eta(ref), s.needAfter.days)) : null; });
}
const shipsOf = id => shipments.filter(s => s.po === id);
/* Queue vs. active lives on the shipment, because Ryan holds back individual containers. An order is in production once any of its shipments is placed, and in queue until then. */
const defineLane = p => Object.defineProperty(p, 'lane', { get: () => { const sh = shipsOf(p.id); return sh.length && sh.every(s => s.invoiced && isDelivered(s)) ? 'complete' : sh.some(s => s.placedAt) ? 'production' : 'queue'; } });
pos.forEach(defineLane);
const LANE_LABEL = { queue:'Queue', production:'Production', complete:'Complete' };
const completedOn = p => shipsOf(p.id).map(eta).sort((a, b) => b - a)[0];
const ship = id => shipments.find(s => s.id === id);
/* The numbers people search by and the delivery details, as they appear on real POs, acknowledgements, and cover pages (sample values).
   Some customers issue one PO per truck, so the customer PO can sit on the shipment. The Navigator order number comes from the
   acknowledgement; it is a reference field, so Infor's number can replace it. Delivery details come from the cover page and the
   PO's delivery conditions. */
const ORDER_REFS = { 'PO-4471':{ custPO:'88213', jobNo:'WC-118' }, 'PO-4495':{ custPO:'88402', jobNo:'LF-204' }, 'PO-4488':{ jobNo:'2207' }, 'PO-4490':{ custPO:'CR-1014' }, 'PO-4502':{ custPO:'F-1190' }, 'PO-4503':{ custPO:'F-1191' }, 'PO-4510':{ custPO:'00071' }, 'PO-4515':{ jobNo:'2231' }, 'PO-4516':{ custPO:'2026-0511', jobNo:'2240' }, 'PO-4517':{ custPO:'2026-0512', jobNo:'2241' }, 'PO-4518':{ custPO:'2026-0513', jobNo:'2242' }, 'PO-4519':{ custPO:'2026-0514', jobNo:'2243' } };
const SITE_RULES = ['Schedule delivery 48 hours ahead with the superintendent', 'Call 2 hours before arrival', 'Mark material with the customer PO number'];
const FAIRWAY_SITE = { name:'Ray Delgado, superintendent', phone:'(713) 555-0136', site:'Job site', dock:false, forklift:true, rules:SITE_RULES };
const ILG_DALLAS = { name:'ILG Dallas receiving', phone:'(214) 555-0150', site:'Warehouse', dock:true, forklift:true, rules:['Receiving 7 am to 2 pm, Monday to Friday', 'Appointment required'] };
const PEACHTREE_SITE = { name:'Marcus Bell, superintendent', phone:'(404) 555-0177', site:'Job site', dock:false, forklift:true, rules:['24 hours notice and a delivery appointment with the superintendent', 'Call 2 hours before arrival', 'Mark material with the customer PO number'] };
const ALDER_SITE = { name:'Tony Reyes, superintendent', phone:'(770) 555-0162', site:'Job site', dock:false, forklift:true, rules:['24 hours notice and a delivery appointment with the superintendent', 'Mark material with the customer PO number'] };
const SHIP_REFS = {
  S1: { sidemark:'Fairway Westchase - Bldg A', erpOrder:'361102', factoryPO:'874410-ZSE', delivery:FAIRWAY_SITE },
  S2:  { sidemark:'Fairway Westchase - Bldg B', erpOrder:'361103', factoryPO:'874411-ZSE', delivery:FAIRWAY_SITE },
  S3:  { sidemark:'Fairway Westchase - Bldg C', erpOrder:'366540', factoryPO:'876002-ZSE', delivery:FAIRWAY_SITE },
  S5:  { sidemark:'Lakeshore Flats - Ph 1', erpOrder:'388015', factoryPO:'877120-ZSE', delivery:ILG_DALLAS },
  S6:  { sidemark:'Lakeshore Flats - Ph 2', erpOrder:'388016', factoryPO:'877121-ZSE', delivery:ILG_DALLAS },
  S7:  { custPO:'2026-0415-1', sidemark:'Peachtree Ph2-UNITS-Trk 1', erpOrder:'389870', factoryPO:'877305-ZSE', delivery:PEACHTREE_SITE },
  S8:  { custPO:'2026-0415-2', sidemark:'Peachtree Ph2-UNITS-Trk 2', erpOrder:'389871', delivery:PEACHTREE_SITE },
  S9:  { custPO:'2026-0415-3', sidemark:'Peachtree Ph2-AMENITY', erpOrder:'389872', delivery:PEACHTREE_SITE },
  S10: { sidemark:'Cedar Ridge', erpOrder:'390455', delivery:{ name:'Dale Pruitt, superintendent', phone:'(509) 555-0144', site:'Job site', dock:false, forklift:false, rules:['Liftgate required', '24 hours notice and a delivery appointment'] }, appt:{ notice:24, carrier:'cascade-ltl', attempts:['2026-10-24', '2026-10-26'], status:'unreachable' } },
  S18: { custPO:'2026-0502', sidemark:'Sugarloaf-UNITS-Trk 1' },
  S24: { sidemark:'Alder Park-UNITS-Trk 1', delivery:ALDER_SITE },
  S25: { sidemark:'Alder Park-UNITS-Trk 2', delivery:ALDER_SITE },
};
pos.forEach(p => Object.assign(p, ORDER_REFS[p.id]));
shipments.forEach(s => Object.assign(s, SHIP_REFS[s.id]));
po('PO-4490').activity.push(['2026-10-24', 'Cascade LTL called Dale Pruitt to set the delivery appointment for Pallet 1; no answer.'], ['2026-10-26', 'Cascade LTL called Dale Pruitt again; no answer. Dispatch held until someone confirms a window.']);
const refList = s => { const p = po(s.po); return [['Customer PO', s.custPO || p.custPO], ['Job', p.jobNo], ['Sidemark', s.sidemark], ['Navigator order', s.erpOrder], ['Factory PO', s.factoryPO], ['Booking', s.booking && s.booking.ref], ['Container', s.booking && s.booking.container]].filter(x => x[1]); };
const refText = s => refList(s).map(x => x[1]).join(' ');
const deliveryHtml = s => s.delivery
  ? `<div class="detail-value">${esc(s.delivery.name)} · <span class="mono">${esc(s.delivery.phone)}</span></div><div class="item-sub mt-1">${esc(s.delivery.site)} · dock door ${s.delivery.dock ? 'yes' : 'no'} · forklift ${s.delivery.forklift ? 'yes' : 'no'}</div>${s.delivery.rules.map(r => `<div class="item-sub">${esc(r)}</div>`).join('')}${apptHtml(s)}`
  : `<div class="detail-value">${sb('pending', 'no delivery contact yet')}</div>`;
/* The carrier sets the appointment with the site contact. When nobody answers, dispatch holds and the customer is told why. */
const apptHtml = s => { if (!s.appt) return ''; const a = s.appt, cr = vendor(a.carrier);
  if (a.status !== 'unreachable') return `<div class="item-sub mt-1"><i class="bi bi-calendar-check me-1"></i>Delivery appointment ${fmt(a.for)}, set ${fmt(a.set)} by ${esc(cr.name)}.</div>`;
  return `<div class="item-sub mt-1 ${a.notified ? 'text-warning' : 'text-danger'}"><i class="bi bi-telephone-x me-1"></i>${esc(cr.name)} could not reach ${esc(s.delivery.name.split(',')[0])}: ${a.attempts.length} calls, ${a.attempts.map(x => fmt(x)).join(' and ')}. ${a.notified ? `Customer notified ${fmt(a.notified)}, flagged "Action required".` : 'Dispatch held until someone answers.'}</div>`; };

/* Vendor roles on each shipment: where it comes from, who books the freight, who moves the last leg. */
const ORIGIN_CO = { 'Daizhin, Korea':'daizhin', 'Wanke Georgia':'wanke-ga', 'Wanke Portland':'wanke-pdx' };
const PORT_CARRIER = { Houston:'gulf-dray', Savannah:'coastal-dray', Charleston:'coastal-dray', Miami:'coastal-dray', 'Long Beach':'west-dray', 'Los Angeles':'west-dray' };
shipments.forEach(s => { s.originCo = ORIGIN_CO[s.origin]; s.forwarder = s.type === 'container' ? 'pacific-line' : null; s.carrier = s.type === 'container' ? PORT_CARRIER[s.port] : 'cascade-ltl'; });
/* Confirmed bookings from the forwarder. Fairway Container 2's is the one in the Pacific Line booking thread. */
const BOOKINGS = {
  S1: { ref:'PLX-76102', confirmed:'2026-07-02', vessel:'Pacific Lantern 0612E', container:'PLXU 482915-0', etd:'2026-07-23', eta:'2026-08-27' },
  S2: { ref:'PLX-77120', confirmed:'2026-08-23', vessel:'Coral Meridian 0901E', container:'PLXU 770421-8', etd:'2026-09-14', eta:'2026-10-19' },
  S5: { ref:'PLX-78342', confirmed:'2026-09-30', vessel:'Pacific Lantern 0710E', container:'PLXU 155302-4', etd:'2026-10-20', eta:'2026-11-24' },
  S7: { ref:'PLX-78811', confirmed:'2026-10-09', vessel:'Golden Strait 1102E', container:null, etd:'2026-11-02', eta:'2026-12-05' },
};
shipments.forEach(s => { if (BOOKINGS[s.id]) s.booking = BOOKINGS[s.id]; });
/* Sample values. The report's notes carry these to the customer, so nothing internal goes here. */
const SHIP_LOG = { S2: [['2026-09-02', 'Production +6 cartons.'], ['2026-10-21', 'Vessel delayed, per forwarder.']], S5: [['2026-10-06', 'Booking bumped.'], ['2026-10-08', 'Production +11 cartons.']] };
shipments.forEach(s => { if (SHIP_LOG[s.id]) s.log = SHIP_LOG[s.id].map(([at, text]) => ({ at, text })); });
const vendorRoleOn = (v, s) => s.originCo === v ? (vendor(v).roles[0]) : s.forwarder === v ? 'Forwarder' : s.carrier === v ? 'Carrier' : s.via === v ? 'Warehouse stop' : null;
const vendorShipments = v => shipments.filter(s => vendorRoleOn(v, s));

/* Orders have line items, not one product. The real paperwork shows a second product in the same container, accessories, a separate
   price for a broken pallet, and acknowledgements that supply a different product labeled with the ordered name. Quantities are rounded
   to full pallets, so cartons and pallets are shown and checked. Sample values. */
const PRODUCTS = {
  'SE Harbor Oak 7" SPC, 20 mil': { sfPerCarton: 25, cartonsPerPallet: 40 },
  'SE Driftwood Oak 7" SPC, 20 mil': { sfPerCarton: 25, cartonsPerPallet: 40 },
  'SE Summit Hickory 9" SPC, 22 mil': { sfPerCarton: 20, cartonsPerPallet: 50 },
};
const LINES = {
  'PO-4495': [{ id:'L1', product:'SE Harbor Oak 7" SPC, 20 mil', sqft:100000, price:2.95, supplied:'SE Driftwood Oak 7" SPC, 20 mil', labelAs:true, note:'Harbor Oak is between runs at the mill. Agreed on the acknowledgement: Driftwood Oak, labeled as Harbor Oak.' }],
  'PO-4488': [{ id:'L1', product:'SE Summit Hickory 9" SPC, 22 mil', sqft:104000, price:3.10 }, { id:'L2', product:'Summit Hickory stair nose, 94 in', qty:420, unit:'pieces', price:18.50, ackPrice:19.25 }],
};
const ITEMS = { S9: [{ line:'L1', sqft:4000 }, { line:'L2', qty:420 }] };   // the stair nose rides with the balance pallet from Georgia
const linesOf = p => LINES[p.id] || [{ id:'L1', product:p.product, sqft:p.sqft }];
const itemsOf = s => ITEMS[s.id] || [{ line:'L1', sqft:s.sqft }];
const packOf = (product, sf) => { const c = PRODUCTS[product]; if (!c || !sf) return null; const n = Math.ceil(sf / c.sfPerCarton - 1e-9); return { cartons: n, pallets: Math.floor(n / c.cartonsPerPallet), extra: n % c.cartonsPerPallet }; };
function itemsCard(p) {
  const sh = shipsOf(p.id), lines = linesOf(p);
  return detailCard('Items', `${lines.length} line${lines.length > 1 ? 's' : ''} <a href="#po-${p.id.slice(3)}" class="ms-2" onclick="act.stub('<b>Prototype.</b> Lines would be edited here, or come in from the acknowledgement.')">Edit</a>`, `<ul class="meta-list">${lines.map(l => {
    const pack = l.sqft ? packOf(l.supplied || l.product, l.sqft) : null;
    const carried = sh.map(s => ({ s, it: itemsOf(s).find(i => i.line === l.id) })).filter(x => x.it);
    return `<li class="meta-item d-block"><div style="font-size:13px;font-weight:500">${esc(l.product)}</div>
      <div class="item-sub mono">${l.unit ? `${l.qty.toLocaleString()} ${l.unit}` : sqft(l.sqft)}${pack ? ` · ${pack.cartons.toLocaleString()} cartons · ${pack.pallets} pallets${pack.extra ? ` + ${pack.extra} cartons` : ''}` : ''}${l.price ? ` · $${l.price.toFixed(2)}/${l.unit ? 'pc' : 'sq ft'}` : ''}</div>
      ${pack && pack.extra ? `<div class="mt-1"><span class="tag amber">Not a full pallet</span></div>` : ''}
      ${l.supplied ? `<div class="mt-1"><span class="tag amber">Substitution</span> <span class="item-sub">Supplying ${esc(l.supplied)}${l.labelAs ? ', labeled as ordered' : ''}</span></div>` : ''}
      ${l.ackPrice && l.ackPrice !== l.price ? `<div class="mt-1"><span class="tag red">Price differs</span> <span class="item-sub">PO $${l.price.toFixed(2)}, acknowledgement $${l.ackPrice.toFixed(2)}</span></div>` : ''}
      ${l.note ? `<div class="item-sub mt-1">${esc(l.note)}</div>` : ''}
      <div class="item-sub mt-1">${carried.length ? 'On ' + carried.map(x => `${esc(x.s.name)} (${x.it.qty != null ? x.it.qty.toLocaleString() : x.it.sqft.toLocaleString() + ' sq ft'})`).join(', ') : 'Not on a shipment yet'}</div></li>`; }).join('')}</ul>`);
}

/* Change requests carry a context: what the change is about. Status names match the action names: Approve → Approved, Reject → Rejected, Modify → Modified.
   via: 'Email' or 'Message' (sent from the customer's order page). Texts and calls are put into an email first (Nov 9). */
const CONTEXTS = ['Shipment', 'Order', 'Customer', 'Vendor', 'Contact'];
const changes = [
  { id:'CO-2031', context:'Shipment', po:'PO-4471', ship:'S3', by:'Customer · Dana Whitfield (ILG)', via:'Email', received:'2026-10-25', type:'Push need-by', from:'Jan 15, 2027', to:'Feb 15, 2027', status:'pending',
    impact:'Container 3 is already in production (placed Sep 20). Pushing a month means ~30 days of storage at Daizhin or shipping on schedule and holding at the Houston drayage yard. Recommend: approve, hold departure, request booking for Jan 5.' },
  { id:'CO-2033', context:'Shipment', po:'PO-4488', ship:'S9', by:'Customer · Luis Ortega (TCC)', via:'Email', received:'2026-10-24', type:'Pull in', from:'Feb 24, 2027', to:'Nov 10, 2026', status:'pending',
    impact:'4,000 sq ft balance from Wanke Georgia can ship any time; stock on hand is 6,200 sq ft. Shipping early reduces what is left for balances on other jobs. Recommend: approve.' },
  { id:'CO-2032', context:'Shipment', po:'PO-4502', ship:'S11', by:'Customer · Priya Natarajan (Fantasia)', via:'Message', received:'2026-10-26', type:'Set need-by', from:'Unknown', to:'Sep 1, 2027', status:'pending',
    impact:'First need-by for Midtown Lofts. Place-by date would be May 24, 2027. Shipment moves from unknown to forecastable. Recommend: approve and send remaining-shipments reminder.' },
  { id:'CO-2034', context:'Vendor', target:'daizhin', by:'Vendor · Ji-ho Park (Daizhin)', via:'Email', received:'2026-10-23', type:'Lead time change', from:'45-day production', to:'52-day production through Feb 1, 2027', status:'pending',
    impact:'Holiday shutdown at the mill. Every unplaced Daizhin shipment with a place-by date before Feb 1 moves 7 days earlier. Container 2 of Peachtree Commons would need to be placed by Oct 30. Recommend: approve and set the production constraint to 52.' },
  { id:'CO-2035', context:'Contact', target:'ilg', by:'Customer · Marcus Hale (ILG)', via:'Email', received:'2026-10-22', type:'Primary contact change', from:'Dana Whitfield', to:'Marcus Hale for Dallas jobs', status:'pending',
    impact:'Need-by dates on Lakeshore Flats were given by Renee Castillo, who has left. Marcus should confirm them. Recommend: approve and resend the Lakeshore open order status to Marcus.' },
  { id:'CO-2036', context:'Customer', target:'tcc', by:'Customer · Amber Shaw (TCC)', via:'Email', received:'2026-10-21', type:'Billing change', from:'Bill to Atlanta HQ', to:'Bill to TCC Interiors – Gwinnett LLC (tax-exempt, certificate attached)', status:'approved', note:'Melissa · Oct 22',
    impact:'Applies to Sugarloaf only. Tax status on PO-4515 set to exempt.' },
  { id:'CO-2037', context:'Order', po:'PO-4503', by:'Sales · Alan', via:'Email', received:'2026-10-20', type:'Add shipment', from:'2 shipments (96,000 sq ft)', to:'3 shipments (112,000 sq ft)', status:'rejected', note:'Rob · Oct 20',
    impact:'Customer has not confirmed the added square footage in writing. Rejected until a revised PO arrives.' },
  { id:'CO-2029', context:'Shipment', po:'PO-4495', ship:'S5', by:'Customer · Dana Whitfield (ILG)', via:'Email', received:'2026-10-18', type:'Pull in', from:'Dec 12, 2026', to:'Dec 5, 2026', status:'modified',
    impact:'Ocean transit cannot be compressed. Modified: Container 1 holds Dec 12; offered 4,800 sq ft from Wanke Georgia stock to start.', note:'Melissa · Oct 19' },
  { id:'CO-2028', context:'Shipment', po:'PO-4490', ship:'S10', by:'Sales · Meredith', via:'Email', received:'2026-10-15', type:'Change destination', from:'Northwind warehouse', to:'Job site, Spokane WA', status:'approved', note:'Ryan · Oct 15' },
];
function coTarget(c) {
  if (c.context === 'Shipment') { const p = po(c.po); return { label: `${p.job} · ${ship(c.ship).name}`, html: `<a href="#po-${p.id.slice(3)}" class="text-decoration-none">${esc(p.job)}</a> <span class="text-body-secondary fw-normal">· ${esc(ship(c.ship).name)}</span>` }; }
  if (c.context === 'Order') { const p = po(c.po); return { label: p.job, html: `<a href="#po-${p.id.slice(3)}" class="text-decoration-none">${esc(p.job)}</a> <span class="mono text-body-secondary fw-normal">${p.id}</span>` }; }
  const co = company(c.target); return { label: co.name, html: `<a href="${companyLink(co)}" class="text-decoration-none">${esc(co.name)}</a>` };
}

const intake = [
  { id:'IN-1', via:'fwd:isaac', received:'2026-10-26 06:52', from:'Isaac Reyes (Surface Edge sales)', subject:'FW: TCC PO 2026-0502 – Sugarloaf Student Housing', attach:'PDF · 2 pages', match:'TCC Interiors (existing)', result:'queued', link:'PO-4515', flags:['Sent by sales rep, not customer','Ship-to address missing','Need-by for shipments 2–3 missing'], reply:'Sent to Luis Ortega (TCC) at 6:53 am' },
  { id:'IN-2', via:'legacy', received:'2026-10-25 22:14', from:'Tom Beckett (Meridian Student Living)', subject:'Purchase Order 00071 – Riverline Hall', attach:'PDF · 1 page', match:'No match · new customer', result:'queued', link:'PO-4510', flags:['New customer: account package, credit, prelim notice, tax'], reply:'Sent at 10:15 pm with account package link' },
  { id:'IN-3', via:'direct', received:'2026-10-25 16:40', from:'Dana Whitfield (ILG)', subject:'Re: Fairway at Westchase – container 3', attach:'none (email body)', match:'ILG · PO-4471', result:'change', link:'CO-2031', flags:['Parsed as change request: Container 3 need-by Jan 15 → Feb 15'], reply:'Acknowledged; "under review" sent' },
  { id:'IN-4', via:'legacy', received:'2026-10-24 11:05', from:'Luis Ortega (TCC)', subject:'Peachtree balance – can it ship sooner?', attach:'none (email body)', match:'TCC · PO-4488', result:'change', link:'CO-2033', flags:['Parsed as change request: balance pallet pull-in'], reply:'Acknowledged' },
  { id:'IN-5', via:'legacy', received:'2026-10-23 14:31', from:'orders@apexbuildgroup.com', subject:'PO attached', attach:'XLSX · unreadable (password protected)', match:'Unknown sender', result:'review', link:null, flags:['Attachment could not be read','No customer match'], reply:'Asked sender for an unlocked PDF' },
  { id:'IN-6', via:'direct', received:'2026-10-22 09:12', from:'Gail Munro (Northwind)', subject:'Cedar Ridge – ship to the job site please', attach:'none', match:'Northwind · PO-4490', result:'change', link:'CO-2028', flags:['Destination change, already approved'], reply:'Confirmed' },
];

/* The acknowledgement: Surface Edge's confirmation of what will ship and when. Customer POs ask for it within 48 hours, and the customer
   signs it before the factory order goes out. It comes out of Navigator: purchasing enters the order and sends the acknowledgement to
   customer service the same day, and customer service sends it to the customer (Oct 28). */
const ACKS = { 'PO-4441':{ sent:'2026-03-03', signed:'2026-03-05' }, 'PO-4460':{ sent:'2026-06-08', signed:'2026-06-09' }, 'PO-4471':{ sent:'2026-05-29', signed:'2026-05-30' }, 'PO-4495':{ sent:'2026-08-21', signed:'2026-08-24' }, 'PO-4488':{ sent:'2026-09-03', signed:'2026-09-04' }, 'PO-4490':{ sent:'2026-10-14', signed:'2026-10-15' }, 'PO-4502':{ sent:'2026-10-02', signed:'2026-10-05' }, 'PO-4503':{ sent:'2026-10-02', signed:'2026-10-05' }, 'PO-4510':{ sent:'2026-10-26', signed:null } };
pos.forEach(p => { p.ack = ACKS[p.id] || { sent:null, signed:null }; });
/* fromPurchasing: the day purchasing sent the Navigator acknowledgement to customer service. Sample: each one already sent came over that day. */
pos.forEach(p => { p.ack.fromPurchasing = p.ack.sent; });
const ackDue = p => addDays(p.received, 2);
let ackOpen = null;   // the order whose summary is open
function ackStatus(p) {
  if (p.ack.signed) return { k:'good', t:`Signed ${fmt(p.ack.signed)}` };
  if (p.ack.sent) return { k: diffDays(TODAY, p.ack.sent) > 2 ? 'warn' : 'info', t:`Sent ${fmt(p.ack.sent)}, waiting for signature` };
  const n = diffDays(ackDue(p), TODAY);
  if (!p.ack.fromPurchasing) return n < 0 ? { k:'crit', t:`Not in Navigator yet, ${-n}d past 48 hours` } : { k:'warn', t:`Waiting on purchasing, due ${fmt(ackDue(p))}` };
  return n < 0 ? { k:'crit', t:`Not sent, ${-n}d past 48 hours` } : { k:'warn', t:`From purchasing ${fmt(p.ack.fromPurchasing)}, not sent` };
}
/* What the customer still owes, in their words (internal items stay off the acknowledgement). */
function ackNeeds(p) {
  const sh = shipsOf(p.id), undated = sh.filter(s => !s.needBy);
  return [...p.gate.filter(g => g[3] === 'pending' && g[2] === 'Customer' && g[0] !== 'ack').map(g => g[1].toLowerCase()),
    ...(undated.length ? [`delivery dates for ${undated.map(s => s.name).join(', ')}`] : []), ...(sh.some(s => /missing/i.test(s.dest)) ? ['the ship-to address'] : [])];
}
function ackDoc(p) {
  const c = cust(p.customer), sh = shipsOf(p.id), needs = ackNeeds(p);
  /* Like the Navigator printout: each line (with any substitution), the price we acknowledge, and per shipment the customer's references, the ship-by (departure) date, the delivery date and who to call. */
  const refs = s => [s.custPO || p.custPO ? `your PO ${s.custPO || p.custPO}` : null, s.sidemark].filter(Boolean).map(esc).join(' · ');
  const lineRow = l => { const price = l.ackPrice || l.price, pack = l.sqft ? packOf(l.supplied || l.product, l.sqft) : null;
    return `<tr><td>${esc(l.product)}${l.supplied ? `<div class="item-sub">Supplying ${esc(l.supplied)}${l.labelAs ? ', labeled as ordered' : ''}</div>` : ''}</td><td class="num">${l.unit ? `${l.qty.toLocaleString()} ${esc(l.unit)}` : sqft(l.sqft)}${pack ? `<div class="item-sub">${pack.cartons.toLocaleString()} cartons · ${pack.pallets} pallets${pack.extra ? ` + ${pack.extra}` : ''}</div>` : ''}</td><td class="num">${price ? `$${price.toFixed(2)}${l.ackPrice && l.ackPrice !== l.price ? `<div class="item-sub">your PO: $${l.price.toFixed(2)}</div>` : ''}` : '—'}</td></tr>`; };
  const shipBy = s => s.asap ? 'ASAP' : s.type !== 'container' ? 'from stock' : shipByDate(s) ? fmtLong(shipByDate(s)) : '—';
  const deliverBy = s => s.asap ? 'ASAP' : s.needBy ? fmtLong(s.needBy) + (s.requested && s.requested !== s.needBy ? `<div class="item-sub">you asked for ${fmt(s.requested)}</div>` : '') : 'to be confirmed';
  return `<div style="font-size:13px;line-height:1.55">
    <div class="d-flex justify-content-between flex-wrap gap-2 mb-3"><div><div style="font-weight:700;font-size:18px;letter-spacing:.5px">SURFACE EDGE</div><div class="item-sub">Contract flooring</div></div><div class="text-end"><div style="font-weight:600">Order acknowledgement</div><div class="item-sub mono">${p.id} · ${fmt(TODAY)}</div></div></div>
    <ul class="meta-list mb-3">
      <li class="meta-item"><span class="meta-label">Customer</span><span class="meta-value">${esc(c.name)}<div class="fw-normal text-body-secondary">${esc(c.contact)}</div></span></li>
      <li class="meta-item"><span class="meta-label">Your order</span><span class="meta-value">${esc(p.source.replace(/^PDF \(|\)$/g, ''))}, received ${fmtLong(p.received)}</span></li>
      <li class="meta-item"><span class="meta-label">Job</span><span class="meta-value">${esc(p.job)}${p.jobNo ? ` (job ${esc(p.jobNo)})` : ''} · ${esc(p.site)}</span></li></ul>
    <div class="table-responsive"><table class="table table-sm mb-3"><thead><tr><th>Item</th><th class="num">Quantity</th><th class="num">Price</th></tr></thead><tbody>${linesOf(p).map(lineRow).join('')}</tbody></table></div>
    <div class="table-responsive"><table class="table table-sm mb-3"><thead><tr><th>Shipment</th><th class="num">Sq ft</th><th>Ships by (departs origin)</th><th>Deliver by</th><th>Deliver to</th></tr></thead><tbody>${sh.map(s => `<tr><td>${esc(s.name)}${refs(s) ? `<div class="item-sub">${refs(s)}</div>` : ''}</td><td class="num">${s.sqft.toLocaleString()}</td><td class="mono">${shipBy(s)}</td><td class="mono">${deliverBy(s)}</td><td>${/missing/i.test(s.dest) ? 'to be confirmed' : esc(s.dest)}${s.delivery ? `<div class="item-sub">${esc(s.delivery.name)} · ${esc(s.delivery.phone)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>
    ${needs.length ? `<p class="mb-2"><b>Before we place this with the factory we need</b> ${needs.map(esc).join('; ')}.</p>` : ''}
    <p class="mb-2">Delivery dates are at the address shown. Ship-by is the date each container departs the origin port to make its delivery date; the mill finishes production ahead of it. Changes after signature go through a change request.</p>
    <p class="mb-0">Please review, sign and return within 48 hours. Agreed and accepted by: ______________________</p></div>`;
}
function ackCard(p) {
  const st = ackStatus(p), c = cust(p.customer);
  const modal = ackOpen === p.id ? `<div style="position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:1080;display:flex;align-items:flex-start;justify-content:center;padding:40px 16px;overflow:auto" onclick="if(event.target===this)act.ackPreview('${p.id}')"><div class="detail-card" style="max-width:760px;width:100%;margin:0"><div class="detail-card-header"><h3>Order summary</h3><span class="card-note">what the order says, to check the Navigator acknowledgement against</span></div><div class="detail-card-body">${ackDoc(p)}</div><div class="detail-card-footer d-flex justify-content-end gap-2 flex-wrap"><button class="btn btn-sm btn-outline-secondary" onclick="act.ackPreview('${p.id}')">Close</button>${p.ack.sent || !p.ack.fromPurchasing ? '' : `<button class="btn btn-sm btn-primary" onclick="act.ackSend('${p.id}')"><i class="bi bi-send me-1"></i>Send the Navigator copy to ${esc(c.contact)}</button>`}</div></div></div>` : '';
  return detailCard('Acknowledgement', 'from Navigator', `<div class="d-flex align-items-center justify-content-between gap-2 flex-wrap">${pill(st)}<div class="d-flex gap-2 flex-wrap">${p.ack.fromPurchasing ? '' : `<button class="btn btn-sm btn-outline-secondary" onclick="act.ackFromPurchasing('${p.id}')">Mark received from purchasing</button>`}<button class="btn btn-sm btn-outline-secondary" onclick="act.ackPreview('${p.id}')">Order summary</button>${p.ack.sent && !p.ack.signed ? `<button class="btn btn-sm btn-outline-secondary" onclick="act.ackSigned('${p.id}')">Mark signed</button>` : ''}</div></div>${p.ack.fromPurchasing ? `<div class="item-sub mt-2">From purchasing <span class="mono">${fmt(p.ack.fromPurchasing)}</span> · sent <span class="mono">${fmt(p.ack.sent)}</span> · signed <span class="mono">${fmt(p.ack.signed)}</span></div>` : ''}<div class="item-sub mt-2">Purchasing enters the order in Navigator and sends its acknowledgement to customer service, who sends it to the customer. Due within 48 hours of the PO (${fmt(ackDue(p))}); the customer signs before the factory order goes out.</div>${modal}`);
}

/* Chats: every email, and every message sent from a customer's order page, is merged into a thread by sender and subject. status: open = their move is done, ours is due; awaiting = we replied, waiting on them; closed = resolved. */
let ME = 'marlene';
/* A reply is drafted only when someone clicks Draft a reply (Morgan, Oct 29). The count shows whether the button earns its place. */
const draftStats = { since:'2026-09-28', requested:11, sentAsIs:4, edited:5, discarded:2 };
const TEAM = { marlene:'Marlene O.', jewel:'Jewel D.', taylor:'Taylor W.', ryan:'Ryan K.', melissa:'Melissa R.', alan:'Alan B.' };
/* Who answers for each account in customer service: Jewel runs ILG, Marlene runs TCC and the general business.
   Taylor follows deliveries across all of them. */
const ACCOUNT_OWNER = { ilg:'jewel', tcc:'marlene' };
const accountOwner = custId => ACCOUNT_OWNER[custId] || 'marlene';
const threads = [
  { id:'T3', subject:'Re: Fairway at Westchase – container 3', company:'ilg', contact:'ct1', assignee:'jewel', status:'open', po:'PO-4471', co:'CO-2031', unread:true,
    draft:'Hi Dana,\n\nWe can move Container 3 to Feb 15. It is already in production at the mill (placed Sep 20), so we will hold it after production and book a Jan 5 sailing, which lands in Houston Feb 9 and delivers by Feb 12. Container 2 stays on Nov 20.\n\nYou will get a departure notice 10 days before it ships. If anything changes before then, reply here or send a change request from your order page.\n\nJewel', msgs:[
    ['them','2026-10-25 16:40','Hi team, the GC pushed the Fairway schedule. Can we move container 3 to Feb 15 instead of Jan 15? Container 2 should stay as is.\n\nThanks,\nDana'],
    ['system','2026-10-25 16:41','Parsed as a change request on Container 3 (need-by Jan 15 → Feb 15). CO-2031 opened for review. Acknowledgement sent: "We received your request and will confirm within one business day."'] ] },
  { id:'T7', subject:'Production schedule – Lunar New Year shutdown', company:'daizhin', contact:'ct9', assignee:'ryan', status:'open', co:'CO-2034', unread:true,
    draft:'Dear Mr. Park,\n\nThank you for the notice. We will plan on 52 days of production for anything placed after Nov 5 through Feb 1.\n\nPlease confirm the open POs keep their current production dates: Fairway Container 3 (ready Nov 4), Peachtree Container 1 (ready Oct 23), and Lakeshore Containers 1 and 2 (complete).\n\nWe expect to send Peachtree Container 2 by Oct 30 so it clears before the shutdown.\n\nBest regards,\nRyan', msgs:[
    ['them','2026-10-23 03:12','Dear Ryan, please note the factory will close Jan 24 – Feb 1 for the holiday. Orders placed after Nov 5 should allow 52 days production until February. Current open POs are not affected.\n\nBest regards,\nJi-ho Park'],
    ['system','2026-10-23 03:13','Parsed as a vendor lead-time change. CO-2034 opened: production 45 → 52 days through Feb 1. Affects 2 unplaced shipments.'] ] },
  { id:'T4', subject:'Peachtree balance – can it ship sooner?', company:'tcc', contact:'ct4', assignee:'marlene', status:'open', po:'PO-4488', co:'CO-2033',
    draft:'Hi Luis,\n\nYes. We have 6,200 sq ft of Summit Hickory at our Georgia warehouse, so the 4,000 sq ft balance can ship the week of Nov 3 and arrive by Nov 10. I will confirm the pickup day once it is booked with the carrier.\n\nThe two containers stay on Dec 20 and Feb 10.\n\nMarlene', msgs:[
    ['them','2026-10-24 11:05','Luis here. The Peachtree crew wants to start the amenity floor early. Any chance the 4,000 sq ft balance from your Georgia warehouse could ship by Nov 10 instead of waiting for the end?'],
    ['system','2026-10-24 11:06','Parsed as a pull-in on Balance pallet (Feb 24 → Nov 10). CO-2033 opened. Acknowledgement sent.'] ] },
  { id:'T8', subject:'New contact for ILG Dallas projects', company:'ilg', contact:'ct2', assignee:'jewel', status:'open', co:'CO-2035',
    draft:'Hi Marcus,\n\nThanks for letting us know, and welcome. You are now the contact for the Dallas projects and will get the Lakeshore Flats updates.\n\nOne thing to confirm: both Lakeshore containers are set to a Dec 5 need-by, a date Renee gave us. Container 1 is on the water and lands Dec 12; Container 2 follows about a week later. Does Dec 5 still hold? If not, reply with the new date and we will review it.\n\nJewel', msgs:[
    ['them','2026-10-22 09:30','Hello, I have taken over the Dallas projects from Renee Castillo, who left the company last month. Please send anything about Lakeshore Flats to me going forward.\n\nMarcus Hale\nProject Coordinator, ILG'],
    ['system','2026-10-22 09:31','New contact created: Marcus Hale (ILG). CO-2035 opened: primary contact change for Dallas jobs. Lakeshore Flats dates were given by Renee Castillo; flagged unverified.'] ] },
  { id:'T1', subject:'FW: TCC PO 2026-0502 – Sugarloaf Student Housing', company:'tcc', contact:'ct4', assignee:'marlene', status:'awaiting', po:'PO-4515', msgs:[
    ['them','2026-10-26 06:52','Forwarding the Sugarloaf PO from Luis. Three containers. First one needed March 1.\n\n— Isaac', ['TCC-PO-2026-0502.pdf']],
    ['system','2026-10-26 06:53','PO ingested as PO-4515 and added to the queue. Sent by a sales rep rather than the customer. Missing: ship-to address, need-by for shipments 2–3.'],
    ['us','2026-10-26 06:53','Hi Luis, we received PO 2026-0502 for 150,000 sq ft of Summit Hickory and added it to your queue. Before we can place it with the factory we need:\n\n1. Ship-to address for the Sugarloaf job site\n2. Need-by dates for shipments 2 and 3 (shipment 1 is set for Mar 1, 2027)\n\nReply to this email, or answer on your order page. Shipment 1 must be placed by Nov 23 to arrive by Mar 1.', null, 'Automatic reply'] ] },
  { id:'T2', subject:'Purchase Order 00071 – Riverline Hall', company:'meridian', contact:'ct7', assignee:'marlene', status:'awaiting', po:'PO-4510', msgs:[
    ['them','2026-10-25 22:14','Please find our PO for the Riverline Hall project in Boise. We need the material on site by February 1. Let me know what else you need from us.\n\nTom Beckett', ['Meridian-PO-00071.pdf']],
    ['system','2026-10-25 22:15','No customer match. New customer created: Meridian Student Living. PO ingested as PO-4510 and added to the queue. Credit department notified. Ops tasks opened for preliminary notice and tax status.'],
    ['us','2026-10-25 22:15','Hi Tom, thanks for the order. We have it in our queue as PO-4510. Since this is your first order with Surface Edge, we need a new account package before we can place it with the factory. The link below takes about ten minutes. Our credit team reviews within two business days.\n\nTo make Feb 1, we need to place the order by Nov 9.', null, 'Automatic reply'] ] },
  { id:'T9', subject:'Midtown Lofts and Buckhead Terrace – what we need', company:'fantasia', contact:'ct6', assignee:'marlene', status:'awaiting', po:'PO-4502', co:'CO-2032', msgs:[
    ['us','2026-10-02 10:20','Hi Priya, both POs are in your queue. We cannot place either with the factory until we have need-by dates and the 20% deposit. If the jobs are not scheduled yet, that is fine; reply when you know.', null, 'Automatic reply'],
    ['us','2026-10-16 09:00','Reminder: Midtown Lofts and Buckhead Terrace are still waiting on need-by dates and deposit. Reply to this email, or answer on your order page.', null, 'Scheduled reminder'],
    ['system','2026-10-26 08:10','Priya asked for a need-by of Sep 1, 2027 on Midtown Lofts Container 1 from her order page. CO-2032 opened for review.'] ] },
  { id:'T5', subject:'PO attached', company:null, contact:null, assignee:'marlene', status:'awaiting', msgs:[
    ['them','2026-10-23 14:31','PO attached.', ['PO.xlsx']],
    ['system','2026-10-23 14:32','Attachment is password-protected and could not be read. Sender orders@apexbuildgroup.com does not match a customer. Flagged for a human.'],
    ['us','2026-10-23 15:05','Thanks for sending this over. The spreadsheet is locked and we cannot open it. Could you resend as a PDF, or share the password? Also, who should we list as the project contact?'] ] },
  { id:'T6', subject:'Cedar Ridge – ship to the job site please', company:'northwind', contact:'ct8', assignee:'marlene', status:'closed', po:'PO-4490', co:'CO-2028', msgs:[
    ['them','2026-10-22 09:12','Can the Cedar Ridge pallet go straight to the job site instead of our warehouse? Address is 4410 N Cedar Ridge Rd, Spokane.'],
    ['system','2026-10-22 09:13','Parsed as a destination change on Pallet 1. CO-2028 opened.'],
    ['us','2026-10-22 10:40','Done. Pallet 1 will deliver to 4410 N Cedar Ridge Rd. Estimated delivery Oct 30. You will get a notice the day before.'],
    ['them','2026-10-22 10:52','Perfect, thank you.'] ] },
  { id:'T11', subject:'Sugarloaf billing entity', company:'tcc', contact:'ct5', assignee:'melissa', status:'closed', co:'CO-2036', msgs:[
    ['them','2026-10-21 13:20','For the Sugarloaf project please bill TCC Interiors – Gwinnett LLC. Tax exemption certificate attached.', ['GA-ST5-Gwinnett.pdf']],
    ['system','2026-10-21 13:21','Parsed as a customer billing change. CO-2036 opened.'],
    ['us','2026-10-22 08:15','Updated. Sugarloaf (PO-4515) will bill to TCC Interiors – Gwinnett LLC as tax-exempt. Other TCC jobs are unchanged.'] ] },
  { id:'T12', subject:'Booking confirmation – Fairway C2 / HOU', company:'pacific-line', contact:'ct11', assignee:'ryan', status:'closed', po:'PO-4471', msgs:[
    ['us','2026-08-20 14:02','Kevin, please book one 40HC Busan → Houston, ready Sep 2, for Fairway container 2.'],
    ['them','2026-08-23 09:15','Booked. Vessel departs Busan Sep 14, ETA Houston Oct 19. Booking PLX-77120.', ['PLX-77120.pdf']],
    ['system','2026-08-23 09:16','Departure milestone set to Sep 14 (actual). Arrival estimate Oct 19.'] ] },
];
const thread = id => threads.find(t => t.id === id);
/* One email, several requests. Customers often ask for more than one thing in a single message, across orders. The system splits it
   into one change request per ask, each decided on its own, and keeps them tied to the email so one reply answers all of them. */
changes.unshift(
  { id:'CO-2038', context:'Order', po:'PO-4515', by:'Customer · Luis Ortega (TCC)', via:'Email', received:'2026-10-26', type:'Set ship-to address', from:'Missing', to:'2450 Sugarloaf Pkwy, Lawrenceville, GA 30045', setDest:'Job site, 2450 Sugarloaf Pkwy, Lawrenceville GA', email:'IN-7', thread:'T13', status:'pending',
    impact:'Fills the missing ship-to on all three Sugarloaf containers. Recommend: approve.' },
  { id:'CO-2039', context:'Shipment', po:'PO-4488', ship:'S8', by:'Customer · Luis Ortega (TCC)', via:'Email', received:'2026-10-26', type:'Push need-by', from:'Feb 10, 2027', to:'Feb 24, 2027', pendingDate:'2027-02-24', email:'IN-7', thread:'T13', status:'pending',
    impact:'Container 2 is not placed yet, so nothing at the mill changes; its place-by date moves two weeks later. Recommend: approve.' },
  { id:'CO-2040', context:'Customer', target:'tcc', by:'Customer · Luis Ortega (TCC)', via:'Email', received:'2026-10-26', type:'Billing contact change', from:'Amber Shaw', to:'ap@tccinteriors.com for all TCC invoices', email:'IN-7', thread:'T13', status:'pending',
    impact:'Applies to every TCC order. Recommend: approve and update the customer record.' });
intake.unshift({ id:'IN-7', via:'direct', received:'2026-10-26 09:40', from:'Luis Ortega (TCC)', subject:'Sugarloaf address, Peachtree container 2, invoices', attach:'none (email body)', match:'TCC · 2 orders', result:'change', link:null, links:['CO-2038','CO-2039','CO-2040'], thread:'T13',
  flags:['One email, three requests', 'Sugarloaf: ship-to address', 'Peachtree Container 2: need-by Feb 10 → Feb 24', 'TCC: billing email'], reply:'One acknowledgement covering all three' });
threads.unshift({ id:'T13', subject:'Sugarloaf address, Peachtree container 2, invoices', company:'tcc', contact:'ct4', assignee:'marlene', status:'open', po:'PO-4515', cos:['CO-2038','CO-2039','CO-2040'], unread:true,
  draft:'Hi Luis,\n\nThanks for these. In order:\n\n1. Sugarloaf ship-to: 2450 Sugarloaf Pkwy is now on all three containers.\n2. Peachtree Container 2: Feb 24 works. It is not placed with the mill yet, so nothing changes there except the date.\n3. Invoices: from now on they go to ap@tccinteriors.com.\n\nMarlene', msgs:[
  ['them','2026-10-26 09:40','Morning. Three things:\n\n1. Sugarloaf ship-to is 2450 Sugarloaf Pkwy, Lawrenceville GA 30045, same for all three containers.\n2. Peachtree: can container 2 move from Feb 10 to Feb 24? The second building slipped.\n3. Please send TCC invoices to ap@tccinteriors.com going forward instead of Amber.\n\nThanks,\nLuis'],
  ['system','2026-10-26 09:41','One email, three requests. Split into CO-2038 (Sugarloaf ship-to), CO-2039 (Peachtree Container 2 need-by) and CO-2040 (TCC billing contact). One acknowledgement sent covering all three.'] ] });
const emailGroup = c => c.email ? changes.filter(x => x.email === c.email) : [];
const threadsFor = tab => threads.filter(t => tab === 'inbox' ? (t.assignee === ME && t.status !== 'closed') : t.status === tab).sort((a, b) => b.msgs[b.msgs.length-1][1] > a.msgs[a.msgs.length-1][1] ? 1 : -1);
const threadsOnPO = poId => threads.filter(t => t.po === poId || (t.pos || []).includes(poId) || (t.cos || []).some(id => changes.find(c => c.id === id)?.po === poId));

/* One email, four purchase orders (Alan's example, Nov 9). Luis wrote to Marlene's own address, so nothing reached the hub until she
   forwarded it. The hub unwraps the forward, files it under Luis, and answers once for all four. */
intake.push({ id:'IN-8', via:'fwd:marlene', received:'2026-10-26 08:12', from:'Luis Ortega (TCC)', subject:'TCC POs: Alder Park, Decatur Station, Emory Point, Kennesaw', attach:'4 PDFs', match:'TCC Interiors (existing)', result:'queued', link:null, links:['PO-4516','PO-4517','PO-4518','PO-4519'], thread:'T14',
  flags:['One email, four purchase orders', 'Sent to Marlene, not the hub', 'Decatur Station: need-by missing', 'Emory Point: need-by for Container 2 missing', 'Kennesaw: ship-to address missing', 'Delivery contact missing on three'], reply:'One acknowledgement covering all four, sent to Luis Ortega at 8:13 am' });
threads.push({ id:'T14', subject:'TCC POs: Alder Park, Decatur Station, Emory Point, Kennesaw', company:'tcc', contact:'ct4', assignee:'marlene', status:'awaiting', po:'PO-4516', pos:['PO-4516','PO-4517','PO-4518','PO-4519'], msgs:[
  ['them','2026-10-26 08:05','Marlene, four POs attached for the spring jobs. Alder Park is the one that matters most, first container needed Mar 15. I will get you dates on the rest as the schedules firm up.\n\nLuis', ['TCC-PO-2026-0511.pdf','TCC-PO-2026-0512.pdf','TCC-PO-2026-0513.pdf','TCC-PO-2026-0514.pdf']],
  ['system','2026-10-26 08:12','Forwarded in by Marlene at 8:12 am; Luis sent it to her address, not the hub. Unwrapped and filed under Luis Ortega (TCC). Four PDFs read as four purchase orders: PO-4516 Alder Park, PO-4517 Decatur Station, PO-4518 Emory Point and PO-4519 Kennesaw Commons, all in the queue.'],
  ['us','2026-10-26 08:13','Hi Luis, we received all four purchase orders and added them to your queue. Here is what each still needs before we can place it with the factory:\n\n1. Alder Park Apartments (PO 2026-0511): nothing from you. The acknowledgement follows within 48 hours.\n2. Decatur Station Lofts (PO 2026-0512): a need-by date, and who the driver should call on site.\n3. Emory Point Student Housing (PO 2026-0513): a need-by date for Container 2, and who the driver should call on site.\n4. Kennesaw Commons (PO 2026-0514): the ship-to address, and who the driver should call on site.\n\nReply to this email, or answer on your order page. To make Mar 15, Alder Park Container 1 must be placed by Nov 25.', null, 'Automatic reply'] ] });

/* What the hub does with mail that is not a new request from a customer (Nov 9): a copy of our own outbound email arriving by auto-CC
   is filed as ours, the same email arriving by two routes is kept once, and mail that matches no customer, vendor or order is set aside. */
intake.push(
  { id:'IN-9', via:'cc:marlene', received:'2026-10-23 15:05', from:'Marlene O. (Surface Edge)', subject:'Re: PO attached', attach:'none', match:'Thread T5 · unknown sender', result:'filed', link:null, thread:'T5', flags:['Copy of our own reply, sent from Outlook', 'Filed under Marlene in the thread'], reply:'None. It is ours.' },
  { id:'IN-10', via:'legacy', received:'2026-10-25 16:40', from:'Dana Whitfield (ILG)', subject:'Re: Fairway at Westchase – container 3', attach:'none (email body)', match:'ILG · PO-4471', result:'dup', link:null, thread:'T3', flags:['Same email as IN-3', 'Dana wrote to both addresses'], reply:'None. Already acknowledged once.' },
  { id:'IN-11', via:'cc:melissa', received:'2026-10-24 11:42', from:'Melissa R. (Surface Edge)', subject:'Re: November sales meeting agenda', attach:'none', match:'No customer, vendor or order', result:'ignored', link:null, flags:['Caught by auto-CC', 'Internal recipients only'], reply:'None' });

/* Where each message came from: email (five routes) or a message from a customer's order page; nothing else (Nov 9).
   The sixth element of a message holds the route, as 'route' or 'route:teammate'. */
const SRC = {
  direct: ['envelope', 'Email', () => 'sent to the hub address'],
  legacy: ['envelope', 'Email', () => `sent to ${HUB.legacy}, forwarded in`],
  cc:     ['envelope', 'Email', who => `sent from ${who}'s Outlook, copied in by auto-CC`],
  fwd:    ['envelope', 'Email', who => `forwarded in by ${who}`],
  hub:    ['envelope', 'Email', () => 'sent from the hub'],
  page:   ['chat-dots', 'Message', () => 'sent from the customer order page'],
};
const srcWho = k => TEAM[k] ? TEAM[k].split(' ')[0] : k ? k[0].toUpperCase() + k.slice(1) : 'a teammate';
const srcInfo = code => { const [k, who] = String(code || 'direct').split(':'); const s = SRC[k] || SRC.direct; return { k, who, icon:s[0], kind:s[1], how:s[2](srcWho(who)) }; };
const msgSrc = m => m[0] === 'system' ? null : m[5] || (m[0] === 'us' ? 'hub' : 'direct');
const viaCode = via => via === 'Message' ? 'page' : 'direct';
const srcIcon = code => { const s = srcInfo(code); return `<i class="bi bi-${s.icon} src-ico ${s.k === 'page' ? 'page' : ''}" title="${esc(s.kind)}: ${esc(s.how)}" role="img" aria-label="${esc(s.kind)}"></i>`; };
const srcLabel = code => { const s = srcInfo(code); return `<span class="src ${s.k === 'page' ? 'page' : ''}" title="${esc(s.kind)}: ${esc(s.how)}">${srcIcon(code)}${esc(s.kind)}</span>`; };
const srcLine = code => { const s = srcInfo(code); return `${srcLabel(code)} <span class="src-how">${esc(s.how)}</span>`; };
const MSG_SRC = { T3:['direct'], T7:['fwd:ryan'], T4:['legacy'], T8:['legacy'], T1:['fwd:isaac', null, 'hub'], T2:['legacy', null, 'hub'], T9:['hub', 'hub'], T5:['legacy', null, 'cc:marlene'],
  T6:['direct', null, 'cc:marlene', 'direct'], T11:['legacy', null, 'cc:melissa'], T12:['cc:ryan', 'direct'], T13:['direct'], T14:['fwd:marlene', null, 'hub'] };
Object.entries(MSG_SRC).forEach(([id, list]) => list.forEach((src, i) => { if (src) thread(id).msgs[i][5] = src; }));

/* ---------- milestone engine ---------- */
const CONTAINER_STAGES = ['Placed with factory', 'Production complete', 'Departed origin port', 'Arrived US port', 'Cleared and released', 'Delivered'];
const LTL_STAGES = ['Released to warehouse', 'Picked', 'Shipped', 'Delivered'];
/* Many containers stop at a Georgia warehouse and go on to the job by truck, sometimes weeks later (the "ship from" lines in the
   order matrix). And the last leg depends on how far the job is from the port or warehouse ("a radius out of each port", Oct 23):
   local uses the drayage number; regional and long haul have their own. */
Object.assign(C, { release: 2, legRegional: 5, legLong: 8 });
const BANDS = [['local', 'Local, under 150 miles'], ['regional', 'Regional, 150 to 500 miles'], ['long', 'Long haul, over 500 miles']];
const legDays = s => ({ regional: C.legRegional, long: C.legLong })[s.band] ?? C.drayage;
const stagesOf = s => s.type !== 'container' ? LTL_STAGES : s.via ? [...CONTAINER_STAGES.slice(0, 5), `At ${vendor(s.via).name}`, 'Delivered'] : CONTAINER_STAGES;
vendors.push({ id:'peach-3pl', name:'Peach State Logistics', roles:['Warehouse'], hq:'Pooler, GA', notes:'Third-party warehouse near the Georgia ports. Containers stop here and go on to jobs by truck, sometimes weeks later.', constraint:'pick' });
Object.assign(ship('S4'), { port:'Savannah', carrier:'coastal-dray', via:'peach-3pl', band:'long' });   // Fairway Container 4: through Georgia, then a truck to Houston
Object.assign(ship('S18'), { band:'regional' });                                                         // Sugarloaf Container 1: Savannah to Lawrenceville
/* After the ocean leg (purchasing, Oct 28): cleared and released 1 to 3 days, picked up from the port 2 to 4, delivered 1. Planned at the top of
   each range. The pickup wait comes out of the old clearance and drayage numbers, and the distance bands become driving days after pickup,
   so every direct delivery keeps the same total from port arrival. A truck leaving a warehouse has no port pickup to wait for. */
Object.assign(C, { clearance: 3, pickup: 4, drayage: 1, legRegional: 3, legLong: 6 });
function durations(s) {
  return s.type === 'container'
    ? [0, C.production, C.loadout, C.ocean[s.port] ?? 30, C.clearance, C.pickup + (s.via ? C.drayage : legDays(s)), ...(s.via ? [C.release + legDays(s)] : [])]
    : [0, C.pick, 1, C.ground];
}
const totalDays = s => durations(s).reduce((a, b) => a + b, 0);
/* Ship-by is the date the container departs the origin port to make the need-by (Ryan, Oct 28); the mill finishes production ahead of it.
   Purchasing sets it to the need-by minus 28 days for West Coast ports and minus 35 for Gulf and East Coast ports, on nearly every line of the open-PO sheet.
   A container that stops at a warehouse keeps the leg-by-leg count, since its need-by is at the job. */
const WEST_COAST = ['Los Angeles', 'Long Beach', 'Portland', 'Tacoma'];
Object.assign(C, { shipByWest: 28, shipByEast: 35 });
const afterSailDays = s => durations(s).slice(3).reduce((a, b) => a + b, 0);
const shipByDays = s => s.via ? afterSailDays(s) : WEST_COAST.includes(s.port) ? C.shipByWest : C.shipByEast;
function shipByDate(s) { if (s.type !== 'container' || !s.needBy) return null; return addDays(s.needBy, -shipByDays(s)); }
const productionBy = s => shipByDate(s) ? addDays(shipByDate(s), -(s.asap ? C.loadoutUrgent : C.loadout)) : null;
/* Days a container placed early is held back so it ships on its ship-by date instead of as soon as it can be made. */
function holdDays(s) {
  const sb = s.placedAt && !s.actual[2] && !(s.booking && s.booking.etd) ? shipByDate(s) : null; if (!sb) return 0;
  const ready = s.actual[1] ? d(s.actual[1]) : addDays(s.placedAt, durations(s)[1]);
  return Math.max(0, diffDays(sb, addDays(ready, durations(s)[2])));
}
/* A confirmed booking sets departure and port arrival until the actual dates are recorded. */
const bookedDate = (s, i) => (s.booking && { 2: s.booking.etd, 3: s.booking.eta }[i]) || null;
function milestones(s) {
  const names = stagesOf(s);
  const dur = durations(s);
  const start = s.placedAt || placeBy(s) || TODAY;
  const out = []; let cursor = d(start);
  names.forEach((name, i) => {
    if (i > 0) cursor = addDays(cursor, dur[i]);
    if (i === (s.actual[1] ? 2 : 1) && !s.actual[i]) cursor = addDays(cursor, holdDays(s));
    if (s.actual[i] || bookedDate(s, i)) cursor = d(s.actual[i] || bookedDate(s, i));
    out.push({ i, name, date: cursor, done: s.placedAt && i <= s.stage, now: s.placedAt && i === s.stage + 1, actual: !!s.actual[i] || (i === 0 && !!s.placedAt) });
    /* The next milestone's estimate has passed with nothing recorded: it cannot happen before today, so it and everything after it move. */
    if (out[i].now && !out[i].actual && cursor < TODAY) { out[i].due = cursor; out[i].overdue = diffDays(TODAY, cursor); out[i].date = cursor = TODAY; }
  });
  return out;
}
function placeBy(s) { return s.asap && !s.placedAt ? TODAY : s.needBy ? addDays(s.needBy, -totalDays(s)) : null; }
/* How a need-by reads: ASAP, a date (with where it came from, when that matters), or unknown. */
const needShort = s => s.asap ? 'ASAP' : s.needBy ? fmt(s.needBy) : null;
const afterText = s => { const n = s.needAfter.days; return `${n % 7 ? n + ' days' : n / 7 + ' weeks'} after ${ship(s.needAfter.ship).name} delivers`; };
const needNote = s => { const lines = [s.asap ? `As soon as it can be made and shipped; ${s.placedAt ? 'est.' : 'placed today it delivers'} ${fmt(eta(s))}` : null, s.needAfter ? (s.needBy ? afterText(s) : `${afterText(s)}; no date until ${ship(s.needAfter.ship).name} has one`) : null, s.requested && s.requested !== s.needBy ? `Customer PO asked for ${fmt(s.requested)}; we committed to this date` : null].filter(Boolean); return lines.map(l => `<div class="item-sub mt-1">${esc(l)}</div>`).join(''); };
function eta(s) { const m = milestones(s); return m[m.length - 1].date; }
const isDelivered = s => s.placedAt && s.stage === milestones(s).length - 1;
function health(s) {
  if (s.hold && !s.placedAt) return { k:'muted', t:'Held in queue' };
  if (isDelivered(s)) return { k:'good', t:'Delivered' };
  const od = overdueMs(s); if (od && !(s.needBy && diffDays(eta(s), s.needBy) > 0)) return { k:'warn', t:`${MS_SHORT[od.name] || od.name} ${od.overdue}d overdue` };
  if (!s.placedAt) {
    if (!s.needBy) return { k:'muted', t:'Need-by unknown' };
    const pb = placeBy(s), n = diffDays(pb, TODAY);
    if (n < 0 && !s.asap) return { k:'crit', t:`Place-by missed ${-n}d` };
    if (n <= 14) return { k:'warn', t: s.asap ? 'ASAP: place now' : `Place by ${fmt(pb)}` };
    return { k:'info', t:`Place by ${fmt(pb)}` };
  }
  if (!s.needBy) return { k:'muted', t:'Need-by unknown' };
  if (s.asap) return { k:'info', t:'ASAP' };
  const slip = diffDays(eta(s), s.needBy);
  if (slip > 0) return { k:'crit', t:`${slip}d late` };
  if (slip > -5 && !holdDays(s)) return { k:'warn', t:'Tight' };
  return { k:'good', t:'On track' };
}
const stageName = s => s.placedAt ? stagesOf(s)[s.stage] : 'Not placed';
const nextMs = s => milestones(s)[s.stage + 1] || null;
const overdueMs = s => milestones(s).find(m => m.overdue) || null;
const MS_SHORT = { 'Production complete':'Production', 'Departed origin port':'Departure', 'Arrived US port':'Port arrival', 'Cleared and released':'Release', 'Delivered':'Delivery', 'Picked':'Pick', 'Shipped':'Pickup' };
/* Who to ask when a milestone is overdue: the factory or warehouse, then the forwarder, then the last-leg carrier. */
const msVendor = (s, i) => vendor(s.type === 'container' ? [s.originCo, s.originCo, s.forwarder, s.forwarder, s.forwarder, s.carrier][i] : [s.originCo, s.originCo, s.carrier, s.carrier][i]);
/* Purchasing requests a booking two to four weeks before the sailing it wants, and the booking comes back one to five days later (Oct 28).
   So the request is timed from the planned sailing, and a request with nothing back after C.bookingBack days comes up to chase. */
const bookingBy = s => addDays(milestones(s)[2].date, -C.bookingLead);
const bookingLate = s => s.type === 'container' && s.placedAt && s.stage < 2 && !s.booking && !s.bookingRequested && bookingBy(s) < TODAY;
const bookingStuck = s => s.type === 'container' && !!s.bookingRequested && !s.booking && !s.actual[2] && diffDays(TODAY, s.bookingRequested) > C.bookingBack;
Object.assign(ship('S6'), { bookingRequested: '2026-10-19' });   // Lakeshore Container 2 finished Oct 10; the request went out Oct 19 and nothing has come back
/* Purchasing books urgent orders while they are still in production, and other jobs once production is done (Oct 28). An ASAP container plans
   C.loadoutUrgent days from production finished to sailing, so its booking request falls during production. Everything else plans C.loadout. */
const legsBookedAfterProduction = durations;
durations = s => { const dur = legsBookedAfterProduction(s); if (s.type === 'container' && s.asap) dur[2] = C.loadoutUrgent; return dur; };

/* ---------- derived ---------- */
function queueReasons(p) {
  const r = [];
  p.gate.filter(g => g[3] === 'pending').forEach(g => r.push(`${g[1]} (${g[2]})`));
  const sh = shipsOf(p.id); const unknown = sh.filter(s => !s.needBy).length;
  if (unknown) r.push(`Need-by date missing on ${unknown} of ${sh.length} shipments`);
  if (sh.some(s => /missing/i.test(s.dest))) r.push('Ship-to address missing');
  return r;
}
/* Why one unplaced shipment is still waiting: held, missing information, open paperwork on the order, or simply not due to be placed yet. */
function shipWaitingOn(s) {
  if (s.hold) return 'held';
  if (!s.needBy) return 'need-by date missing';
  if (/missing/i.test(s.dest)) return 'ship-to address missing';
  if (po(s.po).gate.some(g => g[3] === 'pending')) return 'paperwork';
  return `place by ${fmt(placeBy(s))}`;
}
function poHealth(p) {
  const hs = shipsOf(p.id).map(health);
  if (hs.some(h => h.k === 'crit')) return 'crit';
  if (hs.some(h => h.k === 'warn')) return 'warn';
  return p.lane === 'queue' ? 'muted' : 'good';
}
const PO_LABEL = { good:'On track', warn:'Watch', crit:'At risk', muted:'Queued' };
const done = new Set();
function nextActions() {
  const a = [];
  changes.filter(c => c.status === 'pending').forEach(c => a.push({ id:c.id, k:'info', t:`Review change request ${c.id} (${c.context.toLowerCase()})`, d:`${c.type} on ${coTarget(c).label} · ${c.from} → ${c.to}`, link:'changes', open:true }));
  shipments.filter(s => s.placedAt && !isDelivered(s)).forEach(s => steps(s).filter(x => x.due && x.key !== 'pickedUp').forEach(x => a.push({ id:`overdue-${x.key}-${s.id}`, k:'warn', t:x.key === 'proforma' ? `Ask the mill for the proforma on ${s.name} of ${po(s.po).job}` : `Ask for the arrival notice on ${s.name} of ${po(s.po).job}`, d:x.key === 'proforma' ? `Placed ${fmt(s.placedAt)}; the proforma usually comes back within ${C.proforma} days.` : `It reaches ${s.port} ${fmt(milestones(s)[3].date)}, and the forwarder sends the notice 4 to 7 business days ahead.`, link:'po-'+s.po.slice(3), btn:'Approve: ask for it', toast:x.key === 'proforma' ? 'Asked the mill for the proforma.' : `Asked ${s.forwarder ? vendor(s.forwarder).name : 'the forwarder'} for the arrival notice.` })));
  shipments.filter(s => !s.placedAt && s.needBy).forEach(s => { const h = health(s);
    if (h.k === 'crit' || h.k === 'warn') a.push({ id:'place-'+s.id, k:h.k, t:`Place ${s.name} of ${po(s.po).job} with ${s.origin}`, d:s.asap ? `ASAP on the customer's PO. Placed today, it delivers ${fmt(eta(s))}.` : h.k === 'crit' ? `Place-by date passed. Earliest delivery now ${fmt(addDays(TODAY, totalDays(s)))} against need-by ${fmt(s.needBy)}.` : `Last day to place and still make ${fmt(s.needBy)} is ${fmt(placeBy(s))}.`, link:'po-'+s.po.slice(3), btn:'Approve: place order', toast:`Factory PO drafted for ${s.name}. Ryan to send to ${s.origin}.` }); });
  shipments.filter(s => s.placedAt && s.needBy && !isDelivered(s) && diffDays(eta(s), s.needBy) > 0).forEach(s => a.push({ id:'late-'+s.id, k:'crit', t:`Tell ${cust(po(s.po).customer).name}: ${s.name} will arrive ${fmt(eta(s))}`, d:`${po(s.po).job} · need-by ${fmt(s.needBy)} · ${diffDays(eta(s), s.needBy)} days late. Offer stock from Wanke Georgia to start.`, link:'po-'+s.po.slice(3), btn:'Approve: send notice', toast:`Late notice sent to ${cust(po(s.po).customer).contact}, flagged "Action required".` }));
  pos.filter(p => !p.ack.sent && !p.ack.fromPurchasing).forEach(p => a.push({ id:'place-nav-'+p.id, k: diffDays(ackDue(p), TODAY) < 0 ? 'crit' : 'warn', t:`Enter ${p.job} in Navigator and send its acknowledgement to customer service`, d:`The customer's PO asks for the acknowledgement within 48 hours: due ${fmt(ackDue(p))}.`, link:'po-'+p.id.slice(3), btn:'Approve: mark done', fn:`act.ackFromPurchasing('${p.id}')` }));
  pos.filter(p => !p.ack.sent && p.ack.fromPurchasing).forEach(p => a.push({ id:'ack-'+p.id, k: diffDays(ackDue(p), TODAY) < 0 ? 'crit' : 'warn', t:`Send the acknowledgement for ${p.job}`, d:`Purchasing sent the Navigator copy ${fmt(p.ack.fromPurchasing)}. The customer's PO asks for it within 48 hours: due ${fmt(ackDue(p))}. Check it against the order summary before it goes.`, link:'po-'+p.id.slice(3), btn:'Approve: send', fn:`act.ackSend('${p.id}')` }));
  pos.filter(p => p.ack.sent && !p.ack.signed && diffDays(TODAY, p.ack.sent) > 2).forEach(p => a.push({ id:'acksign-'+p.id, k:'info', t:`Chase the signed acknowledgement for ${p.job}`, d:`Sent ${fmt(p.ack.sent)}. The factory order waits for the signature.`, link:'po-'+p.id.slice(3), btn:'Approve: send reminder', toast:`Reminder sent to ${cust(p.customer).contact}.` }));
  pos.filter(p => p.lane === 'queue').forEach(p => { const r = queueReasons(p); if (!r.length) return;
    const waitingOn = p.gate.some(g => g[3] === 'pending' && g[2] === 'Customer') || shipsOf(p.id).some(s => !s.needBy);
    a.push({ id:'remind-'+p.id, k:'muted', t:waitingOn ? `Remind ${cust(p.customer).name} what we still need on ${p.job}` : `Internal items open on ${p.job}`, d:r.join(' · '), link:'po-'+p.id.slice(3), btn: waitingOn ? 'Approve: send reminder' : null, open: !waitingOn, toast:`Reminder sent to ${cust(p.customer).contact} with ${r.length} open item${r.length>1?'s':''} and a link to their order page.` }); });
  threads.filter(t => t.status === 'open').forEach(t => { const last = t.msgs.filter(m => m[0] === 'them').slice(-1)[0]; a.push({ id:'draft-'+t.id, k:'info', t:`Reply to ${t.contact ? contact(t.contact).name : 'sender'}: ${t.subject}`, d:`They wrote ${last ? fmt(last[1].slice(0, 10)) : 'recently'}: "${(last ? last[2] : '').replace(/\s+/g, ' ').slice(0, 110)}…" Draft a reply in the thread is one click away.`, link:'chat-'+t.id, open:true }); });
  shipments.filter(s => s.placedAt && s.stage === 1 && s.type === 'container').forEach(s => a.push({ id:'stop-'+s.id, k:'info', t:`"Stop us or it ships": ${s.name} of ${po(s.po).job} departs ${fmt(milestones(s)[2].date)}`, d:`Standing notice ${C.stopUsDays} days before departure. No reply means it ships.`, link:'po-'+s.po.slice(3), btn:'Approve: send notice', toast:'Departure notice sent. Customer has until departure to change.' }));
  shipments.filter(s => s.placedAt && !isDelivered(s) && overdueMs(s)).forEach(s => { const m = overdueMs(s), v = msVendor(s, m.i); a.push({ id:'overdue-'+s.id, k:'warn', t:`Check on ${s.name} of ${po(s.po).job}: ${(MS_SHORT[m.name] || m.name).toLowerCase()} not recorded`, d:`Estimated ${fmt(m.due)}; nothing recorded ${m.overdue} day${m.overdue > 1 ? 's' : ''} later. Later dates now count from today.`, link:'po-'+s.po.slice(3), btn:'Approve: ask for status', toast:`Status request sent to ${v ? esc(v.name) : 'the vendor'}.` }); });
  shipments.filter(bookingLate).forEach(s => a.push({ id:'book-'+s.id, k:'warn', t:`Request a booking for ${s.name} of ${po(s.po).job}`, d:`Should have gone out by ${fmt(bookingBy(s))}, ${C.bookingLead} days before it sails ${fmt(milestones(s)[2].date)}. Bookings come back within about ${C.bookingBack} days.`, link:'po-'+s.po.slice(3), btn:'Approve: request booking', fn:`act.requestBooking('${s.id}')` }));
  shipments.filter(bookingStuck).forEach(s => a.push({ id:'book-chase-'+s.id, k:'warn', t:`Chase the booking for ${s.name} of ${po(s.po).job}`, d:`Requested ${fmt(s.bookingRequested)}, nothing back after ${diffDays(TODAY, s.bookingRequested)} days. Planned to sail ${fmt(milestones(s)[2].date)}.`, link:'po-'+s.po.slice(3), btn:'Approve: ask the forwarder', toast:`Asked ${s.forwarder ? esc(vendor(s.forwarder).name) : 'the forwarder'} where the booking for ${s.name} stands.` }));
  customers.filter(statusDue).forEach(c => { const pc = contactsOf(c.id).find(x => x.primary), n = openShipsOf(c.id).length; a.push({ id:'status-'+c.id, k:'info', t:`Send ${c.name} their open order status`, d:`${n} open shipment${n === 1 ? '' : 's'}. ${c.statusSent ? `Last sent ${fmt(c.statusSent)}` : 'Never sent'}; it goes every ${C.standingEmailDays} days and asks ${pc ? pc.name.split(' ')[0] : 'the contact'} to confirm the need-by dates.`, link:'customer-'+c.id, btn:'Approve: send', fn:`act.statusSend('${c.id}')` }); });
  shipments.filter(s => s.appt && s.appt.status === 'unreachable' && !s.appt.notified && !isDelivered(s)).forEach(s => { const cr = vendor(s.appt.carrier), who = s.delivery.name.split(',')[0]; a.push({ id:'unreach-'+s.id, k:'crit', t:`${cr.name} cannot reach ${who} to deliver ${s.name} of ${po(s.po).job}`, d:`${s.appt.attempts.length} calls since ${fmt(s.appt.attempts[0])}, no answer. ${who} needs ${s.appt.notice} hours' notice and est. delivery is ${fmt(eta(s))}. A truck sent without an appointment comes back as a redelivery charge.`, link:'po-'+s.po.slice(3), btn:'Approve: notify customer', fn:`act.notifyUnreachable('${s.id}')` }); });
  return a.filter(x => !done.has(x.id));
}

/* ---------- routing & state ---------- */
let route = 'today';
/* One index.html per section, so each section has its own path (Pinpoint files pins by pathname). The view inside a
   section stays in the hash, and a link to a route in another section becomes a page change. */
const SECTION = document.body.dataset.section || 'dashboard';
const ROOT = new URL('.', document.currentScript.src).href;
const SECTIONS = { dashboard:['', 'today'], todo:['todo/', 'todo'], feed:['feed/', 'feed'], orders:['orders/', 'orders-production'], chats:['chats/', 'chats-inbox'], vendors:['vendors/', 'vendors'], customers:['customers/', 'customers'], contacts:['contacts/', 'contacts'], changes:['changes/', 'changes'], constraints:['constraints/', 'settings'], email:['email/', 'email'], portal:['portal/', 'portal'] };
function sectionOf(r) {
  if (!r || r === 'today') return 'dashboard';
  if (r === 'settings') return 'constraints';
  if (r === 'email') return 'email';
  if (r.startsWith('todo')) return 'todo';
  if (r.startsWith('feed')) return 'feed';
  if (r.startsWith('portal')) return 'portal';
  if (r === 'intake' || r === 'new-po' || r.startsWith('orders') || /^po-\d+/.test(r) || r.startsWith('ship-')) return 'orders';
  if (r.startsWith('chat')) return 'chats';
  if (r.startsWith('vendor') || r === 'forecast') return 'vendors';
  if (r.startsWith('customer')) return 'customers';
  if (r.startsWith('contact')) return 'contacts';
  if (r.startsWith('changes')) return 'changes';
  return 'dashboard';
}
const normalizeRoute = r => r === 'orders' ? 'orders-production' : r;
const href = r => { r = normalizeRoute(r); return ROOT + SECTIONS[sectionOf(r)][0] + '#' + r; };
const go = r => { r = normalizeRoute(r); if (sectionOf(r) === SECTION) location.hash = r; else { saveState(); location.href = href(r); } };
const routeFromHash = () => normalizeRoute(decodeURIComponent(location.hash.slice(1))) || SECTIONS[SECTION][1];
window.addEventListener('hashchange', () => { route = routeFromHash(); if (sectionOf(route) !== SECTION) { location.replace(href(route)); return; } render(); });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const r = normalizeRoute(a.getAttribute('href').slice(1)); if (!r || sectionOf(r) === SECTION) return;
  e.preventDefault(); saveState(); location.href = href(r);
});

/* Every section is a fresh page load, so edits to the sample data (approvals, replies, lead times, who you are viewing as)
   ride along in sessionStorage and are merged back in by id. "Reset sample data" in the user menu clears them. */
const STATE_KEY = 'se-state-2';
let resetting = false;
const stores = () => ({ customers, vendors, contacts, pos, shipments, changes, intake, threads, C, LINES, T, navOpen, draftStats, done:[...done], openShips:[...openShips], ME, portalCustomer, lastChatTab });
function saveState() { if (resetting) return; try { sessionStorage.setItem(STATE_KEY, JSON.stringify(stores())); } catch (e) {} }
function hydrate() {
  let s = null; try { s = JSON.parse(sessionStorage.getItem(STATE_KEY)); } catch (e) {} if (!s) return;
  const merge = (target, saved) => { if (!saved) return; const byId = new Map(target.map(x => [x.id, x])); target.splice(0, target.length, ...saved.map(x => byId.has(x.id) ? Object.assign(byId.get(x.id), x) : x)); };
  [[customers, s.customers], [vendors, s.vendors], [contacts, s.contacts], [pos, s.pos], [shipments, s.shipments], [changes, s.changes], [intake, s.intake], [threads, s.threads]].forEach(([t, v]) => merge(t, v));
  pos.filter(p => !Object.getOwnPropertyDescriptor(p, 'lane')).forEach(defineLane);
  [[C, s.C], [LINES, s.LINES], [T, s.T], [navOpen, s.navOpen], [draftStats, s.draftStats]].forEach(([t, v]) => v && Object.assign(t, v));
  (s.done || []).forEach(x => done.add(x)); if (s.openShips) { openShips.clear(); s.openShips.forEach(x => openShips.add(x)); }
  if (s.ME) ME = s.ME; if (s.portalCustomer) portalCustomer = s.portalCustomer; if (s.lastChatTab) lastChatTab = s.lastChatTab;
}
const isPortal = () => route.startsWith('portal');
let portalCustomer = 'tcc';
const pr = { key:null, sent:{} };   // the request form open on the customer page, and the ones already sent
let renaming = null;
let q = '';
let groupBy = 'order';
const openShips = new Set(shipments.filter(s => s.placedAt && !isDelivered(s)).map(s => s.id));
let coTab = 'pending';
let coContext = 'All';
let coSort = 'newest';
const navOpen = {};

/* ---------- toasts (Bootstrap) ---------- */
function toast(msg) {
  const c = document.getElementById('toasts'); const el = document.createElement('div');
  el.className = 'toast text-bg-dark border-0'; el.setAttribute('role', 'status');
  el.innerHTML = `<div class="d-flex"><div class="toast-body">${msg}</div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
  c.appendChild(el);
  if (window.bootstrap) { el.addEventListener('hidden.bs.toast', () => el.remove()); bootstrap.Toast.getOrCreateInstance(el, { delay: 4000 }).show(); }
  else { el.classList.add('show'); setTimeout(() => el.remove(), 4000); }
}

/* ---------- change request replies ----------
   Every decision emails the requester, and the team reads the email before it goes (Nov 9).
   Requests split from one email are answered in one reply, once all of them are decided. */
const crKind = c => ['Customer', 'Contact'].includes(c.context) || /ship-to|delivery contact|billing|contact/i.test(c.type) ? 'info' : 'schedule';
const CR_KIND = { info:['Information', 'Addresses, contacts and billing. Record updates, usually a quick yes.'], schedule:['Schedule', 'Dates, quantities and lead times. These move production or freight, so purchasing looks first.'] };
const coDated = c => !!c.ship && /need-by|pull in|push/i.test(c.type);
const coThread = c => thread(c.thread) || threads.find(t => t.co === c.id || (t.cos || []).includes(c.id)) || null;
const nextCoId = () => 'CO-' + (Math.max(...changes.map(c => Number(c.id.slice(3)))) + 1);
function coLine(c, status) {
  const label = coTarget(c).label, dated = coDated(c);
  if (status === 'approved') return dated ? `${label} is confirmed for ${c.to}${/unknown|asap/i.test(c.from) ? '' : `, moved from ${c.from}`}. Your order page shows the new date.` : `Done: ${c.type.toLowerCase()} for ${label}. It now reads: ${c.to}.`;
  if (status === 'modified') return `We cannot do ${c.to} for ${label} as asked. What we can do instead: ____`;
  return `We looked at this request for ${label} (${c.from} → ${c.to}) and cannot make it work: ____ The confirmed ${dated ? 'date stays' : 'details stay'} as ${dated ? 'it was' : 'they were'}${dated && !/unknown/i.test(c.from) ? `, ${c.from}` : ''}.`;
}
function coReply(c, status, line) {
  const group = emailGroup(c).length > 1 ? emailGroup(c) : [c], t = coThread(c);
  const lines = group.map(x => x === c ? (line ?? c.replyText ?? coLine(c, status)) : x.status === 'pending' ? null : (x.replyText || coLine(x, x.status))).filter(Boolean);
  return { to: whoSaid(c), from: sendAs(ME), subject: t ? `Re: ${t.subject.replace(/^(Re|FW): /i, '')}` : `${c.type}: ${coTarget(c).label}`,
    body: `Hi ${whoSaid(c).split(' ')[0]},\n\n${lines.length > 1 ? lines.map((l, i) => `${i + 1}. ${l}`).join('\n') : lines[0]}\n\n${TEAM[ME].split(' ')[0]}` };
}
function postCoReply(c) {
  const group = emailGroup(c), held = group.filter(x => x.status === 'pending').length;
  if (group.length > 1 && held) return { held };
  const r = coReply(c, c.status), m = ['us', nowStamp(), r.body, null, `${TEAM[ME]} · change request reply`, 'hub'];
  let t = coThread(c);
  if (t) { t.msgs.push(m); t.status = 'awaiting'; t.unread = false; t.draftShown = false; t.draftDismissed = true; }
  else { const co = c.po ? cust(po(c.po).customer) : company(c.target), ct = co ? contactsOf(co.id).find(x => whoSaid(c).includes(x.name)) : null;
    t = { id:newThreadId(), subject:r.subject, company: co ? co.id : null, contact: ct ? ct.id : null, assignee:ME, status:'awaiting', po:c.po || null, co:c.id, msgs:[m] }; threads.unshift(t); c.thread = t.id; }
  return { held:0 };
}
let coPanel = null;   // the change request whose reply is open: { id, mode }
function coPanelHtml(c) {
  if (!coPanel || coPanel.id !== c.id || c.status !== 'pending') return '';
  const mode = coPanel.mode, r = coReply(c, mode, coLine(c, mode)), others = emailGroup(c).filter(x => x !== c).length;
  const verb = { approved:'Approve', modified:'Modify', rejected:'Reject' };
  return `<div class="co-reply">
    <div class="d-flex justify-content-between align-items-center gap-2 flex-wrap"><div class="btn-group btn-group-sm" role="group" aria-label="Decision">${Object.keys(verb).map(k => `<button type="button" class="btn ${k === mode ? 'btn-secondary' : 'btn-outline-secondary'}" onclick="act.coOpen('${c.id}','${k}')">${verb[k]}</button>`).join('')}</div><span class="item-sub">What ${esc(r.to.split(' ')[0])} receives</span></div>
    <div class="email"><div class="hd">To: ${esc(r.to)} · From: ${esc(r.from)} · Subject: ${esc(r.subject)}</div><p>Hi ${esc(r.to.split(' ')[0])},</p>
      <label class="visually-hidden" for="coline-${c.id}">Reply</label><textarea class="form-control form-control-sm my-2" id="coline-${c.id}" rows="3">${esc(coLine(c, mode))}</textarea><p>${esc(TEAM[ME].split(' ')[0])}</p></div>
    ${others ? `<div class="item-sub">Goes out as one reply with the other ${others} request${others > 1 ? 's' : ''} from the same email, once all of them are decided.</div>` : ''}
    ${mode === 'approved' ? '' : `<div class="item-sub">${mode === 'modified' ? 'Say what we can do instead. The confirmed date or detail stays as it is until they agree.' : 'Give the reason. Nothing on the order changes.'}</div>`}
    <div class="d-flex justify-content-end gap-2"><button class="btn btn-sm btn-outline-secondary" onclick="act.coClose()">Cancel</button><button class="btn btn-sm btn-primary" onclick="act.coSend('${c.id}')"><i class="bi bi-send me-1"></i>${verb[mode]} and send</button></div></div>`;
}
/* What a date request from the order page would mean, written for the team. A customer never sees this (Nov 9: no automatic no). */
function coImpact(s, date) {
  const pb = addDays(date, -totalDays(s));
  if (s.placedAt) { const gap = diffDays(eta(s), date); return gap > 0 ? `${s.name} is already placed (${fmt(s.placedAt)}) and is estimated to deliver ${fmt(eta(s))}, ${gap} days after the date asked for. Sooner would mean stock from a Wanke warehouse at a different price plus freight. Check with Rob before answering.` : `${s.name} is already placed (${fmt(s.placedAt)}) and is estimated to deliver ${fmt(eta(s))}, ${-gap} days ahead of the date asked for, so it would be held or stored. Recommend: approve.`; }
  return pb < TODAY ? `Not placed yet. To make ${fmt(date)} it had to be placed by ${fmt(pb)}; placed today it delivers ${fmt(addDays(TODAY, totalDays(s)))}. Sooner would mean warehouse stock at a different price plus freight. Check with Rob before answering.` : `Not placed yet, so nothing at the mill changes. The place-by date would be ${fmt(pb)}. Recommend: approve.`;
}

/* ---------- actions ---------- */
const act = {
  completeAction(id, msg) { done.add(id); toast(`<b>Done.</b> ${msg}`); render(); },
  decideCO(id, status, opts = {}) {
    const c = changes.find(x => x.id === id); if (!c || c.status !== 'pending') return;
    if (opts.line != null) c.replyText = opts.line;
    c.status = status; c.note = `You · ${fmt(TODAY)}`; c.decidedAt = iso(TODAY);
    const who = whoSaid(c); let did = '', extra = '';
    if (status === 'approved') {
      if (c.ship) {
        const s = ship(c.ship);
        if (c.pendingDate) s.needBy = c.pendingDate;
        else if (c.type === 'Set need-by') s.needBy = '2027-09-01';
        else if (c.type === 'Push need-by') s.needBy = '2027-02-15';
        else if (c.type === 'Pull in') s.needBy = '2026-11-10';
        s.asap = false; delete s.needAfter;
        did = 'Milestones recalculated.';
      } else if (c.id === 'CO-2034') { C.production = 52; extra = ' Production constraint set to 52 days. Every Daizhin place-by date moved 7 days earlier.'; }
      else if (c.id === 'CO-2035') { contact('ct1').primary = false; contact('ct2').primary = true; extra = ' Marcus Hale is now the primary ILG contact.'; }
      else {
        if (c.setDest) shipsOf(c.po).filter(s => /missing/i.test(s.dest)).forEach(s => { s.dest = c.setDest; });
        if (c.setGate) { const g = po(c.po).gate.find(x => x[0] === c.setGate); if (g) g[3] = 'done'; }
      }
    }
    const sent = postCoReply(c);
    const told = sent.held ? `${who} gets one reply once the other ${sent.held} from the same email ${sent.held === 1 ? 'is' : 'are'} decided.` : `The reply to ${who} is in the thread.`;
    if (c.po) po(c.po).activity.push([iso(TODAY), `${c.id} ${status}. ${did} ${sent.held ? 'Reply held until the rest of that email is decided.' : `${who} notified.`}`.replace(/\s+/g, ' ')]);
    coPanel = null;
    if (!opts.quiet) { toast(`<b>${c.id} ${status}.</b>${extra} ${did} ${esc(told)}`); render(); }
  },
  coOpen(id, mode) { coPanel = { id, mode }; renderMain(); if (mode !== 'approved') setTimeout(() => { const el = document.getElementById('coline-' + id); if (el) { el.focus(); const i = el.value.indexOf('____'); if (i >= 0) el.setSelectionRange(i, i + 4); } }, 0); },
  coClose() { coPanel = null; renderMain(); },
  coSend(id) {
    const el = document.getElementById('coline-' + id), line = (el?.value || '').trim(), mode = coPanel ? coPanel.mode : 'approved';
    if (!line || line.includes('____')) { toast(mode === 'modified' ? 'Say what we can do instead first.' : mode === 'rejected' ? 'Give the reason first.' : 'Write the reply first.'); el?.focus(); return; }
    act.decideCO(id, mode, { line });
  },
  approveInfo(ids) {
    const list = ids.split(',').filter(Boolean); list.forEach(id => act.decideCO(id, 'approved', { quiet:true }));
    toast(`<b>${list.length} information request${list.length === 1 ? '' : 's'} approved.</b> The records are updated and each requester has a reply in their thread.`); render();
  },
  gate(poId, key, status) {
    const p = po(poId); const g = p.gate.find(x => x[0] === key); g[3] = status;
    p.activity.push([iso(TODAY), status === 'over' ? `${g[1]} overridden by Rob: "Proceed, I'll get it." Logged.` : `${g[1]} marked complete.`]);
    if (!p.gate.some(x => x[3] === 'pending') && shipsOf(poId).some(s => s.needBy)) toast(`<b>Checklist complete.</b> Dated shipments on ${poId} can be placed; the order moves to Production with the first one.`);
    else toast(status === 'over' ? '<b>Override logged.</b> Visible on the order permanently.' : '<b>Checklist updated.</b>');
    render();
  },
  /* The customer's one way to ask. Nothing is checked against lead times and nothing on the order changes: it becomes a thread,
     and a change request too when it carries a date or answers something we asked for. */
  prOpen(key) { pr.key = pr.key === key ? null : key; delete pr.sent[key]; renderMain(); setTimeout(() => document.getElementById(key.startsWith('date') ? 'pr-date' : 'pr-text')?.focus(), 0); },
  prSend(key) {
    const [kind, a, b] = key.split('|'), text = (document.getElementById('pr-text')?.value || '').trim(), date = document.getElementById('pr-date')?.value || '';
    const s = kind === 'date' ? ship(a) : ship(document.getElementById('pr-ship')?.value || '') || null, p = po(kind === 'date' ? s.po : a); if (!p) return;
    if (!text && !date) { toast(kind === 'date' ? 'Pick a date, or tell us what you know so far.' : 'Write a line first.'); document.getElementById(kind === 'date' ? 'pr-date' : 'pr-text')?.focus(); return; }
    if (date && !s) { toast('Pick which shipment the date is for.'); document.getElementById('pr-ship')?.focus(); return; }
    const c = cust(p.customer), who = c.contact, tid = newThreadId(), stamp = nowStamp(), moving = s && s.needBy && !s.asap;
    const ask = kind === 'date' ? `Need-by date for ${s.name}` : kind === 'addr' ? 'Ship-to address' : kind === 'gate' ? p.gate.find(g => g[0] === b)[1] : null;
    const said = [date ? `${moving ? 'Please move' : 'Need-by for'} ${s.name} ${moving ? 'to' : 'is'} ${fmtLong(date)}.` : '', text].filter(Boolean).join('\n\n');
    let co = null; const open = f => { co = { id:nextCoId(), po:p.id, by:`Customer · ${who} (${c.name})`, via:'Message', received:iso(TODAY), status:'pending', thread:tid, ...f }; changes.unshift(co); };
    if (date) open({ context:'Shipment', ship:s.id, type: moving ? (d(date) < d(s.needBy) ? 'Pull in' : 'Push need-by') : 'Set need-by', from: s.asap ? 'ASAP' : s.needBy ? fmtLong(s.needBy) : 'Unknown', to:fmtLong(date), pendingDate:date, impact:coImpact(s, date) });
    else if (kind === 'addr') open({ context:'Order', type:'Set ship-to address', from:'Missing', to:text, setDest:`Job site, ${text}`, impact:'Fills the missing ship-to on this order. Recommend: approve.' });
    else if (kind === 'gate' && b === 'delivery') open({ context:'Order', type:'Delivery contact', from:'Missing', to:text, setGate:'delivery', impact:'Who the carrier calls to set the delivery appointment. Recommend: approve, then add it to each shipment.' });
    const from = `Sent from the order page by ${who}${ask ? `, answering "${ask}"` : ''}.`;
    threads.unshift({ id:tid, subject:`${p.job}: ${ask || said.split(/[.?!\n]/)[0].slice(0, 60)}`, company:c.id, contact:(contactsOf(c.id).find(x => x.primary) || {}).id || null, assignee:accountOwner(c.id), status:'open', po:p.id, unread:true, ...(co ? { co:co.id } : {}),
      msgs:[['them', stamp, said, null, null, 'page'], ['system', stamp, co ? `${from} ${co.id} opened for review. The page told them it is under review; nothing on the order changes until someone decides.` : `${from} No date or record change was read from it. Reply, or create a change request if it is one.`]] });
    p.activity.push([iso(TODAY), `${who} sent ${co ? 'a change request' : 'a message'} from the order page${s ? ` about ${s.name}` : ''}.${co ? ` ${co.id} opened for review.` : ''}`]);
    pr.sent[key] = true; pr.key = key;
    toast('<b>Received.</b> It is under review, and we will get back to you by email.'); render();
  },
  prConfirm() { const c = cust(portalCustomer); c.datesConfirmed = { at:iso(TODAY), by:c.contact }; toast('<b>Thank you.</b> Your Surface Edge team can see the dates are confirmed.'); render(); },
  rename(shipId) { renaming = shipId; render(); setTimeout(() => document.getElementById('rn-' + shipId)?.focus(), 0); },
  saveName(shipId) {
    const v = (document.getElementById('rn-' + shipId)?.value || '').trim(); const s = ship(shipId);
    if (v && v !== s.name) { po(s.po).activity.push([iso(TODAY), `Shipment "${s.name}" renamed to "${v}".`]); s.name = v; toast(`<b>Renamed.</b> Now "${esc(v)}".`); }
    renaming = null; render();
  },
  cancelRename() { renaming = null; render(); },
  remind(poId) { toast(`<b>Reminder sent</b> to ${cust(po(poId).customer).contact} with a link to their order page.`); },
  hold(shipId) { const s = ship(shipId); s.hold = !s.hold; po(s.po).activity.push([iso(TODAY), `${s.name} ${s.hold ? 'held in the queue' : 'released from hold'} by Ryan.`]); toast(s.hold ? `<b>${esc(s.name)} held.</b> It stays in the queue and drops out of the place-by actions until you release it.` : `<b>${esc(s.name)} released.</b> It will be proposed for placement when it is due.`); render(); },
  requestBooking(sid) { const s = ship(sid); s.bookingRequested = iso(TODAY); po(s.po).activity.push([iso(TODAY), `Booking requested for ${s.name}, to sail ${fmt(milestones(s)[2].date)}.`]); toast(`<b>Booking requested</b> for ${esc(s.name)}. If nothing comes back in ${C.bookingBack} days, it comes up to chase.`); render(); },
  toggleLead(id) { const c = cust(id); c.showLeadTimes = !c.showLeadTimes; toast(`<b>${c.name}:</b> lead times ${c.showLeadTimes ? 'visible' : 'hidden'} on their order page.`); render(); },
  setC(key, val, port) { const n = Number(val); if (isNaN(n)) return; if (port) C.ocean[port] = n; else C[key] = n; render(); },
  portalCustomer(id) { portalCustomer = id; render(); },
  intakeResolve(id) { intake.find(x => x.id === id).result = 'resolved'; toast('<b>Marked handled.</b> Sender asked for an unlocked PDF.'); render(); },
  intakeRescue(id) { const i = intake.find(x => x.id === id); i.result = 'review'; i.flags = ['Marked order related by ' + TEAM[ME].split(' ')[0]]; toast('<b>Moved to Needs a human.</b> Match it to a customer or an order.'); render(); },
  ackPreview(poId) { ackOpen = ackOpen === poId ? null : poId; render(); },
  ackFromPurchasing(poId) { const p = po(poId); p.ack.fromPurchasing = iso(TODAY); p.activity.push([iso(TODAY), 'Entered in Navigator; the acknowledgement went to customer service.']); toast('<b>Recorded.</b> The Navigator acknowledgement is with customer service to send.'); render(); },
  ackSend(poId) { const p = po(poId); p.ack.sent = iso(TODAY); ackOpen = null; done.add('ack-' + poId); p.activity.push([iso(TODAY), `Acknowledgement sent to ${cust(p.customer).contact} for signature.`]); toast(`<b>Acknowledgement sent</b> to ${esc(cust(p.customer).contact)}. The factory order waits for the signature.`); render(); },
  ackSigned(poId) { const p = po(poId); p.ack.signed = iso(TODAY); const g = p.gate.find(x => x[0] === 'ack'); if (g) g[3] = 'done'; p.activity.push([iso(TODAY), `Signed acknowledgement received from ${cust(p.customer).contact}.`]); toast('<b>Signed acknowledgement recorded.</b>'); render(); },
  stub(msg) { toast(msg); },
  search(v) { q = v.toLowerCase(); renderMain(); const el = document.getElementById('q'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } },
  toggleNav(k) {
    const el = document.querySelector(`.nav-group[data-group="${k}"]`); const opening = el ? !el.classList.contains('open') : !navOpen[k];
    navOpen[k] = opening; const g = NAV.find(n => n.id === k);
    if (opening && g && g.children && !g.children.some(ch => ch.id === activeNav())) { go(g.children[0].id); return; }
    renderSidebar();
  },
  tool(key, val) { T[key] = val; if (key === 'groupBy') groupBy = val; if (key === 'coContext') coContext = val; if (key === 'coSort') coSort = val; renderMain(); },
  coTab(v) { go(v === 'pending' ? 'changes' : 'changes-' + v); },
  setPrimary(id) { const c = contact(id); contactsOf(c.company).forEach(x => x.primary = false); c.primary = true; toast(`<b>${esc(c.name)}</b> is now the primary contact for ${esc(company(c.company).name)}.`); render(); },
  reply(tid, fromDraft) {
    const t = thread(tid); const el = document.getElementById('reply-' + tid); const body = (el?.value || '').trim();
    if (!body) { toast('Write a reply first.'); el?.focus(); return; }
    const edited = fromDraft && body !== t.draft.trim(); if (fromDraft) draftStats[edited ? 'edited' : 'sentAsIs']++;
    t.msgs.push(['us', nowStamp(), body, null, fromDraft ? `${TEAM[ME]} · drafted by system${edited ? ', edited' : ''}` : TEAM[ME], 'hub']);
    t.status = 'awaiting'; t.unread = false; t.draftShown = false;
    toast(`<b>Sent.</b> Emailed to ${t.contact ? esc(contact(t.contact).name) : 'the sender'} from ${sendAs(ME)}. The thread moved to Awaiting reply.`); render();
  },
  draftReply(tid) { const t = thread(tid); draftStats.requested++; if (!t.draft) { toast('<b>Prototype.</b> A draft from the order, the change request and this thread would appear here.'); return; } t.draftShown = true; t.draftDismissed = false; render(); setTimeout(() => document.getElementById('reply-' + tid)?.focus(), 0); },
  discardDraft(tid) { thread(tid).draftDismissed = true; draftStats.discarded++; render(); },
  theme() { themePref = { auto:'light', light:'dark', dark:'auto' }[themePref]; try { localStorage.setItem('se-theme', themePref); } catch (e) {} applyTheme(); renderMain(); toast(`<b>${THEME_UI[themePref][1].replace('Theme: ', '')}</b> theme.`); },
  toggleShip(id) { openShips.has(id) ? openShips.delete(id) : openShips.add(id); renderMain(); },
  toggleDesc() { openDesc.has(route) ? openDesc.delete(route) : openDesc.add(route); renderMain(); },
  feedMore() { feedLimit += 40; renderMain(); },
  perfMode(m) { perf.mode = m; renderMain(); },
  perfNav(dir) { if (perf.mode === 'weekly') { perf.month += dir; if (perf.month < 0) { perf.month = 11; perf.year--; } if (perf.month > 11) { perf.month = 0; perf.year++; } } else perf.year += dir; if (perf.year < 2024) perf.year = 2024; renderMain(); },
  expandAll(poId, open) { shipsOf(poId).forEach(s => open ? openShips.add(s.id) : openShips.delete(s.id)); renderMain(); },
  saveShip(id) {
    const s = ship(id); const p = po(s.po); const v = k => document.getElementById('f-' + k)?.value ?? '';
    const before = { ...s }; const changed = [];
    const name = v('name').trim() || s.name; if (name !== s.name) { changed.push(`renamed "${s.name}" → "${name}"`); s.name = name; }
    const type = v('type'); if (type && type !== s.type) { changed.push(`kind → ${type === 'container' ? 'ocean container' : 'LTL / pallet'}`); s.type = type; s.actual = {}; }
    const sq = Number(v('sqft')); if (sq > 0 && sq !== s.sqft) { changed.push(`quantity ${before.sqft.toLocaleString()} → ${sq.toLocaleString()} sq ft`); s.sqft = sq; }
    /* Need-by: ASAP box, a typed date, or (left blank) the relative rule it already has. A date or ASAP replaces the rule. */
    const asap = !!document.getElementById('f-asap')?.checked, nb = v('needby') || null;
    const nbWas = s.asap ? 'ASAP' : s.needAfter ? 'rule' : s.needBy, nbNow = asap ? 'ASAP' : nb || (s.needAfter ? 'rule' : null);
    const nbText = x => x === 'ASAP' ? 'ASAP' : x === 'rule' ? afterText(s) : x ? fmt(x) : 'unknown';
    if (nbNow !== nbWas) { changed.push(`need-by ${nbText(nbWas)} → ${nbText(nbNow)}`); s.asap = asap; if (asap || nb) delete s.needAfter; if (!asap) s.needBy = nb; }
    const oc = v('origin'); if (oc && oc !== s.originCo) { changed.push(`origin → ${vendor(oc).name}`); s.originCo = oc; s.origin = ORIGIN_LABEL[oc] || vendor(oc).name; }
    const port = v('port') || null; if (port !== s.port) { changed.push(`port → ${port || 'none'}`); s.port = port; }
    const dest = v('dest').trim(); if (dest && dest !== s.dest) { changed.push(`destination → ${dest}`); s.dest = dest; }
    const via = s.type === 'container' ? v('via') || null : null; if (via !== (s.via || null)) { changed.push(via ? `stops at ${vendor(via).name}` : 'no warehouse stop'); s.via = via; }
    const band = v('band') || 'local'; if (band !== (s.band || 'local')) { changed.push(`last leg → ${BANDS.find(b => b[0] === band)[1].toLowerCase()}`); s.band = band === 'local' ? null : band; }
    const fw = v('forwarder') || null; if (fw !== s.forwarder) { changed.push(`forwarder → ${fw ? vendor(fw).name : 'none'}`); s.forwarder = fw; }
    const cr = v('carrier') || null; if (cr !== s.carrier) { changed.push(`carrier → ${cr ? vendor(cr).name : 'none'}`); s.carrier = cr; }
    [['custPO','customer PO'], ['sidemark','sidemark'], ['erpOrder','Navigator order'], ['factoryPO','factory PO']].forEach(([k, label]) => { const val = v(k).trim() || null; if (val !== (s[k] || null)) { changed.push(`${label} → ${val || 'none'}`); s[k] = val; } });
    const dl = { name: v('dl-name').trim(), phone: v('dl-phone').trim(), site: v('dl-site') || 'Job site', dock: !!document.getElementById('f-dl-dock')?.checked, forklift: !!document.getElementById('f-dl-forklift')?.checked, rules: v('dl-rules').split('\n').map(x => x.trim()).filter(Boolean) };
    const dlWas = s.delivery || { name:'', phone:'', site:'Job site', dock:false, forklift:false, rules:[] };
    if (JSON.stringify(dl) !== JSON.stringify(dlWas)) { changed.push(dl.name ? `delivery contact → ${dl.name}` : 'delivery details'); s.delivery = dl.name || dl.phone ? dl : null; }
    const pl = v('placed') || null; if (pl !== s.placedAt) { changed.push(`placed ${s.placedAt ? fmt(s.placedAt) : 'not placed'} → ${pl ? fmt(pl) : 'not placed'}`); s.placedAt = pl; if (pl && s.stage < 0) s.stage = 0; if (!pl) { s.stage = -1; s.actual = {}; } }
    Object.keys(STEP_NAMES).forEach(k => { const el = document.getElementById('f-step-' + k); if (!el) return; const val = el.value || null; s.steps = s.steps || {}; if (val !== (s.steps[k] || null)) { changed.push(`${STEP_NAMES[k].toLowerCase()} ${val ? fmt(val) : 'cleared'}`); s.steps[k] = val; (s.stepsByHand = s.stepsByHand || {})[k] = true; } });
    const note = v('log').trim(); if (note) { (s.log = s.log || []).push({ at:iso(TODAY), text:note }); changed.push(`noted "${note}" for the open order status`); }
    if (!changed.length) { toast('No changes to save.'); return; }
    p.activity.push([iso(TODAY), `${s.name}: ${changed.join('; ')}. Milestones recalculated.`]);
    openShips.add(s.id); toast(`<b>Saved.</b> ${changed.length} change${changed.length > 1 ? 's' : ''} to ${esc(s.name)}; milestones recalculated.`); go('po-' + p.id.slice(3));
  },
  threadStatus(tid, status) { const t = thread(tid); t.status = status; t.unread = false; toast(status === 'closed' ? '<b>Closed.</b> A new message from them reopens it.' : '<b>Reopened.</b>'); render(); },
  assign(tid, who) { const t = thread(tid); t.assignee = who || null; toast(`<b>Assigned</b> to ${TEAM[who] || 'no one'}.`); render(); },
};

/* ---------- small components ---------- */
const KB = { good:'active', warn:'pending', crit:'danger', info:'info', muted:'inactive' };
const sb = (k, t) => `<span class="status-badge ${k}"><span class="status-dot"></span>${esc(t)}</span>`;
const pill = h => sb(KB[h.k] || 'inactive', h.t);
const detailCard = (title, right, body, flush) => `<div class="detail-card"><div class="detail-card-header"><h3>${title}</h3>${right ? `<span class="card-note">${right}</span>` : ''}</div><div class="detail-card-body ${flush ? 'flush' : ''}">${body}</div></div>`;
const statCard = (label, n, icon, color, link) => link
  ? `<a class="stat-card" href="#${link.route}" ${link.group ? `onclick="T.groupBy='${link.group}';groupBy='${link.group}'"` : ''} title="Open ${esc(link.label)}"><div class="stat-card-header"><span class="stat-label">${label}</span><div class="stat-icon ${color}"><i class="bi bi-${icon}"></i></div></div><div class="stat-value">${n}</div><div class="stat-link">${esc(link.label)} <i class="bi bi-arrow-right-short"></i></div></a>`
  : `<div class="stat-card"><div class="stat-card-header"><span class="stat-label">${label}</span><div class="stat-icon ${color}"><i class="bi bi-${icon}"></i></div></div><div class="stat-value">${n}</div></div>`;

/* ---------- performance over time (seeded sample series; real build reads the same rows from the database) ---------- */
const perf = { mode:'weekly', year:2026, month:9 };
const seeded = n => { const x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); };
const DAY0 = new Date(2024, 0, 1);
const METRIC_KEYS = ['pos','sqftOrdered','placed','delivered','late','sqftDelivered','invoiced','crs','crsApproved','compSum','daysSum','replySum','replies'];
function dayMetrics(dt) {
  const i = Math.round((dt - DAY0) / DAY); const r = k => seeded(i * 13 + k); const growth = 1 + i / 1100;
  const dow = dt.getDay(); const wk = dow === 0 || dow === 6 ? 0.1 : 1;
  const pos = (r(1) < 0.26 * wk * growth ? 1 : 0) + (r(2) < 0.07 * wk * growth ? 1 : 0);
  const sqftOrdered = pos ? pos * Math.round((40000 + r(3) * 160000) / 1000) * 1000 : 0;
  const placed = r(4) < 0.34 * wk * growth ? 1 : 0;
  const delivered = r(5) < 0.32 * wk * growth ? 1 : 0;
  const late = delivered && r(6) < (0.22 - Math.min(0.12, i / 9000)) ? 1 : 0;
  const sqftDelivered = delivered ? (r(7) < 0.72 ? 50000 : Math.round((4000 + r(8) * 16000) / 1000) * 1000) : 0;
  const invoiced = sqftDelivered * (2.85 + r(9) * 0.5);
  const crs = r(10) < 0.38 * wk ? 1 : 0; const crsApproved = crs && r(11) < 0.68 ? 1 : 0;
  const comp = pos ? (38 + r(12) * 50 + Math.min(12, i / 90)) * pos : 0;
  const days = placed ? 2 + r(13) * 11 : 0;
  const replies = r(14) < 0.55 * wk ? 1 : 0; const replyHrs = replies ? 1 + r(15) * 18 : 0;
  return { pos, sqftOrdered, placed, delivered, late, sqftDelivered, invoiced, crs, crsApproved, compSum: comp, daysSum: days, replySum: replyHrs, replies };
}
function aggregate(from, to) {
  const acc = Object.fromEntries(METRIC_KEYS.map(k => [k, 0]));
  if (d(from) > TODAY) return null;
  for (let dt = d(from); dt <= to && dt <= TODAY; dt = addDays(dt, 1)) { const m = dayMetrics(dt); METRIC_KEYS.forEach(k => acc[k] += m[k]); }
  return acc;
}
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '—';
const PERF_ROWS = [
  ['POs received', a => a.pos.toLocaleString(), a => a.pos],
  ['Sq ft ordered', a => a.sqftOrdered.toLocaleString(), a => a.sqftOrdered],
  ['Shipments placed', a => a.placed.toLocaleString(), a => a.placed],
  ['Shipments delivered', a => a.delivered.toLocaleString(), a => a.delivered],
  ['Sq ft delivered', a => a.sqftDelivered.toLocaleString(), a => a.sqftDelivered, 'row-highlight'],
  ['Invoiced', a => money(a.invoiced), a => a.invoiced, 'row-highlight'],
  ['On-time delivery', a => pct(a.delivered - a.late, a.delivered), a => a.delivered ? (a.delivered - a.late) / a.delivered : null],
  ['Late deliveries', a => a.late.toLocaleString(), a => -a.late, 'row-negative'],
  ['Avg days PO → placed', a => a.placed ? (a.daysSum / a.placed).toFixed(1) : '—', a => a.placed ? -(a.daysSum / a.placed) : null],
  ['PO completeness at intake', a => a.pos ? (a.compSum / a.pos).toFixed(0) + '%' : '—', a => a.pos ? a.compSum / a.pos : null],
  ['Change requests', a => a.crs.toLocaleString(), a => -a.crs, 'row-negative'],
  ['Change requests approved', a => pct(a.crsApproved, a.crs), a => a.crs ? a.crsApproved / a.crs : null],
  ['Avg reply time (hours)', a => a.replies ? (a.replySum / a.replies).toFixed(1) : '—', a => a.replies ? -(a.replySum / a.replies) : null],
];
const ORD = ['1st','2nd','3rd','4th','5th','6th'];
const mdy = (dt, y) => `${MONTHS[dt.getMonth()]} ${String(dt.getDate()).padStart(2,'0')}${y ? ', ' + dt.getFullYear() : ''}`;
function perfColumns() {
  const { mode, year, month } = perf; const cols = [];
  if (mode === 'weekly') {
    const first = new Date(year, month, 1), last = new Date(year, month + 1, 0);
    let ws = addDays(first, -((first.getDay() + 6) % 7)); let n = 0;
    while (ws <= last) { const we = addDays(ws, 6); cols.push({ label: `${mdy(ws)} -`, label2: mdy(we, true), sub: `${ORD[n]} Week`, from: ws, to: we }); ws = addDays(ws, 7); n++; }
  } else if (mode === 'monthly') { for (let m = 0; m < 12; m++) cols.push({ label: MONTHS[m], sub: String(year), from: new Date(year, m, 1), to: new Date(year, m + 1, 0) }); }
  else if (mode === 'quarterly') { for (let q = 0; q < 4; q++) cols.push({ label: `Q${q + 1}`, sub: String(year), from: new Date(year, q * 3, 1), to: new Date(year, q * 3 + 3, 0) }); }
  else if (mode === 'yearly') { for (let y = 2024; y <= 2026; y++) cols.push({ label: String(y), sub: y === 2026 ? 'year to date' : 'full year', from: new Date(y, 0, 1), to: new Date(y, 11, 31) }); }
  else cols.push({ label: 'All time', sub: 'since Jan 2024', from: DAY0, to: TODAY });
  return cols;
}
function perfTable() {
  const cols = perfColumns(); const aggs = cols.map(c => aggregate(c.from, c.to));
  const navLabel = perf.mode === 'weekly' ? `${['January','February','March','April','May','June','July','August','September','October','November','December'][perf.month]} ${perf.year}` : (perf.mode === 'monthly' || perf.mode === 'quarterly') ? String(perf.year) : '';
  const nav = navLabel ? `<div class="period-nav"><button class="nav-arrow" onclick="act.perfNav(-1)" aria-label="Previous"><i class="bi bi-chevron-left"></i></button><span class="year-label">${navLabel}</span><button class="nav-arrow" onclick="act.perfNav(1)" aria-label="Next" ${(perf.mode === 'weekly' ? perf.year === 2026 && perf.month >= 9 : perf.year >= 2026) ? 'disabled' : ''}><i class="bi bi-chevron-right"></i></button></div>` : '';
  const thisWeek = aggregate(addDays(TODAY, -6), TODAY);
  return `<div class="period-card"><div class="period-card-header">
    <div class="period-toggle">${[['lifetime','Lifetime'],['yearly','Yearly'],['quarterly','Quarterly'],['monthly','Monthly'],['weekly','Weekly']].map(m => `<button class="toggle-btn ${perf.mode === m[0] ? 'active' : ''}" onclick="act.perfMode('${m[0]}')">${m[1]}</button>`).join('')}</div>
    <div class="d-flex align-items-center gap-3 flex-wrap"><span class="period-today">Last 7 days: ${thisWeek.sqftDelivered.toLocaleString()} sq ft delivered · ${money(thisWeek.invoiced)} invoiced</span>${nav}</div></div>
    <div class="table-responsive"><table class="period-table"><thead><tr><th></th>${cols.map(c => `<th>${c.label}${c.label2 ? `<br>${c.label2}` : ''}<span class="sub">${c.sub}</span></th>`).join('')}</tr></thead><tbody>
    ${PERF_ROWS.map(row => `<tr class="${row[3] || ''}"><td>${row[0]}</td>${aggs.map((a, i) => { if (!a) return '<td class="empty-cell">&mdash;</td>'; const prev = i > 0 ? aggs[i - 1] : null; const cur = row[2](a), was = prev ? row[2](prev) : null; const delta = (cur != null && was != null && was !== 0 && i > 0 && !(cols[i].to > TODAY)) ? (cur - was) / Math.abs(was) : null; return `<td>${row[1](a)}${delta != null && Math.abs(delta) >= 0.005 ? `<span class="delta ${delta > 0 ? 'up' : 'down'}">${delta > 0 ? '▲' : '▼'}${Math.abs(delta * 100).toFixed(0)}%</span>` : ''}</td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div></div>`;
}
const pageHeader = (title, sub, actions, opts = {}) => `<div class="page-header"><div class="page-header-left">${opts.back ? `<a class="back-btn" href="#${opts.back}" title="Back"><i class="bi bi-arrow-left"></i></a>` : ''}<div class="minw0"><h1>${title}${opts.id ? `<span class="record-id">${opts.id}</span>` : ''}</h1>${sub ? `<div class="page-subtitle">${sub}</div>` : ''}</div></div>${actions ? `<div class="page-header-actions">${actions}</div>` : ''}</div>`;
const actionItem = (k, text, sub, btns, extra = '') => `<li class="action-item ${extra}"><span class="stripe ${k === 'muted' ? '' : k}"></span><div class="flex-grow-1 minw0"><div class="action-text">${text}</div>${sub ? `<div class="action-sub">${sub}</div>` : ''}</div>${btns ? `<div class="action-btns">${btns}</div>` : ''}</li>`;
const tableFooter = (n, what) => `<div class="table-footer"><div><nav><ul class="pagination pagination-sm"><li class="page-item disabled"><a class="page-link" href="#"><i class="bi bi-chevron-left"></i></a></li><li class="page-item active"><a class="page-link" href="#">1</a></li><li class="page-item disabled"><a class="page-link" href="#"><i class="bi bi-chevron-right"></i></a></li></ul></nav></div><span>Showing ${n ? `1–${n}` : 0} of ${n} ${what}</span></div>`;
const searchBox = placeholder => `<div class="toolbar-search"><i class="bi bi-search search-icon"></i><input type="text" class="form-control" id="q" placeholder="${placeholder}" value="${esc(q)}" oninput="act.search(this.value)"></div>`;
/* Toolbar tools: icon only until a non-default option is chosen, then icon + label. Each opens a dropdown with a header and a check on the current choice. The first option is the default. */
const T = { groupBy:'order', orderFilter:'all', orderSort:'default', intakeFilter:'all', intakeSort:'newest', coContext:'All', coSort:'newest', chatFilter:'all', chatSort:'newest', vendorFilter:'all', vendorSort:'default', custFilter:'all', custSort:'default', contactFilter:'all', contactSort:'default' };
function toolDropdown(key, icon, label, options) {
  const value = T[key]; const def = options[0][0]; const sel = options.find(o => o[0] === value) || options[0]; const on = value !== def;
  return `<div class="dropdown"><button type="button" class="toolbar-btn dropdown-toggle ${on ? 'has-value' : ''}" data-bs-toggle="dropdown" aria-expanded="false" title="${label}"><i class="bi bi-${icon}"></i>${on ? `<span>${esc(sel[1])}</span>` : ''}</button><ul class="dropdown-menu dropdown-menu-end"><li><h6 class="dropdown-header">${label}</h6></li>${options.map(o => `<li><a class="dropdown-item d-flex justify-content-between align-items-center gap-3 ${o[0] === value ? 'active' : ''}" href="#" onclick="event.preventDefault();act.tool('${key}','${o[0]}')">${esc(o[1])}${o[0] === value ? '<i class="bi bi-check-lg"></i>' : ''}</a></li>`).join('')}</ul></div>`;
}
const filterTool = (key, options) => toolDropdown(key, 'funnel', 'Filter', options);
const sortTool = (key, options) => toolDropdown(key, 'arrow-down-up', 'Sort', options);
const groupTool = () => toolDropdown('groupBy', 'collection', 'Group by', [['order','Orders'],['shipment','Shipments']]);
const filterSort = () => filterTool('vendorFilter', [['all','Everything']]) + sortTool('vendorSort', [['default','Default order']]);
const byName = k => (a, b) => (a[k] || '').localeCompare(b[k] || '');
const custOptions = () => [['all','All customers'], ...customers.map(c => [c.id, c.name])];
/* Tabs (secondary page items) on the left, tools on the right, one row. Pass '' for tabs on pages without them. */
const pageNav = (tabs, tools) => `<div class="page-nav">${tabs || '<span></span>'}<div class="toolbar-right">${tools}</div></div>`;
const toolbar = (placeholder, right = '') => pageNav('', searchBox(placeholder) + right + filterSort());
const openDesc = new Set();
function tabDesc(html) {
  const open = openDesc.has(route);
  return `<button type="button" class="info-strip ${open ? 'open' : ''}" aria-expanded="${open}" title="${open ? 'Collapse' : 'Read more'}" onclick="if(this.classList.contains('open')||this.classList.contains('clipped'))act.toggleDesc()"><i class="bi bi-info-circle"></i><span class="info-text">${html}</span><i class="bi bi-chevron-down info-chev"></i></button>`;
}
/* Mark strips whose note is cut off, so only those show the chevron and expand on click. */
function markClipped() {
  document.querySelectorAll('.info-strip:not(.open)').forEach(b => { const t = b.querySelector('.info-text'); b.classList.toggle('clipped', t.scrollWidth > t.clientWidth + 1); });
}
/* items: [routeId, label, count|null, color] */
const MAX_TABS = 4;
const tabBadge = t => t[2] != null ? ` <span class="badge bg-${t[3]||'secondary'} bg-opacity-10 text-${t[3]||'secondary'}">${t[2]}</span>` : '';
const tabLi = (t, active) => `<li class="nav-item"><a class="nav-link ${active===t[0]?'active':''}" href="#${t[0]}">${t[1]}${tabBadge(t)}</a></li>`;
/* More than MAX_TABS: show the first few and roll the rest into a More dropdown. The active tab always stays visible. */
function tabsUl(items, active) {
  if (items.length <= MAX_TABS) return `<ul class="nav nav-tabs">${items.map(t => tabLi(t, active)).join('')}</ul>`;
  let visible = items.slice(0, MAX_TABS), more = items.slice(MAX_TABS);
  const ai = more.findIndex(t => t[0] === active);
  if (ai >= 0) { const swapped = visible[MAX_TABS - 1]; visible = [...visible.slice(0, MAX_TABS - 1), more[ai]]; more = [swapped, ...more.filter((_, i) => i !== ai)]; }
  return `<ul class="nav nav-tabs">${visible.map(t => tabLi(t, active)).join('')}<li class="nav-item dropdown"><a class="nav-link dropdown-toggle" href="#" data-bs-toggle="dropdown" role="button" aria-expanded="false" onclick="event.preventDefault()">More <span class="badge bg-secondary bg-opacity-10 text-secondary">${more.length}</span></a><ul class="dropdown-menu">${more.map(t => `<li><a class="dropdown-item d-flex justify-content-between align-items-center gap-3" href="#${t[0]}">${t[1]}${t[2] != null ? `<span class="badge bg-secondary bg-opacity-10 text-secondary">${t[2]}</span>` : ''}</a></li>`).join('')}</ul></li></ul>`;
}
const slug = s => s.toLowerCase().replace(/\s+/g, '-');
const ROLE_TABS = [['Factory','Factories'],['Freight forwarder','Freight forwarders'],['Customs broker','Customs brokers'],['Drayage carrier','Drayage carriers'],['LTL carrier','LTL carriers'],['Warehouse','Warehouses']];
const custStatus = c => !c.onboarded ? 'onboarding' : pos.some(p => p.customer === c.id) ? 'active' : 'inactive';
const CUST_TABS = [['customers','All customers'],['customers-active','Active'],['customers-onboarding','Onboarding'],['customers-inactive','Inactive'],['customers-reps','By salesperson']];
const CONTACT_TABS = [['contacts','All contacts'],['contacts-customers','Customer contacts'],['contacts-vendors','Vendor contacts']];
const CO_TABS = [['changes','Pending','pending','warning'],['changes-approved','Approved','approved','success'],['changes-modified','Modified','modified','primary'],['changes-rejected','Rejected','rejected','danger']];
const dateInput = id => `<input type="date" class="form-control form-control-sm mono" id="${id}" min="${iso(TODAY)}" style="max-width:11rem">`;
const matches = (...parts) => !q || parts.join(' ').toLowerCase().includes(q);

/* Steps between milestones, from purchasing's list (Oct 28). They show whether each hand-off happened, on office pages only; the customer
   portal keeps the six milestones. Proforma: C.proforma days after placing. Arrival notice: C.arrivalNotice days before port arrival (the
   forwarder sends it 4 to 7 business days ahead). Picked up: when the truck leaves the port, its driving days before delivery or the warehouse stop. */
Object.assign(C, { proforma: 3, arrivalNotice: 7 });
const STEP_NAMES = { proforma:'Proforma received', arrivalNotice:'Arrival notice', pickedUp:'Picked up from port' };
const STEP_DATES = { S1:{ proforma:'2026-06-02', arrivalNotice:'2026-08-20', pickedUp:'2026-09-15' }, S2:{ proforma:'2026-07-21', arrivalNotice:'2026-10-13' }, S3:{ proforma:'2026-09-21' }, S5:{ proforma:'2026-08-25' }, S6:{ proforma:'2026-08-25' }, S7:{ proforma:'2026-09-09' } };
shipments.forEach(s => { s.steps = { ...STEP_DATES[s.id] }; });
function steps(s) {
  if (s.type !== 'container' || !s.placedAt) return [];
  const m = milestones(s), stop = m[s.via ? m.length - 2 : m.length - 1], rec = s.steps || {};
  return [['proforma', 0, addDays(m[0].date, C.proforma)], ['arrivalNotice', 2, addDays(m[3].date, -C.arrivalNotice)], ['pickedUp', 4, addDays(stop.date, -(s.via ? C.drayage : legDays(s)))]]
    .map(([key, after, plan]) => ({ key, after, name: STEP_NAMES[key], date: rec[key] ? d(rec[key]) : plan, recorded: !!rec[key], passed: !rec[key] && !!m[after + 1].done, due: !rec[key] && !m[after + 1].done && plan < TODAY }));
}
/* The proforma is the one step that moves the plan. Production's 45 days start once the mill's proforma is approved (Oct 28), not when the
   order goes out, so production counts from the recorded proforma date, or from C.proforma days after placing until one is recorded. */
const proformaWait = s => s.placedAt && s.steps && s.steps.proforma ? Math.max(0, diffDays(s.steps.proforma, s.placedAt)) : C.proforma;
const legsFromPlacing = durations;
durations = s => { const dur = legsFromPlacing(s); if (s.type === 'container') dur[1] = proformaWait(s) + dur[1]; return dur; };

/* Dates in the sample history were recorded from vendor emails and portals, not typed. The icon names the source, so the team can
   see what the system picks up on its own and where a person still has to click. */
const AUTO_SOURCE = { container:{ 1:"the mill's production report", 2:"the forwarder's departure notice", 3:"the forwarder's arrival notice", 4:"the broker's release notice", 5:"the carrier's proof of delivery" }, ltl:{ 1:"the warehouse's pick confirmation", 2:"the carrier's pickup scan", 3:"the carrier's proof of delivery" } };
const STEP_SOURCE = { proforma:"the mill's proforma email", arrivalNotice:"the forwarder's arrival notice", pickedUp:"the carrier's pickup confirmation" };
const autoIcon = src => src ? `<i class="bi bi-robot ms-1 text-body-secondary" title="Recorded automatically from ${esc(src)}"></i>` : '';
function msList(s, hideDates) {
  const m = milestones(s), portal = isPortal(), st = portal ? [] : steps(s);
  const stepLi = x => `<li class="step ${x.recorded || x.passed ? 'done' : 'future'} ${x.due ? 'late' : ''}"><span class="k"></span><span class="n">${esc(x.name)}${x.recorded && !(s.stepsByHand || {})[x.key] ? autoIcon(STEP_SOURCE[x.key]) : ''}</span><span class="dt ${x.due ? 'text-danger' : ''}">${x.recorded ? fmt(x.date) : x.passed ? 'not recorded' : x.due ? `due ${fmt(x.date)}, not recorded` : 'est. ' + fmt(x.date)}</span></li>`;
  return `<ul class="ms">${m.map(x => { const last = x.i === m.length - 1; const late = !x.done && s.needBy && last && diffDays(x.date, s.needBy) > 0; const hide = hideDates && !x.done && !last;
    return `<li class="${x.done?'done':''} ${x.now?'now':''} ${(!x.done && !x.now)?'future':''} ${!portal && (late || x.overdue) ?'late':''}"><span class="k"></span><span class="n">${esc(x.name)}${x.actual && x.i > 0 && !s.via && !portal ? autoIcon(AUTO_SOURCE[s.type][x.i]) : ''}</span><span class="dt ${x.overdue && !hide && !portal ? 'text-danger' : ''}">${hide ? '—' : x.overdue && !portal ? `due ${fmt(x.due)}, not recorded` : (x.actual ? '' : (s.placedAt || s.needBy ? 'est. ' : '')) + fmt(x.date)}</span></li>` + st.filter(y => y.after === x.i).map(stepLi).join(''); }).join('')}</ul>`;
}

const bookingNote = s => `<div class="item-sub mt-2"><i class="bi bi-calendar-check me-1"></i>Booked <span class="mono">${esc(s.booking.ref)}</span>, confirmed ${fmt(s.booking.confirmed)}${s.booking.vessel ? ` · ${esc(s.booking.vessel)}` : ''}${s.booking.container ? ` · container <span class="mono">${esc(s.booking.container)}</span>` : ''} · ETD ${fmt(s.booking.etd)} · ETA ${esc(s.port)} ${fmt(s.booking.eta)}</div>`;
function shipCard(s, opts = {}) {
  const h = health(s); const pb = placeBy(s);
  const collapsible = !!opts.office; const open = !collapsible || openShips.has(s.id);
  const nameBlock = renaming === s.id
    ? `<div class="input-group input-group-sm" style="max-width:18rem"><input class="form-control" id="rn-${s.id}" value="${esc(s.name)}" onkeydown="if(event.key==='Enter')act.saveName('${s.id}');if(event.key==='Escape')act.cancelRename()"><button class="btn btn-primary" onclick="act.saveName('${s.id}')">Save</button><button class="btn btn-outline-secondary" onclick="act.cancelRename()">Cancel</button></div>`
    : `<h4 class="ship-name">${esc(s.name)}</h4>${opts.office ? `<button class="btn btn-link btn-sm p-0 text-body-secondary" onclick="act.rename('${s.id}')" title="Rename shipment"><i class="bi bi-pencil"></i></button>` : ''}`;
  const badges = `${pill(h)}${s.invoiced ? sb('active', 'Invoiced') : ''}<span class="ship-kind">${s.type === 'container' ? 'Ocean container' : 'LTL / pallet'}</span>`;
  const summary = `<span class="mono">${sqft(s.sqft)}</span> · need-by <span class="mono">${needShort(s) || '?'}</span> · ${esc(stageName(s))}${s.placedAt || s.needBy ? ` · est. delivery <span class="mono">${fmt(eta(s))}</span>` : ''}`;
  const head = collapsible ? `<div class="ship-head"><button class="ship-toggle" type="button" aria-expanded="${open}" aria-label="Toggle ${esc(s.name)}" onclick="act.toggleShip('${s.id}')"><i class="bi bi-chevron-right chev"></i></button><div class="ship-sum"><div class="d-flex align-items-center gap-2 flex-wrap">${nameBlock}${badges}</div><div class="item-sub">${summary}</div></div><a class="btn btn-sm btn-outline-secondary flex-shrink-0" href="#ship-${s.id}" title="Edit shipment"><i class="bi bi-pencil-square me-1"></i>Edit</a></div>` : '';
  const body = `<div class="ship-body" ${open ? '' : 'hidden'}>
    <div class="minw0">
      ${collapsible ? '' : `<div class="d-flex align-items-center gap-2 flex-wrap mb-2">${nameBlock}${badges}</div>`}
      <div class="detail-grid">
        <div class="detail-field"><div class="detail-label">Quantity</div><div class="detail-value mono">${sqft(s.sqft)}</div></div>
        <div class="detail-field"><div class="detail-label">Need-by</div><div class="detail-value mono">${s.asap ? 'ASAP' : s.needBy ? fmtLong(s.needBy) : sb('pending', 'unknown')}</div>${needNote(s)}</div>
        <div class="detail-field full-width"><div class="detail-label">Route</div><div class="detail-value">${esc(s.origin)}${s.port ? ` → ${esc(s.port)} port` : ''} → ${esc(s.dest)}</div>${opts.office ? `<div class="item-sub mt-1">${[s.originCo, s.forwarder, s.via, s.carrier].filter(Boolean).map(v => `<a href="#vendor-${v}" class="text-decoration-none">${esc(vendor(v).name)}</a> <span class="text-body-secondary">(${esc(vendorRoleOn(v, s))})</span>`).join(' · ')}</div>` : ''}</div>
        ${opts.office && refList(s).length ? `<div class="detail-field full-width"><div class="detail-label">References</div><div class="tag-list mt-1">${refList(s).map(([k, val]) => `<span class="tag">${k}<span class="mono ms-1">${esc(val)}</span></span>`).join('')}</div></div>` : ''}${opts.office ? `<div class="detail-field full-width"><div class="detail-label">Delivery</div>${deliveryHtml(s)}</div>` : ''}
        ${s.placedAt ? `<div class="detail-field"><div class="detail-label">Placed</div><div class="detail-value mono">${fmtLong(s.placedAt)}</div></div>` : `<div class="detail-field"><div class="detail-label">Place by</div><div class="detail-value mono">${pb ? fmtLong(pb) + ` <span class="text-body-secondary">(${rel(pb)})</span>` : '—'}</div></div>`}
        ${shipByDate(s) && !s.actual[2] ? `<div class="detail-field"><div class="detail-label">Ship by (departs origin port)</div><div class="detail-value mono">${fmtLong(shipByDate(s))}</div><div class="item-sub mt-1">${s.via ? 'Need-by less the legs through the warehouse' : `Need-by minus ${shipByDays(s)} days, the ${WEST_COAST.includes(s.port) ? 'West Coast' : 'Gulf and East Coast'} rule`}. Goes on the factory PO; the mill finishes production by ${fmt(productionBy(s))}${holdDays(s) ? ' and holds the container until it sails' : ''}.${!s.via && afterSailDays(s) > shipByDays(s) ? ` The legs from ${esc(s.port)} take ${afterSailDays(s)} days, ${afterSailDays(s) - shipByDays(s)} more than the rule allows.` : ''}</div></div>` : ''}
        <div class="detail-field"><div class="detail-label">Est. delivery</div><div class="detail-value mono">${s.placedAt || s.needBy ? fmtLong(eta(s)) : '—'}</div></div>
        ${s.type === 'container' && s.placedAt && s.stage < 2 ? `<div class="detail-field full-width"><div class="detail-label">${s.bookingRequested ? 'Booking requested' : 'Request booking by'}</div><div class="detail-value mono ${bookingLate(s) || bookingStuck(s) ? 'text-danger' : ''}">${s.bookingRequested ? `${fmtLong(s.bookingRequested)} <span class="fw-normal">(${s.booking ? 'confirmed' : bookingStuck(s) ? `nothing back after ${diffDays(TODAY, s.bookingRequested)} days` : 'waiting on the forwarder'})</span>` : `${fmtLong(bookingBy(s))}${bookingLate(s) ? ` <span class="fw-normal">(${rel(bookingBy(s))}, no request recorded)</span>` : ''}${opts.office && !s.booking ? ` <button class="btn btn-link btn-sm p-0 ms-1 align-baseline" onclick="act.requestBooking('${s.id}')">Mark requested</button>` : ''}`}</div><div class="item-sub mt-1">${s.bookingRequested ? 'Planned to sail' : `${C.bookingLead} days before the planned sailing,`} ${fmt(milestones(s)[2].date)}</div></div>` : ''}
      </div>
      ${opts.office && !s.placedAt ? `<div class="d-flex gap-2 flex-wrap mt-3">${s.needBy && !s.hold ? `<button class="btn btn-sm btn-primary" onclick="act.completeAction('place-${s.id}','Factory PO drafted for ${esc(s.name)}.')"><i class="bi bi-send me-1"></i>Place with ${esc(s.origin.split(',')[0])}</button>` : ''}<button class="btn btn-sm btn-outline-secondary" onclick="act.hold('${s.id}')" title="${s.hold ? 'Let it be placed when it is due' : 'Keep it in the queue until you release it'}"><i class="bi bi-${s.hold ? 'play' : 'pause'}-circle me-1"></i>${s.hold ? 'Release hold' : 'Hold in queue'}</button></div>` : ''}
    </div>
    <div class="minw0">${msList(s, opts.hideDates)}${opts.office && s.booking ? bookingNote(s) : ''}</div>
  </div>`;
  return `<div class="ship ${open ? 'open' : ''}">${head}${body}</div>`;
}

/* ---------- views: back office ---------- */
/* The weekly team summary from the scope page: "the team sees what is late or coming due, and a weekly summary of it goes to
   the people who need it." Built from the order record every Monday; nobody types it. */
Object.assign(C, { teamSummaryDays: 7 });
let summaryShown = false;
const summaryTo = () => Object.values(TEAM);
const SUMMARY_MS = { 'Placed with factory':'placement', 'Production complete':'production finish', 'Departed origin port':'departure', 'Arrived US port':'port arrival', 'Cleared customs':'customs clearance', 'Delivered':'delivery', 'Released to warehouse':'release', 'Picked':'pick', 'Shipped':'pickup' };
const msWord = name => SUMMARY_MS[name] || (/^At /.test(name) ? 'warehouse arrival' : name.toLowerCase());
function weeklySummary() {
  const end = addDays(TODAY, 7), within = dt => dt >= TODAY && dt < end, live = shipments.filter(s => !isDelivered(s)), label = s => `${po(s.po).job} · ${s.name}`;
  const late = live.filter(s => health(s).k === 'crit').map(s => [label(s), health(s).t, s.po]);
  const unconfirmed = live.filter(s => s.placedAt && overdueMs(s)).map(s => { const m = overdueMs(s); return [label(s), `${msWord(m.name)} was due ${fmt(m.due)}; nothing recorded`, s.po]; }).concat(live.filter(bookingLate).map(s => [label(s), `booking request was due ${fmt(bookingBy(s))}; no booking recorded`, s.po]));
  const coming = [
    ...live.filter(s => s.placedAt && !overdueMs(s)).map(s => ({ s, m: nextMs(s) })).filter(x => x.m && within(x.m.date)).map(x => [label(x.s), `${msWord(x.m.name)} ${fmt(x.m.date)}`, x.s.po, x.m.date]),
    ...live.filter(s => !s.placedAt && !s.hold && placeBy(s) && within(placeBy(s))).map(s => [label(s), `place with ${s.origin.split(',')[0]} by ${fmt(placeBy(s))}`, s.po, placeBy(s)]),
    ...live.filter(s => s.type === 'container' && s.placedAt && s.stage < 2 && !s.booking && within(bookingBy(s))).map(s => [label(s), `request a booking by ${fmt(bookingBy(s))}`, s.po, bookingBy(s)]),
  ].sort((a, b) => a[3] - b[3]);
  const waiting = pos.map(p => { const sh = shipsOf(p.id), owed = [...p.gate.filter(g => g[3] === 'pending' && g[2] === 'Customer').map(g => g[1].toLowerCase()), ...(sh.some(s => !s.needBy && !s.asap) ? ['need-by dates'] : []), ...(sh.some(s => /missing/i.test(s.dest)) ? ['the ship-to address'] : [])];
    return owed.length && sh.some(s => !s.placedAt) ? [`${cust(p.customer).name} · ${p.job}`, owed.join(', '), p.id] : null; }).filter(Boolean);
  const decisions = changes.filter(c => c.status === 'pending').map(c => [`${c.id} ${c.type.toLowerCase()}`, coTarget(c).label, c.po || null]);
  const delivered = shipments.filter(isDelivered).map(s => ({ s, at: milestones(s).slice(-1)[0].date })).filter(x => x.at >= addDays(TODAY, -7) && x.at <= TODAY).map(x => [label(x.s), `delivered ${fmt(x.at)}`, x.s.po]);
  return { late, unconfirmed, coming, waiting, decisions, delivered };
}
function summaryModal() {
  if (!summaryShown) return '';
  const w = weeklySummary();
  const sec = (title, rows, empty) => `<div style="font-size:14px;font-weight:600;color:var(--text);margin:16px 0 6px">${title}${rows.length ? ` <span class="text-body-secondary fw-normal">${rows.length}</span>` : ''}</div>${rows.length ? `<ul style="margin:0;padding-left:18px">${rows.map(r => `<li style="margin:3px 0">${r[2] ? `<a href="#po-${r[2].slice(3)}" onclick="summaryShown=false">${esc(r[0])}</a>` : esc(r[0])}: ${esc(r[1])}</li>`).join('')}</ul>` : `<div class="item-sub">${empty}</div>`}`;
  return `<div style="position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:1080;display:flex;align-items:flex-start;justify-content:center;padding:40px 16px;overflow:auto" onclick="if(event.target===this)act.summary(false)"><div class="detail-card" style="max-width:780px;width:100%;margin:0">
    <div class="detail-card-header"><h3>Weekly summary · week of ${fmtLong(TODAY)}</h3><span class="card-note">built from the order record</span></div>
    <div class="detail-card-body"><div class="email"><div class="hd">To: ${summaryTo().map(esc).join(', ')} · ${C.teamSummaryDays === 7 ? 'every Monday' : `every ${C.teamSummaryDays} days`} at 7:00 am</div>
      ${sec('Late or at risk', w.late, 'Nothing is late against its need-by date.')}
      ${sec('Overdue', w.unconfirmed, 'Nothing is overdue.')}
      ${sec('Coming up in the next 7 days', w.coming, 'Nothing comes due this week.')}
      ${sec('Waiting on customers', w.waiting, 'No customer owes us anything.')}
      ${sec('Decisions waiting on us', w.decisions, 'No change requests are waiting.')}
      ${sec('Delivered in the last 7 days', w.delivered, 'Nothing was delivered in the last 7 days.')}
    </div></div>
    <div class="detail-card-footer d-flex justify-content-between align-items-center gap-2 flex-wrap"><span>Goes out on the cadence in Constraints. Each line links to its order.</span><div class="d-flex gap-2"><button class="btn btn-sm btn-outline-secondary" onclick="act.summary(false)">Close</button><button class="btn btn-sm btn-primary" onclick="act.summarySend()"><i class="bi bi-send me-1"></i>Send now</button></div></div>
  </div></div>`;
}
Object.assign(act, {
  summary(open) { summaryShown = open; render(); },
  summarySend() { summaryShown = false; toast(`<b>Weekly summary sent</b> to ${summaryTo().map(esc).join(', ')}.`); render(); },
});
/* ---------- Dashboard: Overview (glance), To do (work queue), Feed (what happened) ---------- */
const DASH_TABS = [['today','Overview'],['todo','To do'],['feed','Feed']];
/* One rule for To do counts everywhere: red with the blocking count when anything blocks production, otherwise yellow with everything waiting. */
const todoAlert = () => { const a = nextActions(); return firstOf(red(a.filter(x => x.k === 'crit').length), yellow(a.length)); };
const dashTabs = active => { const al = todoAlert(); return tabsUl(DASH_TABS.map(t => [t[0], t[1], t[0] === 'todo' && al ? al.n : null, t[0] === 'todo' && al ? (al.sev === 'danger' ? 'danger' : 'warning') : null]), active); };
const dashHeader = () => pageHeader('Dashboard', VIEW_DESC[TEAM_ROLE[ME]], `<span class="proto-tag">Monday, Oct 26, 2026</span>`);
const needsAttention = s => s.placedAt && !isDelivered(s) && ['crit', 'warn'].includes(health(s).k);
const openAttention = () => { T.orderFilter = 'attention'; T.groupBy = 'shipment'; groupBy = 'shipment'; };
Object.assign(T, { todoFilter:ME, todoSort:'urgency', feedFilter:'all' });
/* Second-level menu under the Dashboard tabs: small pills, same four-then-More rule as tab bars. */
const pillsUl = (items, active) => tabsUl(items, active).replace('<ul class="nav nav-tabs">', '<ul class="nav nav-pills sub-nav">');

/* To do: every proposed action, typed and owned, most urgent first. */
const TODO_TYPES = [['decisions','Decisions','Change requests waiting on a decision.'],['place','Place orders','Shipments due to be placed with the factory or warehouse.'],['paperwork','Paperwork','Acknowledgements, reminders for missing information, and departure notices.'],['replies','Replies','Threads where the other party spoke last. Draft a reply is one click away in each.'],['exceptions','Exceptions','Shipments that are late, overdue at a milestone, or missing a booking.']];
function todoType(a) {
  if (/^CO-/.test(a.id)) return 'decisions';
  if (/^place-/.test(a.id)) return 'place';
  if (/^(remind|ack|acksign|stop|status)-/.test(a.id)) return 'paperwork';
  if (/^draft-/.test(a.id)) return 'replies';
  return 'exceptions';
}
const SEV_ORDER = { crit:0, warn:1, info:2, muted:3 };
const actionButtons = a => `<a class="btn btn-sm btn-outline-secondary" href="#${a.link}">Open</a>${a.open ? '' : a.fn ? `<button class="btn btn-sm btn-primary" onclick="${a.fn}">${esc(a.btn)}</button>` : `<button class="btn btn-sm btn-primary" onclick="act.completeAction('${a.id}', '${esc(a.toast).replace(/'/g, '&#39;')}')">${esc(a.btn)}</button>`}`;
function viewTodo(type) {
  const all = nextActions().map(a => ({ ...a, type: todoType(a), owner: actionOwner(a) }));
  let list = all.filter(a => (!type || a.type === type) && (T.todoFilter === 'all' || a.owner === T.todoFilter) && matches(a.t, a.d));
  list = T.todoSort === 'type' ? list.sort((a, b) => TODO_TYPES.findIndex(t => t[0] === a.type) - TODO_TYPES.findIndex(t => t[0] === b.type) || SEV_ORDER[a.k] - SEV_ORDER[b.k]) : list.sort((a, b) => SEV_ORDER[a.k] - SEV_ORDER[b.k]);
  const typeTabs = pillsUl([['todo', 'All', all.length], ...TODO_TYPES.map(t => ['todo-' + t[0], t[1], all.filter(a => a.type === t[0]).length])], type ? 'todo-' + type : 'todo');
  const tools = searchBox('Search to do…') + filterTool('todoFilter', [['all','Everyone'], ...Object.entries(TEAM).map(([k, v]) => [k, k === ME ? 'Mine' : v])]) + sortTool('todoSort', [['urgency','Most urgent first'],['type','By type']]);
  const typeName = t => TODO_TYPES.find(x => x[0] === t)[1];
  return dashHeader() + pageNav(dashTabs('todo'), tools) + typeTabs + tabDesc(type ? TODO_TYPES.find(t => t[0] === type)[2] : 'Everything that needs a person, most urgent first. Approve to let the system send it, or open it to change it first.') +
    `<div class="detail-card grow"><ul class="action-list">${list.length ? list.map(a => actionItem(a.k, esc(a.t), `${esc(a.d)}<div class="tag-list mt-1"><span class="tag">${typeName(a.type)}</span>${a.owner ? `<span class="tag ${a.owner === ME ? 'blue' : ''}"><i class="bi bi-person me-1"></i>${esc(a.owner === ME ? 'You' : TEAM[a.owner].split(' ')[0])}</span>` : '<span class="tag red">Unassigned</span>'}</div>`, actionButtons(a))).join('') : '<li class="empty">Nothing here. The system proposes the next action as emails arrive and milestones come due.</li>'}</ul>${tableFooter(list.length, 'actions')}</div>`;
}

/* Feed: one stream of what happened, built from threads, milestones, bookings, change requests, and order activity. */
const FEED_TYPES = [['system','Sent by system','Emails, reminders, and notes the system sent or recorded on its own.'],['customers','From customers','Messages and requests from customers, by email or from their order page.'],['vendors','From vendors','Messages, bookings, and lead-time changes from factories, forwarders, and carriers.'],['milestones','Milestones','Orders placed, production finished, departures, arrivals, and deliveries as they were recorded.'],['team','Team','Decisions and changes made by people on the Surface Edge team.']];
const FEED_ICON = { system:['gray','robot'], customers:['blue','building'], vendors:['amber','truck'], milestones:['green','flag'], team:['blue','person'] };
const noteDate = note => { const m = /([A-Z][a-z]{2}) (\d{1,2})$/.exec(note || ''); return m ? iso(new Date(2026, MONTHS.indexOf(m[1]), Number(m[2]))) : iso(TODAY); };
const byParty = by => /^Vendor/.test(by) ? 'vendors' : /^(Sales|Team)/.test(by) ? 'team' : 'customers';
function feedEvents() {
  const ev = [];
  const orderLink = p => p ? `<a href="#po-${p.id.slice(3)}" class="text-decoration-none">${esc(p.job)}</a>` : '';
  threads.forEach(t => {
    const co = t.company ? company(t.company) : null; const ct = t.contact ? contact(t.contact) : null; const p = t.po ? po(t.po) : null;
    const where = `<a href="#chat-${t.id}" class="text-decoration-none">${esc(t.subject)}</a>`;
    t.msgs.forEach(m => {
      const [side, at, body, , label] = m; const [date, time] = at.split(' ');
      if (side === 'them') ev.push({ type: co && co.roles ? 'vendors' : 'customers', date, time, who: ct ? `${ct.name}${co ? ` · ${co.name}` : ''}` : 'Unknown sender', text: body, where, p, src: msgSrc(m) });
      else if (side === 'system') ev.push({ type:'system', date, time, who:'System', text: body, where, p });
      else { const auto = label && /automatic|reminder/i.test(label); ev.push({ type: auto ? 'system' : 'team', date, time, who: auto ? `System · ${label.toLowerCase()}` : (label || TEAM[t.assignee] || 'Surface Edge'), text: body, where, p, src: msgSrc(m) }); }
    });
  });
  shipments.forEach(s => {
    const p = po(s.po); const names = typeof stagesOf === 'function' ? stagesOf(s) : (s.type === 'container' ? CONTAINER_STAGES : LTL_STAGES);
    if (s.placedAt) ev.push({ type:'milestones', date: s.placedAt, who: s.type === 'container' ? 'Purchasing' : 'Warehouse', text: `${s.name} ${s.type === 'container' ? 'placed with' : 'released to'} ${s.origin.split(',')[0]}.`, where: orderLink(p), p });
    Object.entries(s.actual || {}).forEach(([i, date]) => { const v = typeof msVendor === 'function' ? msVendor(s, Number(i)) : null; ev.push({ type:'milestones', date, who: v ? v.name : 'Recorded', text: `${s.name}: ${names[i].toLowerCase()}.`, where: orderLink(p), p }); });
    if (s.booking && s.booking.confirmed) ev.push({ type:'vendors', date: s.booking.confirmed, who: s.forwarder ? vendor(s.forwarder).name : 'Forwarder', text: `Booking ${s.booking.ref} confirmed for ${s.name}: departs ${fmt(s.booking.etd)}, arrives ${s.port} ${fmt(s.booking.eta)}.`, where: orderLink(p), p });
  });
  changes.forEach(c => {
    const p = c.po ? po(c.po) : null; const where = `<a href="#changes" class="text-decoration-none">${c.id}</a>${p ? ' · ' + orderLink(p) : ''}`;
    if (!threads.some(t => t.co === c.id)) ev.push({ type: byParty(c.by), date: c.received, who: c.by.split('·')[1].trim(), text: `Requested: ${c.type}, ${c.from} → ${c.to} (${c.via === 'Message' ? 'from the order page' : 'by email'}).`, where, p, src: coSrc(c) });
    if (c.status !== 'pending' && c.note) ev.push({ type:'team', date: c.decidedAt || noteDate(c.note), who: c.note.split('·')[0].trim(), text: `${CO_STATUS[c.status][1]} ${c.id}: ${c.type}, ${c.from} → ${c.to}.`, where, p });
  });
  pos.forEach(p => p.activity.forEach(([date, text]) => {
    if (/placed with|delivered|released to|CO-\d{4} (approved|rejected|modified)/i.test(text)) return;
    if (/auto-reply|reminder sent|replied|received|parsed|from the order page/i.test(text) && threadsOnPO(p.id).some(t => t.msgs.some(m => m[1].startsWith(date)))) return;
    const type = /overrid|marked complete|renamed|held|released from hold|for signature|recorded|Milestones recalculated/i.test(text) ? 'team' : /customer|portal/i.test(text) ? 'customers' : 'system';
    ev.push({ type, date, who: type === 'team' ? 'Team' : type === 'customers' ? cust(p.customer).name : 'System', text, where: orderLink(p), p });
  }));
  customers.filter(c => c.datesConfirmed).forEach(c => ev.push({ type:'customers', date: c.datesConfirmed.at, who: `${c.datesConfirmed.by} · ${c.name}`, text: 'Confirmed the need-by dates on their open shipments.', where: `<a href="#customer-${c.id}" class="text-decoration-none">${esc(c.name)}</a>`, p: null, src: 'page' }));
  return ev.filter(e => e.date <= iso(TODAY)).sort((a, b) => (b.date + (b.time || '12:00')).localeCompare(a.date + (a.time || '12:00')));
}
const dayLabel = date => { const n = diffDays(TODAY, date); return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : fmtLong(date); };
function viewFeed(type) {
  const all = feedEvents();
  const list = all.filter(e => (!type || e.type === type) && (T.feedFilter === 'all' || (e.p && e.p.customer === T.feedFilter)) && matches(e.who, e.text, e.p ? e.p.job : ''));
  const shown = list.slice(0, feedLimit);
  const typeTabs = pillsUl([['feed', 'All', null], ...FEED_TYPES.map(t => ['feed-' + t[0], t[1], null])], type ? 'feed-' + type : 'feed');
  const tools = searchBox('Search the feed…') + filterTool('feedFilter', custOptions());
  let lastDay = null;
  const rows = shown.map(e => { const [ic, icon] = FEED_ICON[e.type]; const head = e.date !== lastDay ? `<li class="feed-day">${dayLabel(e.date)}</li>` : ''; lastDay = e.date;
    return head + `<li class="feed-item"><div class="timeline-icon ${ic}"><i class="bi bi-${icon}"></i></div><div class="minw0 flex-grow-1"><div class="feed-line"><b>${esc(e.who)}</b> <span class="feed-text">${esc(e.text.replace(/\s+/g, ' ').slice(0, 220))}${e.text.length > 220 ? '…' : ''}</span></div><div class="feed-meta">${e.src ? srcLabel(e.src) : ''}${e.where}${e.time ? `<span class="mono">${e.time}</span>` : ''}</div></div></li>`; }).join('');
  return dashHeader() + pageNav(dashTabs('feed'), tools) + typeTabs +
    tabDesc(type ? FEED_TYPES.find(t => t[0] === type)[2] : 'Everything that happened, newest first: what the system sent, what customers and vendors said, milestones recorded, and decisions the team made.') +
    `<div class="detail-card grow"><ul class="feed-list">${rows || '<li class="empty">Nothing matches.</li>'}</ul>${list.length > shown.length ? `<div class="text-center py-3 border-top"><button class="btn btn-sm btn-outline-secondary" onclick="act.feedMore()">Show earlier activity (${list.length - shown.length} more)</button></div>` : `<div class="detail-card-footer">Showing all ${list.length} events</div>`}</div>`;
}
let feedLimit = 40;

/* A purchase order came in: now what? One real email followed through every screen it touches, so nobody has to hunt for an example
   (Alan, Nov 9: "an email comes in to Marlene with four purchase orders attached from TCC. Can we start there?"). */
function storyCard() {
  const t = thread('T14'), ids = t ? t.pos : []; if (!t) return '';
  const owed = ids.map(po).filter(Boolean).reduce((n, p) => n + ackNeeds(p).length, 0), cos = companyChanges('tcc').filter(c => c.status === 'pending').length;
  const step = (n, title, sub, link, on = '') => `<a class="story-step" href="#${link}" ${on ? `onclick="${on}"` : ''}><span class="story-n">${n}</span><span class="minw0"><span class="story-t">${title}</span><span class="story-s">${sub}</span></span></a>`;
  return `<div class="detail-card mb-3"><div class="detail-card-header"><h3>A purchase order came in. Now what?</h3><span class="card-note">one email from this morning, followed through</span></div>
    <div class="story">
      ${step(1, 'The email', `Luis sent four TCC POs to ${esc(firstName('marlene'))} at 8:05. She forwarded it in.`, 'chat-T14')}
      ${step(2, 'What the hub read', 'Four PDFs, four orders, and what each one is missing.', 'intake')}
      ${step(3, 'Four orders in the queue', 'Each waits on its own list. Nothing was typed.', 'orders-queue', "T.orderFilter='tcc'")}
      ${step(4, 'What we asked for', `One acknowledgement at 8:13 listing ${owed} thing${owed === 1 ? '' : 's'} we need from TCC.`, 'chat-T14')}
      ${step(5, 'What TCC sees', 'Their order page: every container, and what they owe us.', 'portal', "act.portalCustomer('tcc')")}
      ${step(6, 'What comes back', `${cos} change request${cos === 1 ? '' : 's'} from TCC waiting on a decision.`, 'changes')}
    </div></div>`;
}

/* Overview: the glance. Summary cards, what needs attention in production, the to-do mix, and performance over time. */
function viewToday() {
  const inProd = shipments.filter(s => s.placedAt && !isDelivered(s)).length;
  const queued = shipments.filter(s => !s.placedAt).length;
  const pendingCO = changes.filter(c => c.status === 'pending').length;
  const atRisk = shipments.filter(s => health(s).k === 'crit').length;
  const unknown = shipments.filter(s => !s.needBy).length;
  const acts = nextActions().map(a => ({ ...a, type: todoType(a) }));
  const attention = shipments.filter(needsAttention).sort((a, b) => SEV_ORDER[health(a).k] - SEV_ORDER[health(b).k]);
  const urgent = acts.filter(a => a.k === 'crit').length;
  return dashHeader() + pageNav(dashTabs('today'), '') +
  `<div class="stat-cards">${statCard('Shipments in production', inProd, 'box-seam', 'blue', { route:'orders-production', group:'shipment', label:'Production shipments' })}${statCard('Shipments queued', queued, 'hourglass-split', 'gray', { route:'orders-queue', group:'shipment', label:'Queued shipments' })}${statCard('Need-by dates unknown', unknown, 'calendar-x', 'amber', { route:'orders-queue', group:'shipment', label:'Queue by shipment' })}${statCard('At risk of missing need-by', atRisk, 'exclamation-triangle', atRisk ? 'red' : 'green', { route:'orders-production', group:'shipment', label:'Production by shipment' })}${statCard('Change requests pending', pendingCO, 'arrow-left-right', pendingCO ? 'amber' : 'green', { route:'todo-decisions', label:'Decisions in To do' })}</div>
  ${storyCard()}
  ${roleCard()}
  <div class="dashboard-grid mb-3">
    <div class="detail-card"><div class="detail-card-header"><h3>Needs attention in production</h3><div class="d-flex gap-3"><a class="card-action" href="#today" onclick="event.preventDefault();act.summary(true)"><i class="bi bi-envelope-paper me-1"></i>Weekly summary</a><a class="card-action" href="#orders-production" onclick="openAttention()">View all ${attention.length}</a></div>${summaryModal()}</div>
      <ul class="action-list">${attention.length ? attention.slice(0, 5).map(s => { const n = nextMs(s); return actionItem(health(s).k, `<a href="#po-${s.po.slice(3)}" class="text-decoration-none">${esc(po(s.po).job)}</a> <span class="text-body-secondary fw-normal">· ${esc(s.name)}</span>`, `${esc(stageName(s))}${n ? ` → next: ${esc(n.name)} <span class="mono">${fmt(n.date)}</span>` : ''}`, pill(health(s))); }).join('') : '<li class="empty">Every placed shipment is on track.</li>'}</ul></div>
    <div class="detail-card"><div class="detail-card-header"><h3>To do</h3><a class="card-action" href="#todo">Open to do</a></div>
      <ul class="meta-list px-3">${TODO_TYPES.map(t => { const n = acts.filter(a => a.type === t[0]).length; const crit = acts.some(a => a.type === t[0] && a.k === 'crit'); return `<li class="meta-item"><a class="meta-label text-decoration-none" href="#todo-${t[0]}">${t[1]}</a><span class="meta-value">${n ? `<span class="badge ${crit ? 'bg-danger' : 'bg-warning text-dark'}">${n}</span>` : '<span class="text-body-secondary fw-normal">—</span>'}</span></li>`; }).join('')}</ul>
      <div class="detail-card-footer">${urgent ? `<b class="text-danger">${urgent} blocking production.</b> ` : ''}${acts.length} actions proposed in all.</div></div>
  </div>
  ${perfTable()}`;
}


const intakeBadge = i => ({ queued: sb('pending', 'Queued · auto-replied'), change: sb('info', 'Change request'), review: sb('danger', 'Needs a human'), resolved: sb('inactive', 'Handled'), filed: sb('inactive', 'Our own reply · filed'), dup: sb('inactive', 'Duplicate · kept once'), ignored: sb('inactive', 'Not order related') }[i.result]);
const INTAKE_QUIET = ['resolved', 'filed', 'dup', 'ignored'];   // nothing for a person to do
const ordersTabs = tab => `<ul class="nav nav-tabs">
  <li class="nav-item"><a class="nav-link ${tab==='intake'?'active':''}" href="#intake">Intake <span class="badge bg-secondary bg-opacity-10 text-secondary">${intake.filter(i => !INTAKE_QUIET.includes(i.result)).length}</span></a></li>
  <li class="nav-item"><a class="nav-link ${tab==='queue'?'active':''}" href="#orders-queue">Queue <span class="badge bg-warning bg-opacity-10 text-warning">${pos.filter(p=>p.lane==='queue').length}</span></a></li>
  <li class="nav-item"><a class="nav-link ${tab==='production'?'active':''}" href="#orders-production">Production <span class="badge bg-success bg-opacity-10 text-success">${pos.filter(p=>p.lane==='production').length}</span></a></li>
  <li class="nav-item"><a class="nav-link ${tab==='complete'?'active':''}" href="#orders-complete">Complete <span class="badge bg-secondary bg-opacity-10 text-secondary">${pos.filter(p=>p.lane==='complete').length}</span></a></li></ul>`;

const ordersHeader = () => pageHeader('Orders', 'Every purchase order, from arrival to final delivery and invoice.', `<a class="btn btn-outline-secondary btn-sm" href="#new-po"><i class="bi bi-plus-lg me-1"></i> Enter a PO by hand</a>`);
const TAB_DESC = {
  get intake() { return `Everything that reaches <span class="mono">${HUB.address}</span>: written to it, forwarded from <span class="mono">${HUB.legacy}</span>, copied in from the team's Outlook, or forwarded by hand. The hub reads the email and attachments, matches the customer, finds gaps, and replies before anyone touches it. Copies of our own replies are filed as ours, and the same email arriving twice is kept once.`; },
  queue: 'Captured but not actionable yet: waiting on a need-by date or paperwork, paused by the customer, or too far out to place with the factory.',
  production: 'The production line: orders placed with a factory or warehouse and moving through milestones to delivery and invoice.',
  complete: 'Every shipment delivered and invoiced. Kept for the record, reorders, and the customer\'s history.',
};
const ORDER_SORTS = [['default','Default order'],['customer','Customer A–Z'],['sqft','Sq ft, largest first'],['needby','Need-by, soonest first']];
const orderTools = () => groupTool() + filterTool('orderFilter', [['all','All customers'],['attention','Needs attention'], ...customers.map(c => [c.id, c.name])]) + sortTool('orderSort', ORDER_SORTS);

/* ---------- entering an order by hand ----------
   Phase 1 on the scope page: "A person still enters each new order, now in one place instead of five." One form takes what today
   goes on the container cover page, the paper checklist, and the order matrix line. Navigator entry stays as it is. */
let poDraft = null;
const shipDraft = (n, from = {}) => ({ name:`Container ${n}`, type:'container', sqft:'', needBy:'', asap:false, origin:'daizhin', port:'Savannah', siteType:'Job site', address:'', custPO:'', sidemark:'', dlName:'', dlPhone:'', dock:false, forklift:false, ...from });
const newDraft = () => ({ customer:'', newName:'', newCity:'', newContact:'', newEmail:'', contact:'', rep:'', custPO:'', jobNo:'', job:'', site:'', received:iso(TODAY), source:'Email with PDF',
  lines:[{ product:'', qty:'', unit:'sq ft', price:'' }], ships:[shipDraft(1)], tax:'confirm', prelim:'file', deposit:'none', comments:'' });
const draftGet = path => path.split('.').reduce((o, k) => o[k], poDraft);
function draftSet(path, v) { const ks = path.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], poDraft)[last] = v; }
const productNames = () => [...new Set([...pos.map(p => p.product), ...Object.keys(PRODUCTS)])];
function lineHint(i) {
  const l = poDraft.lines[i], pk = l.unit === 'sq ft' ? packOf(l.product, Number(l.qty)) : null;
  return pk ? `${pk.cartons.toLocaleString()} cartons · ${pk.pallets} pallets${pk.extra ? ` + ${pk.extra} carton${pk.extra > 1 ? 's' : ''} · <span class="text-danger">not a full pallet</span>` : ''}` : '';
}
function totalsText() {
  const items = poDraft.lines.filter(l => l.unit === 'sq ft').reduce((a, l) => a + (Number(l.qty) || 0), 0), ships = poDraft.ships.reduce((a, s) => a + (Number(s.sqft) || 0), 0);
  return items && items !== ships ? `<span class="text-danger">Shipments add up to ${ships.toLocaleString()} of the ${items.toLocaleString()} sq ft on the items.</span>` : ships ? `Shipments add up to ${ships.toLocaleString()} sq ft.` : '';
}
function viewNewPO() {
  if (!poDraft) poDraft = newDraft();
  const D = poDraft, isNew = D.customer === '__new', c = isNew ? null : cust(D.customer);
  const lab = (id, text) => `<label class="form-label small" for="${id}">${text}</label>`;
  const inp = (path, type = 'text', extra = '') => `<input class="form-control form-control-sm ${type !== 'text' ? 'mono' : ''}" id="np-${path}" type="${type}" value="${esc(draftGet(path) ?? '')}" oninput="act.np('${path}', this.value)" ${extra}>`;
  const sel = (path, opts, rerender) => `<select class="form-select form-select-sm" id="np-${path}" onchange="act.np('${path}', this.value, ${!!rerender})">${opts.map(o => `<option value="${esc(o[0])}" ${o[0] === draftGet(path) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
  const chk = (path, text) => `<div class="form-check"><input class="form-check-input" type="checkbox" id="np-${path}" ${draftGet(path) ? 'checked' : ''} onchange="act.np('${path}', this.checked, true)"><label class="form-check-label small" for="np-${path}">${text}</label></div>`;
  const col = (w, path, label, input) => `<div class="col-md-${w}">${lab('np-' + path, label)}${input}</div>`;
  const reps = [...new Set(customers.map(x => x.rep))].sort();
  const origins = vendors.filter(v => v.roles.includes('Factory') || v.roles.includes('Warehouse'));
  const order = `<div class="row g-3">
    ${col(6, 'customer', 'Customer', sel('customer', [['', 'Pick a customer…'], ...customers.map(x => [x.id, x.name]), ['__new', 'New customer…']], true))}
    ${isNew ? col(6, 'newName', 'Company name', inp('newName')) + col(6, 'newCity', 'City, state', inp('newCity')) + col(6, 'newContact', 'Contact for this order', inp('newContact')) + col(6, 'newEmail', 'Contact email', inp('newEmail', 'email'))
      : c ? col(6, 'contact', 'Contact for this order', sel('contact', contactsOf(c.id).filter(x => x.status === 'active').map(x => [x.id, `${x.name} · ${x.title}`]))) : ''}
    ${col(6, 'rep', 'Surface Edge sales rep', sel('rep', [['', '—'], ...reps.map(r => [r, r])]))}
    ${col(6, 'custPO', 'Customer PO #', inp('custPO'))}
    ${col(6, 'job', 'Job name', inp('job'))}
    ${col(3, 'jobNo', 'Customer job #', inp('jobNo'))}
    ${col(3, 'site', 'Job city, state', inp('site'))}
    ${col(3, 'received', 'Received', inp('received', 'date'))}
    ${col(3, 'source', 'How it came in', sel('source', ['Email with PDF', 'Email text', 'Phone', 'Other'].map(x => [x, x])))}
  </div>`;
  const lines = D.lines.map((l, i) => `<div class="row g-2 align-items-end ${i ? 'mt-2' : ''}">
    <div class="col-md-5">${lab(`np-lines.${i}.product`, i ? `Item ${i + 1}` : 'Name and color')}<input class="form-control form-control-sm" id="np-lines.${i}.product" list="np-products" value="${esc(l.product)}" oninput="act.np('lines.${i}.product', this.value)"></div>
    ${col(2, `lines.${i}.qty`, 'Quantity', inp(`lines.${i}.qty`, 'number'))}
    ${col(2, `lines.${i}.unit`, 'Unit', sel(`lines.${i}.unit`, [['sq ft', 'sq ft'], ['pieces', 'pieces']], true))}
    ${col(2, `lines.${i}.price`, 'Price quoted', inp(`lines.${i}.price`, 'number', 'step="0.01"'))}
    <div class="col-md-1">${D.lines.length > 1 ? `<button class="btn btn-sm btn-outline-secondary" title="Remove item" aria-label="Remove item" onclick="act.npRemove('lines', ${i})"><i class="bi bi-x-lg"></i></button>` : ''}</div>
    <div class="col-12 item-sub" id="np-hint-${i}">${lineHint(i)}</div></div>`).join('') + `<datalist id="np-products">${productNames().map(n => `<option value="${esc(n)}">`).join('')}</datalist>`;
  const ships = D.ships.map((s, i) => { const p = `ships.${i}`; return `<div class="ship mb-3"><div class="ship-body" style="display:block">
    <div class="d-flex align-items-center gap-2 mb-2 flex-wrap"><h4 class="ship-name mb-0">${esc(s.name || `Shipment ${i + 1}`)}</h4><span class="ship-kind">${s.type === 'container' ? 'Ocean container' : 'LTL / pallet'}</span><div class="ms-auto d-flex gap-2"><button class="btn btn-sm btn-outline-secondary" onclick="act.npCopyShip(${i})" title="Copy this shipment for the next truck"><i class="bi bi-copy me-1"></i>Duplicate</button>${D.ships.length > 1 ? `<button class="btn btn-sm btn-outline-secondary" onclick="act.npRemove('ships', ${i})" title="Remove shipment" aria-label="Remove shipment"><i class="bi bi-x-lg"></i></button>` : ''}</div></div>
    <div class="row g-3">
      ${col(4, `${p}.name`, 'Name', inp(`${p}.name`))}
      ${col(4, `${p}.type`, 'Kind', sel(`${p}.type`, [['container', 'Ocean container'], ['ltl', 'LTL / pallet']], true))}
      ${col(4, `${p}.sqft`, 'Quantity (sq ft)', inp(`${p}.sqft`, 'number'))}
      ${col(4, `${p}.needBy`, 'Date required', inp(`${p}.needBy`, 'date', s.asap ? 'disabled' : '') + `<div class="mt-1">${chk(`${p}.asap`, 'ASAP')}</div>`)}
      ${col(4, `${p}.origin`, 'Ships from', sel(`${p}.origin`, origins.map(v => [v.id, v.name])))}
      ${s.type === 'container' ? col(4, `${p}.port`, 'US port', sel(`${p}.port`, Object.keys(C.ocean).map(k => [k, k]))) : ''}
      ${col(4, `${p}.siteType`, 'Delivering to', sel(`${p}.siteType`, [['Job site', 'Job site'], ['Warehouse', 'Warehouse']]))}
      ${col(8, `${p}.address`, 'Address', inp(`${p}.address`))}
      ${col(4, `${p}.dlName`, 'Delivery contact', inp(`${p}.dlName`))}
      ${col(4, `${p}.dlPhone`, 'Contact phone', inp(`${p}.dlPhone`))}
      <div class="col-md-4 d-flex align-items-end gap-3">${chk(`${p}.dock`, 'Dock door')}${chk(`${p}.forklift`, 'Forklift')}</div>
      ${col(4, `${p}.custPO`, 'Customer PO for this truck, if separate', inp(`${p}.custPO`))}
      ${col(8, `${p}.sidemark`, 'Sidemark', inp(`${p}.sidemark`))}
    </div></div></div>`; }).join('');
  const paper = `<div class="row g-3">
    ${col(4, 'tax', 'Tax status', sel('tax', [['confirm', 'Not confirmed yet'], ['taxable', 'Taxable, confirmed'], ['exempt', 'Exempt, certificate on file']]))}
    ${col(4, 'prelim', 'Preliminary notice', sel('prelim', [['file', 'Needs filing'], ['filed', 'Filed'], ['none', 'Not required']]))}
    ${col(4, 'deposit', 'Deposit', sel('deposit', [['none', 'Not required'], ['due', 'Required, not received'], ['paid', 'Required, received']]))}
  </div><div class="item-sub mt-2">${isNew ? 'New customer: the account package and credit approval start as open items. ' : ''}The signed acknowledgement starts open. The delivery contact is complete when every dated shipment has one.</div>`;
  return pageHeader('Enter a PO by hand', 'One form for what goes on the cover page, the checklist, and the order matrix today.', `<button class="btn btn-outline-secondary btn-sm" onclick="act.npCancel()">Cancel</button><button class="btn btn-primary btn-sm" onclick="act.savePO()"><i class="bi bi-check-lg me-1"></i> Save order</button>`, { back:'orders-queue' }) +
  `<div class="show-layout"><div class="show-main">
    ${detailCard('The order', '', order)}
    ${detailCard('Items', 'name, quantity, and the price quoted', lines + `<button class="btn btn-sm btn-outline-secondary mt-3" onclick="act.npAdd('lines')"><i class="bi bi-plus-lg me-1"></i>Add item</button>`)}
    ${detailCard('Shipments', 'one per container or per date required', ships + `<div class="d-flex align-items-center gap-3 flex-wrap"><button class="btn btn-sm btn-outline-secondary" onclick="act.npAdd('ships')"><i class="bi bi-plus-lg me-1"></i>Add shipment</button><span class="item-sub" id="np-totals">${totalsText()}</span></div>`)}
    ${detailCard('Before it goes to the factory', '', paper)}
    ${detailCard('Comments', 'like the cover page', `<textarea class="form-control form-control-sm" id="np-comments" rows="3" oninput="act.np('comments', this.value)">${esc(D.comments)}</textarea>`)}
  </div><div class="show-sidebar">${detailCard('What saving does', '', `<div style="font-size:13px;color:var(--text-2);line-height:1.6"><p>Creates the order, its items and shipments, and its checklist. It lands in the queue until a shipment is placed, and the dashboard proposes the acknowledgement.</p><p class="mb-0">It replaces the cover page, the paper checklist, and the order matrix line. Navigator entry stays the same as today.</p></div>`)}</div></div>`;
}
Object.assign(act, {
  np(path, v, rerender) {
    draftSet(path, v);
    if (path === 'customer') { const c = cust(v); poDraft.contact = c ? ((contactsOf(c.id).find(x => x.primary) || {}).id || '') : ''; if (c) poDraft.rep = c.rep; }
    if (/^lines\.\d+\./.test(path)) { const i = Number(path.split('.')[1]); const el = document.getElementById('np-hint-' + i); if (el) el.innerHTML = lineHint(i); }
    if (/\.sqft$|^lines\./.test(path)) { const el = document.getElementById('np-totals'); if (el) el.innerHTML = totalsText(); }
    if (rerender) renderMain();
  },
  npAdd(kind) {
    const D = poDraft;
    if (kind === 'lines') D.lines.push({ product:'', qty:'', unit:'sq ft', price:'' });
    else { const last = D.ships[D.ships.length - 1]; D.ships.push(shipDraft(D.ships.length + 1, last ? { type:last.type, origin:last.origin, port:last.port, siteType:last.siteType, address:last.address, dlName:last.dlName, dlPhone:last.dlPhone, dock:last.dock, forklift:last.forklift, name:`${last.type === 'ltl' ? 'Pallet' : 'Container'} ${D.ships.length + 1}` } : {})); }
    renderMain();
  },
  npRemove(kind, i) { poDraft[kind].splice(i, 1); renderMain(); },
  npCopyShip(i) {
    const s = poDraft.ships[i], bump = t => String(t || '').replace(/(\d+)(?!.*\d)/, m => String(Number(m) + 1));
    poDraft.ships.splice(i + 1, 0, { ...s, name: bump(s.name), sidemark: bump(s.sidemark), custPO:'', needBy:'', asap:false }); renderMain();
  },
  npCancel() { poDraft = null; go('orders-queue'); },
  savePO() {
    const D = poDraft, isNew = D.customer === '__new', ships = D.ships.filter(s => Number(s.sqft) > 0);
    const missing = [!D.customer && 'a customer', isNew && !D.newName.trim() && 'the company name', !D.job.trim() && 'a job name', !ships.length && 'a shipment with a quantity', ships.some(s => s.type === 'container' && !s.port) && 'a US port'].filter(Boolean);
    if (missing.length) { toast(`<b>Not saved yet.</b> It still needs ${missing.join(', ')}.`); return; }
    let c = isNew ? null : cust(D.customer);
    if (isNew) {
      let cid = D.newName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'customer'; while (company(cid)) cid += '-2';
      c = { id:cid, name:D.newName.trim(), hq:D.newCity.trim() || '—', contact:D.newContact.trim() || '—', email:D.newEmail.trim(), rep:D.rep || reps0(), onboarded:false, showLeadTimes:true, notes:'New account. First PO entered by hand.', completeness:0, cos90:0 };
      customers.push(c);
      if (D.newContact.trim()) contacts.push({ id:'ct' + (Math.max(...contacts.map(x => Number(x.id.slice(2)))) + 1), company:cid, name:D.newContact.trim(), title:'Buyer', email:D.newEmail.trim(), status:'active', primary:true });
    }
    const id = 'PO-' + (Math.max(...pos.map(p => Number(p.id.slice(3)))) + 1);
    const lines = D.lines.filter(l => l.product.trim() && Number(l.qty) > 0).map((l, i) => ({ id:'L' + (i + 1), product:l.product.trim(), ...(l.unit === 'sq ft' ? { sqft:Number(l.qty) } : { qty:Number(l.qty), unit:l.unit }), ...(l.price ? { price:Number(l.price) } : {}) }));
    const total = ships.reduce((a, s) => a + Number(s.sqft), 0), lineSqft = lines.reduce((a, l) => a + (l.sqft || 0), 0);
    const dated = ships.filter(s => s.needBy || s.asap), who = isNew ? D.newContact.trim() : (contact(D.contact) || {}).name;
    if (isNew) c.completeness = Math.round(100 * [D.custPO, D.job, D.site, ships.every(s => s.needBy || s.asap), ships.every(s => s.address.trim()), ships.every(s => s.dlName.trim()), D.tax !== 'confirm'].filter(Boolean).length / 7);
    const p = { id, customer:c.id, job:D.job.trim(), site:D.site.trim() || c.hq, sqft:lineSqft || total, product:lines[0] ? lines[0].product : 'To be confirmed', received:D.received || iso(TODAY), source:`${D.source}${D.custPO.trim() ? ` (PO ${D.custPO.trim()})` : ''}`, rep:D.rep || c.rep,
      gate:[['package', 'New account package', 'Customer', isNew ? 'pending' : 'done'], ['credit', 'Credit approved', 'Credit', isNew ? 'pending' : 'done'], ['deposit', 'Deposit', 'Customer', { none:'na', due:'pending', paid:'done' }[D.deposit]], ['prelim', 'Preliminary notice filed', 'Ops', { file:'pending', filed:'done', none:'na' }[D.prelim]], ['tax', 'Tax status confirmed', 'Ops', D.tax === 'confirm' ? 'pending' : 'done'], ['ack', 'Signed acknowledgement', 'Customer', 'pending'], ['delivery', 'Delivery contact', 'Customer', dated.length && dated.every(s => s.dlName.trim()) ? 'done' : 'pending']],
      activity:[[iso(TODAY), `Entered by hand by ${TEAM[ME]}${who ? ` from ${who}'s ${{ 'Email with PDF':'email with a PDF', 'Email text':'email', 'Phone':'phone call', 'Other':'order' }[D.source]}` : ''}: ${ships.length} shipment${ships.length > 1 ? 's' : ''}, ${total.toLocaleString()} sq ft.`], ...(D.comments.trim() ? [[iso(TODAY), `Comment: ${D.comments.trim()}`]] : [])],
      ack:{ sent:null, signed:null } };
    if (D.custPO.trim()) p.custPO = D.custPO.trim();
    if (D.jobNo.trim()) p.jobNo = D.jobNo.trim();
    Object.defineProperty(p, 'lane', { get: () => { const sh = shipsOf(p.id); return sh.length && sh.every(s => s.invoiced && isDelivered(s)) ? 'complete' : sh.some(s => s.placedAt) ? 'production' : 'queue'; } });
    if (lines.length) LINES[id] = lines;
    let n = Math.max(...shipments.map(s => Number(s.id.slice(1))));
    ships.forEach(d => { const container = d.type === 'container';
      const s = { id:'S' + (++n), po:id, name:d.name.trim() || (container ? 'Container' : 'Pallet'), type:d.type, sqft:Number(d.sqft), origin:ORIGIN_LABEL[d.origin] || vendor(d.origin).name, port:container ? d.port : null,
        dest:d.address.trim() ? `${d.siteType}, ${d.address.trim()}` : 'Ship-to address missing', needBy:d.asap ? null : (d.needBy || null), placedAt:null, stage:-1, actual:{}, originCo:d.origin, forwarder:container ? 'pacific-line' : null, carrier:container ? (PORT_CARRIER[d.port] || null) : 'cascade-ltl' };
      if (d.asap) s.asap = true;
      if (d.custPO.trim()) s.custPO = d.custPO.trim();
      if (d.sidemark.trim()) s.sidemark = d.sidemark.trim();
      if (d.dlName.trim() || d.dlPhone.trim()) s.delivery = { name:d.dlName.trim(), phone:d.dlPhone.trim(), site:d.siteType, dock:d.dock, forklift:d.forklift, rules:[] };
      shipments.push(s); });
    pos.unshift(p); poDraft = null;
    toast(`<b>${id} saved.</b> ${esc(p.job)} is in the queue, and the dashboard proposes its acknowledgement.`);
    go('po-' + id.slice(3));
  },
  addShipment(poId) {
    const p = po(poId), sh = shipsOf(poId), last = sh[sh.length - 1] || {}, type = last.type || 'container';
    const s = { id:'S' + (Math.max(...shipments.map(x => Number(x.id.slice(1)))) + 1), po:poId, name:`${type === 'ltl' ? 'Pallet' : 'Container'} ${sh.filter(x => x.type === type).length + 1}`, type,
      sqft:Math.max(0, p.sqft - sh.reduce((a, x) => a + x.sqft, 0)) || last.sqft || 0, origin:last.origin || 'Daizhin, Korea', port:last.port || (type === 'container' ? 'Savannah' : null), dest:last.dest || 'Ship-to address missing',
      needBy:null, placedAt:null, stage:-1, actual:{}, originCo:last.originCo || 'daizhin', forwarder:last.forwarder || (type === 'container' ? 'pacific-line' : null), carrier:last.carrier || null };
    shipments.push(s); p.activity.push([iso(TODAY), `${TEAM[ME]} added ${s.name}.`]);
    toast(`<b>${esc(s.name)} added.</b> Set its date and details, then save.`); go('ship-' + s.id);
  },
});
const reps0 = () => [...new Set(customers.map(x => x.rep))].sort()[0];

function viewIntake() {
  const aside = intake.filter(i => i.result === 'ignored').length;
  const rows = intake.filter(i => (T.intakeFilter === 'all' ? i.result !== 'ignored' : i.result === T.intakeFilter) && matches(i.subject, i.from, i.match)).sort((a, b) => T.intakeSort === 'oldest' ? (a.received > b.received ? 1 : -1) : (b.received > a.received ? 1 : -1));
  const tools = searchBox('Search intake…') + filterTool('intakeFilter', [['all','All results'],['queued','Queued · auto-replied'],['change','Change requests'],['review','Needs a human'],['resolved','Handled'],['filed','Our own replies'],['dup','Duplicates'],['ignored','Not order related']]) + sortTool('intakeSort', [['newest','Newest first'],['oldest','Oldest first']]);
  const open = i => i.link ? `<a class="btn btn-sm btn-outline-secondary text-nowrap" href="#${i.link.startsWith('CO') ? 'changes' : 'po-' + i.link.slice(3)}">Open ${esc(i.link)}</a>`
    : i.links ? `<a class="btn btn-sm btn-outline-secondary text-nowrap" href="#chat-${i.thread}">Open ${i.links.length} ${i.links[0].startsWith('PO') ? 'orders' : 'changes'}</a>`
    : i.result === 'review' ? `<button class="btn btn-sm btn-primary text-nowrap" onclick="act.intakeResolve('${i.id}')">Mark handled</button>`
    : i.result === 'ignored' ? `<button class="btn btn-sm btn-outline-secondary text-nowrap" onclick="act.intakeRescue('${i.id}')">It is order related</button>`
    : i.thread ? `<a class="btn btn-sm btn-outline-secondary text-nowrap" href="#chat-${i.thread}">Open thread</a>` : '';
  return ordersHeader() + pageNav(ordersTabs('intake'), tools) + tabDesc(TAB_DESC.intake) +
  `<div class="data-table-wrapper mb-4"><div class="table-responsive"><table class="table table-hover"><thead><tr><th>Received</th><th>Email</th><th>Arrived via</th><th>Customer match</th><th>What the hub found</th><th>Result</th><th style="width:1%"></th></tr></thead><tbody>
    ${rows.map(i => `<tr class="${INTAKE_QUIET.includes(i.result) ? 'opacity-50' : ''}"><td class="mono text-nowrap">${esc(i.received.slice(5))}</td><td class="item-name" style="min-width:220px">${esc(i.subject)}<div class="item-sub">${esc(i.from)} · ${esc(i.attach)}</div></td><td style="min-width:150px">${srcLabel(i.via)}<div class="item-sub">${esc(srcInfo(i.via).how)}</div></td><td>${esc(i.match)}</td><td style="min-width:220px"><div class="tag-list">${i.flags.map(f => `<span class="tag">${esc(f)}</span>`).join('')}</div><div class="item-sub mt-1">Auto-reply: ${esc(i.reply)}</div></td><td>${intakeBadge(i)}</td><td>${open(i)}</td></tr>`).join('')}
    ${rows.length ? '' : '<tr><td colspan="7" class="empty">Nothing here.</td></tr>'}
  </tbody></table></div><div class="table-footer"><span>${T.intakeFilter === 'all' && aside ? `${aside} email${aside === 1 ? '' : 's'} set aside as not order related. <a href="#intake" onclick="event.preventDefault();act.tool('intakeFilter','ignored')">Show</a>` : `How mail gets here is on <a href="#email">Email setup</a>.`}</span><span>Showing ${rows.length} of ${intake.length} emails</span></div></div>
  ${detailCard('Example auto-reply', 'sent for PO-4515 at 6:53 am, no human involved', `<div class="email"><div class="hd">To: Luis Ortega (TCC) · Cc: Isaac Reyes · From: ${HUB.address} · Subject: We received TCC PO 2026-0502 (Sugarloaf Student Housing)</div>
    <p>Hi Luis, we received PO 2026-0502 for 150,000 sq ft of Summit Hickory and added it to your queue. Before we can place it with the factory we need:</p>
    <p>1. Ship-to address for the Sugarloaf job site<br>2. Need-by dates for shipments 2 and 3 (shipment 1 is set for Mar 1, 2027)</p>
    <p>Reply to this email, or answer on your order page: <a href="#portal" onclick="act.portalCustomer('tcc')">${pageUrl('tcc')}</a>. Shipment 1 must be placed by <b>Nov 23</b> to arrive by Mar 1.</p>
    <p>Still open on your other orders: Peachtree Commons balance pull-in is under review.</p></div>`)}`;
}

function viewOrdersByShipment(tab) {
  const FAR = new Date(2100,0,1);
  let list = shipments.filter(s => tab === 'queue' ? !s.placedAt : tab === 'complete' ? po(s.po).lane === 'complete' : !!s.placedAt && po(s.po).lane !== 'complete').map(s => ({ s, p: po(s.po) })).filter(({ s, p }) => (T.orderFilter === 'all' || (T.orderFilter === 'attention' ? ['crit','warn'].includes(health(s).k) : p.customer === T.orderFilter)) && matches(s.name, p.id, p.job, cust(p.customer).name, p.site, refText(s)))
    .sort((a, b) => tab === 'queue' ? ((placeBy(a.s) || FAR) - (placeBy(b.s) || FAR)) : ((nextMs(a.s)?.date || FAR) - (nextMs(b.s)?.date || FAR)));
  if (T.orderSort === 'customer') list.sort((a, b) => cust(a.p.customer).name.localeCompare(cust(b.p.customer).name));
  if (T.orderSort === 'sqft') list.sort((a, b) => b.s.sqft - a.s.sqft);
  if (T.orderSort === 'needby') list.sort((a, b) => (a.s.needBy ? d(a.s.needBy) : FAR) - (b.s.needBy ? d(b.s.needBy) : FAR));
  return `<div class="data-table-wrapper"><div class="table-responsive"><table class="table table-hover"><thead><tr><th>Shipment</th><th>Customer · Job</th><th>Kind</th><th class="num">Sq ft</th><th>Need-by</th><th>Status</th><th>${tab==='queue'?'Place by':'Stage → next milestone'}</th></tr></thead><tbody>
    ${list.map(({ s, p }) => { const h = health(s); const pb = placeBy(s); const n = nextMs(s);
      const last = tab === 'queue'
        ? (pb ? `<span class="mono">${fmt(pb)}</span> <span class="item-sub">${rel(pb)}</span>` : '<span class="text-body-secondary">unknown</span>')
        : (isDelivered(s) ? `<span class="text-body-secondary">Delivered ${fmt(eta(s))}</span>` : `${esc(stageName(s))}<div class="item-sub">→ ${esc(n.name)} <span class="mono">${fmt(n.date)}</span></div>`);
      return `<tr class="link" onclick="go('po-${p.id.slice(3)}')"><td class="item-name"><a href="#po-${p.id.slice(3)}">${esc(s.name)}</a><div class="item-sub mono">${p.id}</div></td><td>${esc(cust(p.customer).name)}<div class="item-sub">${esc(p.job)} · ${esc(p.site)}</div></td><td><span class="ship-kind">${s.type === 'container' ? 'Ocean container' : 'LTL / pallet'}</span><div class="item-sub">${esc(s.origin)}${s.port ? ' → ' + esc(s.port) : ''}</div></td><td class="num">${s.sqft.toLocaleString()}</td><td class="mono">${needShort(s) || sb('pending', 'no date')}</td><td>${pill(h)}</td><td>${last}</td></tr>`; }).join('')}
    ${list.length ? '' : '<tr><td colspan="7" class="empty">No shipments match.</td></tr>'}
  </tbody></table></div>${tableFooter(list.length, 'shipments')}</div>`;
}

function viewOrders(tab) {
  const head = ordersHeader() + pageNav(ordersTabs(tab), searchBox(groupBy === 'shipment' ? 'Search shipments or any PO, order, or booking #…' : 'Search orders or any PO, order, or booking #…') + orderTools()) + tabDesc(TAB_DESC[tab]);
  if (groupBy === 'shipment') return head + viewOrdersByShipment(tab);
  const FAR = new Date(2100,0,1);
  const list = pos.filter(p => p.lane === tab && (T.orderFilter === 'all' || (T.orderFilter === 'attention' ? ['crit','warn'].includes(poHealth(p)) : p.customer === T.orderFilter)) && matches(p.id, p.job, cust(p.customer).name, p.site, shipsOf(p.id).map(refText).join(' ')));
  if (T.orderSort === 'customer') list.sort((a, b) => cust(a.customer).name.localeCompare(cust(b.customer).name));
  if (T.orderSort === 'sqft') list.sort((a, b) => b.sqft - a.sqft);
  if (T.orderSort === 'needby') { const first = p => { const ds = shipsOf(p.id).filter(s => s.needBy).map(s => d(s.needBy)); return ds.length ? Math.min(...ds) : FAR; }; list.sort((a, b) => first(a) - first(b)); }
  return head +
  `<div class="data-table-wrapper"><div class="table-responsive"><table class="table table-hover"><thead><tr><th>PO</th><th>Customer · Job</th><th class="num">Sq ft</th><th>Shipments</th><th>${tab==='queue'?'Waiting on':'Status'}</th><th>${tab==='queue'?'Place by':tab==='complete'?'Completed':'Next milestone'}</th></tr></thead><tbody>
    ${list.map(p => { const sh = shipsOf(p.id); const h = poHealth(p);
      const nextCol = tab === 'complete' ? `<span class="mono">${fmtLong(completedOn(p))}</span>` : tab === 'queue'
        ? (() => { const dated = sh.filter(s => s.needBy && !s.placedAt).map(placeBy).sort((a,b)=>a-b); return dated.length ? `<span class="mono">${fmt(dated[0])}</span> <span class="item-sub">${rel(dated[0])}</span>` : '<span class="text-body-secondary">unknown</span>'; })()
        : (() => { const live = sh.filter(s => s.placedAt && !isDelivered(s)).map(s => ({s, n: nextMs(s)})).sort((a,b)=>a.n.date-b.n.date)[0]; return live ? `${esc(live.n.name)} <span class="mono">${fmt(live.n.date)}</span><div class="item-sub">${esc(live.s.name)}</div>` : '<span class="text-body-secondary">—</span>'; })();
      const statusCol = tab === 'complete' ? `${sb('active', 'Complete')}<div class="item-sub mt-1">${sh.length} of ${sh.length} delivered and invoiced</div>` : tab === 'queue' ? queueReasons(p).map(r => `<div style="font-size:13px">${esc(r)}</div>`).join('') : `${pill({k:h, t:PO_LABEL[h]})}<div class="item-sub mt-1">${sh.filter(isDelivered).length} of ${sh.length} delivered</div>`;
      return `<tr class="link" onclick="go('po-${p.id.slice(3)}')"><td class="mono">${p.id}</td><td class="item-name"><a href="#po-${p.id.slice(3)}">${esc(cust(p.customer).name)}</a><div class="item-sub">${esc(p.job)} · ${esc(p.site)}</div></td><td class="num">${p.sqft.toLocaleString()}</td><td>${sh.map(s => `<div style="font-size:13px">${esc(s.name)} ${needShort(s) ? `<span class="mono text-body-secondary">${needShort(s)}</span>` : sb('pending', 'no date')}</div>`).join('')}</td><td>${statusCol}</td><td>${nextCol}</td></tr>`; }).join('')}
    ${list.length ? '' : '<tr><td colspan="6" class="empty">No orders match.</td></tr>'}
  </tbody></table></div>${tableFooter(list.length, 'orders')}</div>`;
}

const CO_STATUS = { pending: ['pending', 'Pending'], approved: ['active', 'Approved'], rejected: ['danger', 'Rejected'], modified: ['info', 'Modified'] };
const CONTEXT_ICON = { Shipment:'box-seam', Order:'file-earmark-text', Customer:'building', Vendor:'truck', Contact:'person' };
const coSrc = c => { if (c.via === 'Message') return 'page'; const t = coThread(c), m = t && t.msgs.find(x => x[0] === 'them'); return m ? msgSrc(m) : 'direct'; };
function coRow(c, opts = {}) {
  const st = sb(...CO_STATUS[c.status]); const t = coTarget(c), pending = c.status === 'pending', open = coPanel && coPanel.id === c.id;
  return actionItem(pending ? 'warn' : 'muted',
    `<span class="mono">${c.id}</span> ${esc(c.type)} · ${t.html} ${st}${opts.showContext === false ? '' : ` <span class="tag"><i class="bi bi-${CONTEXT_ICON[c.context]} me-1"></i>${c.context}</span>`}${c.email ? ` <a class="tag blue" href="#chat-${c.thread}" style="text-decoration:none" title="Split from one email; one reply answers all of them"><i class="bi bi-envelope me-1"></i>${emailGroup(c).indexOf(c) + 1} of ${emailGroup(c).length} from one email</a>` : ''}`,
    `<span class="mono">${esc(c.from)} → ${esc(c.to)}</span> · ${esc(c.by)} · ${srcLabel(coSrc(c))} · ${fmt(c.received)}${c.impact ? `<div class="mt-1"><b>Impact:</b> ${esc(c.impact)}</div>` : ''}${c.note ? `<div class="text-body-secondary">${CO_STATUS[c.status][1]} by ${esc(c.note)}</div>` : ''}${pending && !open ? `<div class="mt-1"><a href="#" onclick="event.preventDefault();act.coOpen('${c.id}','approved')"><i class="bi bi-envelope-open me-1"></i>What ${esc(whoSaid(c).split(' ')[0])} receives</a></div>` : ''}${coPanelHtml(c)}`,
    pending && !open ? `<button class="btn btn-sm btn-primary" onclick="act.decideCO('${c.id}','approved')"><i class="bi bi-check-lg me-1"></i>Approve</button><button class="btn btn-sm btn-outline-secondary" onclick="act.coOpen('${c.id}','modified')"><i class="bi bi-pencil me-1"></i>Modify</button><button class="btn btn-sm btn-outline-danger" onclick="act.coOpen('${c.id}','rejected')"><i class="bi bi-x-lg me-1"></i>Reject</button>` : '',
    pending ? '' : 'done');
}
function viewChanges() {
  const count = s => changes.filter(c => c.status === s).length;
  let list = changes.filter(c => c.status === coTab && (coContext === 'All' || c.context === coContext) && matches(c.id, c.type, c.by, coTarget(c).label, c.from, c.to));
  list = coSort === 'context' ? [...list].sort((a, b) => CONTEXTS.indexOf(a.context) - CONTEXTS.indexOf(b.context) || (b.received > a.received ? 1 : -1)) : [...list].sort((a, b) => b.received > a.received ? 1 : -1);
  const contextSelect = filterTool('coContext', [['All','All contexts'], ...CONTEXTS.map(x => [x, `${x} (${changes.filter(c => c.status === coTab && c.context === x).length})`])]);
  const sortToggle = sortTool('coSort', [['newest','Newest first'],['context','By context']]);
  /* Pending: the quick ones first. An address or a contact is a record update; a date moves production or freight (Nov 9). */
  const group = kind => { const items = list.filter(c => crKind(c) === kind); return items.length ? `<li class="list-head"><span><b>${CR_KIND[kind][0]}</b> <span class="count">${items.length}</span><span class="d-none d-md-inline"> ${CR_KIND[kind][1]}</span></span>${kind === 'info' && items.length > 1 ? `<button class="btn btn-sm btn-outline-secondary" onclick="act.approveInfo('${items.map(c => c.id).join(',')}')"><i class="bi bi-check2-all me-1"></i>Approve all ${items.length}</button>` : ''}</li>${items.map(c => coRow(c)).join('')}` : ''; };
  const rows = coTab === 'pending' ? group('info') + group('schedule') : list.map(c => coRow(c)).join('');
  return pageHeader('Change requests', 'Every requested change, from anyone, waiting on a decision.') +
  pageNav(tabsUl(CO_TABS.map(t => [t[0], t[1], count(t[2]), t[3]]), CO_TABS.find(t => t[2] === coTab)[0]), searchBox('Search change requests…') + contextSelect + sortToggle) +
  tabDesc({ pending:'Waiting on a decision from Surface Edge. Information first, since those clear fast; the hub drafts the impact and a person clicks. Every decision sends a reply, and you can read it before it goes.', approved:'Accepted as requested. Milestones, constraints, or records were updated and the requester was told.', modified:'Accepted with changes. A counter-proposal went back to the requester.', rejected:'Declined with a reason. The requester was told what would make it workable.' }[coTab]) +
  `<div class="detail-card grow"><ul class="action-list">${list.length ? rows : `<li class="empty">No ${coTab} change requests${coContext !== 'All' ? ' for ' + coContext.toLowerCase() + 's' : ''}.</li>`}</ul>${tableFooter(list.length, 'change requests')}</div>`;
}

/* Notes and a link to the job folder on every order, from the scope page ("notes and links to the job folder").
   Notes are short, dated and signed. The folder link opens wherever the job's documents live (OneDrive today). Sample values. */
const ORDER_NOTES = {
  'PO-4471': { folder:'Jobs/ILG/WC-118 Fairway at Westchase', notes:[['2026-09-16', TEAM.marlene, 'Superintendent wants deliveries before 10 am. Call Ray the day before.']] },
  'PO-4495': { folder:'Jobs/ILG/LF-204 Lakeshore Flats' },
  'PO-4488': { folder:'Jobs/TCC/2207 Peachtree Commons Phase 2', notes:[['2026-09-03', TEAM.ryan, 'White boxes and generic labels on this job. Already on the factory PO.'], ['2026-10-24', TEAM.melissa, 'Amenity floor may start early. See the balance pallet change request.']] },
  'PO-4515': { notes:[['2026-10-26', TEAM.marlene, 'Isaac forwarded this one. Asked him to have Luis send POs to orders@ directly.']] },
};
pos.forEach(p => { const x = ORDER_NOTES[p.id] || {}; p.notes = (x.notes || []).map(([at, by, text]) => ({ at, by, text })); if (x.folder) p.folder = x.folder; });
let folderEditing = null;   // the order whose folder link is being edited
const folderRow = p => folderEditing === p.id
  ? `<div class="input-group input-group-sm"><input class="form-control" id="folder-${p.id}" value="${esc(p.folder || '')}" placeholder="Paste the folder link" onkeydown="if(event.key==='Enter')act.saveFolder('${p.id}');if(event.key==='Escape')act.cancelFolder()"><button class="btn btn-primary" onclick="act.saveFolder('${p.id}')">Save</button></div>`
  : p.folder ? `<a href="#po-${p.id.slice(3)}" onclick="event.preventDefault();act.openFolder('${p.id}')"><i class="bi bi-folder2-open me-1"></i>${esc(p.folder.split('/').pop())}</a> <a href="#po-${p.id.slice(3)}" class="fw-normal" onclick="event.preventDefault();act.editFolder('${p.id}')">change</a>`
  : `<a href="#po-${p.id.slice(3)}" class="fw-normal" onclick="event.preventDefault();act.editFolder('${p.id}')">Add link</a>`;
function orderNotesCard(p) {
  const notes = p.notes || [];
  const list = notes.length ? `<ul class="timeline mb-2">${[...notes].reverse().map(n => `<li class="timeline-item"><div class="timeline-icon gray"><i class="bi bi-sticky"></i></div><div class="minw0"><div class="timeline-text">${esc(n.text)}</div><div class="timeline-time">${esc(n.by)} · ${fmtLong(n.at)}</div></div></li>`).join('')}</ul>` : '<div class="item-sub mb-2">No notes yet.</div>';
  return detailCard('Notes', notes.length ? String(notes.length) : '', `${list}<label class="visually-hidden" for="note-${p.id}">Add a note</label><textarea class="form-control form-control-sm" id="note-${p.id}" rows="2" placeholder="Add a note for the team…"></textarea><div class="d-flex justify-content-end mt-2"><button class="btn btn-sm btn-outline-secondary" onclick="act.addNote('${p.id}')"><i class="bi bi-sticky me-1"></i>Add note</button></div>`);
}
Object.assign(act, {
  addNote(poId) {
    const el = document.getElementById('note-' + poId), text = (el?.value || '').trim(); if (!text) { el?.focus(); return; }
    const p = po(poId); (p.notes = p.notes || []).push({ at:iso(TODAY), by:TEAM[ME], text }); p.activity.push([iso(TODAY), `${TEAM[ME]} added a note.`]);
    toast('<b>Note added.</b> Everyone on the order sees it.'); render();
  },
  editFolder(poId) { folderEditing = poId; render(); setTimeout(() => document.getElementById('folder-' + poId)?.focus(), 0); },
  saveFolder(poId) {
    const v = (document.getElementById('folder-' + poId)?.value || '').trim(), p = po(poId);
    if (v !== (p.folder || '')) { if (v) p.folder = v; else delete p.folder; p.activity.push([iso(TODAY), v ? `${TEAM[ME]} linked the job folder.` : `${TEAM[ME]} removed the job folder link.`]); toast(v ? '<b>Job folder linked.</b>' : '<b>Link removed.</b>'); }
    folderEditing = null; render();
  },
  cancelFolder() { folderEditing = null; render(); },
  openFolder(poId) { toast(`<b>Prototype.</b> This would open ${esc(po(poId).folder)} in OneDrive.`); },
});

/* Sidebar shared by the order page and its shipment edit page: gate checklist, source, attachment. */
function poSidebar(p, c) {
  const gateDone = p.gate.filter(g => g[3] !== 'pending').length;
  return `<div class="detail-card"><div class="detail-card-header"><h3>Before we can proceed</h3><span class="card-note">${gateDone} of ${p.gate.length}</span></div>
      <ul class="check-list">${p.gate.map(g => `<li class="check-item ${g[3]==='na'?'na':''} ${g[3]==='over'?'over':''}"><input class="form-check-input" type="checkbox" disabled ${g[3]==='done'||g[3]==='over'?'checked':''} aria-label="${esc(g[1])}"><div class="check-label">${esc(g[1])}<div class="check-sub">${g[3]==='na'?'Not required':g[3]==='over'?'Overridden by Rob':g[3]==='done'?'Complete':'Waiting on ' + esc(g[2]) + (g[0] === 'delivery' ? noContactNote(p) : '')}</div></div>${g[3]==='pending' ? `<div class="btn-group btn-group-sm"><button class="btn btn-outline-secondary" onclick="act.gate('${p.id}','${g[0]}','done')">Done</button><button class="btn btn-outline-secondary" title="Proceed without it; logged on the order" onclick="act.gate('${p.id}','${g[0]}','over')">Override</button></div>` : ''}</li>`).join('')}</ul>
      <div class="detail-card-footer">Override is the sanctioned version of "go ahead anyway." It is logged on the order and counted per person.</div></div>
    ${itemsCard(p)}
    ${detailCard('Source', '', `<ul class="meta-list">
      <li class="meta-item"><span class="meta-label">Received</span><span class="meta-value mono">${fmtLong(p.received)}</span></li>
      <li class="meta-item"><span class="meta-label">Format</span><span class="meta-value">${esc(p.source)}</span></li>
      <li class="meta-item"><span class="meta-label">Contact</span><span class="meta-value">${esc(c.contact)}<div class="fw-normal text-body-secondary mono">${esc(c.email)}</div></span></li>
      <li class="meta-item"><span class="meta-label">Sales rep</span><span class="meta-value">${esc(p.rep)}</span></li>
      <li class="meta-item"><span class="meta-label">Job folder</span><span class="meta-value">${folderRow(p)}</span></li>
      <li class="meta-item"><span class="meta-label">Lead times in portal</span><span class="meta-value">${c.showLeadTimes ? 'Visible' : 'Hidden'} <a href="#po-${p.id.slice(3)}" onclick="act.toggleLead('${c.id}')" class="fw-normal">change</a></span></li></ul>`)}
    ${ackCard(p)}
    ${detailCard('Attachments', '', `<div class="d-flex align-items-center gap-2"><div class="stat-icon gray" style="width:36px;height:36px"><i class="bi bi-file-earmark-pdf"></i></div><div class="minw0 flex-grow-1"><div class="text-truncate" style="font-size:13px;font-weight:500">${esc(p.source.replace(/^PDF \(|\)$/g, '') || 'Email body')}</div><div class="item-sub">Original as received · ${fmt(p.received)}</div></div><a href="#po-${p.id.slice(3)}" class="card-action" style="font-size:13px;font-weight:500;text-decoration:none" onclick="act.stub('<b>Prototype.</b> The original would open here.')">Open</a></div>`)}
    ${orderNotesCard(p)}`;
}
const activityIcon = text => { const ic = /approved|delivered|complete|moved/i.test(text) ? 'green' : /rejected|missed|late|override/i.test(text) ? 'amber' : /received|sent|reminder/i.test(text) ? 'blue' : 'gray'; return [ic, { green:'check-lg', amber:'exclamation-lg', blue:'envelope', gray:'dot' }[ic]]; };

function viewPO(id, tab = 'shipments') {
  const p = po(id); if (!p) return `<div class="status-banner pending"><i class="bi bi-exclamation-circle"></i> No order ${esc(id)}.</div>`;
  const c = cust(p.customer); const sh = shipsOf(id); const cos = changes.filter(x => x.po === id); const ths = threadsOnPO(id);
  const reasons = queueReasons(p); const h = poHealth(p); const n = p.id.slice(3);
  const waiting = sh.filter(s => !s.placedAt); const notPlaced = waiting.length ? ` ${waiting.length} of ${sh.length} shipments not placed yet: ${waiting.map(s => `${esc(s.name)} (${shipWaitingOn(s)})`).join(' · ')}.` : '';
  const banner = p.lane === 'complete' ? `<div class="status-banner active"><i class="bi bi-check-circle-fill"></i><span>This order is <strong>complete</strong>. All ${sh.length} shipments delivered and invoiced; the last delivered ${fmtLong(completedOn(p))}.</span></div>`
    : p.lane === 'queue' ? `<div class="status-banner pending"><i class="bi bi-hourglass-split"></i><span>This order is <strong>in queue</strong>. Waiting on: ${reasons.length ? reasons.join(' · ') : 'placement'}.</span></div>`
    : h === 'crit' ? `<div class="status-banner danger"><i class="bi bi-exclamation-triangle-fill"></i><span>This order is <strong>at risk</strong>. At least one shipment will miss its need-by date on current lead times.${notPlaced}</span></div>`
    : waiting.length ? `<div class="status-banner pending"><i class="bi bi-hourglass-split"></i><span>This order is <strong>in production</strong>.${notPlaced}</span></div>`
    : `<div class="status-banner active"><i class="bi bi-check-circle-fill"></i><span>This order is <strong>in production</strong> and on track. ${sh.filter(isDelivered).length} of ${sh.length} shipments delivered.</span></div>`;
  const tabs = tabsUl([[`po-${n}`, 'Shipments', sh.length], [`po-${n}-changes`, 'Change requests', cos.length, cos.some(x => x.status === 'pending') ? 'warning' : 'secondary'], [`po-${n}-chats`, 'Chats', ths.length, ths.some(t => t.status === 'open') ? 'warning' : 'secondary'], [`po-${n}-activity`, 'Activity', p.activity.length]], tab === 'shipments' ? `po-${n}` : `po-${n}-${tab}`);
  const tools = { shipments: `<button class="btn btn-sm btn-outline-secondary" onclick="act.expandAll('${p.id}', true)">Expand all</button><button class="btn btn-sm btn-outline-secondary" onclick="act.expandAll('${p.id}', false)">Collapse all</button><button class="btn btn-sm btn-primary" onclick="act.addShipment('${p.id}')"><i class="bi bi-plus-lg me-1"></i>Add shipment</button>`,
    changes: `<a class="btn btn-sm btn-outline-secondary" href="#changes">All change requests</a>`, chats: `<a class="btn btn-sm btn-outline-secondary" href="#chats-open">All chats</a>`, activity: '' }[tab] || '';
  const main = tab === 'changes' ? `<div class="detail-card"><ul class="action-list">${cos.length ? cos.map(x => coRow(x)).join('') : '<li class="empty">None on this order.</li>'}</ul></div>`
    : tab === 'chats' ? `<div class="detail-card"><ul class="thread-list">${ths.length ? ths.map(t => threadListItem(t, false)).join('') : '<li class="empty">No conversations on this order.</li>'}</ul></div>`
    : tab === 'activity' ? `<div class="detail-card"><div class="detail-card-body" style="padding:6px 20px"><ul class="timeline">${[...p.activity].reverse().map(a => { const [ic, icon] = activityIcon(a[1]); return `<li class="timeline-item"><div class="timeline-icon ${ic}"><i class="bi bi-${icon}"></i></div><div class="minw0"><div class="timeline-text">${esc(a[1])}</div><div class="timeline-time">${fmtLong(a[0])}</div></div></li>`; }).join('')}</ul></div></div>`
    : `<div class="stack" style="gap:10px">${sh.map(s => shipCard(s, {office:true})).join('')}</div>`;
  return pageHeader(esc(p.job), `${esc(c.name)}${p.jobNo ? ` · job <span class="mono">${esc(p.jobNo)}</span>` : ''}${p.custPO ? ` · PO <span class="mono">${esc(p.custPO)}</span>` : ''} · ${esc(p.site)} · ${sqft(p.sqft)} · ${esc(p.product)}`,
    `${pill({k:h, t:PO_LABEL[h]})}<button class="btn btn-outline-secondary btn-sm" onclick="act.remind('${p.id}')"><i class="bi bi-bell me-1"></i> Remind customer</button><a class="btn btn-outline-secondary btn-sm" href="#portal-po-${n}"><i class="bi bi-eye me-1"></i> View as customer</a><div class="dropdown"><button class="btn btn-outline-secondary btn-sm dropdown-toggle" data-bs-toggle="dropdown"><i class="bi bi-three-dots"></i></button><ul class="dropdown-menu dropdown-menu-end"><li><a class="dropdown-item" href="#po-${n}" onclick="event.preventDefault();act.addShipment('${p.id}')"><i class="bi bi-plus-lg me-2"></i>Add shipment</a></li><li><a class="dropdown-item" href="#po-${n}" onclick="act.stub('<b>Prototype.</b> Original email would open here.')"><i class="bi bi-envelope me-2"></i>View original email</a></li><li><hr class="dropdown-divider"></li><li><a class="dropdown-item text-danger" href="#po-${n}" onclick="act.stub('<b>Prototype.</b> Cancellation would need a reason and a customer notice.')"><i class="bi bi-x-circle me-2"></i>Cancel order</a></li></ul></div>`,
    { back: 'orders-' + p.lane, id: p.id }) + banner + pageNav(tabs, tools) +
  `<div class="show-layout"><div class="show-main">${main}</div><div class="show-sidebar">${poSidebar(p, c)}</div></div>`;
}

const ORIGIN_LABEL = { daizhin:'Daizhin, Korea', vina:'Vina Floor, Vietnam', 'wanke-ga':'Wanke Georgia', 'wanke-pdx':'Wanke Portland' };
function viewShipEdit(sid) {
  const s = ship(sid); if (!s) return `<div class="status-banner pending"><i class="bi bi-exclamation-circle"></i> No shipment ${esc(sid)}.</div>`;
  const p = po(s.po); const c = cust(p.customer);
  const origins = vendors.filter(v => v.roles.includes('Factory') || v.roles.includes('Warehouse'));
  const fwds = vendors.filter(v => v.roles.includes('Freight forwarder'));
  const carriers = vendors.filter(v => v.roles.some(r => /carrier/i.test(r)));
  const field = (label, input, full) => `<div class="${full ? 'col-12' : 'col-md-6'}"><label class="form-label small" for="${input.match(/id="([^"]+)"/)[1]}">${label}</label>${input}</div>`;
  const sel = (id, opts, val, blank) => `<select class="form-select form-select-sm" id="${id}">${blank ? '<option value="">—</option>' : ''}${opts.map(o => `<option value="${o[0]}" ${o[0] === val ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
  const txt = (id, val, type = 'text') => `<input class="form-control form-control-sm ${type !== 'text' ? 'mono' : ''}" id="${id}" type="${type}" value="${esc(val ?? '')}">`;
  return pageHeader(`Edit ${esc(s.name)}`, `${esc(p.job)} · ${esc(c.name)} · ${esc(stageName(s))}`,
    `<a class="btn btn-outline-secondary btn-sm" href="#po-${p.id.slice(3)}">Cancel</a><button class="btn btn-primary btn-sm" onclick="act.saveShip('${s.id}')"><i class="bi bi-check-lg me-1"></i> Save shipment</button>`,
    { back: 'po-' + p.id.slice(3), id: p.id }) +
  `<div class="show-layout"><div class="show-main">
    ${detailCard('Shipment', `${s.type === 'container' ? 'Ocean container' : 'LTL / pallet'}`, `<div class="row g-3">
      ${field('Name', txt('f-name', s.name))}
      ${field('Kind', sel('f-type', [['container','Ocean container'],['ltl','LTL / pallet']], s.type))}
      ${field('Quantity (sq ft)', txt('f-sqft', s.sqft, 'number'))}
      ${field('Need-by date (committed)', txt('f-needby', s.asap || s.needAfter ? '' : s.needBy || '', 'date') + `<div class="form-check mt-1"><input class="form-check-input" type="checkbox" id="f-asap" ${s.asap ? 'checked' : ''}><label class="form-check-label small" for="f-asap">ASAP: as soon as it can be made and shipped</label></div>${s.needAfter ? `<div class="item-sub mt-1">Now ${esc(afterText(s))}${s.needBy ? ` (${fmt(s.needBy)})` : ''}. A date here replaces that.</div>` : ''}${s.requested ? `<div class="item-sub mt-1">Customer PO asked for ${fmt(s.requested)}.</div>` : ''}`)}
      ${field('Origin', sel('f-origin', origins.map(v => [v.id, `${v.name} · ${v.roles[0]}`]), s.originCo))}
      ${field('US port (ocean only)', sel('f-port', Object.keys(C.ocean).map(k => [k, `${k} · ${C.ocean[k]} days`]), s.port, true))}
      ${field('Stops at a warehouse (ocean only)', sel('f-via', vendors.filter(v => v.roles.includes('Warehouse')).map(v => [v.id, `${v.name} · ${v.hq}`]), s.via, true))}
      ${field('Last leg distance', sel('f-band', BANDS.map(b => [b[0], `${b[1]} · ${C.pickup + legDays({ band: b[0] })} days from release`]), s.band || 'local'))}
      ${field('Destination', txt('f-dest', s.dest), true)}
      ${field('Freight forwarder', sel('f-forwarder', fwds.map(v => [v.id, v.name]), s.forwarder, true))}
      ${field('Carrier (last leg)', sel('f-carrier', carriers.map(v => [v.id, `${v.name} · ${v.roles[0]}`]), s.carrier, true))}
      ${field('Placed / released on', txt('f-placed', s.placedAt || '', 'date'))}
    </div>`)}
    ${detailCard('Paperwork and delivery', 'from the PO, acknowledgement, and cover page', `<div class="row g-3">
      ${field('Customer PO #', txt('f-custPO', s.custPO || ''))}
      ${field('Sidemark', txt('f-sidemark', s.sidemark || ''))}
      ${field('Navigator order # (ERP)', txt('f-erpOrder', s.erpOrder || ''))}
      ${field('Factory PO #', txt('f-factoryPO', s.factoryPO || ''))}
      ${field('Delivery contact', txt('f-dl-name', s.delivery?.name || ''))}
      ${field('Contact phone', txt('f-dl-phone', s.delivery?.phone || ''))}
      ${field('Delivering to', sel('f-dl-site', [['Job site','Job site'],['Warehouse','Warehouse']], s.delivery?.site || 'Job site'))}
      <div class="col-md-6 d-flex align-items-end gap-4"><div class="form-check"><input class="form-check-input" type="checkbox" id="f-dl-dock" ${s.delivery?.dock ? 'checked' : ''}><label class="form-check-label small" for="f-dl-dock">Dock door</label></div><div class="form-check"><input class="form-check-input" type="checkbox" id="f-dl-forklift" ${s.delivery?.forklift ? 'checked' : ''}><label class="form-check-label small" for="f-dl-forklift">Forklift</label></div></div>
      <div class="col-12"><label class="form-label small" for="f-dl-rules">Delivery rules, one per line</label><textarea class="form-control form-control-sm" id="f-dl-rules" rows="3">${esc((s.delivery?.rules || []).join('\n'))}</textarea></div>
    </div>`)}
    ${s.type === 'container' && s.placedAt ? detailCard('Steps between milestones', 'record each as it happens', `<div class="row g-3">${steps(s).map(x => field(x.name, txt('f-step-' + x.key, (s.steps || {})[x.key] || '', 'date'))).join('')}</div>`) : ''}
    ${detailCard('Notes for the open order status', 'customers see these', `${(s.log || []).length ? `<ul class="small mb-3 ps-3">${s.log.map(l => `<li><span class="mono">${fmt(l.at)}</span> ${esc(l.text)}</li>`).join('')}</ul>` : ''}<div class="row g-3">${field('Add a note', `<input class="form-control form-control-sm" id="f-log" list="log-hints">`, true)}</div><datalist id="log-hints">${['Booking bumped', 'Production + cartons', 'Hold at port', 'Released at port', 'Diverted to warehouse', 'Swapped dates with order'].map(x => `<option value="${x}">`).join('')}</datalist><div class="item-sub mt-2">For what the order record cannot know on its own. It goes in the notes column of the customer's report; anything internal belongs in the order's notes.</div>`)}
    ${detailCard('What saving changes', '', `<div style="font-size:13px;color:var(--text-2);line-height:1.6">Changing the need-by, origin, port, or placed date recalculates every milestone from the lead times in Constraints. The customer sees the new dates in their portal${c.showLeadTimes ? '' : ' (lead times are hidden for this customer, so only the need-by and status)'}. Changing the kind switches between the ocean and domestic milestone chains. Renaming is cosmetic and logged.</div>`)}
    ${detailCard('Milestones at current values', '', msList(s))}
  </div><div class="show-sidebar">${poSidebar(p, c)}</div></div>`;
}

/* Alan's ask from Oct 23: hold salespeople accountable for how clean their orders arrive and how much they change.
   Account numbers come from each rep's customers; order numbers come from the orders each rep handled. */
const reps = () => [...new Set([...customers.map(c => c.rep), ...pos.map(p => p.rep)])].sort();
function repStats(r) {
  const cs = customers.filter(c => c.rep === r), ps = pos.filter(p => p.rep === r), sh = ps.flatMap(p => shipsOf(p.id));
  return {
    customers: cs.length,
    completeness: cs.length ? Math.round(cs.reduce((a, c) => a + c.completeness, 0) / cs.length) : null,
    cos90: cs.reduce((a, c) => a + c.cos90, 0),
    open: ps.filter(p => !shipsOf(p.id).every(isDelivered)).length,
    queued: ps.filter(p => p.lane === 'queue').length,
    undated: sh.filter(s => !s.needBy).length,
    pending: changes.filter(c => c.status === 'pending' && ((c.po && po(c.po).rep === r) || (!c.po && c.target && cust(c.target) && cust(c.target).rep === r))).length,
    forwarded: intake.filter(i => i.flags.some(f => /sent by sales rep/i.test(f)) && i.link && po(i.link) && po(i.link).rep === r).length,
    overrides: ps.reduce((a, p) => a + p.gate.filter(g => g[3] === 'over').length, 0),
  };
}
function repsTable() {
  const num = (v, bad) => `<td class="num ${bad ? 'text-danger' : ''}">${v}</td>`;
  return `<div class="data-table-wrapper"><div class="table-responsive"><table class="table table-hover"><thead><tr><th>Salesperson</th><th class="num">Customers</th><th class="num">PO completeness</th><th class="num">Changes / 90d</th><th class="num">Open orders</th><th class="num">In queue</th><th class="num">Need-by missing</th><th class="num">Changes pending</th><th class="num">POs they forwarded</th><th class="num">Overrides</th></tr></thead><tbody>
    ${reps().map(r => { const x = repStats(r); return `<tr class="link" onclick="T.custFilter='${esc(r)}';go('customers')"><td class="item-name">${esc(r)}<div class="item-sub">${customers.filter(c => c.rep === r).map(c => esc(c.name)).join(', ') || 'no accounts'}</div></td>${num(x.customers)}${num(x.completeness == null ? '—' : x.completeness + '%', x.completeness != null && x.completeness < 50)}${num(x.cos90, x.cos90 >= 10)}${num(x.open)}${num(x.queued)}${num(x.undated, x.undated >= 3)}${num(x.pending)}${num(x.forwarded, x.forwarded > 0)}${num(x.overrides, x.overrides > 0)}</tr>`; }).join('')}
  </tbody></table></div>${tableFooter(reps().length, 'salespeople')}</div>
  <p class="item-sub mt-2">PO completeness and changes / 90d come from each rep's accounts; the other columns count the orders each rep handled. "POs they forwarded" counts POs that came from the rep instead of the customer. Red marks a number worth a conversation. Click a row to see that rep's customers.</p>`;
}
function viewCustomers(tab) {
  const rows = customers.filter(c => (!tab || custStatus(c) === tab) && (T.custFilter === 'all' || c.rep === T.custFilter) && matches(c.name, c.hq, c.contact, c.rep));
  if (T.custSort === 'name') rows.sort(byName('name'));
  if (T.custSort === 'completeness') rows.sort((a, b) => a.completeness - b.completeness);
  if (T.custSort === 'changes') rows.sort((a, b) => b.cos90 - a.cos90);
  const tools = searchBox('Search customers…') + filterTool('custFilter', [['all','All reps'], ...[...new Set(customers.map(c => c.rep))].map(r => [r, 'Rep: ' + r])]) + sortTool('custSort', [['default','Default order'],['name','Name A–Z'],['completeness','PO completeness, lowest first'],['changes','Most change requests']]);
  const tabs = tabsUl(CUST_TABS.map(t => [t[0], t[1], t[0] === 'customers' ? customers.length : t[0] === 'customers-reps' ? reps().length : customers.filter(c => custStatus(c) === t[0].slice(10)).length, t[0] === 'customers-onboarding' ? 'warning' : t[0] === 'customers-active' ? 'success' : 'secondary']), tab ? 'customers-' + tab : 'customers');
  const desc = { active:'Onboarded and holding at least one open order.', onboarding:'First order received; account package, credit, preliminary notice, or tax status still open.', inactive:'Onboarded with no open orders. Open order status emails pause until the next PO.' }[tab] || 'Who we sell to, what they owe us, and how clean their orders arrive. Matched against the customer list export until the new system lands in February.';
  if (tab === 'reps') return pageHeader('Customers', 'Companies that buy from Surface Edge.') + pageNav(tabs, '') + tabDesc('Each salesperson\'s accounts and the orders they handled: how complete POs arrive, how often they change, and what is still missing.') + repsTable();
  return pageHeader('Customers', 'Companies that buy from Surface Edge.', `<button class="btn btn-primary btn-sm" onclick="act.stub('<b>Prototype.</b> New customer form would open here.')"><i class="bi bi-plus-lg me-1"></i> New customer</button>`) + pageNav(tabs, tools) + tabDesc(desc) +
  `<div class="data-table-wrapper"><div class="table-responsive"><table class="table table-hover"><thead><tr><th>Customer</th><th>Contact</th><th class="num">Active</th><th class="num">Queued</th><th class="num">Open changes</th><th class="num">PO completeness</th><th class="num">Changes / 90d</th><th>Status</th></tr></thead><tbody>
    ${rows.map(c => { const cp = pos.filter(p => p.customer === c.id); return `<tr class="link" onclick="go('customer-${c.id}')"><td class="item-name"><a href="#customer-${c.id}">${esc(c.name)}</a><div class="item-sub">${esc(c.hq)} · rep ${esc(c.rep)} · ${esc(firstName(accountOwner(c.id)))} in customer service</div></td><td>${esc(c.contact)}</td><td class="num">${cp.filter(p=>p.lane==='production').length}</td><td class="num">${cp.filter(p=>p.lane==='queue').length}</td><td class="num">${companyChanges(c.id).filter(x=>x.status==='pending').length}</td><td class="num">${c.completeness}%</td><td class="num">${c.cos90}</td><td>${{ active: sb('active', 'Active'), onboarding: sb('pending', 'Onboarding'), inactive: sb('inactive', 'Inactive') }[custStatus(c)]}</td></tr>`; }).join('')}
    ${rows.length ? '' : '<tr><td colspan="8" class="empty">No customers match.</td></tr>'}
  </tbody></table></div>${tableFooter(rows.length, 'customers')}</div>
  <p class="item-sub mt-2">PO completeness: share of required fields present when the PO first arrived. Changes / 90d: change requests received in the last 90 days. Both are also <a href="#customers-reps">broken out by salesperson</a>.</p>`;
}
const contactRow = (ct, opts = {}) => actionItem(ct.status === 'left' ? 'crit' : ct.primary ? 'good' : 'muted',
  `<a href="#contact-${ct.id}" class="text-decoration-none">${esc(ct.name)}</a> <span class="text-body-secondary fw-normal">· ${esc(ct.title)}</span>${ct.primary ? ' ' + sb('active', 'Primary') : ''}${ct.status === 'left' ? ' ' + sb('danger', 'Left') : ''}${opts.company ? ` <span class="text-body-secondary fw-normal">· <a href="${companyLink(company(ct.company))}" class="text-decoration-none">${esc(company(ct.company).name)}</a></span>` : ''}`,
  `<span class="mono">${esc(ct.email)}</span>${ct.phone ? ` · ${esc(ct.phone)}` : ''}${ct.note ? `<div>${esc(ct.note)}</div>` : ''}`,
  ct.status === 'active' && !ct.primary ? `<button class="btn btn-sm btn-outline-secondary" onclick="act.setPrimary('${ct.id}')">Make primary</button>` : '');
const companyChanges = id => changes.filter(c => c.target === id || (c.po && po(c.po).customer === id) || (c.ship && vendorRoleOn(id, ship(c.ship))));

/* Open order status per customer: Annalisa's report, the format the team and customers already know. One row per shipment not
   yet delivered, grouped by salesperson, with a notes log on every line that the system writes from the order record. The team copy
   adds internal references at the end. It goes to the primary contact on the cadence in Constraints and asks them to confirm the
   need-by dates; a reply that moves a date becomes a change request. */
let exportOpen = null;   // the customer whose report preview is open
const STATUS_SENT = { ilg:'2026-10-20', tcc:'2026-10-21', northwind:'2026-10-13' };
customers.forEach(c => { c.statusSent = STATUS_SENT[c.id] || null; });
/* The one column that made the old spreadsheet work: "here are the dates you gave us, are they still good?" (Rob, Nov 9).
   The customer confirms on their order page; who and when is kept. Confirmed before the last status went out means it is due again. */
const DATES_CONFIRMED = { ilg:{ at:'2026-10-21', by:'Dana Whitfield' }, tcc:{ at:'2026-10-14', by:'Luis Ortega' }, northwind:{ at:'2026-10-13', by:'Gail Munro' } };
customers.forEach(c => { c.datesConfirmed = DATES_CONFIRMED[c.id] || null; });
const datesFresh = c => !!c.datesConfirmed && (!c.statusSent || c.datesConfirmed.at >= c.statusSent);
const fmtUS = dt => { const x = d(dt); return `${x.getMonth() + 1}/${x.getDate()}/${x.getFullYear()}`; };
const needUS = s => s.asap ? 'ASAP' : s.needBy ? fmtUS(s.needBy) : 'TBD';
const lineOf = s => linesOf(po(s.po))[0];
const productOf = s => { const l = lineOf(s); return l.supplied ? `${l.product} (ship as ${l.supplied})` : l.product; };
const msUS = (s, i) => { if (s.type !== 'container' || !(s.placedAt || s.needBy)) return ''; const m = milestones(s)[i]; return m.actual || bookedDate(s, i) ? fmtUS(m.date) : `est. ${fmtUS(m.date)}`; };
const atWarehouse = s => !!s.via && !!s.placedAt && s.stage === milestones(s).length - 2;
const whoSaid = c => c.by.split('·')[1].trim().replace(/\s*\(.*\)$/, '');
function statusNotes(s) {
  const log = [];
  changes.filter(c => c.ship === s.id && /need-by|pull in|push/i.test(c.type) && c.status !== 'rejected')
    .forEach(c => log.push([c.received, `${fmtUS(c.received)} ${whoSaid(c)} ${c.status === 'pending' ? 'asked to move need by date to' : 'revised need by date to'} ${c.to}${c.status === 'pending' ? ' (under review)' : ''}.`]));
  if (s.placedAt) log.push([s.placedAt, `Placed with ${s.origin.split(',')[0]} ${fmtUS(s.placedAt)}.`]);
  if (s.type === 'container') {
    if (s.booking) log.push([s.booking.confirmed || s.booking.etd, `Booked to depart ${fmtUS(s.booking.etd)} for Port of ${s.port}.`]); else if (s.bookingRequested) log.push([s.bookingRequested, `Booking requested ${fmtUS(s.bookingRequested)}.`]);
    if (s.actual[2]) log.push([s.actual[2], 'Departed.']);
    if (s.steps && s.steps.arrivalNotice) log.push([s.steps.arrivalNotice, 'Arrival Notice.']);
    if (s.actual[3]) log.push([s.actual[3], 'Arrived.']);
    if (s.actual[4]) log.push([s.actual[4], 'Cleared and released.']);
    if (s.steps && s.steps.pickedUp) log.push([s.steps.pickedUp, `Picked up ${fmtUS(s.steps.pickedUp)}.`]);
  } else { if (s.actual[1]) log.push([s.actual[1], 'Picked.']); if (s.actual[2]) log.push([s.actual[2], 'Shipped.']); }
  (s.log || []).forEach(l => log.push([l.at, `${fmtUS(l.at)} ${l.text.replace(/\.?$/, '.')}`]));
  log.sort((a, b) => a[0] > b[0] ? 1 : a[0] < b[0] ? -1 : 0);
  const need = s.asap ? 'Need by ASAP.' : s.needAfter ? `Need by ${afterText(s)}${s.needBy ? ` (${fmtUS(s.needBy)})` : ''}.` : s.requested || s.needBy ? `Need by ${fmtUS(s.requested || s.needBy)}.` : 'Need by date not given yet.';
  const n = [need, ...log.map(x => x[1])];
  if (s.hold) n.push('Held in queue.');
  if (atWarehouse(s)) n.push(`Available at ${vendor(s.via).name}.`);
  if (s.appt) n.push(s.appt.status === 'unreachable' ? `${vendor(s.appt.carrier).name} unable to reach ${s.delivery.name.split(',')[0]} for the delivery appointment (${s.appt.attempts.length} calls)${s.appt.notified ? `; customer notified ${fmtUS(s.appt.notified)}` : ''}.` : `Delivery appointment ${fmtUS(s.appt.for)}.`);
  return n.join(' ');
}
const STATUS_COLS = [
  ['Customer', s => { const p = po(s.po), c = cust(p.customer), pc = contactsOf(c.id).find(x => x.primary); return [c.name, p.rep, pc && pc.name.split(' ')[0], s.delivery && s.delivery.name.split(/,| /)[0]].filter(Boolean).join(' / '); }],
  ['Job #', s => po(s.po).jobNo || ''], ['Job Name', s => `${po(s.po).job} - ${s.name}`], ['PO #', s => s.custPO || po(s.po).custPO || ''], ['Order #', s => s.erpOrder || ''],
  ['Product (include spec)', productOf], ['Quantity on PO', s => s.sqft], ['Cartons', s => { const k = packOf(lineOf(s).supplied || lineOf(s).product, s.sqft); return k ? k.cartons : ''; }],
  ['Destination', s => s.type === 'ltl' ? `${s.dest} ship from ${s.origin}` : s.dest], ['Order placement date', s => fmtUS(po(s.po).received)],
  ['PO need by date', s => s.requested ? fmtUS(s.requested) : needUS(s)], ['Need by date', needUS],
  ['ETD', s => msUS(s, 2)], ['ETA to USA port', s => msUS(s, 3)], ['ETA to final destination', s => atWarehouse(s) ? 'Available' : s.placedAt || s.needBy ? `est. ${fmtUS(eta(s))}` : ''],
  ['Date delivered', s => isDelivered(s) ? fmtUS(eta(s)) : ''], ['Notes', statusNotes],
  ['Order', s => s.po, 'team'], ['Status', s => health(s).t, 'team'], ['Sails by', s => shipByDate(s) && !s.actual[2] ? fmtUS(shipByDate(s)) : '', 'team'], ['Factory PO', s => s.factoryPO || '', 'team'],
  ['Booking', s => (s.booking && s.booking.ref) || '', 'team'], ['Container', s => (s.booking && s.booking.container) || '', 'team'],
];
const openShipsOf = custId => pos.filter(p => p.customer === custId).flatMap(p => shipsOf(p.id)).filter(s => !isDelivered(s));
const statusCols = who => STATUS_COLS.filter(col => who === 'team' || col[2] !== 'team');
const statusRows = custId => [...openShipsOf(custId)].sort((a, b) => po(a.po).rep.localeCompare(po(b.po).rep) || (a.needBy || '9').localeCompare(b.needBy || '9'));
const statusFile = (c, who) => `${c.name} Open Order Status ${fmtUS(TODAY).replace(/\//g, '.')}${who === 'team' ? ' (team)' : ''}.csv`.replace(/[\\/:*?"<>|]/g, '');
const statusDue = c => c.onboarded && openShipsOf(c.id).length && (!c.statusSent || diffDays(TODAY, c.statusSent) >= C.standingEmailDays);
const csvCell = v => { const t = String(v ?? ''); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
function statusCsv(custId, who) { const cols = statusCols(who); return [cols.map(col => col[0]), ...statusRows(custId).map(s => cols.map(col => col[1](s)))].map(r => r.map(csvCell).join(',')).join('\n'); }
function exportModal(c) {
  if (exportOpen !== c.id) return '';
  const rows = statusRows(c.id), cols = statusCols('team'), pc = contactsOf(c.id).find(x => x.primary), reps = [...new Set(rows.map(s => po(s.po).rep))];
  const num = col => col[0] === 'Quantity on PO' || col[0] === 'Cartons';
  const cell = (col, s) => `<td class="${num(col) ? 'num mono' : ''}" style="${col[0] === 'Notes' ? 'min-width:30rem;white-space:normal' : 'white-space:nowrap'}">${esc(num(col) && col[1](s) !== '' ? Number(col[1](s)).toLocaleString() : col[1](s))}</td>`;
  const body = rows.length ? reps.map(r => `${reps.length > 1 ? `<tr><th colspan="${cols.length}" class="bg-body-tertiary">Rep · ${esc(r)}</th></tr>` : ''}${rows.filter(s => po(s.po).rep === r).map(s => `<tr>${cols.map(col => cell(col, s)).join('')}</tr>`).join('')}`).join('') : `<tr><td colspan="${cols.length}" class="text-center text-body-secondary py-4">No open shipments.</td></tr>`;
  return `<div style="position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:1080;display:flex;align-items:flex-start;justify-content:center;padding:40px 16px;overflow:auto;text-align:left" onclick="if(event.target===this)act.exportPreview('${c.id}')"><div class="detail-card" style="max-width:1440px;width:100%;margin:0">
    <div class="detail-card-header"><h3>Open order status · ${esc(c.name)}</h3><span class="card-note">${rows.length} shipment${rows.length === 1 ? '' : 's'} not yet delivered · as of ${fmtLong(TODAY)} · ${c.statusSent ? `last sent ${fmt(c.statusSent)}` : 'never sent'} · every ${C.standingEmailDays} days</span></div>
    <div class="detail-card-body flush"><div class="table-responsive"><table class="table table-sm mb-0" style="font-size:12px"><thead><tr>${cols.map(col => `<th class="${num(col) ? 'num' : ''}">${esc(col[0])}${col[2] === 'team' ? ' <span class="text-body-secondary fw-normal" title="Left out of the customer copy">*</span>' : ''}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div></div>
    <div class="detail-card-footer d-flex justify-content-between align-items-center gap-2 flex-wrap"><span>Annalisa's format. * Team copy only. The notes come from the order record; nobody types them.</span><div class="d-flex gap-2 flex-wrap"><button class="btn btn-sm btn-outline-secondary" onclick="act.exportPreview('${c.id}')">Close</button><button class="btn btn-sm btn-outline-secondary" onclick="act.exportDownload('${c.id}', 'team')"><i class="bi bi-download me-1"></i>Team copy (CSV)</button><button class="btn btn-sm btn-outline-secondary" onclick="act.exportDownload('${c.id}', 'customer')"><i class="bi bi-download me-1"></i>Customer copy (CSV)</button><button class="btn btn-sm btn-primary" onclick="act.statusSend('${c.id}')" ${pc && rows.length ? '' : 'disabled'}><i class="bi bi-send me-1"></i>Email to ${pc ? esc(pc.name.split(' ')[0]) : 'contact'}</button></div></div>
  </div></div>`;
}
const newThreadId = () => 'T' + (Math.max(...threads.map(t => Number(t.id.slice(1)))) + 1);
Object.assign(act, {
  exportPreview(custId) { exportOpen = exportOpen === custId ? null : custId; render(); },
  exportDownload(custId, who) {
    const name = statusFile(cust(custId), who);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([statusCsv(custId, who)], { type:'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`<b>Downloaded</b> ${esc(name)}: ${openShipsOf(custId).length} open shipments.`);
  },
  statusSend(custId) {
    const c = cust(custId), pc = contactsOf(c.id).find(x => x.primary), rows = statusRows(c.id), orders = [...new Set(rows.map(s => s.po))], stamp = nowStamp();
    if (!pc) { toast('No primary contact to send to.'); return; }
    const subject = `${c.name} open order status ${fmtUS(TODAY)}`;
    const body = `Hi ${pc.name.split(' ')[0]},\n\nAttached is your open order status as of ${fmtLong(TODAY)}: ${rows.length} shipment${rows.length === 1 ? '' : 's'} across ${orders.length} order${orders.length === 1 ? '' : 's'}.\n\nThe same list is always current at ${pageUrl(c.id)}. Please look over the need by dates and confirm them there, or reply with anything that has moved. Whatever you send back becomes a change request for us to review, and the notes column carries forward to next week.\n\n${TEAM[ME]}`;
    threads.unshift({ id:newThreadId(), subject, company:c.id, contact:pc.id, assignee:ME, status:'awaiting', unread:false, msgs:[['us', stamp, body, [statusFile(c, 'customer')], `${TEAM[ME]} · open order status`, 'hub'], ['system', stamp, `Sent to ${pc.name}. A reply that changes a date opens a change request; the next one goes in ${C.standingEmailDays} days.`]] });
    c.statusSent = iso(TODAY); done.add('status-' + c.id);
    orders.forEach(poId => { const n = rows.filter(s => s.po === poId).length; po(poId).activity.push([iso(TODAY), `Open order status sent to ${pc.name} (${n} shipment${n === 1 ? '' : 's'} on this order).`]); });
    exportOpen = null; toast(`<b>Sent.</b> ${esc(subject)} emailed to ${esc(pc.name)} with the CSV attached. The thread is in Chats, awaiting reply.`); render();
  },
  notifyUnreachable(sid) {
    const s = ship(sid), p = po(s.po), c = cust(p.customer), pc = contactsOf(c.id).find(x => x.primary), cr = vendor(s.appt.carrier), who = s.delivery.name.split(',')[0], stamp = nowStamp();
    const body = `Hi ${pc ? pc.name.split(' ')[0] : 'there'},\n\n${cr.name} has called ${who} (${s.delivery.phone}) ${s.appt.attempts.length} times since ${fmtLong(s.appt.attempts[0])} to set the delivery appointment for ${s.name} of ${p.job}, estimated ${fmtLong(eta(s))}, and has not reached anyone. The site asks for ${s.appt.notice} hours' notice, so the truck cannot be dispatched until someone confirms a time, and a missed delivery adds a redelivery charge.\n\nPlease reply with a delivery window that works, or someone else who can take the carrier's call.\n\n${TEAM[ME]}`;
    threads.unshift({ id:newThreadId(), subject:`Action required: delivery appointment for ${p.job} – ${s.name}`, company:c.id, contact:pc ? pc.id : null, assignee:ME, status:'awaiting', unread:false, po:p.id, msgs:[['us', stamp, body, null, `${TEAM[ME]} · delivery hold-up`, 'hub'], ['system', stamp, `Flagged "Action required". ${cr.name} holds dispatch until the customer confirms a window.`]] });
    s.appt.notified = iso(TODAY); done.add('unreach-' + sid);
    p.activity.push([iso(TODAY), `${s.name}: ${cr.name} could not reach ${who} after ${s.appt.attempts.length} calls. ${pc ? pc.name : 'The customer'} notified, flagged "Action required".`]);
    toast(`<b>Sent.</b> ${esc(pc ? pc.name : c.name)} told that ${esc(cr.name)} cannot reach ${esc(who)}; flagged "Action required".`); render();
  },
});

/* ---------- Record pages: one pattern for orders, customers, vendors and contacts ----------
   Header with back link and actions, a status banner, a tab row (content left, tools right),
   the active tab in the main column, and a persistent side column of reference details. */
function parseShow(prefix, lookup, tabs) {
  const rest = route.slice(prefix.length);
  const t = tabs.find(x => rest.endsWith('-' + x) && lookup(rest.slice(0, -x.length - 1)));
  return t ? { id: rest.slice(0, -t.length - 1), tab: t } : { id: rest, tab: null };
}
const CUSTOMER_SHOW_TABS = ['orders', 'contacts', 'changes', 'chats', 'activity'];
const VENDOR_SHOW_TABS = ['shipments', 'forecast', 'contacts', 'changes', 'chats', 'activity'];
const CONTACT_SHOW_TABS = ['orders', 'changes', 'chats', 'activity'];
const TAB_LABEL = { orders:'Orders', contacts:'Contacts', changes:'Change requests', chats:'Chats', activity:'Activity', shipments:'Shipments', forecast:'Forecast' };
/* tabs: [[key, count, color]]; the first is the default and lives at the bare record route. */
const showTabs = (base, tabs, active) => tabsUl(tabs.map(([k, n, color], i) => [i === 0 ? base : `${base}-${k}`, TAB_LABEL[k], n, color]), active === tabs[0][0] ? base : `${base}-${active}`);
const warnIf = cond => cond ? 'warning' : 'secondary';
function feedRowsHtml(list, empty) {
  let lastDay = null;
  const rows = list.map(e => { const [ic, icon] = FEED_ICON[e.type]; const head = e.date !== lastDay ? `<li class="feed-day">${dayLabel(e.date)}</li>` : ''; lastDay = e.date;
    return head + `<li class="feed-item"><div class="timeline-icon ${ic}"><i class="bi bi-${icon}"></i></div><div class="minw0 flex-grow-1"><div class="feed-line"><b>${esc(e.who)}</b> <span class="feed-text">${esc(e.text.replace(/\s+/g, ' ').slice(0, 220))}${e.text.length > 220 ? '…' : ''}</span></div><div class="feed-meta">${e.src ? srcLabel(e.src) : ''}${e.where}${e.time ? `<span class="mono">${e.time}</span>` : ''}</div></div></li>`; }).join('');
  return `<div class="detail-card"><ul class="feed-list">${rows || `<li class="empty">${empty}</li>`}</ul></div>`;
}
const orderRow = p => { const h = poHealth(p); return actionItem(p.lane === 'complete' ? 'good' : h, `<a href="#po-${p.id.slice(3)}" class="text-decoration-none">${esc(p.job)}</a> <span class="mono text-body-secondary fw-normal">${p.id}</span>`, `${sqft(p.sqft)} · ${shipsOf(p.id).length} shipments · ${p.lane === 'queue' ? queueReasons(p).join(' · ') || 'waiting to be placed' : p.lane === 'complete' ? 'complete' : 'in production'}`, p.lane === 'complete' ? sb('active', 'Complete') : `${sb({ queue:'pending', production:'info' }[p.lane], LANE_LABEL[p.lane])}${h === 'crit' || h === 'warn' ? ' ' + pill({ k:h, t:PO_LABEL[h] }) : ''}`); };
const listCard = (items, empty) => `<div class="detail-card"><ul class="action-list">${items.length ? items.join('') : `<li class="empty">${empty}</li>`}</ul></div>`;
const threadCard = (ths, empty) => `<div class="detail-card"><ul class="thread-list">${ths.length ? ths.map(t => threadListItem(t, false)).join('') : `<li class="empty">${empty}</li>`}</ul></div>`;
const notesCard = text => detailCard('Notes', '', `<div style="font-size:14px;color:var(--text-2);line-height:1.6">${esc(text)}</div>`);
const addContactBtn = () => `<button class="btn btn-sm btn-primary" onclick="act.stub('<b>Prototype.</b> New contact form would open here.')"><i class="bi bi-plus-lg me-1"></i>Add contact</button>`;

function viewCustomer(id, tab) {
  const c = cust(id); if (!c) return '';
  tab = tab || 'orders';
  const cp = pos.filter(p => p.customer === id); const cos = companyChanges(id); const ths = threads.filter(t => t.company === id); const cts = contactsOf(id);
  const acts = feedEvents().filter(e => (e.p && e.p.customer === id) || e.who.includes(c.name));
  const lanes = k => cp.filter(p => p.lane === k).length;
  const atRisk = cp.filter(p => p.lane !== 'complete' && poHealth(p) === 'crit');
  const firstQueued = cp.find(p => p.lane === 'queue');
  const banner = !c.onboarded ? `<div class="status-banner pending"><i class="bi bi-hourglass-split"></i><span>This customer is <strong>onboarding</strong>. ${firstQueued ? `Waiting on: ${queueReasons(firstQueued).join(' · ')}.` : ''}</span></div>`
    : atRisk.length ? `<div class="status-banner danger"><i class="bi bi-exclamation-triangle-fill"></i><span><strong>${atRisk.length} order${atRisk.length > 1 ? 's' : ''} at risk:</strong> ${atRisk.map(p => esc(p.job)).join(' · ')}.</span></div>`
    : `<div class="status-banner active"><i class="bi bi-check-circle-fill"></i><span><strong>${lanes('production')} in production</strong>, ${lanes('queue')} in queue, ${lanes('complete')} complete. Nothing at risk.</span></div>`;
  const tabs = showTabs(`customer-${id}`, [['orders', cp.length], ['contacts', cts.length], ['changes', cos.length, warnIf(cos.some(x => x.status === 'pending'))], ['chats', ths.length, warnIf(ths.some(t => t.status === 'open'))], ['activity', acts.length]], tab);
  const tools = { orders: `<button class="btn btn-sm btn-primary" onclick="act.stub('<b>Prototype.</b> Manual order entry would open here, with ${esc(c.name)} filled in.')"><i class="bi bi-plus-lg me-1"></i>Enter an order</button>`, contacts: addContactBtn(), changes: `<a class="btn btn-sm btn-outline-secondary" href="#changes">All change requests</a>`, chats: `<a class="btn btn-sm btn-outline-secondary" href="#chats-open">All chats</a>`, activity: `<a class="btn btn-sm btn-outline-secondary" href="#feed-customers">Open the feed</a>` }[tab];
  const main = tab === 'contacts' ? listCard(cts.map(ct => contactRow(ct)), 'No contacts yet.')
    : tab === 'changes' ? listCard(cos.map(x => coRow(x)), 'No change requests.')
    : tab === 'chats' ? threadCard(ths, 'No conversations with this customer.')
    : tab === 'activity' ? feedRowsHtml(acts.slice(0, 60), 'No activity yet.')
    : listCard(['queue', 'production', 'complete'].flatMap(l => cp.filter(p => p.lane === l)).map(orderRow), 'No orders yet.');
  const pc = cts.find(x => x.primary);
  return pageHeader(esc(c.name), `Customer · ${esc(c.hq)} · rep ${esc(c.rep)} · customer service ${esc(firstName(accountOwner(c.id)))}`, `${c.onboarded ? sb('active', 'Onboarded') : sb('pending', 'Onboarding')}<button class="btn btn-outline-secondary btn-sm" onclick="act.exportPreview('${c.id}')"><i class="bi bi-file-earmark-spreadsheet me-1"></i> Open order status</button><a class="btn btn-outline-secondary btn-sm" href="#portal" onclick="act.portalCustomer('${c.id}')"><i class="bi bi-eye me-1"></i> View their portal</a><button class="btn btn-outline-secondary btn-sm" onclick="act.remind('${(firstQueued || cp[0] || {}).id || ''}')" ${firstQueued ? '' : 'disabled'}><i class="bi bi-bell me-1"></i> Send reminder</button>${exportModal(c)}`, { back: 'customers' }) +
    banner + pageNav(tabs, tools) +
    `<div class="show-layout"><div class="show-main">${main}</div><div class="show-sidebar">
      ${detailCard('Account', '', `<ul class="meta-list">
        <li class="meta-item"><span class="meta-label">Primary contact</span><span class="meta-value">${pc ? `<a href="#contact-${pc.id}">${esc(pc.name)}</a><div class="fw-normal text-body-secondary mono">${esc(pc.email)}</div>` : '—'}</span></li>
        <li class="meta-item"><span class="meta-label">Customer service</span><span class="meta-value">${esc(TEAM[accountOwner(c.id)])}<div class="fw-normal text-body-secondary">gets their threads and reminders</div></span></li>
        <li class="meta-item"><span class="meta-label">Onboarding</span><span class="meta-value">${c.onboarded ? 'Complete' : 'In progress'}</span></li>
        <li class="meta-item"><span class="meta-label">Need-by dates</span><span class="meta-value">${c.datesConfirmed ? `Confirmed ${fmt(c.datesConfirmed.at)}<div class="fw-normal text-body-secondary">by ${esc(c.datesConfirmed.by)}${datesFresh(c) ? '' : ', before the last status went out'}</div>` : sb('pending', 'never confirmed')}</span></li>
        <li class="meta-item"><span class="meta-label">Lead times in portal</span><span class="meta-value">${c.showLeadTimes ? 'Visible' : 'Hidden'} <a href="#customer-${c.id}" onclick="act.toggleLead('${c.id}')" class="fw-normal">change</a></span></li>
        <li class="meta-item"><span class="meta-label">Open order status</span><span class="meta-value">Every ${C.standingEmailDays} days <a href="#customer-${c.id}" onclick="event.preventDefault();act.exportPreview('${c.id}')" class="fw-normal">preview</a><div class="fw-normal text-body-secondary">${c.statusSent ? `last sent ${fmt(c.statusSent)}${statusDue(c) ? ', due now' : ''}` : sb('danger', 'never sent')}</div></span></li>
        <li class="meta-item"><span class="meta-label">PO completeness</span><span class="meta-value mono">${c.completeness}%</span></li>
        <li class="meta-item"><span class="meta-label">Changes / 90d</span><span class="meta-value mono">${c.cos90}</span></li></ul>`)}
      ${notesCard(c.notes)}
    </div></div>`;
}

function viewVendor(id, tab) {
  const v = vendor(id); if (!v) return '';
  const isFactory = v.roles.includes('Factory');
  tab = tab || 'shipments'; if (tab === 'forecast' && !isFactory) tab = 'shipments';
  const vs = vendorShipments(id); const live = vs.filter(s => !isDelivered(s)); const cos = companyChanges(id); const ths = threads.filter(t => t.company === id); const cts = contactsOf(id);
  const acts = feedEvents().filter(e => e.who.includes(v.name));
  const overdue = live.filter(s => overdueMs(s) && vendorRoleOn(id, s) && msVendor(s, overdueMs(s).i) === v);
  const pendingCO = cos.filter(x => x.status === 'pending');
  const banner = overdue.length ? `<div class="status-banner pending"><i class="bi bi-clock-history"></i><span><strong>${overdue.length} milestone${overdue.length > 1 ? 's' : ''} overdue</strong> on this vendor's legs: ${overdue.map(s => `${esc(po(s.po).job)} · ${esc(s.name)}`).join(' · ')}.</span></div>`
    : pendingCO.length ? `<div class="status-banner info"><i class="bi bi-arrow-left-right"></i><span><strong>${pendingCO.length} change request${pendingCO.length > 1 ? 's' : ''} pending</strong> from this vendor: ${pendingCO.map(x => esc(x.type)).join(' · ')}.</span></div>`
    : `<div class="status-banner active"><i class="bi bi-check-circle-fill"></i><span><strong>${live.length} active shipment${live.length === 1 ? '' : 's'}</strong>, nothing overdue on this vendor's legs.</span></div>`;
  const tabs = showTabs(`vendor-${id}`, [['shipments', vs.length], ...(isFactory ? [['forecast', null]] : []), ['contacts', cts.length], ['changes', cos.length, warnIf(pendingCO.length)], ['chats', ths.length, warnIf(ths.some(t => t.status === 'open'))], ['activity', acts.length]], tab);
  const tools = { shipments: `<a class="btn btn-sm btn-outline-secondary" href="#settings"><i class="bi bi-sliders me-1"></i>Lead times</a>`, forecast: `<button class="btn btn-sm btn-outline-secondary" onclick="act.stub('<b>Prototype.</b> Export to the factory open-PO sheet format.')"><i class="bi bi-download me-1"></i>Export</button>`, contacts: addContactBtn(), changes: `<a class="btn btn-sm btn-outline-secondary" href="#changes">All change requests</a>`, chats: `<a class="btn btn-sm btn-outline-secondary" href="#chats-open">All chats</a>`, activity: `<a class="btn btn-sm btn-outline-secondary" href="#feed-vendors">Open the feed</a>` }[tab];
  const shipRow = s => { const p = po(s.po); return actionItem(health(s).k, `<a href="#po-${p.id.slice(3)}" class="text-decoration-none">${esc(p.job)}</a> <span class="text-body-secondary fw-normal">· ${esc(s.name)}</span> <span class="tag">${esc(vendorRoleOn(id, s))}</span>`, `${esc(cust(p.customer).name)} · ${sqft(s.sqft)} · ${esc(stageName(s))}${s.needBy ? ` · need-by <span class="mono">${fmt(s.needBy)}</span>` : ''}`, pill(health(s))); };
  const main = tab === 'forecast' ? `<div class="stack">${factoryForecast(id)}</div>`
    : tab === 'contacts' ? listCard(cts.map(ct => contactRow(ct)), 'No contacts yet.')
    : tab === 'changes' ? listCard(cos.map(x => coRow(x)), 'No change requests.')
    : tab === 'chats' ? threadCard(ths, 'No conversations with this vendor.')
    : tab === 'activity' ? feedRowsHtml(acts.slice(0, 60), 'No activity yet.')
    : listCard([...live, ...vs.filter(isDelivered)].map(shipRow), 'No shipments involve this vendor.');
  const pc = cts.find(x => x.primary);
  return pageHeader(esc(v.name), `${v.roles.join(' · ')} · ${esc(v.hq)}`, `<button class="btn btn-outline-secondary btn-sm" onclick="act.stub('<b>Prototype.</b> A rate or booking request email would be drafted here.')"><i class="bi bi-envelope me-1"></i> Email vendor</button>`, { back: 'vendors' }) +
    banner + pageNav(tabs, tools) +
    `<div class="show-layout"><div class="show-main">${main}</div><div class="show-sidebar">
      ${detailCard('Details', '', `<ul class="meta-list">
        <li class="meta-item"><span class="meta-label">Roles</span><span class="meta-value"><div class="tag-list justify-content-end">${v.roles.map(r => `<span class="tag blue">${esc(r)}</span>`).join('')}</div></span></li>
        <li class="meta-item"><span class="meta-label">Location</span><span class="meta-value">${esc(v.hq)}</span></li>
        <li class="meta-item"><span class="meta-label">Primary contact</span><span class="meta-value">${pc ? `<a href="#contact-${pc.id}">${esc(pc.name)}</a><div class="fw-normal text-body-secondary mono">${esc(pc.email)}</div>` : '—'}</span></li>
        <li class="meta-item"><span class="meta-label">${CONSTRAINT_LABEL[v.constraint]}</span><span class="meta-value mono">${C[v.constraint]} days <a href="#settings" class="fw-normal">change</a></span></li>
        ${isFactory ? `<li class="meta-item"><span class="meta-label">Booking lead</span><span class="meta-value mono">${C.bookingLead} days</span></li>` : ''}
        <li class="meta-item"><span class="meta-label">Active shipments</span><span class="meta-value mono">${live.length}</span></li></ul>`)}
      ${notesCard(v.notes)}
    </div></div>`;
}

function viewContact(id, tab) {
  const ct = contact(id); if (!ct) return '';
  const co = company(ct.company); const isCust = !co.roles;
  const cp = isCust ? pos.filter(p => p.customer === co.id) : [];
  const [first, last] = [ct.name.split(' ')[0], ct.name.split(' ').slice(-1)[0]];
  const cos = changes.filter(c => c.by.includes(first) && c.by.includes(last));
  const ths = threads.filter(t => t.contact === id);
  const acts = feedEvents().filter(e => e.who.includes(ct.name));
  const tabList = [...(isCust ? [['orders', cp.length]] : []), ['changes', cos.length, warnIf(cos.some(x => x.status === 'pending'))], ['chats', ths.length, warnIf(ths.some(t => t.status === 'open'))], ['activity', acts.length]];
  tab = tabList.some(t => t[0] === tab) ? tab : tabList[0][0];
  const banner = ct.status === 'left' ? `<div class="status-banner danger"><i class="bi bi-person-x"></i><span><strong>No longer at ${esc(co.name)}.</strong> ${esc(ct.note || '')}</span></div>`
    : ct.primary ? `<div class="status-banner active"><i class="bi bi-person-check"></i><span><strong>Primary contact</strong> for ${esc(co.name)}. ${isCust ? 'Gets open order status emails, reminders and departure notices.' : 'Gets booking requests, status checks and lead-time questions.'}</span></div>`
    : `<div class="status-banner info"><i class="bi bi-person"></i><span>Gets only the threads they start. Make them primary to send them open order status emails and reminders.</span></div>`;
  const tabs = showTabs(`contact-${id}`, tabList, tab);
  const tools = { orders: `<a class="btn btn-sm btn-outline-secondary" href="${companyLink(co)}">Open ${esc(co.name.split(' ')[0])}</a>`, changes: `<a class="btn btn-sm btn-outline-secondary" href="#changes">All change requests</a>`, chats: `<a class="btn btn-sm btn-outline-secondary" href="#chats-open">All chats</a>`, activity: `<a class="btn btn-sm btn-outline-secondary" href="#feed">Open the feed</a>` }[tab];
  const main = tab === 'changes' ? listCard(cos.map(x => coRow(x)), `No change requests from ${esc(first)}.`)
    : tab === 'chats' ? threadCard(ths, `No conversations with ${esc(first)}.`)
    : tab === 'activity' ? feedRowsHtml(acts.slice(0, 60), 'No activity yet.')
    : listCard(['queue', 'production', 'complete'].flatMap(l => cp.filter(p => p.lane === l)).map(orderRow), 'No orders.');
  return pageHeader(esc(ct.name), `${esc(ct.title)} · <a href="${companyLink(co)}">${esc(co.name)}</a>`, `${ct.status === 'left' ? sb('danger', 'Left') : sb('active', 'Active')}${!ct.primary && ct.status === 'active' ? `<button class="btn btn-outline-secondary btn-sm" onclick="act.setPrimary('${ct.id}')">Make primary</button>` : ''}<button class="btn btn-outline-secondary btn-sm" onclick="act.stub('<b>Prototype.</b> An email to ${esc(ct.name)} would be drafted here.')"><i class="bi bi-envelope me-1"></i> Email</button>`, { back: 'contacts' }) +
    banner + pageNav(tabs, tools) +
    `<div class="show-layout"><div class="show-main">${main}</div><div class="show-sidebar">
      ${detailCard('Details', '', `<ul class="meta-list">
        <li class="meta-item"><span class="meta-label">Company</span><span class="meta-value"><a href="${companyLink(co)}">${esc(co.name)}</a><div class="fw-normal text-body-secondary">${companyRoles(co).join(', ')}</div></span></li>
        <li class="meta-item"><span class="meta-label">Email</span><span class="meta-value mono">${esc(ct.email)}</span></li>
        <li class="meta-item"><span class="meta-label">Phone</span><span class="meta-value mono">${ct.phone ? esc(ct.phone) : '—'}</span></li>
        <li class="meta-item"><span class="meta-label">Receives</span><span class="meta-value">${ct.primary ? (isCust ? 'Open order status emails, reminders, departure notices' : 'Booking requests, status checks') : 'Only threads they started'}</span></li></ul>`)}
      <div class="detail-card"><div class="detail-card-header"><h3>Others at ${esc(co.name.split(' ')[0])}</h3></div><ul class="action-list">${contactsOf(co.id).filter(x => x.id !== id).map(x => contactRow(x)).join('') || '<li class="empty">No one else on file.</li>'}</ul></div>
    </div></div>`;
}


function factoryForecast(vendorId) {
  const months = []; for (let i = 0; i < 9; i++) { const m = new Date(2026, 10 + i, 1); months.push({ y:m.getFullYear(), m:m.getMonth(), label:`${MONTHS[m.getMonth()]} ${String(m.getFullYear()).slice(2)}` }); }
  const key = dt => `${d(dt).getFullYear()}-${d(dt).getMonth()}`;
  const mine = s => s.originCo === vendorId;
  const rows = months.map(mo => { const k = `${mo.y}-${mo.m}`;
    return { ...mo, placed: shipments.filter(s => mine(s) && s.placedAt && !isDelivered(s) && key(milestones(s)[1].date) === k).length, toplace: shipments.filter(s => mine(s) && !s.placedAt && s.needBy && key(placeBy(s)) === k).length }; });
  const unknown = shipments.filter(s => mine(s) && !s.needBy).length;
  const max = Math.max(3, ...rows.map(r => r.placed + r.toplace));
  const unplaced = shipments.filter(s => mine(s) && !s.placedAt).sort((a,b) => (placeBy(a)||new Date(2100,0,1)) - (placeBy(b)||new Date(2100,0,1)));
  return `<div class="detail-card"><div class="detail-card-header"><h3>Factory forecast</h3><div class="legend"><span><i style="background:var(--accent-2)"></i>Placed, finishing production</span><span><i style="background:var(--warn-dot)"></i>Must be placed this month</span></div></div>
    <div class="detail-card-body">${rows.map(r => `<div class="bar-row"><span class="lbl">${r.label}</span><div class="bar-track">${Array.from({length:r.placed}).map(()=>`<span class="bar-seg placed" style="width:${100/max}%"></span>`).join('')}${Array.from({length:r.toplace}).map(()=>`<span class="bar-seg toplace" style="width:${100/max}%"></span>`).join('')}</div><span class="mono item-sub" style="width:1.5rem;text-align:right">${r.placed + r.toplace || ''}</span></div>`).join('')}
    <p class="item-sub mt-3 mb-0">Ryan's two spreadsheets in one place: what is placed with the mill by the month it finishes production, and what the queue says must be placed each month. Plus <b>${unknown}</b> shipments with no need-by date that cannot be scheduled yet.</p></div></div>
  <div class="data-table-wrapper"><div class="detail-card-header"><h3>Not yet placed</h3><span class="card-note">sorted by place-by date</span></div><div class="table-responsive"><table class="table table-hover"><thead><tr><th>Customer · Job</th><th>Shipment</th><th>Need-by</th><th>Place by</th><th>Est. delivery if placed today</th><th>Status</th></tr></thead><tbody>
    ${unplaced.map(s => { const p = po(s.po); const pb = placeBy(s); return `<tr class="link" onclick="go('po-${p.id.slice(3)}')"><td class="item-name"><a href="#po-${p.id.slice(3)}">${esc(cust(p.customer).name)}</a><div class="item-sub">${esc(p.job)}</div></td><td>${esc(s.name)} <span class="item-sub">→ ${esc(s.port)}</span></td><td class="mono">${needShort(s) || sb('pending', 'unknown')}</td><td class="mono">${pb ? fmt(pb) : '—'}</td><td class="mono">${fmt(addDays(TODAY, totalDays(s)))}</td><td>${pill(health(s))}</td></tr>`; }).join('')}
    ${unplaced.length ? '' : '<tr><td colspan="6" class="empty">Nothing waiting to be placed.</td></tr>'}
  </tbody></table></div>${tableFooter(unplaced.length, 'shipments')}</div>`;
}

/* ---------- views: chats ---------- */
const CHAT_TABS = [['inbox','My inbox'],['open','Open'],['awaiting','Awaiting reply'],['closed','Closed']];
const CHAT_DESC = { get inbox() { return `Threads assigned to ${TEAM[ME]} that are not closed. Your work list.`; }, open:'The other party spoke last. Draft a reply gives you a start from the order and the change request; nothing is pre-filled.', awaiting:'We replied last. Waiting on the customer or vendor; reminders go out on the cadence in Constraints.', closed:'Resolved. A new message from them reopens the thread automatically.' };
const threadStatusBadge = t => ({ open: sb('pending', 'Open'), awaiting: sb('info', 'Awaiting reply'), closed: sb('inactive', 'Closed') }[t.status]);
const initials = n => n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
/* Who sent one of ours: the person named on it, or whoever holds the thread. Everyone sees who answered (Nov 9). */
const usWho = (t, m) => m[4] && /automatic|reminder/i.test(m[4]) ? m[4] : m[4] ? m[4].split(' · ')[0] : TEAM[t.assignee] || 'Surface Edge';
function threadListItem(t, selected) {
  const last = t.msgs[t.msgs.length - 1]; const co = t.company ? company(t.company) : null; const ct = t.contact ? contact(t.contact) : null;
  const who = ct ? ct.name : (t.id === 'T5' ? 'orders@apexbuildgroup.com' : 'Unknown');
  const spoke = [...t.msgs].reverse().find(m => m[0] !== 'system'), by = last[0] === 'us' ? (usWho(t, last) === TEAM[ME] ? 'You' : usWho(t, last).split(' ')[0]) + ': ' : last[0] === 'system' ? 'System: ' : '';
  return `<a class="thread-item ${selected ? 'active' : ''}" href="#chat-${t.id}"><div class="avatar ${co ? (co.roles ? 'vendor' : 'customer') : ''}">${initials(who)}</div><div class="minw0 flex-grow-1"><div class="subj">${esc(t.subject)}${t.unread ? '<span class="unread"></span>' : ''}</div><div class="prev">${esc(who)}${co ? ' · ' + esc(co.name) : ''}</div><div class="prev">${spoke ? srcIcon(msgSrc(spoke)) : ''}${by}${esc(last[2].slice(0, 90))}</div></div><div class="meta">${esc(last[1].slice(5, 10).replace('-', '/'))}<div>${t.assignee ? esc(TEAM[t.assignee].split(' ')[0]) : '<span class="text-danger">unassigned</span>'}</div></div></a>`;
}
function threadView(t) {
  const co = t.company ? company(t.company) : null; const ct = t.contact ? contact(t.contact) : null;
  const orders = t.pos || (t.po ? [t.po] : []);
  const links = [...orders.map(id => `<a class="tag blue" href="#po-${id.slice(3)}" style="text-decoration:none"><i class="bi bi-file-earmark-text me-1"></i>${esc(po(id).job)}</a>`), t.co ? `<a class="tag amber" href="#changes" style="text-decoration:none"><i class="bi bi-arrow-left-right me-1"></i>${t.co} · ${esc(changes.find(c => c.id === t.co).type)}</a>` : '', ...(t.cos || []).map(id => { const x = changes.find(c => c.id === id); return `<a class="tag ${x.status === 'pending' ? 'amber' : 'green'}" href="#changes${x.status === 'pending' ? '' : '-' + x.status}" style="text-decoration:none"><i class="bi bi-arrow-left-right me-1"></i>${id} · ${esc(x.type)}${x.status === 'pending' ? '' : ' · ' + x.status}</a>`; }), co ? `<a class="tag" href="${companyLink(co)}" style="text-decoration:none"><i class="bi bi-${co.roles ? 'truck' : 'building'} me-1"></i>${esc(co.name)}</a>` : '<span class="tag red"><i class="bi bi-question-circle me-1"></i>No company match</span>', ct ? `<a class="tag" href="#contact-${ct.id}" style="text-decoration:none"><i class="bi bi-person me-1"></i>${esc(ct.name)}</a>` : ''].filter(Boolean).join('');
  const msgs = t.msgs.map(m => { const [side, at, body, atts] = m; const who = side === 'us' ? usWho(t, m) + (m[4] && m[4].includes(' · ') ? ' · ' + m[4].split(' · ').slice(1).join(' · ') : '') : side === 'system' ? 'System' : (ct ? ct.name : 'Sender'), src = msgSrc(m);
    return `<div class="msg ${side}"><div class="who">${side === 'system' ? '<i class="bi bi-robot me-1"></i>' : ''}${esc(who)} · ${esc(at)}</div><div class="bubble">${esc(body)}</div>${atts ? atts.map(a => `<span class="att"><i class="bi bi-paperclip"></i>${esc(a)}</span>`).join('') : ''}${src ? `<div class="via">${srcLine(src)}</div>` : ''}</div>`; }).join('');
  return `<div class="detail-card"><div class="thread-head"><div class="minw0"><h3>${esc(t.subject)}</h3><div class="tag-list">${links}</div></div>
    <div class="d-flex gap-2 align-items-center flex-wrap">${threadStatusBadge(t)}<select class="form-select form-select-sm" style="width:auto" id="assign-${t.id}" onchange="act.assign('${t.id}', this.value)" aria-label="Assignee"><option value="">Unassigned</option>${Object.entries(TEAM).map(([k, v]) => `<option value="${k}" ${t.assignee === k ? 'selected' : ''}>${v}${k === ME ? ' (me)' : ''}</option>`).join('')}</select>${t.status === 'closed' ? `<button class="btn btn-sm btn-outline-secondary" onclick="act.threadStatus('${t.id}','open')"><i class="bi bi-arrow-counterclockwise me-1"></i>Reopen</button>` : `<button class="btn btn-sm btn-outline-secondary" onclick="act.threadStatus('${t.id}','closed')"><i class="bi bi-check2 me-1"></i>Close</button>`}</div></div>
    <div class="msgs">${msgs}</div>
    ${composer(t, ct)}</div>`;
}
function composer(t, ct) {
  const drafted = t.status === 'open' && t.draft && t.draftShown && !t.draftDismissed;
  const sources = [t.po ? po(t.po).job : null, t.co ? t.co : null, ...(t.cos || []), 'this thread'].filter(Boolean).join(', ');
  return `<div class="composer ${drafted ? 'drafted' : ''}">
    ${drafted ? `<div class="draft-note"><i class="bi bi-magic"></i><span><b>Draft</b> from ${esc(sources)}. Edit anything, then send. Nothing goes out until you click.</span></div>` : ''}
    <textarea class="form-control" id="reply-${t.id}" placeholder="Reply to ${ct ? esc(ct.name) : 'the sender'}…">${drafted ? esc(t.draft) : ''}</textarea>
    <div class="item-sub"><i class="bi bi-envelope me-1"></i>Goes out as email from <span class="mono">${sendAs(ME)}</span> with your signature. Their reply comes back to this thread, whoever is at their desk.</div>
    <div class="d-flex justify-content-between align-items-center gap-2 flex-wrap"><div class="d-flex gap-2 flex-wrap">
      <button class="btn btn-sm btn-outline-secondary" onclick="act.stub('<b>Prototype.</b> A change request form, pre-filled from this thread, would open here.')"><i class="bi bi-arrow-left-right me-1"></i>Create change request</button>
      ${drafted ? `<button class="btn btn-sm btn-outline-secondary" onclick="act.discardDraft('${t.id}')"><i class="bi bi-x-lg me-1"></i>Discard draft</button>` : t.status === 'open' ? `<button class="btn btn-sm btn-outline-secondary" onclick="act.draftReply('${t.id}')" title="A start from the order, the change request and this thread"><i class="bi bi-magic me-1"></i>Draft a reply</button>` : ''}
    </div><button class="btn btn-sm btn-primary" onclick="act.reply('${t.id}', ${drafted})"><i class="bi bi-send me-1"></i>Send reply</button></div></div>`;
}
function viewChats(tab, selectedId) {
  let list = threadsFor(tab).filter(t => (T.chatFilter === 'all' || (T.chatFilter === 'me' ? t.assignee === ME : !t.assignee)) && matches(t.subject, t.company ? company(t.company).name : '', t.contact ? contact(t.contact).name : '', t.msgs.map(m => m[2]).join(' ')));
  if (T.chatSort === 'oldest') list = [...list].reverse();
  const sel = selectedId ? thread(selectedId) : list[0];
  if (sel && sel.unread && selectedId) sel.unread = false;
  const count = k => threadsFor(k).length;
  const ds = draftStats, used = ds.sentAsIs + ds.edited + ds.discarded;
  const head = pageHeader('Chats', 'Customer and vendor emails, and messages from customer order pages, in threads the whole team can see and answer.', `<span class="item-sub me-2 d-none d-lg-inline" title="Whether the drafting button earns its place: how often it is clicked and what happens to the draft">Draft a reply: ${ds.requested} clicks since ${fmt(ds.since)} · ${ds.sentAsIs} sent as written · ${ds.edited} edited · ${ds.discarded} discarded${ds.requested > used ? ` · ${ds.requested - used} open` : ''}</span><button class="btn btn-primary btn-sm" onclick="act.stub('<b>Prototype.</b> A new message form would open here.')"><i class="bi bi-pencil-square me-1"></i> New message</button>`) +
  pageNav(`<ul class="nav nav-tabs">${CHAT_TABS.map(x => `<li class="nav-item"><a class="nav-link ${tab===x[0]?'active':''}" href="#chats-${x[0]}">${x[1]} ${x[0] === 'closed' ? '' : `<span class="badge bg-${x[0]==='open'?'warning':x[0]==='awaiting'?'primary':'secondary'} bg-opacity-10 text-${x[0]==='open'?'warning':x[0]==='awaiting'?'primary':'secondary'}">${count(x[0])}</span>`}</a></li>`).join('')}</ul>`, searchBox('Search threads…') + filterTool('chatFilter', [['all','Everyone'],['me','Assigned to me'],['unassigned','Unassigned']]) + sortTool('chatSort', [['newest','Newest first'],['oldest','Oldest first']])) +
  tabDesc(CHAT_DESC[tab] + ' The icon on each message says whether it came in as an email or as a message from a customer order page; hover for the route.');
  return head + `
  <div class="chat-layout grow"><div class="detail-card"><ul class="thread-list">${list.length ? list.map(t => threadListItem(t, sel && t.id === sel.id)).join('') : '<li class="empty">No threads here.</li>'}</ul>${tableFooter(list.length, 'threads')}</div>
  ${sel ? threadView(sel) : '<div class="detail-card"><div class="empty">Select a thread.</div></div>'}</div>`;
}

const CONSTRAINT_LABEL = { production:'Factory production', bookingLead:'Booking request before sailing', drayage:'Drayage to destination', ground:'Ground to job site', pick:'Pick' };
const ROLE_DESC = { Factory:'Mills that produce the flooring. Production lead time starts the milestone chain, and a mill makes everything you send it.', 'Freight forwarder':'Book the ocean freight. A booking comes back one to five days after the request, and the container sails two to four weeks after it.', 'Customs broker':'Clear containers at the US port.', 'Drayage carrier':'Move containers from the port to the job site or warehouse.', 'LTL carrier':'Third-party trucking for pallets out of Wanke warehouses. The small shipments that cause the most pain.', Warehouse:'Wanke-owned or third-party warehouses that stock product and ship balances.' };
function viewVendors(roleSlug) {
  const role = roleSlug ? ROLE_TABS.find(r => slug(r[0]) === roleSlug)?.[0] : null;
  const rows = vendors.filter(v => (!role || v.roles.includes(role)) && (T.vendorFilter === 'all' || (T.vendorFilter === 'active' ? vendorShipments(v.id).some(s => !isDelivered(s)) : companyChanges(v.id).some(c => c.status === 'pending'))) && matches(v.name, v.hq, v.roles.join(' ')));
  if (T.vendorSort === 'name') rows.sort(byName('name'));
  const tools = searchBox('Search vendors…') + filterTool('vendorFilter', [['all','All vendors'],['active','With active shipments'],['changes','With pending change requests']]) + sortTool('vendorSort', [['default','Default order'],['name','Name A–Z']]);
  const tabs = tabsUl([['vendors', 'All', vendors.length], ...ROLE_TABS.map(r => ['vendors-' + slug(r[0]), r[1], vendors.filter(v => v.roles.includes(r[0])).length])], role ? 'vendors-' + slug(role) : 'vendors');
  return pageHeader('Vendors', 'Factories, forwarders, carriers, and warehouses that move each shipment.', `<button class="btn btn-primary btn-sm" onclick="act.stub('<b>Prototype.</b> New vendor form would open here.')"><i class="bi bi-plus-lg me-1"></i> New vendor</button>`) + pageNav(tabs, tools) +
  tabDesc(role ? ROLE_DESC[role] : 'Factories, forwarders, brokers, carriers, and warehouses. A company can hold more than one role.') +
  `<div class="data-table-wrapper"><div class="table-responsive"><table class="table table-hover"><thead><tr><th>Vendor</th><th>Roles</th><th>Primary contact</th><th class="num">Active shipments</th><th class="num">Open changes</th><th>Lead time</th></tr></thead><tbody>
    ${rows.map(v => { const vs = vendorShipments(v.id).filter(s => !isDelivered(s)); const pc = contactsOf(v.id).find(c => c.primary); return `<tr class="link" onclick="go('vendor-${v.id}')"><td class="item-name"><a href="#vendor-${v.id}">${esc(v.name)}</a><div class="item-sub">${esc(v.hq)}</div></td><td><div class="tag-list">${v.roles.map(r => `<span class="tag blue">${esc(r)}</span>`).join('')}</div></td><td>${pc ? `${esc(pc.name)}<div class="item-sub mono">${esc(pc.email)}</div>` : '<span class="text-body-secondary">—</span>'}</td><td class="num">${vs.length}</td><td class="num">${companyChanges(v.id).filter(c => c.status === 'pending').length}</td><td><span class="mono">${(n => `${n} day${n === 1 ? '' : 's'}`)(v.constraint === 'production' ? C.production : C[v.constraint])}</span><div class="item-sub">${CONSTRAINT_LABEL[v.constraint]}</div></td></tr>`; }).join('')}
  </tbody></table></div>${tableFooter(rows.length, 'vendors')}</div>`;
}
function viewContacts(tab) {
  const isVendorContact = ct => !!company(ct.company).roles;
  const rows = contacts.filter(ct => (!tab || (tab === 'vendors') === isVendorContact(ct)) && (T.contactFilter === 'all' || (T.contactFilter === 'primary' ? ct.primary : ct.status === 'left')) && matches(ct.name, ct.title, ct.email, company(ct.company).name));
  if (T.contactSort === 'name') rows.sort(byName('name'));
  if (T.contactSort === 'company') rows.sort((a, b) => company(a.company).name.localeCompare(company(b.company).name));
  const tools = searchBox('Search contacts…') + filterTool('contactFilter', [['all','All contacts'],['primary','Primary only'],['left','Left their company']]) + sortTool('contactSort', [['default','Default order'],['name','Name A–Z'],['company','Company A–Z']]);
  const tabs = tabsUl(CONTACT_TABS.map(t => [t[0], t[1], t[0] === 'contacts' ? contacts.length : contacts.filter(ct => (t[0] === 'contacts-vendors') === isVendorContact(ct)).length]), tab ? 'contacts-' + tab : 'contacts');
  const desc = { customers:'People at the companies that buy from us. The primary contact gets open order status emails, reminders, and departure notices.', vendors:'People at factories, forwarders, carriers, and warehouses. Booking requests and lead-time changes go through them.' }[tab] || 'The people behind every company: who to email, who gave which date, and who has left. Turnover at big customers is why a date is tied to a person.';
  return pageHeader('Contacts', 'People at your customers and vendors.', `<button class="btn btn-primary btn-sm" onclick="act.stub('<b>Prototype.</b> New contact form would open here.')"><i class="bi bi-plus-lg me-1"></i> New contact</button>`) + pageNav(tabs, tools) + tabDesc(desc) +
  `<div class="data-table-wrapper"><div class="table-responsive"><table class="table table-hover"><thead><tr><th>Name</th><th>Company</th><th>Title</th><th>Email</th><th>Phone</th><th>Status</th></tr></thead><tbody>
    ${rows.map(ct => { const co = company(ct.company); return `<tr class="link" onclick="go('contact-${ct.id}')"><td class="item-name"><a href="#contact-${ct.id}">${esc(ct.name)}</a>${ct.primary ? '<div class="item-sub">Primary contact</div>' : ''}</td><td><a href="${companyLink(co)}" class="text-decoration-none">${esc(co.name)}</a><div class="item-sub">${companyRoles(co).join(', ')}</div></td><td>${esc(ct.title)}</td><td class="mono">${esc(ct.email)}</td><td class="mono">${ct.phone ? esc(ct.phone) : '—'}</td><td>${ct.status === 'left' ? sb('danger', 'Left') : sb('active', 'Active')}</td></tr>`; }).join('')}
  </tbody></table></div>${tableFooter(rows.length, 'contacts')}</div>`;
}

function viewSettings() {
  const f = (label, key, port, note) => { const id = `c-${port ? ('ocean-' + port.replace(/\s/g,'')) : key}`; return `<div class="col"><label class="form-label small" for="${id}">${label}</label><input class="form-control form-control-sm mono" type="number" id="${id}" value="${port ? C.ocean[port] : C[key]}" onchange="act.setC('${key}', this.value${port ? `, '${port}'` : ''})">${note ? `<div class="item-sub mt-1">${note}</div>` : ''}</div>`; };
  const grid = inner => `<div class="row row-cols-2 row-cols-md-3 row-cols-lg-5 g-3">${inner}</div>`;
  return pageHeader('Constraints', 'Lead times that set every planned date in the system.') +
  `<div class="stack">
  ${detailCard('Ocean shipment legs (days)', '', grid(f('Factory production','production') + f('Production finished to sailing','loadout') + f('Production finished to sailing, ASAP orders','loadoutUrgent') + f('Booking request before sailing','bookingLead') + f('Booking comes back within','bookingBack') + f('Port clearance','clearance') + f('Drayage to destination','drayage')))}
  ${detailCard('Ocean transit from Korea by US port (days)', 'median of the order history', grid(Object.keys(C.ocean).map(p => f(p, 'ocean', p, OCEAN_HISTORY[p])).join('')))}
  ${detailCard('Port pickup (days)', 'from release until the truck leaves the port', grid(f('Picked up from port','pickup')))}
  ${detailCard('Domestic from Wanke warehouse (days)', '', grid(f('Pick','pick') + f('Ground to job site','ground')))}
  ${detailCard('Ship-by date (days before the need-by)', 'purchasing\'s rule; it goes on the factory PO', grid(f('West Coast ports','shipByWest') + f('Gulf and East Coast ports','shipByEast')))}
  ${detailCard('Last leg by distance (days)', 'local uses drayage above', grid(f('Regional, 150 to 500 miles','legRegional') + f('Long haul, over 500 miles','legLong') + f('Warehouse release before the truck','release')))}
  ${detailCard('Communication cadence (days)', '', grid(f('Reminder for missing info, every','reminderDays') + f('"Stop us or it ships" before departure','stopUsDays') + f('Customer open order status, every','standingEmailDays') + f('Team summary, every','teamSummaryDays')))}
  <div class="detail-card"><div class="detail-card-header"><h3>Auto-approve</h3><span class="card-note">actions people approve almost every time can run on their own</span></div>
    <ul class="action-list">${[['Send intake acknowledgement and missing-info list','100%',true],['Send reminder for missing need-by dates','98%',true],['Send departure notice 10 days before ship','96%',true],['Place with factory on go/no-go date','62%',false],['Approve customer need-by change with no production impact','81%',false]].map((r, i) => actionItem(r[2] ? 'good' : 'muted', esc(r[0]), `Approved without edits ${r[1]} of the time`, `<div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="auto-${i}" ${r[2]?'checked':''} onchange="act.stub('<b>Saved.</b> ' + (this.checked ? 'Now automatic.' : 'Now needs approval.'))"><label class="form-check-label" style="font-size:13px" for="auto-${i}">${r[2]?'Automatic':'Needs approval'}</label></div>`)).join('')}</ul></div>
  </div>`;
}

/* ---------- views: email setup ----------
   The team keeps Outlook: outbound mail is copied in by an auto-CC rule, the old shared address forwards in, and a reply sent
   from the hub leaves as that person's own hub address. Dates are sample values. */
const AUTO_CC = { marlene:{ since:'2026-10-12', last:'2026-10-26 08:31' }, jewel:{ since:'2026-10-13', last:'2026-10-23 16:20' }, taylor:{ since:'2026-10-12', last:'2026-10-26 07:58' }, ryan:{ since:'2026-10-12', last:'2026-10-26 06:10' }, melissa:{ since:'2026-10-14', last:'2026-10-24 11:42' }, alan:null };
const stampText = at => { const [dt, tm] = at.split(' '); return `${dt === iso(TODAY) ? 'today' : fmt(dt)}${tm ? ' ' + tm : ''}`; };
function viewEmail() {
  const by = k => intake.filter(i => String(i.via).split(':')[0] === k), res = k => intake.filter(i => i.result === k);
  const seen = list => `<span class="mono">${list.length}</span> this week${list.length ? ` · last ${stampText(list.map(i => i.received).sort().slice(-1)[0])}` : ''}`;
  const off = Object.keys(TEAM).filter(k => !AUTO_CC[k]);
  const way = (n, icon, title, how, list, state) => `<li class="action-item"><span class="stripe ${state ? 'warn' : 'good'}"></span><div class="flex-grow-1 minw0"><div class="action-text"><i class="bi bi-${icon} me-2 text-body-secondary"></i>${n}. ${title}</div><div class="action-sub">${how}</div></div><div class="action-btns flex-column align-items-end">${state ? sb('pending', state) : sb('active', 'Working')}<span class="item-sub">${seen(list)}</span></div></li>`;
  const rule = (title, how, n, link) => actionItem('muted', title, how, `<span class="item-sub text-end"><span class="mono">${n}</span> this week${link ? `<div>${link}</div>` : ''}</span>`);
  return pageHeader('Email setup', 'How mail reaches the hub and how replies leave it. Nothing here is connected to the Wanke mail server.') +
  `<div class="stack">
  ${detailCard("The hub's own address", 'working name; the domain is chosen but not bought yet', `<ul class="meta-list">
    <li class="meta-item"><span class="meta-label">Address</span><span class="meta-value mono">${HUB.address}</span></li>
    <li class="meta-item"><span class="meta-label">Domain</span><span class="meta-value mono">${HUB.domain}</span></li>
    <li class="meta-item"><span class="meta-label">Customer order pages</span><span class="meta-value"><span class="mono">${pageUrl('tcc')}</span><div class="fw-normal text-body-secondary">one link per customer, the same every week</div></span></li></ul>`)}
  <div class="detail-card"><div class="detail-card-header"><h3>Four ways mail gets in</h3><span class="card-note">each one shows on the message as an envelope; hover for the route</span></div><ul class="action-list">
    ${way(1, 'envelope', 'Written to the hub address', `Customers and vendors write or reply to <span class="mono">${HUB.address}</span>. Everything the hub sends carries it, so a reply comes straight back.`, by('direct'))}
    ${way(2, 'people', "Copied in from the team's Outlook", `Each person's Outlook copies the hub on what they send, so a reply written in Outlook still lands in the thread under their name.<div class="cc-grid">${Object.keys(TEAM).map(k => `<div><b>${esc(TEAM[k])}</b><span class="item-sub">${AUTO_CC[k] ? `on since ${fmt(AUTO_CC[k].since)} · last copy ${stampText(AUTO_CC[k].last)}` : '<span class="text-danger">not set up</span>'}</span></div>`).join('')}</div>`, by('cc'), off.length ? `${off.length} not set up` : null)}
    ${way(3, 'arrow-return-right', `Forwarded from ${HUB.legacy}`, 'The shared address customers already have forwards everything it receives. Nobody has to change who they write to.', by('legacy'))}
    ${way(4, 'forward', 'Forwarded by hand', 'When a customer writes to one person and leaves the hub off, that person forwards it. The hub files it under the customer who wrote it, not the person who forwarded it.', by('fwd'))}
  </ul><div class="detail-card-footer">${off.length ? `Without auto-CC, what ${off.map(k => esc(TEAM[k])).join(' and ')} ${off.length === 1 ? 'sends' : 'send'} a customer from Outlook is not captured until it is forwarded.` : 'Everyone on the team is copied in.'}</div></div>
  <div class="detail-card"><div class="detail-card-header"><h3>Replies sent from the hub</h3><span class="card-note">an email to the customer, from an address they can answer</span></div><div class="table-responsive"><table class="table"><thead><tr><th>Person</th><th>Sends as</th><th>Signed</th></tr></thead><tbody>
    ${Object.keys(TEAM).map(k => `<tr><td class="item-name">${esc(TEAM[k])}<div class="item-sub">${TEAM_ROLE[k]}</div></td><td class="mono">${sendAs(k)}</td><td>${esc(TEAM[k])}, Surface Edge</td></tr>`).join('')}
  </tbody></table></div><div class="detail-card-footer">The customer never sees a personal address, so their reply comes back here and whoever is at their desk can pick it up.</div></div>
  <div class="detail-card"><div class="detail-card-header"><h3>What the hub does with each email</h3><span class="card-note">before anyone reads it</span></div><ul class="action-list">
    ${rule('A copy of our own email is filed as ours', 'It goes into the thread under the name of the person who sent it. No acknowledgement goes out.', res('filed').length, '<a href="#intake" onclick="T.intakeFilter=\'filed\'">In intake</a>')}
    ${rule('The same email arriving twice is kept once', 'A customer who writes to both addresses, or a reply-all that also comes back by auto-CC, makes one message in the thread.', res('dup').length, '<a href="#intake" onclick="T.intakeFilter=\'dup\'">In intake</a>')}
    ${rule('A forward is filed under whoever wrote it', 'The customer is the author. Who forwarded it, and when, stays on the message.', by('fwd').length)}
    ${rule('Mail that matches no customer, vendor or order is set aside', 'Auto-CC catches everything a person sends. What is not about an order never reaches a thread, and nothing internal is ever shown to a customer.', res('ignored').length, '<a href="#intake" onclick="T.intakeFilter=\'ignored\'">In intake</a>')}
  </ul></div>
  <div class="detail-card"><div class="detail-card-header"><h3>Two settings to check with IT</h3><span class="card-note">the only things needed on the Wanke side</span></div><ul class="action-list">
    ${actionItem('warn', `Forwarding from ${HUB.legacy} to an outside address`, 'Microsoft 365 can block automatic forwarding to outside addresses until an administrator allows it for that mailbox.', sb('pending', 'To confirm'))}
    ${actionItem('warn', 'The auto-CC rule in the Outlook the team uses', 'Classic Outlook has a rule for copying sent mail. The new Outlook and Outlook on the web may need it set on the mail server instead.', sb('pending', 'To confirm'))}
  </ul></div>
  </div>`;
}

/* ---------- views: portal ---------- */
/* Phase one for customers (Nov 9): they see every shipment and can ask; nothing is edited in place, no date is blocked, and
   nothing internal shows. One link, always current, with the same rows as the open order status email. */
function portalShell(body) {
  const c = cust(portalCustomer);
  return `<header class="portal-topbar"><div class="d-flex align-items-center gap-2"><div class="logo-icon" style="width:32px;height:32px;background:linear-gradient(135deg,#818cf8,#6366f1);border-radius:8px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:13px">SE</div><div><div style="font-weight:600;line-height:1.1">Surface Edge</div><div class="item-sub">Your orders</div></div></div>
    <div class="topbar-right">${themeButton()}<label class="item-sub me-1 d-none d-sm-inline" for="portal-cust">Preview as</label><select class="form-select form-select-sm" id="portal-cust" style="width:auto" onchange="act.portalCustomer(this.value)">${customers.map(x => `<option value="${x.id}" ${x.id===portalCustomer?'selected':''}>${esc(x.name)}</option>`).join('')}</select><a class="btn btn-outline-secondary btn-sm" href="${href('today')}" title="Back to back office"><i class="bi bi-box-arrow-left"></i></a></div></header>
  <div class="page-content"><div class="portal-wrap">${body}</div></div>`;
}
/* What a customer is told about each shipment. None of the team's flags: no place-by, no overdue milestones, no "at risk". */
function portalStatus(s) {
  if (isDelivered(s)) return { k:'good', t:'Delivered' };
  if (!s.placedAt) {
    if (!s.needBy && !s.asap) return { k:'warn', t:'Need-by date needed' };
    if (/missing/i.test(s.dest) && !addrPending(s)) return { k:'warn', t:'Ship-to address needed' };
    return { k:'muted', t:'In queue' };
  }
  if (s.type !== 'container') return { k:'info', t:['Being picked', 'Picked', 'On the truck'][s.stage] || 'On the truck' };
  return { k:'info', t:['In production', 'Production finished', 'On the water', 'At the US port', 'Cleared, on its way to you', `At ${s.via ? vendor(s.via).name : 'the warehouse'}`][s.stage] || 'On its way to you' };
}
const addrPending = s => changes.some(x => x.status === 'pending' && x.po === s.po && !!x.setDest);
const destCell = s => /missing/i.test(s.dest) ? (addrPending(s) ? 'Address under review' : 'Address needed') : esc(s.dest);
const pendingDate = s => changes.find(x => x.ship === s.id && x.status === 'pending' && coDated(x));
const requested = s => { const co = pendingDate(s); return co ? `<span class="req"><i class="bi bi-hourglass-split me-1"></i>Requested ${esc(co.to)} · under review</span>` : ''; };
const needCell = s => s.asap ? '<span class="mono">ASAP</span>' : s.needBy ? `<span class="mono">${fmt(s.needBy)}</span>` : '<span class="tag amber">Needed</span>';
/* What we still need from the customer, in their words. Items the team owes (credit, the preliminary notice) never show. */
const PORTAL_GATE = {
  package: 'Required before your first order can be placed. We emailed the form; tell us here if you need it again.',
  deposit: 'A deposit is due before we can place this order. We emailed the details.',
  ack: 'Review and sign the order acknowledgement we emailed. We place the order with the factory once it is signed.',
  delivery: 'Who should the driver call to schedule each delivery? A name and a phone number.',
};
function portalNeeds(c) {
  const out = [];
  pos.filter(p => p.customer === c.id && p.lane !== 'complete').forEach(p => {
    const sh = shipsOf(p.id), review = test => !!changes.find(x => x.status === 'pending' && x.po === p.id && test(x));
    sh.filter(s => !s.needBy && !s.asap).forEach(s => out.push({ key:`date|${s.id}`, p, title:`Need-by date for ${s.name}`, why:`${sqft(s.sqft)}. We cannot place it with the factory without a date. Allow about ${Math.ceil(totalDays(s) / 7)} weeks from the day we place it. If you do not know yet, tell us what you do know.`, review: review(x => x.ship === s.id) }));
    const noAddr = sh.filter(s => /missing/i.test(s.dest));
    if (noAddr.length) out.push({ key:`addr|${p.id}`, p, title:'Ship-to address', why:`Where should ${noAddr.length === sh.length ? 'this order' : noAddr.map(s => s.name).join(' and ')} be delivered?`, review: review(x => !!x.setDest) });
    p.gate.filter(g => g[3] === 'pending' && g[2] === 'Customer' && !(g[0] === 'ack' && !p.ack.sent)).forEach(g => out.push({ key:`gate|${p.id}|${g[0]}`, p, title:g[1], why:PORTAL_GATE[g[0]] || 'We need this before the order can be placed.', review: review(x => x.setGate === g[0]) }));
  });
  return out;
}
/* The one form. Free text, and a date where a date is the question. Sending it never changes the order. */
function prForm(key, o = {}) {
  if (pr.sent[key]) return `<div class="pr-done"><i class="bi bi-check-circle-fill"></i><div><b>Received. It is under review.</b> We will get back to you by email. A request can be approved, adjusted or declined, and your confirmed dates stay as shown until then.</div><button class="btn btn-link btn-sm p-0 text-nowrap" onclick="act.prOpen('${key}')">Send another</button></div>`;
  return `<div class="pr-form">
    ${o.ships ? `<div class="row g-2"><div class="col-sm-7"><label class="form-label" for="pr-ship">About</label><select class="form-select form-select-sm" id="pr-ship"><option value="">The whole order</option>${o.ships.map(s => `<option value="${s.id}">${esc(s.name)}${s.needBy && !s.asap ? `, need-by ${fmt(s.needBy)}` : ''}</option>`).join('')}</select></div><div class="col-sm-5"><label class="form-label" for="pr-date">New need-by date <span class="text-body-secondary fw-normal">(if that is the change)</span></label>${dateInput('pr-date')}</div></div>` : ''}
    ${o.date ? `<div><label class="form-label" for="pr-date">Need-by date</label>${dateInput('pr-date')}</div>` : ''}
    <div><label class="form-label ${o.label ? '' : 'visually-hidden'}" for="pr-text">${o.label || 'Your message'}</label><textarea class="form-control" id="pr-text" rows="3" placeholder="${esc(o.placeholder || 'Ask a question, or tell us what needs to change and why.')}"></textarea></div>
    <div class="d-flex justify-content-between align-items-center gap-2 flex-wrap"><span class="item-sub">A person reviews every request. It can be approved, adjusted or declined, and we reply by email.</span><button class="btn btn-primary btn-sm" onclick="act.prSend('${key}')"><i class="bi bi-send me-1"></i>Send for review</button></div></div>`;
}
function viewPortal() {
  const c = cust(portalCustomer); const cp = pos.filter(p => p.customer === c.id);
  const open = ['production', 'queue'].flatMap(l => cp.filter(p => p.lane === l)), completed = cp.filter(p => p.lane === 'complete');
  const needs = portalNeeds(c), owed = needs.filter(n => !n.review), live = openShipsOf(c.id), conf = c.datesConfirmed, fresh = datesFresh(c);
  const needRow = n => n.review ? actionItem('info', esc(n.title), 'You answered. It is under review, and we will reply by email.', sb('info', 'Under review'))
    : actionItem('warn', esc(n.title), esc(n.why) + (pr.key === n.key || pr.sent[n.key] ? prForm(n.key, { date: n.key.startsWith('date'), label: n.key.startsWith('date') ? 'Anything we should know' : 'Your answer', placeholder: n.key.startsWith('date') ? 'Optional. For example: the second building starts six weeks after the first.' : n.key.startsWith('addr') ? 'Street, city, state and ZIP.' : 'Type your answer.' }) : ''), pr.key === n.key || pr.sent[n.key] ? '' : `<button class="btn btn-sm btn-primary" onclick="act.prOpen('${n.key}')">Answer</button>`);
  const needList = open.filter(p => needs.some(n => n.p === p)).map(p => `<li class="list-head"><span><a href="#portal-po-${p.id.slice(3)}" class="text-decoration-none"><b>${esc(p.job)}</b></a> <span class="count mono">${esc(p.custPO ? 'PO ' + p.custPO : p.id)}</span></span></li>${needs.filter(n => n.p === p).map(needRow).join('')}`).join('');
  const row = s => { const st = portalStatus(s); return `<tr><td class="item-name">${esc(s.name)}</td><td class="num">${s.sqft.toLocaleString()}</td><td>${/missing/i.test(s.dest) ? `<span class="text-body-secondary">${destCell(s)}</span>` : destCell(s)}</td><td>${pill(st)}</td><td>${needCell(s)}${requested(s)}</td><td class="mono">${isDelivered(s) ? fmt(eta(s)) : c.showLeadTimes && (s.placedAt || s.needBy) ? 'est. ' + fmt(eta(s)) : '<span class="text-body-secondary">—</span>'}</td></tr>`; };
  const group = p => `<tr class="grp"><td colspan="6"><div class="d-flex justify-content-between align-items-center gap-3 flex-wrap"><span><a href="#portal-po-${p.id.slice(3)}"><b>${esc(p.job)}</b></a> <span class="item-sub">${esc(p.custPO ? 'PO ' + p.custPO : p.id)} · ${esc(p.site)} · ${sqft(p.sqft)}</span></span><a class="item-sub text-nowrap" href="#portal-po-${p.id.slice(3)}" title="Milestones, questions and change requests">Open order <i class="bi bi-arrow-right-short"></i></a></div></td></tr>${shipsOf(p.id).map(row).join('')}`;
  return portalShell(`
    <div class="page-header"><div><div class="item-sub text-uppercase" style="letter-spacing:.5px;font-weight:600">Signed in via email link</div><h1>${esc(c.name)}</h1><div class="page-subtitle">${esc(c.contact)} · ${esc(c.email)}</div></div>
      <div class="page-header-actions"><button class="btn btn-outline-secondary btn-sm" onclick="act.exportDownload('${c.id}', 'customer')" ${live.length ? '' : 'disabled'}><i class="bi bi-file-earmark-spreadsheet me-1"></i> Download as a spreadsheet</button></div></div>
    ${live.length ? `<div class="status-banner ${fresh ? 'active' : 'info'}"><i class="bi bi-calendar-check"></i><span style="flex:1 1 320px;min-width:0">${fresh ? `<strong>Need-by dates confirmed ${fmt(conf.at)}</strong> by ${esc(conf.by)}. Thank you. If one moves, open that order and send a change request.` : `<strong>Are these need-by dates still right?</strong> ${live.length} open shipment${live.length === 1 ? '' : 's'}. ${conf ? `Last confirmed ${fmt(conf.at)} by ${esc(conf.by)}.` : 'Not confirmed yet.'} If one has moved, open that order and send a change request.`}</span>${fresh ? '' : `<button class="btn btn-sm btn-primary" onclick="act.prConfirm()"><i class="bi bi-check-lg me-1"></i>These dates are still good</button>`}</div>` : ''}
    <div class="stack">
    <div class="detail-card"><div class="detail-card-header"><h3>What we need from you</h3><span class="card-note">${owed.length ? `${owed.length} open · we cannot place these orders until they are in` : needs.length ? 'all answered, under review' : ''}</span></div>
      <ul class="action-list">${needs.length ? needList : '<li class="empty"><div class="status-banner active mb-0"><i class="bi bi-check-circle-fill"></i> Nothing outstanding. We have what we need to keep your orders moving.</div></li>'}</ul></div>
    <div class="data-table-wrapper" style="min-height:0"><div class="detail-card-header"><h3>Open orders</h3><span class="card-note">${live.length} shipment${live.length === 1 ? '' : 's'} on ${open.length} order${open.length === 1 ? '' : 's'}${c.showLeadTimes ? '' : ' · estimated dates show once an order is placed'}</span></div>
      <div class="table-responsive"><table class="table portal-table"><thead><tr><th>Shipment</th><th class="num">Sq ft</th><th>Deliver to</th><th>Status</th><th>Need-by</th><th>Est. delivery</th></tr></thead><tbody>${open.length ? open.map(group).join('') : '<tr><td colspan="6" class="empty">No open orders.</td></tr>'}</tbody></table></div></div>
    ${completed.length ? `<div class="detail-card"><div class="detail-card-header"><h3>Completed</h3><span class="card-note">delivered and invoiced</span></div><ul class="action-list">${completed.map(p => actionItem('good', `<a href="#portal-po-${p.id.slice(3)}" class="text-decoration-none">${esc(p.job)}</a> <span class="mono text-body-secondary fw-normal">${esc(p.custPO ? 'PO ' + p.custPO : p.id)}</span>`, `${sqft(p.sqft)} · ${shipsOf(p.id).length} shipment${shipsOf(p.id).length === 1 ? '' : 's'} · last delivered ${fmtLong(completedOn(p))}`, '')).join('')}</ul></div>` : ''}
    <p class="item-sub">This page is always current, at the same link every week: <span class="mono">${pageUrl(c.id)}</span>. To ask a question or request a change, open the order. We review every request and reply by email.</p>
    </div>`);
}
const crPlain = x => coDated(x) ? (/unknown/i.test(x.from) ? 'Need-by date' : 'Date change') : x.type;   // the team's words for a request are not the customer's
const CR_SEEN = { pending:['info', 'Under review'], approved:['active', 'Approved'], modified:['pending', 'Adjusted · see our email'], rejected:['inactive', 'Declined · see our email'] };
function viewPortalPO(id) {
  const p = po(id); if (!p) return portalShell('<div class="status-banner pending"><i class="bi bi-exclamation-circle"></i> Order not found.</div>');
  if (p.customer !== portalCustomer) portalCustomer = p.customer;
  const c = cust(p.customer); const sh = shipsOf(id); const mine = changes.filter(x => x.po === id && /^Customer/.test(x.by)); const cos = mine.filter(x => x.status === 'pending');
  const owed = portalNeeds(c).filter(n => n.p === p && !n.review), key = `po|${p.id}`;
  return portalShell(`
    <div class="page-header"><div class="page-header-left"><a class="back-btn" href="#portal" title="Back"><i class="bi bi-arrow-left"></i></a><div><h1 style="font-size:20px">${esc(p.job)}<span class="record-id">${esc(p.custPO ? 'PO ' + p.custPO : p.id)}</span></h1><div class="page-subtitle">${esc(p.site)} · ${sqft(p.sqft)} · ${esc(p.product)} · received ${fmtLong(p.received)}</div></div></div><div class="page-header-actions"><button class="btn btn-outline-secondary btn-sm" onclick="document.getElementById('pr-box').scrollIntoView({behavior:'smooth',block:'center'});document.getElementById('pr-text')?.focus({preventScroll:true})"><i class="bi bi-chat-dots me-1"></i> Question or change request</button></div></div>
    ${p.lane === 'queue' ? `<div class="status-banner pending"><i class="bi bi-hourglass-split"></i><span><strong>In queue.</strong> ${owed.length ? `We have this order and cannot place it yet. We still need: ${owed.map(n => esc(n.title.toLowerCase())).join(' · ')}. <a href="#portal">Answer on your orders page</a>.` : 'We have this order and are finishing the paperwork on our side before it goes to the factory.'}</span></div>` : ''}
    ${cos.length ? `<div class="status-banner info"><i class="bi bi-hourglass-split"></i><span>${cos.map(x => `<strong>Under review:</strong> ${esc(crPlain(x).toLowerCase())}${x.ship ? ` on ${esc(ship(x.ship).name)}` : ''} (${esc(x.from)} → ${esc(x.to)}).`).join('<br>')}<br>Your confirmed dates stay as shown until we reply.</span></div>` : ''}
    <div class="stack">
    <div class="detail-card"><div class="detail-card-header"><h3>Shipments</h3>${c.showLeadTimes ? '' : '<span class="card-note">estimated dates show once the order is placed</span>'}</div><div class="detail-card-body stack" style="gap:12px">${sh.map(s => portalShipCard(s, c)).join('')}</div></div>
    <div class="detail-card" id="pr-box"><div class="detail-card-header"><h3>Question or change request</h3><span class="card-note">about this order</span></div><div class="detail-card-body">${prForm(key, { ships: sh.filter(s => !isDelivered(s)) })}</div></div>
    ${mine.length ? `<div class="detail-card"><div class="detail-card-header"><h3>Your requests on this order</h3><span class="card-note">${mine.length}</span></div><ul class="action-list">${mine.map(x => actionItem(x.status === 'pending' ? 'info' : 'muted', `${esc(crPlain(x))}${x.ship ? ` <span class="text-body-secondary fw-normal">· ${esc(ship(x.ship).name)}</span>` : ''}`, `<span class="mono">${esc(x.from)} → ${esc(x.to)}</span> · sent ${fmt(x.received)} · ${srcLabel(coSrc(x))}`, sb(...CR_SEEN[x.status]))).join('')}</ul></div>` : ''}
    </div>`);
}
function portalShipCard(s, c) {
  const pb = placeBy(s);
  return `<div class="ship"><div class="ship-body">
    <div class="minw0"><div class="d-flex align-items-center gap-2 flex-wrap mb-2"><h4 class="ship-name">${esc(s.name)}</h4>${pill(portalStatus(s))}</div>
      <div class="detail-grid">
        <div class="detail-field"><div class="detail-label">Quantity</div><div class="detail-value mono">${sqft(s.sqft)}</div></div>
        <div class="detail-field"><div class="detail-label">Deliver to</div><div class="detail-value">${destCell(s)}</div></div>
        <div class="detail-field"><div class="detail-label">Need-by</div><div class="detail-value">${s.asap ? '<span class="mono">ASAP</span>' : s.needBy ? `<span class="mono">${fmtLong(s.needBy)}</span>` : 'Not set yet'}${requested(s)}</div></div>
        ${(s.placedAt || s.needBy) && c.showLeadTimes ? `<div class="detail-field"><div class="detail-label">${isDelivered(s) ? 'Delivered' : 'Est. delivery'}</div><div class="detail-value mono">${fmtLong(eta(s))}</div></div>` : ''}
        ${!s.placedAt && s.needBy && !s.asap && pb >= TODAY ? `<div class="detail-field full-width"><div class="item-sub">To make that date we ${s.type === 'container' ? 'place this with the factory' : 'release this from the warehouse'} by ${fmtLong(pb)}.</div></div>` : ''}
      </div></div>
    <div class="minw0">${msList(s, !c.showLeadTimes)}</div>
  </div></div>`;
}

/* ---------- sidebar & shell ---------- */
/* Sidebar counts appear only when something needs action: red = blocking production, yellow = work in progress. */
const red = n => n ? { n, sev:'danger', why:'blocking production' } : null;
const yellow = n => n ? { n, sev:'warn', why:'in progress' } : null;
const firstOf = (...xs) => xs.find(Boolean) || null;
const missedPlaceBy = () => shipments.filter(s => !s.placedAt && !s.hold && health(s).k === 'crit').length;
const lateInProduction = () => shipments.filter(s => s.placedAt && !isDelivered(s) && health(s).k === 'crit').length;
const needsHuman = () => intake.filter(i => i.result === 'review').length;
const ordersAlert = () => firstOf(red(needsHuman() + missedPlaceBy() + lateInProduction()), yellow(pos.filter(p => p.lane === 'queue').length));
const NAV = [
  { id:'dashboard', label:'Dashboard', icon:'grid-1x2', link:'today', alert: () => todoAlert(), children: [
      { id:'today', label:'Overview' },
      { id:'todo', label:'To do', alert: () => todoAlert(), hint:'everything that needs a person' },
      { id:'feed', label:'Feed', hint:'everything that happened' },
    ] },
  { id:'orders', label:'Orders', icon:'box-seam', link:'orders-production', alert: ordersAlert, children: [
      { id:'intake', label:'Intake', alert: () => red(needsHuman()), hint:'new POs, new customers' },
      { id:'orders-queue', label:'Queue', alert: () => firstOf(red(missedPlaceBy()), yellow(pos.filter(p => p.lane === 'queue').length)), hint:'waiting or paused' },
      { id:'orders-production', label:'Production', alert: () => red(lateInProduction()), hint:'moving through milestones' },
      { id:'orders-complete', label:'Complete', hint:'delivered and invoiced' },
    ] },
  { id:'chats', label:'Chats', icon:'chat-left-text', link:'chats-inbox', alert: () => yellow(threadsFor('open').length), children: [
      { id:'chats-inbox', label:'My inbox', alert: () => yellow(threadsFor('inbox').filter(t => t.status === 'open').length), hint:'assigned to you, not closed' },
      { id:'chats-open', label:'Open', alert: () => yellow(threadsFor('open').length), hint:'they spoke last; we owe a reply' },
      { id:'chats-awaiting', label:'Awaiting reply', hint:'we spoke last; waiting on them' },
      { id:'chats-closed', label:'Closed', hint:'resolved' },
    ] },
  { id:'vendors', label:'Vendors', icon:'truck', link:'vendors', children: [ { id:'vendors', label:'All vendors' }, ...ROLE_TABS.map(r => ({ id:'vendors-' + slug(r[0]), label:r[1] })) ] },
  { id:'customers', label:'Customers', icon:'building', link:'customers', alert: () => yellow(customers.filter(c => custStatus(c) === 'onboarding').length), children: CUST_TABS.map(t => ({ id:t[0], label:t[1], alert: t[0] === 'customers-onboarding' ? () => yellow(customers.filter(c => custStatus(c) === 'onboarding').length) : null })) },
  { id:'contacts', label:'Contacts', icon:'people', link:'contacts', children: CONTACT_TABS.map(t => ({ id:t[0], label:t[1] })) },
  { id:'changes', label:'Change requests', icon:'arrow-left-right', link:'changes', alert: () => yellow(changes.filter(c => c.status === 'pending').length), children: CO_TABS.map(t => ({ id:t[0], label:t[1], alert: t[2] === 'pending' ? () => yellow(changes.filter(c => c.status === 'pending').length) : null })) },
];
const BADGE = { danger:'bg-danger', warn:'bg-warning text-dark' };
const navBadge = al => al ? `<span class="badge ${BADGE[al.sev]}" title="${al.n} ${al.why}">${al.n}</span>` : '';
function activeNav() {
  if (route === 'new-po') return 'orders-queue';
  const pm = route.match(/^po-(\d+)/); if (pm) { const p = po('PO-' + pm[1]); return 'orders-' + (p ? p.lane : 'production'); }
  if (route.startsWith('ship-')) { const s = ship(route.slice(5)); const p = s && po(s.po); return 'orders-' + (p ? p.lane : 'production'); }
  if (route.startsWith('todo')) return 'todo';
  if (route.startsWith('feed')) return 'feed';
  if (route.startsWith('customer-')) return 'customers';
  if (route.startsWith('vendor-')) return 'vendors';
  if (route.startsWith('contact-')) return 'contacts';
  if (route === 'forecast') return 'vendors';
  if (route.startsWith('chat-')) { const t = thread(route.slice(5)); return t ? (t.assignee === ME && t.status !== 'closed' && lastChatTab === 'inbox' ? 'chats-inbox' : 'chats-' + t.status) : 'chats-inbox'; }
  return route;
}
let lastChatTab = 'inbox';
function navLink(n, sub = false) {
  return `<a href="${href(n.id)}" class="nav-link ${activeNav() === n.id ? 'active' : ''}" ${n.hint ? `title="${esc(n.hint)}"` : ''}>${n.icon ? `<i class="bi bi-${n.icon}"></i>` : ''}<span>${n.label}</span>${navBadge(n.alert && n.alert())}</a>`;
}
function renderSidebar() {
  const nav = document.getElementById('sidenav'); if (!nav) return;
  /* Customer service works four places all day: the inbox, orders, change requests and customers (Nov 9). Those come first for
     them; vendors and contacts stay one click away under More. Purchasing, operations and sales keep the full list. */
  const daily = ['dashboard', 'chats', 'orders', 'changes', 'customers'], cs = TEAM_ROLE[ME] === 'Customer service';
  const group = n => {
    if (!n.children) return navLink(n);
    const childActive = n.children.some(ch => ch.id === activeNav());
    const open = n.id in navOpen ? navOpen[n.id] : childActive;
    const al = !open && n.alert ? n.alert() : null;
    return `<div class="nav-group ${open ? 'open' : ''}" data-group="${n.id}"><button type="button" class="nav-link ${childActive && !open ? 'active' : ''}" aria-expanded="${open}" title="${open ? 'Collapse' : 'Expand'} ${n.label}" onclick="act.toggleNav('${n.id}')"><i class="bi bi-${open ? 'chevron-down' : n.icon}"></i><span>${n.label}</span>${navBadge(al)}</button><div class="nav-sub">${n.children.map(ch => navLink(ch, true)).join('')}</div></div>`;
  };
  const main = cs ? daily.map(id => NAV.find(n => n.id === id)) : NAV, more = cs ? NAV.filter(n => !daily.includes(n.id)) : [];
  nav.innerHTML = `<div class="nav-section-label">${cs ? 'Every day' : 'Main'}</div>` + main.map(group).join('') + (more.length ? `<div class="nav-section-label">More</div>` + more.map(group).join('') : '');
  document.getElementById('sidebottom').innerHTML = `<a href="${href('portal')}" class="nav-link"><i class="bi bi-person-badge"></i><span>Customer portal</span></a><a href="${href('email')}" class="nav-link ${route === 'email' ? 'active' : ''}"><i class="bi bi-envelope-at"></i><span>Email setup</span></a><a href="${href('settings')}" class="nav-link ${route === 'settings' ? 'active' : ''}"><i class="bi bi-gear"></i><span>Constraints</span></a>`;
}
function crumbs() {
  const items = [['Home', 'today']];
  if (route === 'today') return [['Dashboard', null]];
  if (route.startsWith('todo') || route.startsWith('feed')) { const isTodo = route.startsWith('todo'); const sub = route.split('-')[1]; const list = isTodo ? TODO_TYPES : FEED_TYPES; return [['Dashboard', 'today'], [isTodo ? 'To do' : 'Feed', sub ? route.split('-')[0] : null], ...(sub ? [[list.find(t => t[0] === sub)?.[1] || sub, null]] : [])]; }
  if (route === 'intake') items.push(['Orders', 'orders-production'], ['Intake', null]);
  else if (route === 'orders-queue') items.push(['Orders', 'orders-production'], ['Queue', null]);
  else if (route === 'orders-production') items.push(['Orders', 'orders-production'], ['Production', null]);
  else if (route === 'new-po') items.push(['Orders', 'orders-production'], ['Enter a PO by hand', null]);
  else if (/^po-\d+/.test(route) || route.startsWith('ship-')) {
    const sEdit = route.startsWith('ship-') ? ship(route.slice(5)) : null; const m = route.match(/^po-(\d+)(?:-(\w+))?$/);
    const p = sEdit ? po(sEdit.po) : po('PO-' + (m ? m[1] : ''));
    items.push(['Orders', 'orders-production'], [LANE_LABEL[p ? p.lane : 'production'], 'orders-' + (p ? p.lane : 'production')]);
    if (sEdit) items.push([p.job, 'po-' + p.id.slice(3)], [`Edit ${sEdit.name}`, null]);
    else if (m && m[2]) items.push([p ? p.job : route, 'po-' + m[1]], [{ changes:'Change requests', chats:'Chats', activity:'Activity' }[m[2]] || m[2], null]);
    else items.push([p ? p.job : route, null]);
  }
  else if (route === 'changes') items.push(['Change requests', 'changes'], ['Pending', null]);
  else if (route.startsWith('changes-')) items.push(['Change requests', 'changes'], [CO_TABS.find(t => t[0] === route)?.[1] || route, null]);
  else if (route.startsWith('vendors-')) items.push(['Vendors', 'vendors'], [ROLE_TABS.find(r => 'vendors-' + slug(r[0]) === route)?.[1] || route, null]);
  else if (route.startsWith('customers-')) items.push(['Customers', 'customers'], [CUST_TABS.find(t => t[0] === route)?.[1] || route, null]);
  else if (route.startsWith('contacts-')) items.push(['Contacts', 'contacts'], [CONTACT_TABS.find(t => t[0] === route)?.[1] || route, null]);
  else if (route.startsWith('chats-')) items.push(['Chats', 'chats-inbox'], [CHAT_TABS.find(x => x[0] === route.slice(6))?.[1] || 'My inbox', null]);
  else if (route.startsWith('chat-')) { const t = thread(route.slice(5)); const tab = activeNav().slice(6); items.push(['Chats', 'chats-inbox'], [CHAT_TABS.find(x => x[0] === tab)?.[1] || 'Open', 'chats-' + tab], [t ? t.subject : route, null]); }
  else if (route === 'customers') items.push(['Customers', null]);
  else if (route.startsWith('customer-')) { const r = parseShow('customer-', cust, CUSTOMER_SHOW_TABS); const c = cust(r.id); items.push(['Customers', 'customers'], [c ? c.name : route, r.tab ? 'customer-' + r.id : null], ...(r.tab ? [[TAB_LABEL[r.tab], null]] : [])); }
  else if (route === 'vendors') items.push(['Vendors', null]);
  else if (route.startsWith('vendor-')) { const r = parseShow('vendor-', vendor, VENDOR_SHOW_TABS); const v = vendor(r.id); items.push(['Vendors', 'vendors'], [v ? v.name : route, r.tab ? 'vendor-' + r.id : null], ...(r.tab ? [[TAB_LABEL[r.tab], null]] : [])); }
  else if (route === 'contacts') items.push(['Contacts', null]);
  else if (route.startsWith('contact-')) { const r = parseShow('contact-', contact, CONTACT_SHOW_TABS); const c = contact(r.id); items.push(['Contacts', 'contacts'], [c ? c.name : route, r.tab ? 'contact-' + r.id : null], ...(r.tab ? [[TAB_LABEL[r.tab], null]] : [])); }
  else if (route === 'settings') items.push(['Constraints', null]);
  else if (route === 'email') items.push(['Email setup', null]);
  return items;
}
/* Views for each role. Pick a person from the user menu: To do opens on the actions that fall to them, with everyone's
   a filter away; a salesperson sees their open orders; operations gets the management overview. Purchasing places orders,
   books containers, chases vendors and decides schedule changes. Customer service handles acknowledgements, reminders and record
   changes by account owner, and Taylor takes delivery notices on every account. Replies go to the thread's assignee, else operations. */
const TEAM_ROLE = { marlene:'Customer service', jewel:'Customer service', taylor:'Customer service', ryan:'Purchasing', melissa:'Operations', alan:'Sales' };
const TEAM_NOTE = { marlene:'TCC and the general business', jewel:'ILG', taylor:'deliveries on every account' };
const VIEW_DESC = { Purchasing:'Orders to place, bookings to request, vendors to chase and change requests to decide.', 'Customer service':'What came in, what each order is waiting on, and what customers are waiting on from us.', Operations:'Everything the team has proposed today, who it falls to, and how the business is trending.', Sales:'Your open orders and what each one is waiting on.' };
const firstName = k => TEAM[k].split(' ')[0];
function actionOwner(a) {
  const kind = a.id.split('-')[0], co = changes.find(c => c.id === a.id);
  const m = /^po-(\d+)/.exec(a.link || ''), cm = /^customer-(.+)$/.exec(a.link || '');
  const custId = co ? (co.po ? po(co.po).customer : cust(co.target) ? co.target : null) : m ? (po('PO-' + m[1]) || {}).customer : cm ? cm[1] : null;
  if (co) return crKind(co) === 'info' && custId ? accountOwner(custId) : 'ryan';
  if (['place', 'book', 'overdue'].includes(kind)) return 'ryan';
  if (['late', 'stop', 'unreach'].includes(kind)) return 'taylor';
  if (['ack', 'acksign', 'remind', 'status'].includes(kind)) return accountOwner(custId);
  return (kind === 'draft' && thread(a.id.slice(6))?.assignee) || 'melissa';
}
const openAsRep = k => pos.filter(p => p.rep === firstName(k) && !shipsOf(p.id).every(isDelivered));
function repOrdersCard() {
  const list = openAsRep(ME);
  return `<div class="detail-card mb-3"><div class="detail-card-header"><h3>Your open orders</h3><span class="card-note">${list.length} as sales rep</span></div>
    <ul class="action-list">${list.length ? list.map(p => { const h = poHealth(p), sh = shipsOf(p.id), open = p.gate.filter(g => g[3] === 'pending');
      const owed = [...open.filter(g => g[2] === 'Customer').map(g => g[1].toLowerCase()), ...(sh.some(s => !s.needBy && !s.asap) ? ['need-by dates'] : []), ...(sh.some(s => /missing/i.test(s.dest)) ? ['the ship-to address'] : [])], ours = open.filter(g => g[2] !== 'Customer').length;
      const sub = owed.length ? `The customer still owes ${owed.join(', ')}${ours ? ` · ${ours} item${ours > 1 ? 's' : ''} open on our side` : ''}` : `${sh.filter(isDelivered).length} of ${sh.length} shipments delivered · ${p.sqft.toLocaleString()} sq ft`;
      return actionItem(h, `<a href="#po-${p.id.slice(3)}" class="text-decoration-none">${esc(cust(p.customer).name)}</a> <span class="text-body-secondary fw-normal">· ${esc(p.job)}</span>`, esc(sub), pill({ k:h, t:PO_LABEL[h] })); }).join('') : '<li class="empty">No open orders where you are the sales rep.</li>'}</ul></div>`;
}
function teamCard() {
  const all = nextActions(), n = (x, word) => `${x} ${word}${x === 1 ? '' : 's'}`;
  return `<div class="detail-card mb-3"><div class="detail-card-header"><h3>The team today</h3><span class="card-note">who the proposed actions fall to</span></div>
    <ul class="action-list">${Object.keys(TEAM_ROLE).map(k => { const mine = all.filter(a => actionOwner(a) === k).length, chats = threads.filter(t => t.assignee === k && t.status !== 'closed').length, orders = openAsRep(k).length;
      return actionItem(mine ? 'info' : 'muted', `${esc(TEAM[k])} <span class="text-body-secondary fw-normal">· ${TEAM_ROLE[k]}${TEAM_NOTE[k] ? ', ' + TEAM_NOTE[k] : ''}</span>`, [n(mine, 'proposed action'), n(chats, 'open chat'), orders ? `${n(orders, 'open order')} as sales rep` : ''].filter(Boolean).join(' · '), k === ME ? '' : `<button class="btn btn-sm btn-outline-secondary" onclick="act.viewAs('${k}')">View as</button>`); }).join('')}</ul></div>`;
}
const roleCard = () => TEAM_ROLE[ME] === 'Sales' ? repOrdersCard() : TEAM_ROLE[ME] === 'Operations' ? teamCard() : '';
const viewAsItems = () => Object.keys(TEAM_ROLE).map(k => `<li><button type="button" class="dropdown-item ${k === ME ? 'active' : ''}" onclick="act.viewAs('${k}')">${esc(TEAM[k])} · ${TEAM_ROLE[k]}${TEAM_NOTE[k] ? `<div class="item-sub">${TEAM_NOTE[k]}</div>` : ''}</button></li>`).join('');
Object.assign(act, {
  resetData() { resetting = true; try { sessionStorage.removeItem(STATE_KEY); } catch (e) {} location.reload(); },
  viewAs(k) { ME = k; T.todoFilter = TEAM_ROLE[k] === 'Operations' ? 'all' : k; toast(`Viewing as <b>${esc(TEAM[k])}</b>, ${TEAM_ROLE[k].toLowerCase()}.`); if (route === 'today') render(); else go('today'); },
});

function topbar() {
  return `<header class="topbar"><div class="d-flex align-items-center gap-2 minw0"><button class="topbar-icon-btn d-md-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#sidebar" aria-label="Open navigation"><i class="bi bi-list"></i></button><nav aria-label="breadcrumb"><ol class="breadcrumb">${crumbs().map(c => c[1] ? `<li class="breadcrumb-item"><a href="${href(c[1])}">${esc(c[0])}</a></li>` : `<li class="breadcrumb-item active" aria-current="page">${esc(c[0])}</li>`).join('')}</ol></nav></div>
    <div class="topbar-right"><span class="proto-tag d-none d-lg-inline">prototype · sample data · today = Oct 26, 2026</span>${themeButton()}<button class="topbar-icon-btn" title="Notifications" onclick="act.stub('<b>Prototype.</b> Notifications would open here.')"><i class="bi bi-bell"></i>${nextActions().length ? '<span class="notification-dot"></span>' : ''}</button>
    <div class="dropdown"><button class="user-menu-btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false"><div class="user-avatar">${initials(TEAM[ME])}</div><span class="user-name d-none d-sm-inline">${esc(TEAM[ME])}</span></button><ul class="dropdown-menu dropdown-menu-end"><li><h6 class="dropdown-header">View as</h6></li>${viewAsItems()}<li><hr class="dropdown-divider"></li><li><a class="dropdown-item" href="${href('today')}"><i class="bi bi-person me-2"></i>My profile</a></li><li><a class="dropdown-item" href="${href('email')}"><i class="bi bi-envelope-at me-2"></i>Email setup</a></li><li><a class="dropdown-item" href="${href('settings')}"><i class="bi bi-gear me-2"></i>Constraints</a></li><li><button type="button" class="dropdown-item" onclick="act.resetData()"><i class="bi bi-arrow-counterclockwise me-2"></i>Reset sample data</button></li><li><hr class="dropdown-divider"></li><li><a class="dropdown-item text-danger" href="${href('today')}"><i class="bi bi-box-arrow-right me-2"></i>Sign out</a></li></ul></div></div></header>`;
}

const nowStamp = () => `${iso(TODAY)} ${new Date().toTimeString().slice(0, 5)}`;

function renderMain() {
  const main = document.getElementById('main');
  if (isPortal()) {
    const m = route.match(/^portal-po-(\d+)$/);
    main.innerHTML = m ? viewPortalPO('PO-' + m[1]) : viewPortal();
    return;
  }
  let body;
  if (route === 'todo' || route.startsWith('todo-')) body = viewTodo(route.split('-')[1] || null);
  else if (route === 'feed' || route.startsWith('feed-')) body = viewFeed(route.split('-')[1] || null);
  else if (route === 'intake') body = viewIntake();
  else if (route === 'orders-queue') body = viewOrders('queue');
  else if (route === 'orders-production') body = viewOrders('production');
  else if (route === 'orders-complete') body = viewOrders('complete');
  else if (route === 'new-po') body = viewNewPO();
  else if (/^po-\d+/.test(route)) { const m = route.match(/^po-(\d+)(?:-(\w+))?$/); body = m ? viewPO('PO-' + m[1], m[2] || 'shipments') : viewToday(); }
  else if (route.startsWith('ship-')) body = viewShipEdit(route.slice(5));
  else if (route === 'changes' || route.startsWith('changes-')) { coTab = route === 'changes' ? 'pending' : route.slice(8); if (!CO_STATUS[coTab]) coTab = 'pending'; body = viewChanges(); }
  else if (route === 'customers' || route.startsWith('customers-')) body = viewCustomers(route === 'customers' ? null : route.slice(10));
  else if (route.startsWith('customer-')) { const r = parseShow('customer-', cust, CUSTOMER_SHOW_TABS); body = viewCustomer(r.id, r.tab); }
  else if (route.startsWith('chats-')) { lastChatTab = route.slice(6); body = viewChats(lastChatTab); }
  else if (route.startsWith('chat-')) { const t = thread(route.slice(5)); const tab = t ? activeNav().slice(6) : 'inbox'; body = viewChats(tab, t ? t.id : null); }
  else if (route === 'vendors' || route.startsWith('vendors-')) body = viewVendors(route === 'vendors' ? null : route.slice(8));
  else if (route.startsWith('vendor-')) { const r = parseShow('vendor-', vendor, VENDOR_SHOW_TABS); body = viewVendor(r.id, r.tab); }
  else if (route === 'contacts' || route.startsWith('contacts-')) body = viewContacts(route === 'contacts' ? null : route.slice(9));
  else if (route.startsWith('contact-')) { const r = parseShow('contact-', contact, CONTACT_SHOW_TABS); body = viewContact(r.id, r.tab); }
  else if (route === 'forecast') body = viewVendor('daizhin', 'forecast');
  else if (route === 'settings') body = viewSettings();
  else if (route === 'email') body = viewEmail();
  else body = viewToday();
  main.innerHTML = topbar() + `<div class="page-content">${body}</div>`;
  markClipped();
}
/* Close the phone menu when the window widens past phone width. Bootstrap does this only for a menu that stops being position:fixed, and this sidebar stays fixed on desktop, so its backdrop would stay over the page. */
matchMedia('(max-width: 767.98px)').addEventListener('change', e => { if (!e.matches && window.bootstrap) bootstrap.Offcanvas.getInstance(document.getElementById('sidebar'))?.hide(); });
window.addEventListener('resize', () => markClipped());
let lastRoute = null;
/* The "Delivery contact" checklist item follows the shipments: it ticks itself once every dated shipment has one.
   It never un-ticks, so a contact confirmed by phone and marked Done by hand stays done. */
const noContact = p => shipsOf(p.id).filter(s => s.needBy && !s.delivery);
const noContactNote = p => { const n = noContact(p); return n.length ? ` · missing on ${n.map(s => s.name).join(', ')}` : shipsOf(p.id).some(s => s.needBy) ? '' : ' · once shipments have dates'; };
function syncDeliveryGate() {
  pos.forEach(p => { const g = p.gate.find(x => x[0] === 'delivery'); if (!g || g[3] !== 'pending') return;
    if (shipsOf(p.id).some(s => s.needBy) && !noContact(p).length) { g[3] = 'done'; p.activity.push([iso(TODAY), 'Every dated shipment has a delivery contact. Checklist item ticked.']); } });
}
function render() {
  resolveNeedBy();
  syncDeliveryGate();
  document.body.classList.toggle('portal', isPortal());
  if (!isPortal()) renderSidebar();
  if (route !== lastRoute) { q = ''; renaming = null; const side = document.getElementById('sidebar'); if (side && window.bootstrap) bootstrap.Offcanvas.getInstance(side)?.hide(); }
  renderMain();
  if (route !== lastRoute) window.scrollTo(0, 0);
  lastRoute = route;
  document.title = `${isPortal() ? 'Customer portal' : crumbs().slice(-1)[0][0]} · ${HUB.name}`;
  saveState();
}

/* ---------- boot: shared partials first, then the view ---------- */
async function loadPartials() {
  for (const el of [...document.querySelectorAll('[data-partial]')]) {
    try { const r = await fetch(ROOT + 'partials/' + el.dataset.partial + '.html'); if (!r.ok) throw new Error(r.status); el.outerHTML = await r.text(); }
    catch (e) { console.warn(`Partial "${el.dataset.partial}" did not load. Serve the folder over http, not file://.`, e); }
  }
}
route = routeFromHash();
if (sectionOf(route) !== SECTION) location.replace(href(route));
else { hydrate(); addEventListener('pagehide', saveState); loadPartials().then(render); }
