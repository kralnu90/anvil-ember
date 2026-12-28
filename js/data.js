/* ==========================================================================
   Anvil & Ember: every word and every number in the game.
   Want to tweak a joke, a price or a rank? This is the only file you need.
   ========================================================================== */
'use strict';

// AE is the one shared object every file hangs its parts on.
var AE = (typeof window !== 'undefined' ? window : globalThis).AE || {};
(typeof window !== 'undefined' ? window : globalThis).AE = AE;

// The one version number. version.json and the top What's New entry must match it.
AE.VERSION = '1.0.0';

AE.WHATS_NEW = [
  {
    version: '1.0.0',
    title: 'The forge opens its doors',
    points: [
      'Fifteen kinds of hero to forge for, each with their own troubles.',
      'Six weapons, seven metals, six core gems and six grips.',
      'Heroes come back with a tale of what your work got up to.',
      'Eight ranks to climb, and a stranger in a hood at the end of the road.',
      'Cinder the cat, who found most of this by accident.'
    ]
  }
];

/* ---------- Traits: what a hero can ask for ------------------------------
   A trait is met when any chosen part carries the same tag (see MATERIALS,
   GEMS and GRIPS below). AE.rules.traitMatch is the single judge of that, so
   the hint on screen and the pay in your pocket can never disagree.        */
AE.TRAITS = {
  light: {
    label: 'Light', adj: 'light',
    says: [
      'Something light, please. I get puffed out carrying soup.',
      'Make it light. I do a lot of running. Mostly away.',
      'Light as a feather, if you can. Or a heavy feather. I\'m flexible.'
    ]
  },
  glow: {
    label: 'Glowing', adj: 'glowing',
    says: [
      'Can you make it glow? I\'m always losing things in the dark.',
      'I\'d like it to glow. No reason. It\'s just brilliant.',
      'Something that glows, please. My lantern is unreliable and a bit rude.'
    ]
  },
  lasting: {
    label: 'Lasting', adj: 'built to last',
    says: [
      'Built to last, please. I want my grandchildren to argue over it.',
      'Something that\'ll last. My last one lasted until lunch.',
      'It should outlive me, my horse and my horse\'s opinions.'
    ]
  },
  keen: {
    label: 'Keen', adj: 'keen', notFor: ['hammer', 'shield'],
    says: [
      'A keen edge, please. Sharp enough to slice a loaf without squashing it.',
      'Make it keen. Keener than me before breakfast, at least.',
      'Something sharp. My wit\'s been carrying the whole team.'
    ]
  },
  comfy: {
    label: 'Comfy', adj: 'comfy',
    says: [
      'Comfy to hold, please. I\'ve got soft hands and a long road.',
      'It needs a nice grip. I\'ll be holding it for about nine years.',
      'Make it comfortable. I\'ve had blisters with names.'
    ]
  },
  fancy: {
    label: 'Fancy', adj: 'fancy',
    says: [
      'Make it fancy. I\'m having my portrait done on Thursday.',
      'Something handsome. I\'ve got a cousin to impress.',
      'I\'d like people to gasp. A small gasp will do.'
    ]
  },
  warm: {
    label: 'Warm', adj: 'warm',
    says: [
      'Something warm to the touch. It\'s draughty, heroing.',
      'Could it be a bit warm? My castle has no doors. Nobody told me.',
      'Warm, please. I want to be glad I picked it up.'
    ]
  },
  lucky: {
    label: 'Lucky', adj: 'lucky',
    says: [
      'Something lucky. I\'ve broken four mirrors and I only own two.',
      'I could use some luck. There\'s a raincloud that follows me. I\'ve named it Keith.',
      'Make it a lucky one. I\'ve a lot of ladders to walk under this week.'
    ]
  },
  quiet: {
    label: 'Quiet', adj: 'quiet',
    says: [
      'Nice and quiet, please. The dragon\'s a light sleeper.',
      'Nothing that clangs. I share a tent.',
      'Something quiet. I\'d like to be the loudest thing about me.'
    ]
  },
  hefty: {
    label: 'Hefty', adj: 'hefty',
    says: [
      'I want some heft. If I drop it, the village should know.',
      'Something with a bit of weight to it. I\'ve been doing my stretches.',
      'Good and hefty, please. The last one blew away.'
    ]
  },
  humble: {
    label: 'Simple', adj: 'simple', noGem: true,
    says: [
      'Nothing fancy. If it looks expensive, my mum will ask questions.',
      'Keep it simple, please. No sparkles. I\'m allergic to attention.',
      'Just an honest bit of metal. Nothing that needs dusting.'
    ]
  }
};

/* ---------- Weapon types -------------------------------------------------
   base = starting [Power, Edge, Heart]; pay = how generous the budget is.   */
AE.TYPES = {
  sword:  { name: 'Sword',      a: 'a sword',      rank: 1, pay: 1.00, base: [10, 12, 8] },
  axe:    { name: 'Axe',        a: 'an axe',       rank: 1, pay: 1.05, base: [14, 10, 6] },
  dagger: { name: 'Dagger',     a: 'a dagger',     rank: 1, pay: 0.92, base: [6, 16, 8] },
  shield: { name: 'Shield',     a: 'a shield',     rank: 2, pay: 1.10, base: [8, 4, 18] },
  spear:  { name: 'Spear',      a: 'a spear',      rank: 3, pay: 1.06, base: [11, 13, 6] },
  hammer: { name: 'War Hammer', a: 'a war hammer', rank: 4, pay: 1.15, base: [18, 4, 8] }
};

