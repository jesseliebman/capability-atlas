/**
 * What each fact is an answer to, in the words people use.
 *
 * Sharing a word with a question isn't enough to answer it, so nothing here is scored. A question is turned into a set of ideas.
 * A fact answers it only when the question has every idea the fact needs, and nothing the fact doesn't cover. Anything left over means no answer.
 */

/** Words that don't change what is being asked. */
export const FILLER = new Set("a an the is are am be been being do does can could should shall may might must have i me my we us our you your they them their it its to of in on at for with from by as about and or than then so just please hi hey hello there here one ones two both between each every all any some this that these those what really actually ok okay too also now fair".split(" "));

/** One idea per line, and every word that means it. A word that isn't here or in FILLER is one the notes can't account for. */
const IDEAS: Record<string, string> = {
  PAST: "did was were has had", WILL: "will", WOULD: "would", WHY: "why", WHO: "who whose whom someone somebody anyone anybody", WHERE: "where", WHEN: "when", HOW: "how", WHICH: "which", IF: "if whether", NOT: "not never no without",
  BEFORE: "before", AFTER: "after once", DURING: "during while mid", HAPPEN: "happen happens happened", STILL: "still inside within", NEXT: "next first",
  TELL: "tell tells show shows say says", FIND: "find learn know check see", NEED: "need needs needed require requires required", TAKE: "take takes took taking", RUN: "run runs running ran", GO: "go goes going",
  NEW: "new redesign redesigned", OLD: "old older previous original", PAGE: "page pages version versions", CHART: "chart charts comparison", TEST: "test tests tested testing experiment experiments",
  WORK: "work works working win succeed succeeded better effect perform performed", HELP: "help helps helped beat", WELL: "well", MAKE: "make makes made", GAP: "gap difference result results", LUCK: "luck lucky chance", CAUSE: "cause caused causes because",
  READER: "reader readers visitor visitors visits traffic", PEOPLE: "people person customer customers buyer buyers", CLICK: "click clicks", STORE: "store stores shop shops", SEND: "send sends sent", MORE: "more extra",
  MIN: "minimum least fewest smallest lowest", SMALL: "small few little", ENOUGH: "enough sufficient", COIN: "coin coins flip flipping flipped", SPLIT: "split divide divided assign assigned", STOP: "stop stops stopping stopped end ending", EARLY: "early",
  LAUNCH: "launch launches launched live", REPORT: "report reporting", CALL: "call calling contact", EDIT: "edit edits edited editing tweak modify", CHANGE: "change changes changed changing", SPOIL: "spoil spoils spoiled ruin ruins ruined", LIMIT: "limits limitations caveats", PROVE: "prove proves proof",
  GET: "get gets got getting", KEEP: "keep keeps kept keeping", RETURN: "return returns returned returning refund refunds refunded", MATTRESS: "mattress mattresses", SALE: "sale sales sold", BUY: "buy buys bought", RATE: "rate share percent percentage", WINDOW: "window windows", POLICY: "policy", RANGE: "range",
  FIX: "fix fixing rebuild rebuilding", WORST: "worst", PICK: "pick picking choose choosing use using", EARN: "earn earns earned earning", PAY: "pay pays paid payout payouts", MOST: "most highest biggest bigger higher", BEST: "best", STALL: "stall stalls stalled", REQUEST: "request requests",
  NUMBER: "number numbers figure figures", REVENUE: "revenue money", RIGHT: "right correct wrong", DIFFER: "differ differs different disagree disagrees conflict", DASHBOARD: "dashboard partnerships", GUIDE: "guide pillow", BOSS: "boss", COUNT: "count counts counted counting",
  DEFINE: "mean means meaning define defined definition definitions", CALC: "calculate calculated measure measured", REVIEW: "review reviewed", OWN: "own owns owner owners", DECIDE: "decide decides settle settles", TIE: "tie ties", COST: "cost costs price budget",
};
export const IDEA_OF = new Map(Object.entries(IDEAS).flatMap(([idea, words]) => words.split(" ").map((w) => [w, idea] as const)));

