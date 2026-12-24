export interface Project {
  title: string;
  blurb: string;
  tags: string[];
  href?: string;
  /** Animated diagram shown at the top of the card. */
  visual?: 'batch' | 'agent' | 'tree';
}

export interface Job {
  period: string;
  place: string;
  role: string;
  highlights: string[];
  /** Animated diagram shown under the highlights. */
  visual?: 'blue-green';
}

export interface SkillGroup {
  label: string;
  items: string[];
}

// Email is stored as two parts and only assembled in the browser (see EmailLink.astro),
// so the address never appears in the built HTML.
export const contact = {
  user: 'khaidinhtran0312',
  domain: 'gmail.com',
};

export const site = {
  name: 'James Tran',
  role: 'Backend Engineer · Go, Node.js, Payment Systems',
  tagline:
    'Backend engineer with 2.5+ years building payment, trading, and AI-powered systems. Currently shipping payout, risk, and analytics features at HD Fintech.',
  location: 'Ho Chi Minh City, Vietnam',
  links: [
    { label: 'GitHub', href: 'https://github.com/khaitrandinh' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/tran-dinh-khai' },
  ],
};

export const about = {
  summary:
    'Backend Engineer with 2.5+ years of experience in payment, trading, and AI-powered systems. Led the productionization of Nami Sea, a RAG-based assistant (LangChain, LangGraph, Pinecone), cutting latency by over 45%. Now builds payout, risk, and analytics features in Go and Next.js at HD Fintech, a Southeast Asian payment infrastructure company.',
  education: { school: 'Ho Chi Minh City University of Technology', major: 'Software Engineering' },
  certifications: [
    'ACM/ICPC Vietnam Regional Contest 2023',
    'Gemini Certified Educator · Google for Education (Feb 2026 – Feb 2029)',
  ],
};

export const skills: SkillGroup[] = [
  { label: 'Languages', items: ['Go', 'TypeScript', 'JavaScript'] },
  { label: 'Backend', items: ['Go (chi)', 'Node.js', 'NestJS', 'Express.js'] },
  { label: 'Frontend', items: ['Next.js', 'React', 'TanStack Query', 'Tailwind'] },
  { label: 'Data & search', items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch', 'Neo4j'] },
  { label: 'AI / LLM', items: ['LangChain', 'LangGraph', 'LangSmith', 'OpenAI API', 'Gemini API', 'Pinecone', 'Qdrant'] },
  { label: 'DevOps', items: ['Docker', 'Kubernetes', 'Helm', 'AWS', 'Prometheus', 'Grafana', 'Kafka'] },
];

export const projects: Project[] = [
  {
    title: 'Batch Payout & Settlement',
    blurb:
      'Built the batch payout flow end to end at HD Fintech: multi-step wizard, tier-based 2FA approval, per-item wallet hold, and settlement proof PDFs with XLSX import/export.',
    tags: ['Go', 'PostgreSQL', 'Redis', 'Next.js', 'Kubernetes'],
    visual: 'batch',
  },
  {
    title: 'Nami Sea · GenAI Assistant',
    blurb:
      'Led the move from PoC to production for a RAG assistant with LangGraph multi-agent routing, cutting response latency by over 45% (about 15s to 7–8s) through Redis caching and backend optimization.',
    tags: ['TypeScript', 'NestJS', 'LangGraph', 'Pinecone', 'Redis'],
    visual: 'agent',
  },
  {
    title: 'Community Partner System',
    blurb:
      'Designed 2-tier and 4-tier referral systems for commission calculation across 200+ partners, with Neo4j hierarchy modeling and Elasticsearch reporting APIs.',
    tags: ['NestJS', 'Neo4j', 'Elasticsearch', 'MongoDB', 'MySQL'],
    visual: 'tree',
  },
];

export const experience: Job[] = [
  {
    period: 'Apr 2026 – Present',
    place: 'HD Fintech',
    role: 'Full-stack Engineer (Go, Next.js)',
    visual: 'blue-green',
    highlights: [
      'Built the batch payout flow end to end: multi-step wizard, tier-based 2FA approval, per-item wallet hold, and splitting of large orders into sub-orders.',
      'Designed bank account risk profiles with an auto-flag rules engine, N1/N2/N3 pay-in tiering, daily scan jobs, and admin hold/approval for risky payouts.',
      'Built admin and merchant analytics in 4 languages and tuned SQL, cutting one chart from 6.5s to 0.4s.',
      'Added real-time Telegram ops alerts, auto-retry for failed payouts, and a dedicated scheduler service on Kubernetes with blue-green zero-downtime deploys.',
    ],
  },
  {
    period: 'Apr 2024 – Mar 2026',
    place: 'Nami Foundation',
    role: 'Backend Engineer',
    highlights: [
      'Led Nami Sea (GenAI assistant) from PoC to production, standardizing RAG workflows and LangGraph multi-agent routing for tens of thousands of users.',
      'Cut response latency by over 45% (from about 15s to 7–8s) through Redis caching and backend optimization.',
      'Built an agent performance dashboard and analytics APIs, cutting debug time for agent workflows by over 70%.',
      'Designed 2-tier and 4-tier referral systems and Elasticsearch-based reporting APIs for 200+ partners.',
      'Built VIP-tier fee logic across 4 tiers and futures products, and scheduled jobs for daily staking interest with idempotency keys and safe retries.',
      'Built an internal CMS for Nami Exchange with monitoring and reporting modules, used by 5 teams.',
    ],
  },
];