/* ---------- Materials, gems and grips ------------------------------------
   stats = [Power, Edge, Heart]. tight = how much fussier the gauges get
   (0.10 means 10% faster with 10% narrower zones).                          */
AE.MATERIALS = {
  scrap:      { name: 'Scrap Iron',        cost: 0,   rank: 1, tags: ['humble', 'hefty'],         stats: [6, 4, 5],    tight: 0,
                note: 'Free, honest and slightly bent.' },
  copper:     { name: 'Copper',            cost: 15,  rank: 1, tags: ['light', 'warm'],           stats: [5, 8, 12],   tight: 0.02,
                note: 'Soft-hearted metal. Blushes easily.' },
  steel:      { name: 'Steel',             cost: 32,  rank: 2, tags: ['lasting', 'hefty'],        stats: [15, 13, 8],  tight: 0.05,
                note: 'Turns up early and does the washing-up.' },
  obsidian:   { name: 'Obsidian',          cost: 50,  rank: 3, tags: ['keen', 'lasting'],         stats: [11, 24, 9],  tight: 0.08,
                note: 'Volcano glass. Still a bit moody about it.' },
  starmetal:  { name: 'Starmetal',         cost: 75,  rank: 4, tags: ['glow', 'light'],           stats: [18, 19, 17], tight: 0.10,
                note: 'Fell out of the sky. Finders keepers.' },
  embersteel: { name: 'Embersteel',        cost: 105, rank: 5, tags: ['warm', 'glow', 'hefty'],   stats: [27, 17, 17], tight: 0.12,
                note: 'Never quite goes out. Handy in winter.' },
  heartwood:  { name: 'Heartwood Crystal', cost: 145, rank: 6, tags: ['lucky', 'quiet', 'light'], stats: [18, 20, 30], tight: 0.14,
                note: 'Grown, not dug. Ask before you take it.' }
};

AE.GEMS = {
  none:      { name: 'No core',        cost: 0,  rank: 1, tags: [],                 stats: [0, 0, 0],   note: 'Just the metal, thanks.' },
  ruby:      { name: 'Ember Ruby',     cost: 20, rank: 1, tags: ['glow', 'warm'],   stats: [8, 0, 2],   note: 'Adds Power. Warms your pocket.' },
  sapphire:  { name: 'Frost Sapphire', cost: 26, rank: 2, tags: ['glow', 'keen'],   stats: [0, 10, 0],  note: 'Adds Edge. Keeps drinks cool.' },
  emerald:   { name: 'Clover Emerald', cost: 32, rank: 3, tags: ['glow', 'lucky'],  stats: [0, 2, 11],  note: 'Adds Heart. Found under a rainbow.' },
  moonstone: { name: 'Moonstone',      cost: 40, rank: 4, tags: ['glow', 'quiet'],  stats: [0, 8, 8],   note: 'Adds Edge and Heart. Hums in its sleep.' },
  amethyst:  { name: 'Royal Amethyst', cost: 52, rank: 6, tags: ['glow', 'fancy'],  stats: [6, 6, 8],   note: 'A bit of everything. Expects a curtsey.' },
  opal:      { name: 'Storm Opal',     cost: 66, rank: 7, tags: ['glow', 'light'],  stats: [12, 12, 0], note: 'Adds Power and Edge. Smells of rain.' }
};

AE.GRIPS = {
  plain:   { name: 'Plain Wood',  cost: 0,  rank: 1, tags: ['humble'],           stats: [1, 0, 1], note: 'Free. Sanded, mostly.' },
  leather: { name: 'Leather',     cost: 6,  rank: 1, tags: ['comfy', 'lasting'], stats: [3, 0, 2], note: 'Adds Power. Creaks like a good chair.' },
  linen:   { name: 'Soft Linen',  cost: 8,  rank: 1, tags: ['quiet', 'light'],   stats: [0, 3, 3], note: 'Adds Edge and Heart. Hardly there.' },
  wool:    { name: 'Thick Wool',  cost: 12, rank: 3, tags: ['warm', 'comfy'],    stats: [0, 0, 7], note: 'Adds Heart. Knitted by someone\'s nan.' },
  silk:    { name: 'Silk Ribbon', cost: 24, rank: 5, tags: ['fancy', 'light'],   stats: [0, 6, 5], note: 'Adds Edge and Heart. Flutters on purpose.' },
  drake:   { name: 'Drakescale',  cost: 42, rank: 7, tags: ['lasting', 'fancy'], stats: [8, 3, 3], note: 'Adds Power. Shed scales, kindly donated.' }
};

/* ---------- Grades ------------------------------------------------------- */
AE.GRADES = [
  { name: 'Rough',      min: 0,  pay: 0.70, mats: 1.00, rep: 8,   line: 'A bit rustic. Good heart, though.' },
  { name: 'Sturdy',     min: 52, pay: 0.90, mats: 1.05, rep: 12, line: 'You could lean a barn on it.' },
  { name: 'Fine',       min: 72, pay: 1.10, mats: 1.10, rep: 17, line: 'The anvil\'s showing off now.' },
  { name: 'Masterwork', min: 86, pay: 1.35, mats: 1.15, rep: 23, line: 'Even the fire went quiet.' },
  { name: 'Legendary',  min: 96, pay: 1.70, mats: 1.25, rep: 30, line: 'They\'ll hear about this one.' }
];

