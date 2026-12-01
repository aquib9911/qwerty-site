// ─────────────────────────────────────────────────────────────
//  BRAND CONFIG — swap these values to rebrand the whole site.
// ─────────────────────────────────────────────────────────────
export const BRAND = {
  name: 'SocialFry',
  suffix: '',
  taglineRight: 'Fresh Brands, Served Hot',
  email: 'hello@socialfry.studio',
  phones: ['+1 (555) 014-2290', '+1 (555) 017-8841'],
  socials: [
    { label: 'Insta', href: '#' },
    { label: 'Link', href: '#' },
  ],
};

// ─────────────────────────────────────────────────────────────
//  PROJECT IMAGES — real photos / mockups for the cards.
//  Key = the project's slug (its name in lower case, spaces → dashes).
//  Put the files in the images/ folder and list them here. Each project
//  shows 6 cards, so give it up to 6 images (fewer will repeat).
//  Projects with no entry keep their generated artwork.
//
//  'orbit-pay': [
//    'images/orbit-pay/1.jpg', 'images/orbit-pay/2.jpg', 'images/orbit-pay/3.jpg',
//    'images/orbit-pay/4.jpg', 'images/orbit-pay/5.jpg', 'images/orbit-pay/6.jpg',
//  ],
// ─────────────────────────────────────────────────────────────
export const IMAGES = {
};

export const SERVICES = {
  Branding: ['Brand Strategy', 'Naming', 'Logo & Identity', 'Design Systems', 'Packaging', 'Illustration & Iconography', 'Art Direction', 'Copywriting'],
  Digital: ['UX Research', 'Product Design', 'Web Design', 'Web Development', 'E-commerce', 'CMS & Headless', 'Content Strategy'],
  Motion: ['Motion Identity', '2D Animation', '3D Animation', 'Product Films', 'Storyboarding', 'Social Content'],
};

