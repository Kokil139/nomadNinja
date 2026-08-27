/**
 * Every word and photograph reference on the page, in one place.
 *
 * Sections import from here rather than hardcoding copy, so the site can be
 * re-pointed at real departures without touching a component.
 *
 * ## Voice
 *
 * NomadNinja runs small expeditions in Japan, and it is a travel culture
 * brand rather than a booking company. The register is curious, specific and
 * a little mischievous: concrete nouns, real times of day, and the quiet joke
 * left for the reader to find. Two words are deliberately rationed —
 * "journey" (a route is a route) and "adventure" (show it, do not claim it).
 * Nothing here should be sayable by a tour operator's brochure.
 *
 * ## Japanese
 *
 * Every kanji in this file is set *beside* its English, never instead of it:
 * a place has a name and a spelling, a section has a number and a numeral.
 * That is a hard rule, and it is what makes it safe to render these glyphs in
 * the reader's own system font rather than shipping a CJK webfont — see
 * `--font-jp` in src/index.css. Romanisation uses macrons (Kumano Kodō,
 * Shirakawa-gō) because dropping them changes the word.
 *
 * PLACEHOLDER: the figures in `STATS`, the names in `VOICES` and the trip
 * durations in `ROUTES` are invented. They are the kind of claim a reader
 * acts on, and they are quoted to search engines through the structured data
 * in index.html. Replace them, or remove them.
 *
 * PLACEHOLDER: the artwork is a stock illustration library, assigned to the
 * place each frame most nearly resembles rather than drawn for these routes.
 * Two of them are visibly not Japan. Replace them before launch — a Cycladic
 * alley captioned "Kanazawa" is a lie the reader will catch.
 *
 * The library also runs well past what the page places: it is mostly food, and
 * only four of those frames are used (the manifesto's three plates and the
 * contact panel). Every source in `assets-source/images` is encoded and
 * shipped, so either place the rest or move them out of that folder.
 */

export const BRAND = {
    name: 'NomadNinja',
    short: 'NomadNinja',
    /** Katakana, for the places the name is set as a mark rather than read. */
    nameJp: 'ノマドニンジャ',
    tagline: 'Move quietly. Arrive early. Leave the country better than you found it.',
    /** The line the mark itself carries — read off the artwork, not chosen
        here. `index.html` quotes it as `slogan`, and the <Footer> watermark
        prints it. Change the logo and this changes with it. */
    promise: 'Travel. Explore. Conquer.',
    /** 忍 — nin: endurance as much as stealth. The glyph on the seal. */
    seal: '忍',
    email: 'hello@nomadninja.com',
    instagram: 'https://www.instagram.com/',
};

/**
 * The nav. `jp` is set under each label on desktop and beside it in the
 * drawer — decoration, and every item is readable with the kanji removed.
 */
export const NAV = [
    { label: 'The Days', jp: '日', href: '#journey' },
    { label: 'Places', jp: '地', href: '#places' },
    { label: 'Routes', jp: '道', href: '#routes' },
    { label: 'The Code', jp: '掟', href: '#code' },
    { label: 'Questions', jp: '問', href: '#questions' },
];

/** The primary call to action, in the header, the drawer and the footer. */
export const CTA = { label: 'Plot a route', jp: '文', href: '#contact' };

/**
 * Section numerals, shared so the eight bands of the page count in one
 * sequence rather than each inventing its own. Add one here before adding a
 * section, or the last band opens on `undefined`.
 */
export const NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八'];

/**
 * The eight cards in the destination grid.
 *
 * `span` drives the masonry: `tall` cards run two rows, so the grid breaks
 * its own rhythm rather than reading as a spreadsheet of photographs.
 */
