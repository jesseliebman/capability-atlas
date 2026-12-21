import type { AtlasState, AuditEvent, Capability, Entry } from "../core/types";

/**
 * Synthetic seed for Tidewater Co-op, an invented regional grocery delivery co-op.
 * Every team, person, number and rule below is made up for this demo.
 */

const day = (iso: string, plus: number) => new Date(Date.parse(`${iso}T09:00:00Z`) + plus * 86_400_000).toISOString().replace(".000Z", "Z");

function publishedHistory(author: string, createdOn: string, extra: AuditEvent[] = []): AuditEvent[] {
  return [
    { at: day(createdOn, 0), who: author, role: "author", action: "created", comment: "Started from the template." },
    { at: day(createdOn, 1), who: author, role: "author", action: "submitted", comment: "Submitted for review." },
    { at: day(createdOn, 2), who: "Riley Reviewer", role: "reviewer", action: "approved", comment: "Approved." },
    { at: day(createdOn, 3), who: "Morgan Admin", role: "admin", action: "published", comment: "Published." },
    ...extra,
  ];
}

const pub = (cap: Capability, author: string, createdOn: string, extra?: AuditEvent[]): Entry => ({ cap, status: "published", author, history: publishedHistory(author, createdOn, extra) });

const CAPS: Entry[] = [
  pub(
    {
      id: "delivery-slot-estimator", name: "Delivery slot estimator", aliases: ["delivery date", "ETA calculator"], domain: "Delivery", maturity: "stable",
      summary: "Tells you which day an order will arrive, based on the delivery zone and the time it was placed.",
      whatItDoes: "Takes a delivery zone, an order day and an order hour. Returns the delivery day and any expedited fee. It applies the same rules the checkout uses, so support and stores can quote the same answer.",
      audience: ["Customer care", "Store operations"], notFor: ["Promising a time window within the day", "Estimating deliveries for bulk or catering orders"],
      howToEngage: ["Read the rules on this page and try the sample below.", "Ask in #delivery-help for access to the estimator service.", "Add the estimator to your tool with the help of the delivery team."],
      serviceLevel: "Answers within 200 milliseconds; the team replies to questions in one working day.", limits: "Covers Metro, Suburban and Rural zones. No deliveries on Sundays.",
      owner: "Delivery Platform team", contact: "#delivery-help", lastReviewed: "2026-10-12", widget: "delivery-estimate",
    }, "Jordan Pike", "2026-04-06",
  ),
  pub(
    {
      id: "route-batching", name: "Route batching", aliases: ["driver routes"], domain: "Delivery", maturity: "beta",
      summary: "Groups nearby orders into efficient driver routes each morning. Still being tuned with two pilot stores.",
      whatItDoes: "Each morning it takes the day's confirmed orders and groups them into routes that respect van size and delivery windows. Dispatchers can review and change the routes before drivers leave.",
      audience: ["Store operations"], notFor: ["Live re-routing during the day", "Stores that are not in the pilot"],
      howToEngage: ["Ask the delivery team in #delivery-help whether your store can join the pilot.", "Attend a 30 minute walk-through with the dispatcher lead."],
      serviceLevel: "Best effort during the pilot; questions are answered within two working days.", limits: "Two pilot stores only. Routes are created once a day, before 6 am.",
      owner: "Delivery Platform team", contact: "delivery-platform@tidewater.example", lastReviewed: "2026-11-03",
    }, "Sam Ortega", "2026-08-17",
  ),
  pub(
    {
      id: "order-notifications", name: "Order notifications", aliases: ["customer messages", "order updates"], domain: "Ordering", maturity: "stable",
      summary: "Sends customers a message when their order is confirmed, packed, out for delivery or delayed.",
      whatItDoes: "Watches order status changes and sends the matching message by email or text. Teams can change the wording of each message through a review process, without changing code.",
      audience: ["Customer care", "Store operations"], notFor: ["Marketing or promotional messages", "Messages that need a reply from the customer"],
      howToEngage: ["Check the current message wording in the message catalogue.", "Submit a wording change in #ordering-help with the reason for it.", "A reviewer from Customer care approves the change before it goes live."],
      serviceLevel: "Messages are sent within two minutes of a status change, every day from 6 am to 10 pm.", limits: "One message per status change. Messages go out in English and Spanish.",
      owner: "Ordering Platform team", contact: "#ordering-help", lastReviewed: "2026-09-22",
    }, "Kit Maren", "2026-03-02",
  ),
  pub(
    {
      id: "order-intake-api", name: "Order intake API", aliases: ["place an order", "order submission"], domain: "Ordering", maturity: "stable",
      summary: "The one supported way for tools and partner sites to place an order for a customer.",
      whatItDoes: "Accepts an order with items, a delivery address and a payment reference. It checks stock and delivery zone, then returns an order number or a clear reason it was refused.",
      audience: ["Engineering"], notFor: ["Changing an order after it is packed", "Storing payment card details"],
      howToEngage: ["Request a test key in #ordering-help.", "Place a sample order in the test environment using the guide.", "Ask for a production key once your tests pass."],
      serviceLevel: "Available 99.5 percent of the time each month; help requests are answered in one working day.", limits: "Up to 600 requests per minute. Orders can contain at most 80 items.",
      owner: "Ordering Platform team", contact: "ordering-platform@tidewater.example", lastReviewed: "2026-10-28",
    }, "Kit Maren", "2026-02-10",
  ),
  pub(
    {
      id: "substitution-rules", name: "Substitution rules", aliases: ["out of stock swaps"], domain: "Ordering", maturity: "beta",
      summary: "Decides which similar product to offer when an item is out of stock at packing time.",
      whatItDoes: "Applies a ranked list of rules, such as same brand, then same size, then lower price, to pick a substitute. The packer sees the choice and can override it.",
      audience: ["Store operations", "Merchandising"], notFor: ["Allergy-related substitutions, which always need customer approval"],
      howToEngage: ["Share the products you want covered with the ordering team.", "Review the proposed rules with a store lead before they are switched on."],
      serviceLevel: "Rule changes are reviewed weekly, on Tuesdays.", limits: "Covers dry goods and household items. Fresh produce is not covered yet.",
      owner: "Ordering Platform team", contact: "#ordering-help", lastReviewed: "2026-10-05",
    }, "Sam Ortega", "2026-07-20",
  ),
  pub(
    {
      id: "price-rules-engine", name: "Price rules engine", aliases: ["pricing", "discount rules"], domain: "Pricing", maturity: "stable",
      summary: "The single place where prices, discounts and member offers are calculated for every order.",
      whatItDoes: "Takes a basket and a customer and returns the final price for each line, with the reason for every discount. Merchandising edits rules; the engine applies them in a fixed order.",
      audience: ["Merchandising", "Engineering"], notFor: ["Setting wholesale cost", "One-off manual price overrides at the till"],
      howToEngage: ["Describe the price rule you need in #pricing-help.", "A pricing analyst writes and tests the rule with you.", "The rule goes live after the weekly review."],
      serviceLevel: "Rule requests are answered within two working days; changes go live every Thursday.", limits: "Up to 40 active rules at once. Rules run in a fixed order and cannot call each other.",
      owner: "Pricing team", contact: "pricing@tidewater.example", lastReviewed: "2026-03-10",
    }, "Jordan Pike", "2025-11-18",
  ),
  pub(
    {
      id: "promo-calendar", name: "Promo calendar", aliases: ["promotions calendar"], domain: "Pricing", maturity: "deprecated", replacedBy: "price-rules-engine",
      summary: "The old spreadsheet-based calendar of promotions. Replaced by the price rules engine.",
      whatItDoes: "Listed promotion dates that were copied by hand into the checkout. It is kept for reference only, and no new promotions should be added to it.",
      audience: ["Merchandising"], notFor: ["Anything new. Use the price rules engine instead."],
      howToEngage: ["Do not start new work here.", "Move any promotion still listed to the price rules engine."],
      serviceLevel: "No service. Read-only until the end of the year.", limits: "Read-only. Will be removed on 31 December 2026.",
      owner: "Pricing team", contact: "pricing@tidewater.example", lastReviewed: "2026-08-30",
    }, "Jordan Pike", "2025-02-03",
    [{ at: day("2026-08-30", 0), who: "Morgan Admin", role: "admin", action: "deprecated", comment: "Replaced by Price rules engine." }],
  ),
  pub(
    {
      id: "member-segments", name: "Member segments", aliases: ["customer groups", "audiences"], domain: "Customer", maturity: "beta",
      summary: "Ready-made groups of members, such as new members or lapsed shoppers, for offers and analysis.",
      whatItDoes: "Keeps a small set of agreed member groups up to date every night. Teams use the groups instead of building their own lists, so everyone counts the same people.",
      audience: ["Merchandising", "Analytics"], notFor: ["Groups that need individual names or contact details"],
      howToEngage: ["Pick a group from the catalogue on this page's owner channel.", "Ask for a new group by describing who should be in it and why."],
      serviceLevel: "Groups refresh every night by 5 am; new group requests are answered within a week.", limits: "Eight agreed groups. A group needs at least 500 members to protect privacy.",
      owner: "Customer Insights team", contact: "#customer-insights", lastReviewed: "2026-11-09",
    }, "Sam Ortega", "2026-09-01",
  ),
  pub(
    {
      id: "returns-authorization", name: "Returns authorization", aliases: ["refund approval"], domain: "Customer", maturity: "stable",
      summary: "Checks whether a return qualifies and gives the agent a clear yes, no or ask-a-supervisor.",
      whatItDoes: "Takes an order line and the reason for return. Applies the co-op's return policy and returns a decision with the reason, so agents give the same answer every time.",
      audience: ["Customer care"], notFor: ["Issuing the refund itself", "Changing the return policy"],
      howToEngage: ["Use the returns screen in the care tool; no setup is needed.", "Report a surprising decision in #care-tools with the order number."],
      serviceLevel: "Decisions appear within one second. Reported problems are answered in one working day.", limits: "Orders from the last 60 days. Alcohol and prepared meals are not returnable.",
      owner: "Customer Care Tools team", contact: "#care-tools", lastReviewed: "2026-10-19",
    }, "Kit Maren", "2026-05-11",
  ),
  pub(
    {
      id: "demand-forecast-feed", name: "Demand forecast feed", aliases: ["forecasts"], domain: "Data", maturity: "experimental",
      summary: "A daily table of expected demand by store and product group. Experimental; accuracy is still being measured.",
      whatItDoes: "Publishes a forecast for the next 14 days for each store and product group. The forecast is rated by MAPE, and the latest score is published next to the numbers.",
      audience: ["Analytics", "Store operations"], notFor: ["Ordering stock without a person checking it", "Forecasts for single products"],
      howToEngage: ["Open the shared table and read the notes on accuracy first.", "Tell the data team in #data-help how you plan to use it."],
      serviceLevel: "Refreshed by 7 am daily. No commitment during the experiment.", limits: "14 days ahead only. Not available for new stores in their first 8 weeks.",
      owner: "Data Products team", contact: "#data-help", lastReviewed: "2026-11-14",
    }, "Sam Ortega", "2026-10-05",
  ),
  pub(
    {
      id: "data-export-requests", name: "Data export requests", aliases: ["extracts", "data pulls"], domain: "Data", maturity: "beta",
      summary: "A request form and review step for getting a CSV extract of company data.",
      whatItDoes: "Takes a request for an extract, checks that the data owner and privacy reviewer agree, then delivers a file to a secure folder. Every request and approval is recorded.",
      audience: ["Analytics", "Merchandising"], notFor: ["Live feeds or dashboards", "Data that includes customer names or contact details"],
      howToEngage: ["Fill in the request form with what you need and why.", "Wait for the data owner and privacy reviewer to approve.", "Collect the file from the secure folder within seven days."],
      serviceLevel: "Most requests are answered in three working days.", limits: "Files up to 1 million rows. Files are deleted after seven days.",
      owner: "Data Products team", contact: "data-products@tidewater.example", lastReviewed: "2026-02-02",
    }, "Jordan Pike", "2025-12-08",
  ),
  pub(
    {
      id: "rate-limiting", name: "Rate limiting", aliases: ["throttling", "request limits"], domain: "Platform", maturity: "stable",
      summary: "Sets how many requests each tool may send to shared services, so no one tool slows down the rest.",
      whatItDoes: "Gives each tool a tier that sets how many requests it can send each minute, plus a small allowance for bursts. Requests over the limit wait briefly instead of failing.",
      audience: ["Engineering"], notFor: ["Blocking abuse or attacks, which is handled by Security", "Limits per customer"],
      howToEngage: ["Estimate your busiest minute and try the planner below.", "Ask for your tier in #platform-help.", "Check the dashboard after a week and ask to move up if you are near the limit."],
      serviceLevel: "Tier requests are answered within one working day.", limits: "Starter, Standard and Scale tiers. Above 6000 requests per minute needs a conversation.",
      owner: "Platform team", contact: "#platform-help", lastReviewed: "2026-11-20", widget: "rate-limit",
    }, "Kit Maren", "2026-06-15",
  ),
  pub(
    {
      id: "feature-rollouts", name: "Feature rollouts", aliases: ["feature flags", "gradual release"], domain: "Platform", maturity: "stable",
      summary: "Turns a new feature on for a percentage of users at a time, and back off at once if something goes wrong.",
      whatItDoes: "Lets a team release a change to 5 percent, then 25 percent, then everyone. The same user always gets the same answer, so nobody sees a feature appear and disappear.",
      audience: ["Engineering", "Store operations"], notFor: ["Permanent settings that never change", "Choosing which users get a feature by name"],
      howToEngage: ["Ask for a new switch in #platform-help.", "Wire the switch into your feature using the short guide.", "Raise the percentage in steps and watch your own measures."],
      serviceLevel: "New switches are created within one working day. Changes take effect within a minute.", limits: "Up to 200 active switches per team. Percentages are whole numbers from 0 to 100.",
      owner: "Platform team", contact: "#platform-help", lastReviewed: "2026-11-24", widget: "rollout",
    }, "Kit Maren", "2026-04-20",
  ),
];

