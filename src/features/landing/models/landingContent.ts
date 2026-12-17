import type {
  AboutContent,
  ContactContent,
  HomeContent,
  ServicesContent,
  SiteContent,
} from './landingTypes';

// Every word on the public website lives here, so copy changes never touch layout code.

export const SITE: SiteContent = {
  links: [
    { label: 'Home', to: '/' },
    { label: 'About us', to: '/about' },
    { label: 'Services', to: '/services' },
    { label: 'Contact us', to: '/contact' },
  ],
  demo: { label: 'Book a demo', to: '/contact' },
  tagline: 'Every sale, in good hands.',
  footerNote: 'Point of sale and inventory for Filipino shops with one branch or many.',
};

export const HOME: HomeContent = {
  hero: {
    lineOne: 'Every sale,',
    lineTwoLead: 'in',
    lineTwoAccent: 'good hands.',
    body: 'Sales, stock and staff across all your branches, from the sari-sari counter to the main office. Even when you are not in the shop.',
    primary: { label: 'Book a free demo', to: '/contact' },
    secondary: { label: 'See how it works', to: '#rooms' },
  },
  sale: {
    branch: 'Quezon City branch',
    lines: [
      { name: 'Iced coffee', qty: 2, price: 95 },
      { name: 'Ensaymada', qty: 3, price: 45 },
      { name: 'Bottled water', qty: 1, price: 25 },
    ],
    payLabel: 'Charge',
  },
  counter: {
    title: 'From a messy counter to a house in order.',
    steps: [
      {
        id: 'stock',
        messyLabel: 'Stock count? (check bodega)',
        problem: 'Stock counted by hand.',
        detail: 'A notebook by the register, a recount every week, and nobody sure what is actually on the shelf.',
        fix: 'Every sale and every adjustment updates stock, per branch, with the reason written down.',
      },
      {
        id: 'sales',
        messyLabel: 'Sales today: ₱ ???',
        problem: 'Sales spread across receipts.',
        detail: 'Totals added up at closing time, and the cash never quite matches the paper.',
        fix: 'Each transaction is recorded the moment it is paid, with its payment method and cashier.',
      },
      {
        id: 'branches',
        messyLabel: 'Call Cebu branch re: sales',
        problem: 'No view of the other branches.',
        detail: 'You find out how a branch did by calling the manager, if they pick up.',
        fix: 'Owners see every branch on one screen. Managers see their own.',
      },
    ],
  },
  rooms: {
    title: 'Walk through the house.',
    body: 'Steward POS is built like a well-run shop: every room has its job, and they all talk to each other.',
    items: [
      {
        id: 'counter',
        name: 'The Counter',
        product: 'Android POS',
        title: 'Ring up a sale in a few taps.',
        body: 'Cashiers sign in with a PIN on an Android phone or tablet, add items, apply discounts and take payment.',
        points: ['PIN sign-in per cashier', 'Cash and your own payment methods', 'Refunds with a reason'],
        tone: 'ember',
        shape: 'pill',
      },
      {
        id: 'stockroom',
        name: 'The Stockroom',
        product: 'Inventory',
        title: 'Know what is on the shelf.',
        body: 'Stock per product, per variant and per branch. Low and out-of-stock items are flagged before they run out.',
        points: ['Adjust one variant or many at once', 'Every change has a reason code', 'Purchase orders to restock'],
        tone: 'pandan',
        shape: 'box',
      },
      {
        id: 'office',
        name: 'The Office',
        product: 'Analytics',
        title: 'See how the day is going.',
        body: 'Sales, transactions and top products, for one branch or all of them, without adding up receipts.',
        points: ['Sales by branch and by day', 'Best-selling products', 'Transactions and refunds in one list'],
        tone: 'lagoon',
        shape: 'roof',
      },
      {
        id: 'frontdoor',
        name: 'The Front Door',
        product: 'Branches & staff',
        title: 'Decide who gets the keys.',
        body: 'Add branches, invite managers and cashiers, and control what each role can see and do.',
        points: ['Owner, area and branch manager roles', 'Managers only see their own branch', 'Move staff between branches'],
        tone: 'navy',
        shape: 'arch',
      },
    ],
  },
  islands: {
    title: 'Manila to Davao, one screen.',
    body: 'However far apart your branches are, their sales and stock come together in the same place.',
    facts: [
      { title: 'Every branch', body: 'Owners see sales and stock across all branches at once.' },
      { title: 'Each manager', body: 'Branch managers work only with their own branch.' },
      { title: 'One catalogue', body: 'Products and prices are set once and shared by every branch.' },
    ],
    dots: [
      [70, 18], [76, 26], [66, 30], [74, 36], [68, 44], [78, 46], [72, 54], [64, 58], [76, 62], [84, 66],
      [70, 68], [80, 76], [90, 80], [98, 86], [86, 90], [104, 94], [112, 100], [96, 102], [120, 108],
      [62, 112], [68, 120],
      [100, 130], [112, 136], [124, 132], [92, 146], [104, 150], [118, 152], [132, 146], [140, 140],
      [86, 160], [98, 168], [126, 166], [138, 160],
      [52, 130], [44, 142], [36, 154], [28, 166], [22, 178],
      [108, 206], [120, 200], [134, 198], [148, 204], [160, 212], [112, 220], [126, 218], [140, 222],
      [154, 228], [166, 232], [130, 236], [146, 244], [160, 250], [118, 234], [104, 228],
    ],
    branches: [
      { id: 'manila', label: 'Manila', x: 76, y: 82, isHome: true },
      { id: 'baguio', label: 'Baguio', x: 70, y: 44 },
      { id: 'iloilo', label: 'Iloilo', x: 98, y: 162 },
      { id: 'cebu', label: 'Cebu', x: 126, y: 152 },
      { id: 'davao', label: 'Davao', x: 154, y: 236 },
    ],
  },
  offline: {
    title: 'Keeps selling when the internet drops.',
    body: 'The Android POS saves each sale on the device and sends them all once the connection is back. The line keeps moving.',
  },
  door: {
    lead: 'Your shop, kept in order.',
    title: 'Come on in.',
    body: 'We will show you Steward POS with your own products and branches.',
    cta: { label: 'Book a free demo', to: '/contact' },
  },
};