/* ---------- Ranks: rep = total reputation needed ------------------------- */
AE.RANKS = [
  { name: 'Apprentice',              rep: 0,   line: 'Everyone starts with a hammer.' },
  { name: 'Journeyman',              rep: 25,  line: 'You\'ve stopped singeing your eyebrows. The village has noticed.' },
  { name: 'Smith',                   rep: 80,  line: 'The baker says "our smith" now, when she talks about you.' },
  { name: 'Master Smith',            rep: 170, line: 'Heroes are queueing round the well. The well has asked for some space.' },
  { name: 'Forge Master',            rep: 300, line: 'Other smiths keep "just passing by". Nobody just passes by here.',
    extra: [{ icon: 'hood', name: 'A rumour', text: 'They say a stranger visits every Forge Master, sooner or later.' }] },
  { name: 'Ember Keeper',            rep: 500, line: 'The fire hasn\'t gone out since you came. Cinder is taking the credit.' },
  { name: 'Legend of the Anvil',     rep: 780, line: 'Children play at being you. The one with the hammer always wins.' },
  { name: 'The Smith They Sing About', rep: 1200, line: 'Listen. Down at the inn. That\'s your song they\'re singing.',
    extra: [
      { icon: 'anvilgold', name: 'Golden anvil', text: 'The village clubbed together. It takes pride of place.' },
      { icon: 'music', name: 'Your own song', text: 'A new tune joins the music in the forge.' }
    ] }
];

/* ---------- Upgrades: bought once with K-Buks ---------------------------- */
AE.UPGRADES = {
  catbed:  { name: 'Comfy Cat Bed',       cost: 90,  icon: 'catbed',  text: 'Cinder finds things more often.' },
  shelf:   { name: 'Display Shelf',       cost: 180, icon: 'shelf',   text: 'Show off three favourites.' },
  bellows: { name: 'Better Bellows',      cost: 300, icon: 'bellows', text: 'Wider Perfect Glow zone.' },
  barrel:  { name: 'Deep Quench Barrel',  cost: 420, icon: 'barrel',  text: 'Wider quench zone.' },
  hammer:  { name: 'Balanced Hammer',     cost: 620, icon: 'hammer',  text: 'The hammer swings slower.' },
  sign:    { name: 'Sign Over The Door',  cost: 900, icon: 'sign',    text: 'Heroes bring bigger budgets.' }
};

/* ---------- Balance ------------------------------------------------------ */
AE.BALANCE = {
  startKb: 50,
  budgetByRank: [42, 55, 72, 94, 122, 156, 198, 245],
  traitPay: 1.20,        // matching what they asked for: +20% on the budget
  traitQuality: 4,       // and a small nudge to the grade
  traitRep: 5,
  refreshFee: [5, 6, 8, 10, 12, 15, 18, 20],
  signBonus: 1.15,
  returnAfter: [2, 4],   // a hero returns after this many further commissions
  giftChance: 0.4,       // chance a returning hero brings material, not K-Buks
  catChance: 0.22,
  catChanceBed: 0.45,
  trialRank: 5,          // Forge Master
  trialDone: 25,
  trialPay: [600, 700, 800, 900, 1000],
  trialRep: 60,

  heats: 3,
  strikes: 8,
  spots: 5,
  // Seconds for a gauge to sweep once from end to end.
  heatSweep: 1.7,
  hammerSweep: 1.4,
  quenchSweep: 1.5,
  // Zone sizes, as a share of the whole gauge.
  perfectGlow: 0.20,
  perfectGlowUpgrade: 0.29,
  quenchZone: 0.20,
  quenchZoneUpgrade: 0.30,
  hammerPerfect: 0.036,  // how close to the sweet spot counts as perfect
  hammerGood: 0.12,
  hammerOk: 0.24,
  hammerUpgradeSpeed: 0.7,
  steadySpeed: 0.5,      // Steady Hands: every gauge at half speed
  polishFresh: 1.8,      // seconds a sparkle stays at its brightest
  tapLag: 0.035          // a finger always lands a touch after the eye decides, so taps count from this many seconds earlier
};

/* ---------- Heroes -------------------------------------------------------
   form: how the name reads ("Pip the Squire" or "Granny Maud").
   types: what they tend to ask for. names: a class-only name pool (optional). */