export const DESTINATIONS = [
    {
        name: 'Kamikōchi',
        jp: '上高地',
        region: 'Northern Alps, Nagano',
        image: 'lake-island',
        note: 'Taishō Pond holds the reflection until about seven, when the first coach empties.',
        span: 'tall',
    },
    {
        name: 'Shirakawa-gō',
        jp: '白川郷',
        region: 'Shōkawa Valley, Gifu',
        image: 'stone-steps',
        note: 'Moss on every stone step, and a cat that has decided which of them are hers.',
    },
    {
        name: 'Yakushima',
        jp: '屋久島',
        region: 'Ōsumi Islands, Kagoshima',
        image: 'green-hill',
        note: 'It rains thirty-five days a month here, they say. Bring the jacket and stop checking.',
    },
    {
        name: 'Naoshima',
        jp: '直島',
        region: 'Seto Inland Sea, Kagawa',
        image: 'pine-beach',
        note: 'A pine, a beach and a museum cut into the hill behind them. Come on the first ferry.',
        span: 'tall',
    },
    {
        name: 'Kyoto',
        jp: '京都',
        region: 'Kansai',
        image: 'cloud-shop',
        note: 'Fifteen hundred temples, and the one worth your morning is the one nobody queues for.',
    },
    {
        name: 'Kanazawa',
        jp: '金沢',
        region: 'Ishikawa',
        image: 'harbour-houses',
        note: 'The teahouse district lights its lanterns at dusk and empties an hour later.',
    },
    {
        name: 'Hakone',
        jp: '箱根',
        region: 'Kanagawa',
        image: 'house-red-sun',
        note: 'Fuji shows itself about eighty days a year. We go in the months that are not summer.',
    },
    {
        name: 'Biei',
        jp: '美瑛',
        region: 'Kamikawa, Hokkaidō',
        image: 'rapeseed-road',
        note: 'Rolling fields in stripes, one tree per hill, and a road that keeps going.',
    },
];

/**
 * The journey, told in order.
 *
 * Eight chapters, one clip each, and the clips are the argument: this is what
 * a NomadNinja route actually consists of, minute by minute, and almost none
 * of it is the summit photograph. The order is the order it happens in — the
 * notebook, the bad bus, the coast line, the village, the crossing, the
 * detour, the last mile, and the thing you end up keeping.
 *
 * `clip` is a key in `src/lib/video-manifest.js` (generated). Each has a
 * matching poster, which is what a reader on reduced motion sees instead.
 */
export const JOURNEY = [
    {
        clip: 'coffee',
        jp: '序',
        title: 'Before',
        body: 'A wet Tuesday, a notebook, and a rough shape with no dates on it yet. This is the part nobody photographs.',
    },
    {
        clip: 'bus',
        jp: '発',
        title: 'The 05:40',
        body: 'The bus nobody enjoys, on a road nobody maintains. There is always somebody on the roof and it is never who you expect.',
    },
    {
        clip: 'train',
        jp: '海',
        title: 'The coast line',
        body: 'Out of the tunnel and the sea is simply there, on the left, for the next forty minutes. Nobody says anything.',
    },
    {
        clip: 'bus2',
        jp: '田',
        title: 'The village',
        body: 'Twelve of us and one street. The shopkeeper works out where everyone is from before anybody manages to say it.',
    },
    {
        clip: 'ship',
        jp: '渡',
        title: 'The crossing',
        body: 'Two hours of open deck and a following wind. The cat belongs to the ferry and to nobody on it.',
    },
    {
        clip: 'bus3',
        jp: '迴',
        title: 'The detour',
        body: 'There is the road on the map and there is the track the driver would rather take. We take the track.',
    },
    {
        clip: 'bicycle',
        jp: '路',
        title: 'The last mile',
        body: 'No engine for the final stretch. It is downhill the whole way, which the guide had been quietly saving.',
    },
    {
        clip: 'sunflower',
        jp: '返',
        title: 'What you keep',
        body: 'Not the summit. A flower somebody handed you at the edge of a field, and the long walk back to the road.',
    },
];

/** The numbered route list. `image` previews on hover. */
export const ROUTES = [
    {
        title: 'The Old Road',
        jp: '熊野古道',
        place: 'Wakayama',
        days: '8 days',
        months: 'Mar — May',
        image: 'field-road',
        summary:
            'The Nakahechi route of the Kumano Kodō, minshuku to minshuku, finishing at Nachi where the waterfall and the pagoda line up exactly the way every photograph of Japan promised they would.',
    },
    {
        title: 'The Spine',
        jp: '北アルプス',
        place: 'Nagano — Toyama',
        days: '10 days',
        months: 'Jul — Sep',
        image: 'misty-peak',
        summary:
            'A Northern Alps traverse on the hut system: three thousand metres, a futon and a hot meal every night, and one dawn above the cloud sea that reorganises your idea of the country.',
    },
    {
        title: 'Snow Country',
        jp: '雪国',
        place: 'Hokkaidō',
        days: '7 days',
        months: 'Jan — Feb',
        image: 'island-alley',
        summary:
            'Powder that falls dry, an onsen you sit in while it lands on your head, and the long slow train through Sorachi where the windows fog and nobody minds.',
    },
    {
        title: 'The Inland Sea',
        jp: '瀬戸内',
        place: 'Kagawa — Okayama',
        days: '6 days',
        months: 'Apr — Jun',
        image: 'sail-cove',
        summary:
            'Island-hopping the Setouchi by ferry and bicycle — Naoshima, Teshima, a udon shop that opens at six in the morning and closes when the dough runs out.',
    },
    {
        title: 'The Vine Bridges',
        jp: '祖谷',
        place: 'Tokushima',
        days: '6 days',
        months: 'Oct — Nov',
        image: 'coast-lookout',
        summary:
            'Deep into the Iya Valley, where defeated Heike samurai hid for eight hundred years and the bridges are still woven from live vine. The gorge turns in the second week of November.',
    },
    {
        title: 'The Cedar Island',
        jp: '屋久島',
        place: 'Kagoshima',
        days: '5 days',
        months: 'May — Jun',
        image: 'lotus-sky',
        summary:
            'Moss, granite and cedars older than most countries. One long day to Jōmon Sugi and three short ones spent finding out what rain does to a forest that expects it.',
    },
];