const IN_REVIEW: Entry = {
  cap: {
    id: "inventory-lookup", name: "Store inventory lookup", aliases: ["stock check"], domain: "Ordering", maturity: "beta",
    summary: "Shows how many of a product a store has on the shelf right now, to the nearest few units.",
    whatItDoes: "Takes a store and a product and returns an approximate on-hand count that is refreshed every 15 minutes. It also shows when the count was last updated.",
    audience: ["Store operations", "Customer care"], notFor: ["Exact counts for audits", "Stock held in other stores"],
    howToEngage: ["Open the lookup tool and choose your store.", "Report a wrong count in #ordering-help with the product and store."],
    serviceLevel: "Counts refresh every 15 minutes; questions are answered in one working day.", limits: "Rounded to the nearest 5 units. Fresh produce is not included.",
    owner: "Ordering Platform team", contact: "#ordering-help", lastReviewed: "2026-11-26",
  },
  status: "in_review",
  author: "Alex Author",
  history: [
    { at: "2026-11-27T09:00:00Z", who: "Alex Author", role: "author", action: "created", comment: "Started from the template." },
    { at: "2026-11-28T09:00:00Z", who: "Alex Author", role: "author", action: "submitted", comment: "Submitted for review." },
  ],
};

const DRAFT: Entry = {
  cap: {
    id: "draft-1", name: "Store hours feed", aliases: [], domain: "Data", maturity: "experimental",
    summary: "Opening hours.", whatItDoes: "TODO describe", audience: [], notFor: [], howToEngage: [], serviceLevel: "", limits: "",
    owner: "Data Products team", contact: "", lastReviewed: "2026-11-30",
  },
  status: "draft",
  author: "Riley Reviewer",
  history: [{ at: "2026-11-30T09:00:00Z", who: "Riley Reviewer", role: "reviewer", action: "created", comment: "Started from the template." }],
};

export function initialAtlas(): AtlasState {
  return { now: "2026-12-01T09:00:00Z", entries: [...CAPS, IN_REVIEW, DRAFT].map((e) => structuredClone(e)) };
}