AE.HEROES = {
  squire: {
    title: 'Squire', form: 'after', types: ['sword', 'sword', 'shield', 'spear'],
    lines: [
      'My last one was a stick. It broke. I was very brave about it.',
      'I\'ve been practising my battle cry. It\'s a squeak, but a loud one.',
      'Sir says I\'m ready. He may have been talking to his horse.',
      'I\'m not nervous. My knees are just excited.'
    ]
  },
  dwarf: {
    title: 'Dwarf', form: 'after', types: ['axe', 'axe', 'hammer', 'shield'],
    names: ['Brunna', 'Dorgan', 'Hildy', 'Gruff', 'Magda', 'Orrin', 'Tolla', 'Bodrick'],
    lines: [
      'Ha! Smell that smoke! Just like my mother\'s cooking!',
      'I\'d make my own, but my forge is full of cheese. Good cheese.',
      'Walked over three mountains to get here. One was for fun.',
      'If it sparks, I\'m happy. If it sparks twice, I\'m singing.'
    ]
  },
  rogue: {
    title: 'Rogue', form: 'after', types: ['dagger', 'dagger', 'dagger', 'sword'],
    lines: [
      'It\'s for opening letters. Big letters. With locks on.',
      'I was never here. Lovely forge, though.',
      'Do I look suspicious? Is it the cape? It\'s the cape.',
      'I always pay. Ask anyone. Actually, don\'t ask anyone.'
    ]
  },
  knight: {
    title: 'Knight', form: 'after', types: ['sword', 'shield', 'spear', 'hammer'],
    lines: [
      'I\'ve sworn a mighty oath! I forget which, but it was mighty.',
      'My armour squeaks. People think it\'s mice. It is mice.',
      'I rescued a kitten from a tree. The dragon can wait.',
      'Honour! Valour! A comfortable chair, if you have one.'
    ]
  },
  bard: {
    title: 'Bard', form: 'after', types: ['dagger', 'sword', 'spear', 'sword'],
    lines: [
      'I\'ve written the ballad. Now I just have to do the thing.',
      'What rhymes with "anvil"? Take your time. I\'ve been stuck for years.',
      'Careful with my hands. They\'re worth at least two sausages.',
      'I sing for my supper. By pudding, folk pay me to stop.'
    ]
  },
  granny: {
    title: 'Granny', form: 'before', types: ['axe', 'dagger', 'hammer', 'spear'],
    names: ['Maud', 'Agnes', 'Hettie', 'Winifred', 'Dilys', 'Edda', 'Mabel', 'Olwen'],
    lines: [
      'It\'s only for the garden, dear. The garden knows what it did.',
      'They called me the Red Thistle once. Now they call me for scones.',
      'It was trolls before breakfast, in my day. Kept you fit.',
      'Don\'t mind the scar, pet. You should see the goose.'
    ]
  },
  ranger: {
    title: 'Ranger', form: 'after', types: ['spear', 'dagger', 'axe', 'spear'],
    lines: [
      'The squirrels speak highly of you. The badger has doubts.',
      'I can track anything. Except my left glove.',
      'Nine years sleeping under the stars. The stars snore.',
      'Shh. Hear that? That\'s a wren being sarcastic.'
    ]
  },
  wizard: {
    title: 'Wizard', form: 'after', types: ['dagger', 'spear', 'shield', 'sword'],
    names: ['Emeric', 'Isobar', 'Thessaly', 'Quillon', 'Mirabel', 'Osric', 'Fennimore', 'Zinnia'],
    lines: [
      'I foresaw this meeting! I foresaw it on a Tuesday, mind.',
      'I turned my last one into a newt. He runs a bakery now.',
      'A staff\'s all very well, but you can\'t butter toast with it.',
      'Don\'t touch the hat. The hat is thinking.'
    ]
  },
  captain: {
    title: 'Captain', form: 'before', types: ['sword', 'dagger', 'axe', 'sword'],
    names: ['Zeb', 'Marlow', 'Bess', 'Corrigan', 'Saltby', 'Nerys', 'Flint-Anne', 'Tully'],
    lines: [
      'Thirty years at sea, never ill. On land, though... is this floor moving?',
      'My parrot recommends you. He recommends everyone. It\'s his only word.',
      'I\'ve sailed off the edge of three maps. Cheap maps.',
      'The sea took my last one. I\'ve asked for it back. Politely.'
    ]
  },
  farmer: {
    title: 'Farmer', form: 'before', types: ['axe', 'spear', 'hammer', 'shield'],
    names: ['Ned', 'Hob', 'Tansy', 'Barley', 'Clem', 'Nettie', 'Wilf', 'Peg'],
    lines: [
      'Something big in my turnip patch. Could be a turnip. Best be ready.',
      'I\'m no hero. I\'ve just got a very rude goose.',
      'Harvest\'s in, boots are dry. Thought I\'d try an adventure.',
      'The scarecrow\'s started giving me advice. Good advice, mostly.'
    ]
  },
  north: {
    title: 'Northlander', form: 'after', types: ['axe', 'shield', 'hammer', 'spear'],
    names: ['Ragna', 'Ulric', 'Ingrid', 'Magnus', 'Signy', 'Torvi', 'Hakon', 'Freydis'],
    lines: [
      'Where I come from, this is summer.',
      'I\'ve knitted you mittens. Don\'t argue. Look at your hands.',
      'I shouted at a storm once. We write to each other now.',
      'My people say little. I\'m the chatty one. That\'s it.'
    ]
  },
  baker: {
    title: 'Baker', form: 'after', types: ['hammer', 'dagger', 'shield', 'axe'],
    lines: [
      'Someone\'s been at my pies. I\'d like a firm word with them.',
      'I can pay in K-Buks or in buns. Folk say K-Buks, then ask for buns.',
      'Up at four every day. Dragons don\'t scare me. Soggy pastry does.',
      'I\'ve kneaded this for ages. Sorry. It\'s a baker thing.'
    ]
  },
  friar: {
    title: 'Friar', form: 'before', types: ['hammer', 'shield', 'spear', 'axe'],
    names: ['Odo', 'Ansel', 'Cuthbert', 'Bertram', 'Aldous', 'Wilbur', 'Tobias', 'Pell'],
    lines: [
      'I\'ve taken a vow of silence. I\'m not very good at it.',
      'Peace is the answer, friend. But the path has bears.',
      'The monastery bees say hello. They say it quite loudly.',
      'I blessed your doorstep. And your cat. The cat blessed me back.'
    ]
  },
  goblin: {
    title: 'Goblin', form: 'after', types: ['dagger', 'shield', 'sword', 'axe'],
    names: ['Snibbet', 'Grubkin', 'Mogwort', 'Nubbin', 'Twig', 'Pockle', 'Gribble', 'Squint'],
    lines: [
      'Yes, I\'m a goblin. No, I don\'t bite. Yes, they\'re all my own teeth.',
      'I mostly collect spoons. But a goblin should have range.',
      'People hide the silver when I come in. I only want to polish it.',
      'My mum says stand up straight and ask nicely. So. Please.'
    ]
  },
  princess: {
    title: 'Traveller', form: 'after', types: ['sword', 'spear', 'shield', 'axe'],
    names: ['Isaura', 'Philippa', 'Leonie', 'Clementine', 'Beatrix', 'Sunniva', 'Marguerite', 'Octavia'],
    lines: [
      'I\'m a normal traveller with a normal moustache. Carry on.',
      'I\'ll fight my own dragon, thanks. We\'ve been pen friends for years.',
      'Nobody must know I\'m a princess. Oh, bother.',
      'Is this how normal people queue? It\'s marvellous.'
    ]
  }
};

