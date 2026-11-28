# Surface Edge Hub

Clickable prototype of an order-tracking back office and customer portal for Surface Edge, the large-project division of Wanke Cascade. "Hub" is the working name from the Nov 9 call. The domain is `surface-edge-hub.com`, chosen to read as a sibling of their existing `surface-edge.com`; it was unregistered when checked on Nov 27, 2026 and has not been bought. `surfaceedgehub.com` was also free and is worth buying to redirect. Purchase orders arrive by email, get broken into shipments, move through factory, ocean, port and delivery milestones, and close when every shipment is delivered and invoiced.

**Live:** https://goboldlyforward.github.io/surface-edge-prototype/

Sample data only. "Today" is pinned to Oct 26, 2026 so the milestone math stays stable.

## Working on it

- **One page per section, one script.** Every sidebar section is a folder with its own `index.html`: the dashboard is the root `index.html`, then `todo/`, `feed/`, `orders/`, `chats/`, `vendors/`, `customers/`, `contacts/`, `changes/`, `constraints/`, `email/` and `portal/`. The pages are thin shells that load `app.css`, `app.js` and the partials. All data, views and behavior live in `app.js`. Bootstrap 5.3.3 and Bootstrap Icons 1.11.3 are stored in the repo, so there is no build step and no CDN dependency for styles.
- **Routes.** The section is the path and the view inside it is the hash: `/orders/#po-4510`, `/customers/#customer-ilg-chats`. Pinpoint files pins by pathname, which is why each section needs its own path. A link written as `href="#route"` works from anywhere: when the route belongs to another section, the click (or an old `/#po-4510` link) is sent to that section's page. Links in shared chrome use `href(route)` so the real URL shows on hover.
- **Partials.** `partials/sidebar.html` is fetched into the `<div data-partial="sidebar">` placeholder on each page. To add a partial, drop a file in `partials/` and a placeholder in the pages that need it. The top bar and breadcrumbs are built by `topbar()` in `app.js`. To add a section, copy a folder, set its `data-section` and `<title>`, and add it to `SECTIONS` and `sectionOf()` in `app.js`.
- **State between pages.** Each page is a full load, so edits to the sample data (approvals, replies, lead times, who you are viewing as) are kept in `sessionStorage` and merged back by id. "Reset sample data" in the user menu clears them; so does closing the tab.
- **Run it locally:** `python3 -m http.server 8765`, then open http://127.0.0.1:8765/. The partials are fetched, so open it over http, not as a file.
- **GitHub `main` is the source of truth.** Pages deploys from `main` at the root (`.nojekyll` keeps Jekyll out of the way).
- **Pull before editing.** Changes also arrive as pull requests from contributors, so pull `main` before editing and never overwrite it from an older local copy.
- **Reviewing PRs.** Most PRs touch `app.js`, so review them by merging them locally in order and clicking through every section before merging on GitHub.
- **claude.ai preview.** A preview copy of the old single page was published as a claude.ai artifact. It predates the split into sections and Pinpoint does not run there, so feedback belongs on the live site.

## Product decisions

### What the system tracks

- **Purchase order → shipments → milestones.** The shipment is the unit of tracking. "Container 1" or "Pallet 1" is just a name the team chooses. The kind is either an ocean container or an LTL pallet.
- **Milestones come from editable lead times** (Constraints page). Change a lead time and every planned date recalculates. Ocean transit by port uses medians from the order history. The other numbers are placeholders until purchasing confirms them.
- **Ship-by dates.** Ship-by is the date the container departs the origin port to make the need-by (Ryan, Oct 28), and the mill finishes production ahead of it. Purchasing sets it to the need-by minus 28 days for West Coast ports and 35 for Gulf and East Coast. A confirmed booking replaces the estimated departure and arrival. A milestone that passes with nothing recorded is flagged, and everything after it moves.
- **Need-by dates can be a date, ASAP, or relative to another shipment** ("six weeks after Container 1"). The customer's requested date is kept next to the date we committed to.
- **Companies hold roles.** Customers and vendors are both companies. Vendor roles are factory, freight forwarder, customs broker, drayage carrier, LTL carrier, and warehouse, and each role owns a lead time. Contacts are people at a company. The primary contact gets standing emails and reminders.

### Order lanes

| Lane | Means |
| --- | --- |
| Intake | Arrived by email; the hub has parsed it, matched the customer, and replied |
| Queue | Captured but not actionable: a missing need-by, open paperwork, held, or too early to place |
| Production | At least one shipment is placed with a factory or warehouse |
| Complete | Every shipment is delivered and invoiced |