// cats: Branding | Digital | Motion
const RAW = [
  ['Halcyon', 'Hospitality', 2025, ['Branding', 'Digital'], 'half', ['#F3EDE2', '#1F2A44', '#E8724A', '#9DB4C0', '#F2C14E'], 'Rest, redesigned.', 'A slow-living hotel group that wanted to feel like a deep exhale. We built a sun-faded identity and a booking flow with zero pressure.', '4.9★', 'Guest rating'],
  ['Orbit Pay', 'Fintech', 2026, ['Branding', 'Digital'], 'ring', ['#0E1A3A', '#FFFFFF', '#3D7BFF', '#9BE7FF', '#FFD447'], 'Money that moves.', 'Cross-border payments for freelancers. A confident blue system, a ledger-inspired type scale and an app that makes FX feel boring — in a good way.', '$2.4M', 'Sent today'],
  ['Kiln Coffee', 'Food & Bev', 2024, ['Branding'], 'arch', ['#F6E7D3', '#2B1B14', '#C8553D', '#F28F3B', '#588B8B'], 'Roasted with intent.', 'A neighbourhood roastery growing into a national shelf brand. Warm earth tones, kiln-arch packaging and a label system that scales to 40 SKUs.', '38', 'Single origins'],
  ['Muse Records', 'Music', 2025, ['Branding', 'Motion'], 'star', ['#111111', '#F5F5F0', '#FF4FA3', '#7B61FF', '#00E0B8'], 'Sound you can see.', 'An indie label with a loud roster. We made a living identity that reacts to audio, plus motion toolkits for every release.', '212', 'Releases'],
  ['Lumen Health', 'Healthcare', 2026, ['Digital'], 'dot2', ['#EAF4F1', '#0B3B3A', '#2BB39A', '#FFB4A2', '#2D6CDF'], 'Care, made clear.', 'A patient app that turns lab results into plain language. Calm colour, generous spacing and a component library built for accessibility first.', '96%', 'Task success'],
  ['Fable Toys', 'Retail', 2024, ['Branding', 'Motion'], 'tri', ['#FFE45E', '#1B1B1B', '#FF6B6B', '#4D96FF', '#6BCB77'], 'Play out loud.', 'Wooden toys with big personalities. Chunky shapes, a character cast and boxes kids refuse to throw away.', '64', 'Characters'],
  ['Arcline', 'Mobility', 2025, ['Digital', 'Motion'], 'bars', ['#E9ECEF', '#0D0D0D', '#FF5A1F', '#1F1F1F', '#A3A3A3'], 'Every ride, in sync.', 'Fleet software for e-bike operators. A high-contrast dashboard, live map motion and a launch film that ran across three cities.', '18k', 'Rides / day'],
  ['Verdant', 'Food & Bev', 2023, ['Branding'], 'leaf', ['#1F3B2D', '#F4F1DE', '#A7C957', '#F2E8CF', '#E07A5F'], 'Grown, not made.', 'Plant-based pantry staples that refuse to look beige. Botanical illustration meets bold, edible colour.', '120', 'Stores'],
  ['Quillwork', 'Publishing', 2024, ['Branding', 'Digital'], 'diamond', ['#FAF7F0', '#222222', '#B23A48', '#2F4858', '#F6AE2D'], 'Stories worth keeping.', 'An independent press going digital. A literary serif system, a reading app and covers that work at thumbnail size.', '1.2k', 'Titles'],
  ['Copperline', 'Energy', 2025, ['Branding', 'Digital'], 'bars', ['#2A1A12', '#F7E9DC', '#D9822B', '#F4D35E', '#5C946E'], 'Power, honestly priced.', 'A community energy co-op. Warm copper tones, transparent pricing UI and bills people actually read.', '42MW', 'Capacity'],
  ['Nimbus', 'AI', 2026, ['Digital', 'Motion'], 'ring', ['#0B0B12', '#EDEBFF', '#8B5CF6', '#22D3EE', '#F472B6'], 'Think in drafts.', 'A writing copilot for research teams. Gradient-free glow, a fast command bar and product films that explain without buzzwords.', '3.1M', 'Drafts made'],
  ['Tidal', 'Sport', 2023, ['Branding'], 'wave', ['#DFF3FB', '#03254C', '#1167B1', '#FF7F50', '#FFD166'], 'Swim further.', 'Open-water swim schools along the coast. A wave mark, lane-line graphics and kit that looks great wet.', '24', 'Beaches'],
  ['Paperplane', 'Travel', 2024, ['Digital'], 'tri', ['#FFF8F0', '#2E2E2E', '#FF8C42', '#3E92CC', '#D8315B'], 'Go somewhere new.', 'Trip planning for groups that can never agree. A playful planner UI with shared boards and fair-split budgets.', '480k', 'Trips planned'],
  ['Basalt', 'Architecture', 2025, ['Branding'], 'diamond', ['#D9D6D0', '#1A1A1A', '#6B6B6B', '#A68A64', '#F2F2F2'], 'Built to last.', 'An architecture practice that wanted its brand as considered as its buildings. Stone greys, a modular grid and a monograph.', '67', 'Projects'],
  ['Monarch Capital', 'Finance', 2026, ['Branding', 'Digital'], 'star', ['#0F2A1D', '#F2EBD9', '#C9A227', '#5E8C61', '#E8E2D0'], 'Patient money.', 'A long-horizon investment firm. Old-world green and gold, rebuilt for a modern investor portal.', '$840M', 'Under advice'],
  ['Pebble', 'Education', 2024, ['Digital', 'Motion'], 'dot2', ['#FDF0F5', '#2C2A4A', '#FF7AA2', '#7FDEFF', '#FFD23F'], 'Little steps, big leaps.', 'A reading app for early learners. Soft shapes, animated rewards and a parent dashboard that respects attention.', '92k', 'Young readers'],
  ['Solace', 'Wellbeing', 2025, ['Branding', 'Digital'], 'half', ['#EDE7F6', '#3A2E5C', '#9C89B8', '#F0A6CA', '#B8BEDD'], 'Feel a little lighter.', 'Therapy matching without the forms. Lavender calm, warm illustration and an onboarding flow under three minutes.', '2:48', 'Avg. onboarding'],
  ['Juniper', 'Beauty', 2023, ['Branding'], 'leaf', ['#EEF2E6', '#283618', '#606C38', '#DDA15E', '#BC6C25'], 'Skin, simplified.', 'Five-ingredient skincare. Botanical greens, apothecary packaging and a label you can read without glasses.', '5', 'Ingredients'],
  ['Ember Sauce', 'Food & Bev', 2024, ['Branding', 'Motion'], 'tri', ['#B3001B', '#FFF3E0', '#FFB703', '#1D1D1D', '#FB8500'], 'Bring the heat.', 'Small-batch hot sauce with big shelf presence. A heat-scale system, animated labels and social content that sizzles.', '9/10', 'Heat level'],
  ['Gridlock', 'Gaming', 2025, ['Motion', 'Digital'], 'bars', ['#1A1A2E', '#F8F8F8', '#E94560', '#0F3460', '#53D8FB'], 'Press start.', 'A puzzle studio’s debut title. Neon-on-navy identity, trailer motion and a launch site with a playable teaser.', '1.4M', 'Wishlists'],
  ['Atlas Freight', 'Logistics', 2026, ['Digital'], 'arrow', ['#F4F4F4', '#111827', '#F97316', '#1E3A8A', '#9CA3AF'], 'Know where it is.', 'Shipment tracking for mid-size shippers. Dense data made readable and a status system you can scan in a second.', '99.2%', 'On-time'],
  ['Bloom Bakery', 'Food & Bev', 2023, ['Branding'], 'star', ['#FFF1E6', '#5A3E36', '#F6BD60', '#F28482', '#84A59D'], 'Baked this morning.', 'A family bakery opening its fourth shop. Hand-drawn type, pastry-box patterns and signage that smells like butter.', '4', 'Bakeries'],
  ['Cobalt Security', 'Cybersecurity', 2025, ['Digital', 'Motion'], 'diamond', ['#0A1931', '#E3F2FD', '#1E88E5', '#00E5FF', '#FF1744'], 'Quiet until it matters.', 'Threat detection for small IT teams. A calm alerting UI, a severity colour system and explainer films for buyers.', '0.4s', 'Mean alert'],
  ['Driftwood Hotels', 'Hospitality', 2024, ['Branding', 'Digital'], 'wave', ['#EDE0D4', '#3D2C2E', '#7F5539', '#B08968', '#DDB892'], 'Stay salt-kissed.', 'Boutique coastal hotels. Weathered wood tones, tide-line patterns and a booking site as unhurried as the stay.', '11', 'Properties'],
  ['Echo Audio', 'Consumer Tech', 2026, ['Branding', 'Motion'], 'ring', ['#F5F5F5', '#0A0A0A', '#FF3D00', '#0A0A0A', '#BDBDBD'], 'Hear every detail.', 'Studio headphones for home producers. A ring mark, a stark monochrome system with one loud orange and product films.', '40h', 'Battery'],
  ['Flux Energy', 'Climate', 2025, ['Digital', 'Motion'], 'bars', ['#0B132B', '#F0F3BD', '#02C39A', '#F0F3BD', '#05668D'], 'Charge smarter.', 'Home battery software. Live energy-flow animation and an app that shows exactly where every kilowatt goes.', '31%', 'Bill saved'],
  ['Gamma Bio', 'Biotech', 2024, ['Branding', 'Digital'], 'dot2', ['#F7FFF7', '#1A535C', '#4ECDC4', '#FF6B6B', '#FFE66D'], 'Science, but human.', 'A diagnostics startup out of stealth. Friendly molecules, a clinical-but-warm palette and an investor-ready site.', '14', 'Assays'],
  ['Harbor Schools', 'Education', 2023, ['Branding'], 'arch', ['#FDFCDC', '#0081A7', '#00AFB9', '#F07167', '#FED9B7'], 'Room to grow.', 'A network of public primary schools. A welcoming arch mark, wayfinding and uniforms kids voted on.', '6', 'Campuses'],
  ['Vela Sports', 'Sport', 2026, ['Branding', 'Motion'], 'arrow', ['#0D0D0D', '#F2F2F2', '#D4FF00', '#2B2B2B', '#FF4D00'], 'Faster every lap.', 'Performance running gear. Acid-lime on black, speed-line motion and a campaign shot entirely at night.', '2:58', 'Marathon PB'],
  ['Oro Jewelry', 'Luxury', 2025, ['Branding', 'Digital'], 'diamond', ['#1C1917', '#F5E6C8', '#D4A373', '#FAEDCD', '#6B705C'], 'Made to be inherited.', 'Recycled-gold fine jewellery. Candlelit photography direction, a quiet serif system and a slow, tactile e-commerce flow.', '100%', 'Recycled gold'],
];