export const ABOUT: AboutContent = {
  verse: {
    text: 'But Christ as a son over his own house; whose house are we, if we hold fast the confidence and the rejoicing of the hope firm unto the end.',
    reference: 'Hebrews 3:6 (KJV)',
  },
  meaning: {
    title: 'Why we called it Steward.',
    body: 'A steward is trusted with a house that is not fully their own, and looks after it as if it were. That is how we want to treat your shop: every peso, every item on the shelf and every person behind the counter, kept faithfully.',
  },
  story: {
    title: 'How we got here.',
    body: 'The road so far.',
    milestones: [
      { when: null, title: null, body: null },
      { when: null, title: null, body: null },
      { when: null, title: null, body: null },
      { when: null, title: null, body: null },
    ],
  },
  values: {
    title: 'What the house stands on.',
    items: [
      { shape: 'box', part: 'The Box', name: 'Care', body: 'We look after what is yours: your sales, your stock, your customers’ trust.', tone: 'navy' },
      { shape: 'house', part: 'The Roof', name: 'Growth', body: 'From one counter to many branches, the system grows with you.', tone: 'ember' },
      { shape: 'door', part: 'The Door', name: 'Trust', body: 'Always open and always honest: every change is recorded and easy to check.', tone: 'gold' },
    ],
  },
  maker: {
    title: 'Built by Alpha Explora.',
    body: 'Steward POS is designed and built by the team at Alpha Explora.',
  },
  cta: { title: 'Want to see it in your shop?', label: 'Talk to us', to: '/contact' },
};