// Used by any hero without a pool of their own.
AE.NAMES = [
  'Pip', 'Wren', 'Bram', 'Elspeth', 'Fenn', 'Corin', 'Barnaby', 'Thistle', 'Digby', 'Ivo',
  'Petra', 'Sorrel', 'Jory', 'Tobin', 'Linnet', 'Bryony', 'Fergus', 'Juniper', 'Kit', 'Lorcan',
  'Orla', 'Percival', 'Quill', 'Rufus', 'Saffi', 'Tibbs', 'Una', 'Vesper', 'Yara', 'Briar',
  'Cedric', 'Flora', 'Gethin', 'Hazel', 'Kester', 'Lettice', 'Morwenna', 'Nesta', 'Oswin', 'Poppy',
  'Silas', 'Tilda', 'Violet', 'Alfie', 'Merrin', 'Jasper', 'Cass', 'Dorothea', 'Leif', 'Marnie'
];

/* ---------- What heroes say when they see it -----------------------------
   {type} sword  {a} a sword  {adj} the trait they asked for                 */
AE.REACTIONS = [
  { // Rough
    yes: [
      'It\'s a bit lumpy, but it\'s my kind of lumpy. And you listened!',
      'Something {adj}, just like I asked. The wobble\'s a bonus.',
      'Rough round the edges, like all my favourite people.',
      'You got the important bit exactly right. We\'ll call the rest rustic.'
    ],
    no: [
      'Well! It\'s definitely {a}. That\'s most of the job done.',
      'It\'s got character. Quite a lot of character. I love it.',
      'My gran had one just like this. We all fought over it.',
      'I\'ll tell everyone it\'s an antique. They\'ll be so jealous.'
    ]
  },
  { // Sturdy
    yes: [
      'Solid, sensible and exactly what I asked for. Lovely.',
      'Something {adj}! You remembered! People never remember.',
      'That\'ll do nicely. That\'ll do very nicely indeed.',
      'I gave it a wobble. It didn\'t wobble. Just what I wanted.'
    ],
    no: [
      'Not quite how I pictured it, but my pictures are never this sturdy.',
      'Good honest work. I\'d trust it with my sandwiches.',
      'That\'s a proper {type}, that is. You could lean on that.',
      'It feels like it\'d be there on a bad day. Thank you.'
    ]
  },
  { // Fine
    yes: [
      'Oh, that\'s fine work. And {adj}, too! Are you a mind reader?',
      'Look at the shine on it! It\'s everything I asked for, with manners.',
      'I was going to haggle. I\'ve forgotten how.',
      'It fits my hand like it was waiting for me.'
    ],
    no: [
      'I didn\'t know I wanted this. I do now.',
      'That\'s far too good for me. I\'m keeping it.',
      'I can see my face in it! Good heavens, is that my hair?',
      'I\'m walking home the long way, so more people see it.'
    ]
  },
  { // Masterwork
    yes: [
      'I asked for something {adj}. You made something to be proud of.',
      'I\'ve gone all wobbly. Is this really mine?',
      'I\'ve seen the king\'s. It\'s nice. It isn\'t this.',
      'It\'s perfect. I\'m not crying, it\'s the smoke. Very smoky forge.'
    ],
    no: [
      'I\'ve no words. I had some earlier. This is wonderful.',
      'It\'s not what I asked for. It\'s about ten times better.',
      'My old {type} is going to be so embarrassed.',
      'I\'ll have to be a better hero. This deserves one.'
    ]
  },
  { // Legendary
    yes: [
      'Is it humming? It\'s humming. It knows my favourite song.',
      'I asked for something {adj}. You made something they\'ll sing about.',
      'I need to sit down. No, stand up. No, tell everyone.',
      'When I\'m very old, I\'ll tell them I stood here. Right here.'
    ],
    no: [
      'The cat just bowed. Did you see that? The cat bowed.',
      'I came in for {a}. I think I\'m leaving with a destiny.',
      'I don\'t think I\'ll carry it. I think we\'ll travel together.',
      'Somewhere, a dragon has just sat up and felt worried.'
    ]
  }
];

/* ---------- Return tales -------------------------------------------------
   {w} is the weapon's name. type / hero limit who can tell it.              */