The lane is worked out from the shipments, not stored. Individual shipments can be held in the queue.

### How work gets done

- **The system proposes, a person approves.** Every next step (place an order, send a notice, chase a document, reply to a thread) is drafted and waits for a click. Nothing goes out on its own. Actions approved almost every time can later be switched to automatic.
- **A checklist runs before the factory order:** account package, credit, deposit, preliminary notice, tax status, signed acknowledgement, and delivery contact. Any item can be overridden, and the override is logged on the order.
- **Change requests live in one place.** Each one has a context (shipment, order, customer, vendor, or contact). The statuses mirror the action names: Approve → Approved, Modify → Modified, Reject → Rejected. Pending requests are split in two: information (addresses, contacts, billing), which is a record update and can be approved in a batch, and schedule (dates, quantities, lead times), which purchasing looks at first.
- **Every decision sends a reply, and the team reads it first.** "What Luis receives" opens the email under any pending request. Approve is one click; Modify and Reject open the reply and will not send until it says what we can do instead or why not. Requests split from one email are answered in one reply, once all of them are decided.
- **Chats replace the inbox.** Emails and messages from customer order pages are merged into threads the whole team can see. Open means they spoke last and we owe a reply. Awaiting reply means we spoke last. My inbox is everything assigned to me that isn't closed. Each of our messages carries the name of the person who sent it.
- **Every message shows where it came from.** An envelope is an email and a speech bubble is a message from a customer order page, with the route beside it (written to the hub, forwarded from the old shared address, copied in from someone's Outlook, forwarded by hand, or sent from the hub). The same icon is on change requests, Intake and the Feed. Customers are sent to email for anything else: no texts, and a phone call is put into an email (Nov 9). A reply can be drafted from the order, the change request and the thread with one click. It is never pre-filled: the Chats page counts how often Draft a reply is clicked and whether the draft is sent as written, edited or discarded, so the team can decide later whether drafting earns its place.
- **Open order status email.** Annalisa's report, kept as the format everyone already reads: one row per open shipment with job, PO and order numbers, product and spec, quantity and cartons, destination, placement date, the PO's need-by next to the current need-by, ETD, ETA to the US port and to the destination, and a notes log the system writes from the order record. It goes to the customer's primary contact on the cadence in Constraints (weekly), links to their order page, and asks them to confirm the dates there; a reply that moves a date becomes a change request. The team copy adds internal references. Preview, download and send it from the customer page.
- **Delivery appointments.** The site contact's notice rule lives on the shipment (24 hours and an appointment for TCC sites, 48 hours for ILG). When the carrier cannot reach the site contact, the system proposes a notice to the customer flagged "Action required" and dispatch holds until a window is confirmed.
- **Recorded, not typed.** Milestones and steps that came from vendor emails and portals carry a robot icon naming the source. A click is only for a decision or for something that happens outside the system.
- **Logged, for what only a person knows.** A bumped booking, extra cartons, a hold at the port. Each is logged on the shipment and reads in date order with everything else in the status report's notes column, so customers see it. Internal notes stay on the order.

### Email

Decided Nov 9: the hub stands alone, on its own domain with its own address, so nothing is connected on the Wanke side and the team keeps Outlook. The Email setup page shows it.

- **Four ways mail gets in:** written to the hub address, copied in from each person's Outlook by an auto-CC rule on what they send, forwarded from `orders@surface-edge.com`, or forwarded by hand when a customer writes to one person and leaves the hub off.
- **Replies sent from the hub** go out as `orders+name@` with that person's signature, so the customer's reply comes back to the thread and anyone can pick it up.
- **What the hub does before anyone reads an email:** a copy of our own reply is filed as ours with no acknowledgement, the same email arriving by two routes is kept once, a forward is filed under whoever wrote it, and mail that matches no customer, vendor or order is set aside. Intake shows each of these with the route it arrived by.

### Customer portal

Phase one, from the Nov 9 call: customers see everything, can ask for anything, and edit nothing. The page replaces the weekly spreadsheet at one link that is always current.

- **Sign-in is a link from email.** The page is one table of every open shipment grouped by order (quantity, destination, status, need-by, estimated delivery), with "What we need from you" above it and a spreadsheet download.
- **One way to ask.** Each order has a "Question or change request" box: free text, with an optional shipment and date. Items under "What we need from you" are answered through the same form. Sending shows one line: received, under review, may be approved, adjusted or declined.
- **Nothing changes until a person decides.** A requested date sits beside the confirmed one as "Requested … under review". No date is blocked and nothing is checked against lead times in front of the customer; the impact (already placed, warehouse stock at a different price plus freight) is written for the team on the change request.
- **"These dates are still good."** The one column that made the old spreadsheet work. The customer confirms their need-by dates on the page, and who confirmed and when shows on the customer record.
- **Customer wording only.** Statuses read In queue, In production, On the water and so on. Place-by dates, overdue milestones and items the team owes (credit, the preliminary notice) never show. Lead times can still be hidden per customer.
- **No chat bubble.** It was folded into the request box so customers have one way to write from the page, and nothing the team says internally can surface there.

### Dashboard

The dashboard is split by job instead of one long page:

- **Overview** is the glance: summary cards, what needs attention in production, the to-do mix, and a performance table (lifetime, yearly, quarterly, monthly, and weekly columns). "A purchase order came in. Now what?" follows one email (four TCC purchase orders sent to Marlene) through every screen it touches, so a demo never has to hunt for an example.
- **To do** is the work queue, most urgent first, typed (Decisions, Place orders, Paperwork, Replies, Exceptions) and owned.
- **Feed** is everything that happened, newest first, filtered by source (system, customers, vendors, milestones, team).

The prototype opens as customer service. Jewel owns ILG, Marlene owns TCC and the general business, and Taylor follows deliveries on every account; threads, reminders and information requests go to the account's owner, and schedule decisions go to purchasing. Initials on the sample team are placeholders.

A single feed was considered and rejected. A time-ordered list buries urgent approvals under newer events, so actions, status, and history each get their own view.

## Interface conventions

- **Layout** follows the GoBoldlyForward admin templates: a fixed dark sidebar, a breadcrumb top bar, a page header, and a data table.
- **Sidebar groups** open and close by clicking the row. The section icon becomes a down chevron while open, and the sub-item rail lines up under it. Opening a group also loads its first sub-item, unless you're already on a page inside that group. Sub-items match the page's tabs.
- **Customer service sees a shorter sidebar.** Dashboard, Chats, Orders, Change requests and Customers come first under "Every day"; Vendors and Contacts sit under "More". Other roles keep the full list.
- **Sidebar counts appear only when something needs action.** Red means it blocks production. Yellow means work in progress. Neutral totals are not shown.
- **Index pages:**
  - The header stays the same across tabs, with a one-sentence subtitle.
  - Tabs sit on the left, and search, group by, filter, and sort sit on the right, in one row. More than four tabs roll into a More dropdown.
  - The note under the tabs is one line with an ellipsis and expands on click.
  - Group by, Filter, and Sort are icon buttons that open a menu with a header. A label appears next to the icon only when a non-default option is chosen.
  - Tables fill the viewport so pagination sits near the bottom.
- **Record pages** (order, customer, vendor, contact) share one layout. The header has a back link and actions. A status banner says what matters right now. A tab row has the content tabs on the left and that tab's tools on the right. The active tab fills the main column, and reference details stay in a persistent side column. The first tab lives at the bare record link, and each other tab gets its own link.

  | Record | Tabs | Side column |
  | --- | --- | --- |
  | Order | Shipments, Change requests, Chats, Activity | Checklist, items, source, acknowledgement, attachments |
  | Customer | Orders, Contacts, Change requests, Chats, Activity | Account, notes |
  | Vendor | Shipments, Forecast (factories), Contacts, Change requests, Chats, Activity | Details, notes |
  | Contact | Orders (customer contacts), Change requests, Chats, Activity | Details, others at the company |

  Activity on customer, vendor and contact pages is the Feed filtered to that record, so history reads the same everywhere. Shipments on an order collapse and have their own edit page.
- **Theme** has a top-bar toggle for Auto, Light, and Dark.

## Waiting on

- Two settings on the Wanke side, the only IT involvement the standalone setup needs: whether `orders@surface-edge.com` may forward automatically to an outside address, and whether the team's version of Outlook supports an auto-CC rule on sent mail or needs it set on the mail server.
- The final name, and buying `surface-edge-hub.com` (plus `surfaceedgehub.com` to redirect).
- The session with Ryan on the order page. It was left as it is, apart from a check at iPad width.
- Confirmed lead times from purchasing. Two things are still unknown: whether the order matrix's production date means finished or scheduled, and how much of the gap before sailing is waiting for a booking.
- Sample PO emails (good, bad, typical, and non-PDF) and a customer list export.
- The production deadline purchasing uses ahead of the ship-by (departure) date.
- Who owns the delivery appointment, the carrier or Surface Edge, and how long a no-answer waits before it escalates.
- The ERP replacing the current system in February 2027. Until then the bridge is a CSV export, not an integration.