export const SERVICES: ServicesContent = {
  intro: {
    title: 'Everything your shop runs on.',
    body: 'One system for the counter, the stockroom, the office and the people who work there.',
  },
  items: [
    {
      id: 'point-of-sale',
      name: 'Point of sale',
      summary: 'An Android app for the counter that cashiers learn in minutes.',
      points: ['Each cashier signs in with their own PIN', 'Discounts, cash and your own payment methods', 'Refunds recorded with a reason', 'Keeps selling offline and syncs later'],
      facts: ['Android', 'PIN sign-in', 'Works offline'],
      tone: 'ember',
    },
    {
      id: 'inventory',
      name: 'Inventory',
      summary: 'Stock per product, per variant and per branch, always up to date.',
      points: ['Low stock and out-of-stock flags', 'Adjust one variant or a whole batch', 'Reason codes and a full change history', 'Purchase orders to restock'],
      facts: ['Per branch', 'Audit trail'],
      tone: 'pandan',
    },
    {
      id: 'multi-branch',
      name: 'Multi-branch',
      summary: 'Run many branches from one account without mixing them up.',
      points: ['One product catalogue for all branches', 'Stock and sales kept per branch', 'Owners see everything at once', 'Managers see only their own branch'],
      facts: ['One catalogue', 'Separate stock'],
      tone: 'lagoon',
    },
    {
      id: 'analytics',
      name: 'Analytics',
      summary: 'How the day, the week and each branch is going, at a glance.',
      points: ['Sales and transaction totals', 'Best-selling products', 'Compare branches', 'Every transaction and refund in one list'],
      facts: ['By branch', 'By day'],
      tone: 'mango',
    },
    {
      id: 'staff',
      name: 'Staff & roles',
      summary: 'Give every person the right keys, and nothing more.',
      points: ['Owner, area manager, branch manager and cashier roles', 'Invite and deactivate staff', 'Move people between branches', 'Changes are logged'],
      facts: ['4 roles', 'Activity log'],
      tone: 'navy',
    },
    {
      id: 'setup',
      name: 'Setup & training',
      summary: 'We help you get your products, branches and people in.',
      points: ['Walkthrough with your own products', 'Branch and staff setup', 'Training for owners, managers and cashiers'],
      facts: ['Guided start'],
      tone: 'gold',
    },
  ],
  setup: {
    title: 'Getting started, one step at a time.',
    steps: [
      { title: 'Talk to us', body: 'Tell us about your shop, your branches and how you sell today.' },
      { title: 'Set up your house', body: 'Add your products, branches, payment methods and staff.' },
      { title: 'Train the team', body: 'Owners, managers and cashiers each learn the parts they use.' },
      { title: 'Open the doors', body: 'Start selling, and watch every branch from one screen.' },
    ],
  },
  pricing: {
    title: 'Pricing that fits your house.',
    body: 'Whether you run one counter or a growing chain, book a demo and we will walk you through pricing for your shop.',
    sizes: ['One shop', 'A few branches', 'A growing chain'],
    cta: { label: 'Book a demo for pricing', to: '/contact' },
  },
  faq: {
    title: 'Questions owners ask.',
    items: [
      { q: 'Can I run more than one branch?', a: 'Yes. Products are shared across branches, while stock and sales are kept per branch. Owners see all of them together.' },
      { q: 'Can branch managers see other branches?', a: 'No. Branch managers only see and manage their own branch. Owners and area managers see more.' },
      { q: 'What do cashiers use?', a: 'The Steward POS app on an Android phone or tablet. Each cashier signs in with their own PIN.' },
      { q: 'What if the internet goes down?', a: 'The Android POS keeps recording sales on the device and syncs them when the connection returns.' },
      { q: 'Can I set my own payment methods?', a: 'Yes. Payment methods and the reasons used for refunds and stock changes are set by you.' },
      { q: 'Can I see why stock changed?', a: 'Yes. Every adjustment is saved with a reason code and who made it.' },
    ],
  },
};

export const CONTACT: ContactContent = {
  title: 'Let’s talk about your shop.',
  body: 'Tell us a little about your business and we will get back to you to set up a demo.',
  details: [
    { label: 'Email', value: null },
    { label: 'Phone', value: null },
    { label: 'Address', value: null },
    { label: 'Hours', value: null },
  ],
  quick: {
    title: 'Before you message.',
    items: [
      { q: 'What devices do cashiers need?', a: 'An Android phone or tablet with the Steward POS app.' },
      { q: 'Do I need to be online all day?', a: 'No. The POS keeps selling offline and syncs when the internet is back.' },
      { q: 'Can my managers see every branch?', a: 'Only if you let them. Branch managers see their own branch.' },
    ],
  },
  branchOptions: ['1 branch', '2 to 5 branches', '6 to 10 branches', 'More than 10'],
};