AE.TALES = [
  { t: '{w} slew a mighty turnip. The village feasted for a week.' },
  { t: 'A dragon challenged me to a duel, got a good look at {w}, and asked who made it. You may be getting a very large customer.' },
  { t: 'I drew {w} and the bandits ran for it. They\'ve opened a tea room. The scones are excellent.' },
  { t: 'The inn door blew off in a blizzard. We wedged {w} across the gap, hung a blanket on it, and sang until morning. They\'ve named a pie after it.' },
  { t: 'We were lost in fog for two days. Then the sun caught {w}, and forty sheep and a postman followed us home.' },
  { t: 'I lent {w} to a small ghost who\'d always wanted to be a knight. He gave it back polished.' },
  { t: 'A giant sat on our bridge and wouldn\'t budge. I showed him {w}, he showed me his hats. We play cards on Fridays now.' },
  { t: 'I entered {w} in the village show. Second place. First went to a marrow, and honestly, fair enough.' },
  { t: 'A sorcerer tried to put a curse on {w}. It bounced. Now he can only speak in compliments.' },
  { t: 'They asked me to open the new bridge with {w}. The mayor cried. I cried. The ribbon was very brave.' },
  { t: 'A griffin had an itch it couldn\'t reach. {w} could. I\'ve been given a feather and a standing invitation.' },
  { t: 'The king offered me a castle for {w}. I said no. He said "good". I think it was a test.' },
  { t: 'I hung {w} over the fireplace for one night, and the whole house had nice dreams.' },
  { t: 'A troll wanted a toll. I let him hold {w} for a minute instead. He\'s waved me through ever since. With both hands.' },
  { t: 'We faced the goblin army! Well, we beat them at a bake-off. {w} got a slice of the winning cake.' },
  { t: 'I knighted a goose with {w}. She\'s been unbearable, but the farm has never been safer.' },
  { t: 'There was a monster under the bed at the inn. I showed it {w}, it showed me its night light. We left it on.' },
  { t: 'The river took my boat, my hat and my lunch, but not {w}. I paddled home with it.' },
  { t: 'I told a room full of children about {w}. One of them asked to be a smith when she grows up. Watch your back.' },
  { t: 'A lost little cloud followed {w} all the way up the mountain. We found its mum. She rained on us, but happily.' },
  { t: 'Two villages were arguing over a well. I put {w} down on the table and said "tea first". There was no second.' },
  { t: 'I\'ve carried {w} for a hundred miles and used it once, to point at a rainbow. Best hundred miles of my life.' },

  { type: 'sword', t: 'I pulled {w} out of a stone! I\'d put it there the night before, but the crowd loved it.' },
  { type: 'sword', t: 'I was in a duel at dawn. We both overslept. {w} and I had a lovely breakfast with the other fellow at noon.' },
  { type: 'axe', t: 'Coldest night of the year, and {w} split the very last log. Nobody in the valley went without a fire.' },
  { type: 'axe', t: 'I was sent to chop down the old oak. {w} and I had a think, and built a swing on it instead.' },
  { type: 'dagger', t: '{w} opened a cursed chest, a stuck jar and a letter from my aunt. The jar was the worst.' },
  { type: 'dagger', t: 'I carved a little boat with {w} for a lad at the harbour. He\'s an admiral now. Of the pond.' },
  { type: 'spear', t: 'Forty crumpets, toasted at once, on {w}. They\'ve put up a statue. It\'s mostly butter.' },
  { type: 'spear', t: 'I got a kite down from the castle tower with {w}. It was the queen\'s kite. I think I\'m a duke now.' },
  { type: 'hammer', t: 'One tap from {w} and the stuck church bell rang for the first time in a hundred years. The pigeons were furious.' },
  { type: 'hammer', t: '{w} has mended every fence from here to the coast. The cows have written in to complain.' },
  { type: 'shield', t: 'We sledged down the whole mountain on {w}. Twice. Then the mountain troll asked for a go.' },
  { type: 'shield', t: 'I held {w} over a family of ducklings in a hailstorm. All seven say thank you.' },

  { hero: 'squire', t: 'I did my battle cry and it came out as a proper roar! Then I saw a spider. But the roar was real.' },
  { hero: 'dwarf', t: 'I showed {w} to my mother. She said it was "all right". She\'s never said that about anything!' },
  { hero: 'rogue', t: 'I broke into a castle with {w} and put something back. Don\'t tell the others.' },
  { hero: 'knight', t: 'I remembered my oath! It was to try new foods. {w} and I have had a wonderful time.' },
  { hero: 'bard', t: 'The Ballad of {w} has eleven verses and a dance. People ask for it. On purpose!' },
  { hero: 'granny', t: 'The Red Thistle rode again, dear. Just the once. {w} and I were home by nine.' },
  { hero: 'ranger', t: 'I found my left glove. {w} was pointing straight at it. The badger says well done.' },
  { hero: 'wizard', t: 'I tried to enchant {w} and it enchanted me. I\'ve been cheerful since Tuesday.' },
  { hero: 'captain', t: 'A kraken took a fancy to {w}, so we took turns. Lovely manners. Eight of them.' },
  { hero: 'farmer', t: 'It was a turnip. Biggest you ever saw. {w} and I rolled it home and it\'s now the village hall.' },
  { hero: 'north', t: '{w} came home with me. Mother hung it by the door and hugged it. It is a cold house. It was a warm hug.' },
  { hero: 'baker', t: 'I caught the pie thief. A very small dragon with a very big tummy. He works for me now. Marvellous with ovens.' },
  { hero: 'friar', t: 'The path did have bears. I held up {w}, the bears held up a honey pot. We had a picnic.' },
  { hero: 'goblin', t: 'I took {w} to the goblin market and they made me mayor! I\'ve put in a spoon museum.' },
  { hero: 'princess', t: 'I met my dragon at last. We compared scales, and {w}, and moustaches. She saw through mine at once.' }
];