/** Groups of words that mean one thing together. Read in this order, before single words. */
export const PHRASES: [RegExp, string][] = [
  [/\bpillow fort\b/g, " "],
  [/\bstore visits?\b|\bvisits? to (?:an? |the )?stores?\b/g, " STOREVISIT "],
  [/\b(a\/b|ab|page) test(s|ing)?\b/g, " TEST "],
  [/\bkept[- ]sales? reads?\b/g, " KEPTREAD "], [/\bfix[- ]next (reads?|requests?)\b/g, " FIXREAD "], [/\bnumber checks?\b/g, " NUMBERCHECK "],
  [/\bwhat (?:is|are) (?:an? )?(?=(?:revenue per visitor|kept sale|extra readers?)\b)/g, " DEFINE "],
  [/\bwhat is the right number\b(?! of)/g, " WHICH NUMBER RIGHT "],
  [/\b(revenue|money|earnings) per visitor\b/g, " PERVISITOR "],
  [/\bhow long\b|\bhow many (days|weeks|months)\b|\bhow (fast|quick|quickly|soon)\b/g, " HOWLONG "], [/\bhow often\b/g, " HOWOFTEN "], [/\bhow much\b/g, " HOWMUCH "], [/\bhow many\b|\bnumber of\b/g, " HOWMANY "],
  [/\bhow (do|does|to|should|can)\b/g, " how HOWDO "], [/\bwhen (should|can|do)\b/g, " when WHENTO "], [/\bwhat (do|does|should|must)\b/g, " WHATDO "], [/\bwhat (?=(page|number|figure)\b)/g, " which "],
  [/\b(?:send|sends|sent|sending|come|comes|came) ((?:\w+ ){0,3})back\b/g, " RETURN $1 "],
  [/\bwhose (?=stores?\b)/g, " "], [/\bin the middle of\b/g, " DURING "], [/\btoo (small|few|little)\b/g, " SMALL TOOSMALL "], [/\blooks? (good|great)\b/g, " LOOKSGOOD "], [/\blooks? best\b/g, " LOOKSBEST "],
  [/\bon (its|their) own\b|\balone\b/g, " ALONE "], [/\bset(ting)? up\b/g, " SETUP "], [/\bfind out\b/g, " FIND "], [/\b(work|works|worked|figure) out\b/g, " CALC "], [/\bfinal say\b/g, " DECIDE "],
  // Where the order of the words changes what is being asked.
  [/\b(after|once) (?:(?:it|the page|the new page|we|you) )?(?:is |goes |has )?(launch|launches|launched|live)\b|\balready (launched|live)\b/g, " AFTERLAUNCH "], [/\bbefore (?:the |it |we |you )?(launch|launches)\b/g, " BEFORELAUNCH "],
  [/\bneeds? (?:an? |the |to be )?(test|tested|testing|TEST)\b/g, " NEEDSATEST "], [/\bto (?:an? |the |any )?(stores?|shops?)\b/g, " TOSTORE "],
  [/\bkeeps? (\w+ing|count|track)\b/g, " CARRYON "], [/\bwork(ed|ing)? on\b/g, " WORKON "], [/\bhelp(ed|ing)? with\b/g, " HELPWITH "],
  [/\b(worked|won)\b/g, " WORK PAST "], [/\bwent\b/g, " GO PAST "],
];

/** Ideas that only say "I'm asking". A fact can need one, but having one never rules a fact out. */
export const POLITE = ["TELL", "HOWDO", "WHATDO", "WHENTO"];

/**
 * [the line that answers, what the question must have, what else it may have]. "A|B" is either one.
 * If a question has an idea that is in neither list, that line is not its answer.
 */