function slugify(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''); }

function pickServices(cats, seed) {
  const out = [];
  cats.forEach((c, ci) => {
    const list = SERVICES[c];
    const n = ci === 0 ? 3 : 2;
    for (let k = 0; k < n; k++) out.push(list[(seed * 7 + k * 3 + ci * 5) % list.length]);
  });
  return [...new Set(out)];
}

export const PROJECTS = RAW.map((r, i) => ({
  n: i + 1,
  name: r[0],
  slug: slugify(r[0]),
  sector: r[1],
  year: r[2],
  cats: r[3],
  glyph: r[4],
  pal: { bg: r[5][0], ink: r[5][1], a1: r[5][2], a2: r[5][3], a3: r[5][4] },
  headline: r[6],
  blurb: r[7],
  stat: r[8],
  statLabel: r[9],
  services: pickServices(r[3], i + 3),
  images: IMAGES[slugify(r[0])] || [],
}));

export const NEWS = [
  'SocialFry is now booking projects for Q1 2027',
  'Orbit Pay crosses one million users',
  'Kiln Coffee opens its third roastery',
  'Nimbus raises a $32M Series B',
  'Halcyon site picks up Site of the Day',
  'Vela Sports night campaign goes live',
  'Gridlock hits 1.4M wishlists before launch',
  'Lumen Health ships its accessibility-first app',
];