/* ---------- Weapon names ------------------------------------------------- */
AE.NAME_PARTS = {
  front: ['Ember', 'Dawn', 'Cinder', 'Thorn', 'Star', 'Moon', 'Frost', 'Hearth', 'Storm', 'Briar',
    'Gold', 'Raven', 'Dusk', 'Honey', 'Iron', 'Silver', 'Wind', 'Oak', 'Bright', 'Fern',
    'Sun', 'Mist', 'Stone', 'Swift', 'Wild', 'Winter', 'Kettle', 'Bramble', 'Lark', 'Ash',
    'Fox', 'Copper', 'Lantern', 'River'],
  back: ['lyn', 'fang', 'song', 'heart', 'wick', 'whisper', 'kiss', 'bane', 'spark', 'thistle',
    'singer', 'wing', 'gleam', 'keeper', 'bite', 'mere', 'dancer', 'rill', 'crest', 'fall',
    'light', 'tide', 'wynn', 'bell', 'glow', 'call', 'wake', 'shine', 'friend', 'rest'],
  // A few endings that suit one shape in particular.
  backByType: {
    sword: ['edge', 'brand', 'fang'], axe: ['cleave', 'chop', 'bite'], dagger: ['needle', 'snick', 'wisp'],
    spear: ['reach', 'point', 'thorn'], hammer: ['thump', 'knock', 'boom'], shield: ['ward', 'guard', 'wall']
  },
  noun: ['Promise', 'Whisper', 'Second Chance', 'Lullaby', 'Good Idea', 'Courage', 'Favourite', 'Answer',
    'Last Biscuit', 'Secret', 'Blessing', 'Comfort', 'Long Walk Home', 'Apology', 'Big Day', 'Lantern',
    'Good Luck', 'Wish', 'Word', 'Reply', 'Birthday', 'Patience', 'Delight', 'Proof', 'Morning',
    'Sunday Best', 'Reason', 'Pride', 'Surprise', 'Quiet Moment'],
  adj: ['Quiet', 'Golden', 'Sleepy', 'Brave', 'Misty', 'Merry', 'Hidden', 'Gentle', 'Windy', 'Singing',
    'Lonely', 'Crooked', 'Silver', 'Wandering', 'Honest', 'Drowsy', 'Mossy', 'Laughing', 'Lost', 'Seventh',
    'Northern', 'Forgotten', 'Kindly', 'Twilight', 'Stubborn', 'Snowy'],
  place: ['Valley', 'Hill', 'Meadow', 'Harbour', 'Hearth', 'River', 'Orchard', 'Tower', 'Moor', 'Bridge',
    'Kitchen', 'Forest', 'Lane', 'Mountain', 'Garden', 'Shore', 'Inn', 'Marsh', 'Well', 'Mill',
    'Hollow', 'Road', 'Isle', 'Lake', 'Attic', 'Turnip Field'],
  epithet: ['Terror of Turnips', 'Friend to Geese', 'Opener of Jars', 'Finder of Paths', 'Breaker of Bread',
    'Bane of Draughts', 'Keeper of Biscuits', 'Tamer of Wasps', 'Hope of the Hopeless', 'Light of the Larder',
    'Worry of Wolves', 'Pointer at Things', 'Ender of Arguments', 'Mender of Fences', 'Last to Bed',
    'First at Breakfast', 'Champion of Naps', 'Warden of Puddles', 'Scourge of Nettles', 'Defender of Pies',
    'Teller of Truths', 'Joy of the Journey', 'Pride of the Village', 'Reason to Smile', 'Louder than Thunder',
    'Softer than Snow']
};

/* ---------- The smith's running commentary (that's you) ------------------ */
AE.SMITH = {
  heat: {
    cold: ['I\'ve had hotter soup.', 'It\'s still thinking about it.', 'That\'s not a glow, that\'s a mild blush.',
      'Cold hands, warm heart. We\'ll manage.', 'It\'ll warm to us.'],
    warm: ['Warm enough to work with.', 'A bit shy, but it\'ll bend.', 'Nice bath temperature. It\'ll do.',
      'Getting there. So am I.', 'It\'s waking up.'],
    perfect: ['That\'s the glow. Lovely.', 'Look at it. Like a tiny sunset.', 'Perfect. Nobody breathe on it.',
      'That\'s the colour they write songs about.', 'Glowing like a nan at a wedding.'],
    hot: ['Toasty. My eyebrows were only decorative.', 'Well, it\'s certainly not cold.', 'We\'ll call that caramelised.',
      'A touch keen. Happens to everyone.', 'Cinder has moved to a cooler spot. Fair.']
  },
  strike: {
    perfect: ['Sings like a bell!', 'Right on the spot!', 'Beautiful!', 'Oh, that\'s sweet!', 'Did you hear that?'],
    good: ['Good hit!', 'Nicely done!', 'Solid!', 'That moved it!', 'Lovely.'],
    ok: ['That\'ll do.', 'Near enough.', 'It felt that one.', 'Getting closer.'],
    off: ['Character dent.', 'We\'ll call that texture.', 'Decorative.', 'The anvil\'s fine, thanks.', 'That was a warm-up.']
  },
  shaped: 'That\'s the shape of it.',
  quench: {
    perfect: ['Tssssss! Textbook.', 'What a hiss! Perfect.', 'Straight in. Not a wobble.'],
    good: ['A proper hiss, that.', 'Close to perfect. Good steam.', 'Nice and steady.'],
    calm: ['More of a gurgle, but it\'s wet and it\'s metal.', 'A polite little fizz.'],
    steamy: ['Can\'t see a thing. It\'s probably fine.', 'Free steam bath for the cat.']
  },
  polish: ['Ooh.', 'There\'s a shine.', 'Look at that.', 'Nearly there.', 'I can see my face. Sorry about that.']
};