export const ANSWERED_BY: [id: string, needs: string, allows?: string][] = [
  ["A1", "NEW PAGE WORK", "PAST OLD CHART TEST"], ["A1", "NEW PAGE HELP PAST", "OLD CHART TEST"], ["A1", "NEW PAGE MAKE GAP", "PAST"], ["A1", "HOW NEW PAGE PAST", "WORK WELL OLD CHART"], ["A1", "WHICH PAGE WORK PAST", "NEW OLD TEST"], ["A1", "CHART WORK|HELP PAST|NEW", "PAGE OLD"], ["A1", "TEST WORK PAST", "PAGE"], ["A1", "HOW TEST PAST GO", "PAGE"],
  ["A1", "NEW PAGE CAUSE", "PAST GAP"], ["A1", "LUCK GAP", "PAST NEW PAGE MORE"], ["A1", "NEW PAGE SEND TOSTORE", "HOWMANY READER PEOPLE MORE PAST OLD"], ["A1", "HOWMANY READER|PEOPLE TOSTORE SEND|GO PAST", "PAGE NEW OLD MORE"], ["A1", "PROVE NEW PAGE PAST", "TEST WORK CAUSE"],
  ["A1", "HOWMANY STOREVISIT PAGE", "NEW OLD GET PAST MORE SEND CAUSE HAPPEN"], ["A1", "WHICH PAGE GET STOREVISIT", "MORE MOST PAST"],
  ["C01", "TEST TELL|CALC", "PAGE"],
  ["C02", "HOWLONG TEST", "TAKE RUN PAST PAGE NEW NEED SETUP"],
  ["C03", "WHATDO NEED TEST", "PAGE"], ["C03", "AFTERLAUNCH TEST", "PAGE NEW"], ["C03", "WHEN CALL TEST", "PAGE NEED BEFORELAUNCH"], ["C03", "CALL BEFORELAUNCH|AFTERLAUNCH", "WHEN NEED PAGE"],
  ["C04", "CLICK NEED HOWMANY|NUMERAL", "NUMERALS TEST PAGE RUN"], ["C04", "CLICK ENOUGH|MIN|TOOSMALL", "SMALL NEED HOWMANY NUMERAL NUMERALS NUMBER TEST PAGE RUN"], ["C04", "CLICK NUMERAL TEST", "RUN PAGE"], ["C04", "CLICK NUMERALS", "NUMERAL RIGHT WHICH TEST PAGE NUMBER"], ["C04", "CLICK HOWMANY RIGHT", "TEST PAGE"],
  ["C04", "TOOSMALL TEST", "SMALL PAGE HOW READER"], ["C04", "HOWMANY READER TEST NEED", "PAGE RUN"], ["C04", "READER TEST ENOUGH|MIN", "HOWMANY NUMERAL PAGE RUN"], ["C04", "WHEN NOT TEST", "RUN PAGE"],
  ["C05", "COIN", "TEST READER PAGE HOW WHICH SPLIT NEED"], ["C05", "STOP EARLY", "TEST PAGE IF LOOKSGOOD"], ["C05", "WHENTO STOP TEST", "WHEN PAGE RUN"], ["C05", "HOWDO TEST", "HOW WORK RUN PAGE"], ["C05", "HOW SPLIT READER|PAGE", "TEST"],
  ["C06", "EDIT|CHANGE TEST DURING", "PAGE RUN IF HAPPEN NEW"], ["C06", "SPOIL TEST"], ["C06", "LIMIT TEST", "PAGE"],

  ["A2", "KEEP PEOPLE|HOWMANY|RATE MATTRESS|SALE|BUY", "PAST"], ["A2", "RETURN MATTRESS HOWMANY|RATE", "PEOPLE PAST"], ["A2", "RETURN RATE"], ["A2", "RETURN PEOPLE PAST MATTRESS"],
  ["C07", "KEPTREAD TELL"], ["C08", "HOWLONG KEPTREAD", "TAKE"], ["C08", "HOWLONG TAKE FIND KEEP", "PEOPLE MATTRESS IF"], ["C09", "WHATDO NEED KEPTREAD"], ["C10", "WHEN NOT KEPTREAD", "RUN"], ["C11", "HOWDO KEPTREAD", "HOW WORK RUN"],
  ["C12", "LIMIT|TOOSMALL KEPTREAD", "SMALL HOW PEOPLE"], ["C12", "NUMERAL PEOPLE ENOUGH"],
  ["M2", "KEEP SALE DEFINE|COUNT", "HOW STILL RETURN WINDOW"], ["M2", "SALE STILL WINDOW", "RETURN HAPPEN COUNT KEEP"],

  ["A3", "WHICH PAGE FIX", "NEXT NEED"], ["A3", "WHATDO FIX NEXT", "PAGE"], ["A3", "WHICH PAGE WORST"], ["A3", "WHICH PAGE EARN|MAKE MOST", "REVENUE"], ["A5", "HOWDO PICK PAGE FIX", "HOW WHICH NEXT"],
  ["C13", "FIXREAD TELL"], ["C14", "HOWLONG FIXREAD", "TAKE"], ["C14", "HOWLONG TAKE FIND|PICK PAGE FIX", "WHICH NEXT"], ["C15", "WHATDO NEED PICK FIX", "PAGE WHICH NEXT"], ["C15", "WHATDO NEED FIXREAD"], ["C15", "WHY STALL REQUEST|FIXREAD"],
  ["C16", "PICK|FIX PAGE PAY MOST", "STORE"], ["C17", "PERVISITOR ALONE", "REPORT"], ["C18", "LIMIT FIXREAD"], ["C18", "PROVE NEW PAGE WOULD", "WORK"],

  ["A4", "WHICH NUMBER RIGHT", "REVENUE GUIDE DASHBOARD"], ["A4", "WHICH NUMBER BOSS|PICK", "RIGHT REVENUE GUIDE"], ["A4", "DASHBOARD DIFFER|RIGHT", "WHY NUMBER REVENUE GUIDE"], ["A4", "DASHBOARD COUNT", "SALE KEEP"], ["A4", "WHY NUMBER DIFFER", "REVENUE GUIDE DASHBOARD"],
  ["A4", "HOWMUCH GUIDE MAKE|EARN|REVENUE", "PAST"], ["A4", "FIGURE", "NUMBER RIGHT WHICH REVENUE GUIDE DASHBOARD DIFFER WHY PAST MAKE"],
  ["C19", "NUMBERCHECK TELL"], ["C20", "HOWLONG NUMBERCHECK", "TAKE"], ["C20", "HOWLONG FIND NUMBER RIGHT", "TAKE WHICH"], ["C21", "WHATDO NEED NUMBERCHECK"], ["C22", "PICK NUMBER LOOKSBEST|MOST|BEST", "REVENUE"],
  ["C23", "PERVISITOR DEFINE", "HOW"], ["C23", "PERVISITOR HOW CALC"], ["C24", "WHEN|HOWOFTEN CHANGE|REVIEW DEFINE|NUMBER"],
  ["M1", "MORE READER DEFINE"], ["M3", "RANGE DEFINE"],
];

/** Questions that land on something the notes are known to lack. These only choose which gap to name, so extra words don't matter,
 * except the ones in `unless`: with one of those, the question is about something else, and nobody checked whether that is on file. */
export const MISSING_FOR: [cap: string, needs: string, unless?: string][] = [
  ["test", "PAY CHANGE", "PAGE MOST PAST HOWOFTEN"], ["kept", "WINDOW", "SALE STILL WHY"], ["kept", "RETURN HOWLONG|WHEN|POLICY", "COUNT PAGE PAST"], ["next", "COST FIX|PAGE", "SALE CLICK READER"], ["number", "OWN DIFFER", "WHY"], ["number", "WHO DECIDE OWN|NUMBER|DIFFER|TIE", "CHANGE"],
];