/** PLACEHOLDER figures — see the note at the top of this file. */
export const STATS = [
    { value: 24, suffix: '', label: 'Routes run' },
    { value: 31, suffix: '', label: 'Prefectures crossed' },
    { value: 900, suffix: '+', label: 'Travellers guided' },
    { value: 12, suffix: '', label: 'Per group, maximum' },
];

/**
 * PLACEHOLDER testimonials — real names, or none.
 *
 * No portraits. The artwork library has no people in it, and a landscape
 * cropped into a 56px circle beside somebody's name does not read as
 * attribution, it reads as a missing avatar. <Voices> sets these as pull
 * quotes with the attribution in type instead.
 */
export const VOICES = [
    {
        quote:
            'I had been to Tokyo twice and thought I had seen Japan. Six days on a stone path through Wakayama and I understood I had seen an airport and a hotel.',
        name: 'Sofia Marchetti',
        trip: 'The Old Road, 2025',
    },
    {
        quote:
            'The guide got us into a hut kitchen at four in the morning to watch the miso go on. Nothing in the itinerary said that. It is the only part I have told anyone about.',
        name: 'Daniel Okonkwo',
        trip: 'The Spine, 2025',
    },
];

export const FAQS = [
    {
        q: 'How big is a group?',
        a: 'Twelve at the absolute most, and usually nine. The number is not a marketing choice: it is the largest table a family-run minshuku will lay for one party, and the largest group a mountain hut will book together. Past twelve you stop eating in the same room, and a route through rural Japan quietly turns into a coach tour.',
    },
    {
        q: 'Do I need to speak Japanese?',
        a: 'No. Every route is led by a bilingual guide and a local specialist, and you will be fine with nothing but arigatō gozaimasu and a willingness to point. We do send a one-page sheet before you fly — the six phrases that actually change how a day goes, and the two gestures worth knowing.',
    },
    {
        q: 'Can I come on my own?',
        a: 'About half of every group does, which makes solo the norm rather than the brave exception. There is no single supplement on shared rooms. On the ryokan nights a private room is a straightforward add-on; on the mountain huts it does not exist, for anybody, and that includes us.',
    },
    {
        q: 'How fit do I need to be?',
        a: 'Every route publishes its daily distance and ascent, and we would rather talk you out of one than watch you dread day four. The Alps traverse is five to eight hours on foot with a thousand metres of climb; the Inland Sea rarely passes three, most of it flat and much of it on a bicycle.',
    },
    {
        q: 'What is actually included?',
        a: 'Beds, all ground transport inside Japan including the rail, your guide, permits and entry fees, and the meals listed on the route — which on the ryokan and hut nights means dinner and breakfast, because that is how those places work. International flights are not: you book those yourself and keep the airline, the routing and the miles.',
    },
    {
        q: 'What about tattoos and onsen?',
        a: 'Still a real constraint at some baths, and pretending otherwise ruins an evening. We book private or tattoo-friendly onsen on every route where a bath is part of the night, and we say which is which on the itinerary before you pay. Nobody has to have that conversation at a reception desk in a towel.',
    },
    {
        q: 'What happens if a route is cancelled?',
        a: 'If we cancel — too few people, or a typhoon that makes it unsafe — you choose between a full refund and a transfer to any other departure. If you cancel, the sliding scale is written into the booking terms before you pay anything.',
    },
];

/** The manifesto — "The Code" on the page — split so each line can reveal
    on its own scroll range. */
export const MANIFESTO = [
    'A fortnight is not long enough to see a country, so we stopped pretending and picked one.',
    'Twelve people at most, a guide who has lived in the prefecture long enough to have opinions about it, and enough unscheduled hours that something unplanned can find you.',
    'The route, the beds, the permits, the 05:40 local nobody enjoys — ours to solve, not yours.',
];