/* ---------- Cinder the cat ----------------------------------------------- */
AE.CAT = {
  name: 'Cinder',
  pet: ['Purrrr.', 'Cinder allows this.', 'Cinder is asleep. Cinder is pretending.', 'One ear says hello.',
    'You are now a cushion.', 'A slow blink. High praise.', 'The tail says maybe.'],
  // Odds and ends a passing tinker will buy: [what, K-Buks]
  finds: [['a very good stick', 4], ['a shiny button', 6], ['somebody\'s other sock', 3], ['half a map to a pie shop', 7],
    ['a thimble, possibly magic', 9], ['a marble with a tiny storm in it', 12], ['a feather from something large', 10],
    ['a love letter to a turnip', 5]],
  material: 'Cinder drops something at your feet. It\'s {n}!',
  kb: 'Cinder was sleeping on {n} the whole time.',
  thing: 'Cinder brings you {n}. A passing tinker buys it.',
  broke: 'Cinder looks at your empty purse, sighs, and fetches {n}.'
};

/* ---------- Opening, trial and ending ------------------------------------ */
AE.INTRO = [
  'The old smith left you three things.',
  'A hammer. A forge. And Cinder the cat, who is technically in charge.',
  'The fire\'s still warm, and somebody\'s already knocking.'
];

AE.TRIAL = {
  name: 'The Hooded Knight',
  unmasked: 'The Old Smith',
  arrive: [
    'The door opens by itself. Cinder, who gets up for nobody, gets up.',
    '"Good evening, smith. I\'ve come a long way to see if the stories are true."',
    '"I\'d like one weapon. Not for a battle, and not for a wall. Make me the one you\'d make if nobody was asking."',
    '"Any shape, any metal. I\'ll cover the materials. Take your time. The fire knows what it\'s doing, and I suspect you do too."'
  ],
  says: 'Make it yours. There\'s no wrong answer.',
  board: 'The Hooded Knight is waiting',
  reveal: 'The whole village has squeezed in to watch.',
  react: [
    'It\'s rough. So was my first. I\'ve still got it. I\'ll hang them side by side.',
    'Sturdy as the doorframe, and I should know. I hit my head on it for sixty years.',
    'That\'s fine work, that is. You\'ve got your own way of doing it. Don\'t let anyone fix that.',
    'A masterwork. I made three in sixty years. I told everyone it was five.',
    'Sixty years at that anvil, and I never made one like this. Come here. Shake my hand.'
  ],
  hoodDown: 'The knight lowers the hood. There\'s soot on that face that no bath will ever shift.',
  truth: '"I had this forge before you. I left the fire low, the door open and the cat in charge, to see who\'d walk in. I\'m so glad it was you."',
  tale: 'I hung {w} over my own front door. Folk stop and ask who made it. I tell them, and I tell them, and I tell them.',
  ending: 'The forge is yours. The legends are theirs.'
};

/* ---------- Credits and links -------------------------------------------- */
AE.CREDITS = 'Ideas, design and testing by Kris. Built with Claude, an AI by Anthropic. Produced with Muse, an AI by Meta.';
AE.LINKS = {
  site: 'https://kralnugames.com',
  email: 'hello@kralnugames.com',
  support: 'https://ko-fi.com/kralnu90',
  supportText: 'Enjoying the game? You can support Kralnu Games on Ko-fi.'
};

/* ---------- How to Play: pic picks which drawing goes beside the words ---- */
AE.HOW_TO = [
  { pic: 'board', title: 'Pick a hero', text: 'Three heroes wait at your door, each with a weapon in mind, a wish and a budget. Tap one to begin.' },
  { pic: 'design', title: 'Choose the parts', text: 'Pick a metal, a core gem and a grip. Match what they asked for and they\'ll pay more. Scrap iron and plain wood are always free.' },
  { pic: 'heat', title: 'Heat the metal', text: 'Three heats. Tap when the needle is in the Perfect Glow.' },
  { pic: 'hammer', title: 'Hammer it out', text: 'Eight strikes. Tap when the hammer is over the star. Good hits in a row build a combo.' },
  { pic: 'quench', title: 'Quench and polish', text: 'Tap to plunge when the steam is just right. Then tap the five sparkles to buff it up.' },
  { pic: 'return', title: 'Present it', text: 'Name it, hand it over and get paid. A few jobs later the hero comes back with a tale and a thank-you. More Heart means a bigger thank-you.' }
];
AE.HOW_TO_NOTE = 'There\'s no way to lose. A rough blade still sells, and nobody will ever be cross with you. If the gauges feel quick, turn on Steady Hands in Settings.';
