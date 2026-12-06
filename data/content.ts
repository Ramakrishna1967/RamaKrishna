export type ProjectCategory = 'agents' | 'devtools' | 'graph' | 'realtime'

export interface Project {
  num: string
  title: string
  cat: ProjectCategory
  type: string
  date: string
  desc: string
  specs: string[]
  tags: string[]
  repoUrl: string
}

export const profile = {
  name: 'Rama Krishna',
  first: 'Rama',
  last: 'Krishna',
  role: 'AI Engineer',
  location: 'Remote · India',
  status: 'Available for impact roles',
  email: 'dumpetiiramakrishna@gmail.com',
  thesis:
    'I build systems that don\u2019t get to fail quietly \u2014 coding assistants that coordinate like a team, search that actually understands a codebase, and tools that watch production so nothing breaks unseen.',
  coda:
    'I care about what happens when things go wrong, because that\u2019s the only part that matters.',
  github: 'https://github.com/Ramakrishna1967',
  x: 'https://x.com/1967krish',
  linkedin: 'https://linkedin.com/in/ramakrishna-d-',
  shadow: 'https://shadowagents.online/',
  shadowStore: 'https://apps.microsoft.com/detail/9P52N15720DG?hl=en-us&gl=US&ocid=pdpshare'
}

export const nav = [
  { label: 'About', href: '#about' },
  { label: 'Projects', href: '#cases' },
  { label: 'Services', href: '#services' },
  { label: 'Team', href: '#team' },
  { label: 'Contact', href: '#contact' }
]

export const hero = {
  nameLines: ['RAMA', 'KRISHNA'],
  info: ['AI Engineer building systems', 'that don\u2019t fail quietly.'],
  info2: ['Multi-agent orchestration, graph RAG', 'and production observability.'],
  scroll: '(SCROLL)',
  indicator: '/01'
}

export const about = {
  indicator: '/02',
  label: 'THE STUDIO',
  slogan: 'Every system, from prototype to production.',
  headline:
    'I design and build AI systems that hold up when things go wrong. Multi-agent orchestrations that delegate like a team, retrieval that reads a codebase as structure, and the observability that makes non-deterministic software debuggable.',
  reelLabel: 'SHOWREEL',
  reelRange: '(2024 \u2014 2026)',
  reelCta: 'Play full showreel',
  focus: {
    indicator: '/03',
    label: 'FOCUS',
    paragraphs: [
      'I take full ownership of the technical side from first prototype to production. Getting involved early means pressure-testing the idea, working through constraints, and making the decisions that keep the build aligned with reality.',
      'Behind the interface, I put the same care into reliability, observability and maintainability \u2014 so the system works as well in everyday use as it does on launch day.'
    ]
  },
  records: {
    label: 'TRACK RECORD',
    items: [
      { label: 'Microsoft Store', value: 'SHADOW shipped', year: '2026' },
      { label: 'Open source', value: 'Oxly \u2014 agent observability', year: '2026' },
      { label: 'Multi-agent', value: 'Swarm \u2014 parallel coding agents', year: '2026' },
      { label: 'Real-time', value: 'CrowdFlow \u2014 F1 crowd safety', year: '2025' }
    ]
  }
}

export const marquee = [
  'Multi-agent systems',
  'Graph RAG',
  'Agent observability',
  'Developer tools',
  'Real-time systems',
  'Retrieval',
  'Production orchestration'
]

export const stats = [
  { value: '10', label: 'Selected systems shipped' },
  { value: '5+', label: 'Paying clients delivered' },
  { value: '24/7', label: 'Autonomous pipelines in production' },
  { value: '100%', label: 'Client retention' }
]

export const showreel = {
  duration: 24,
  chapters: [
    { at: 0, label: 'Agents in parallel', meta: 'SWARM / 2026' },
    { at: 4, label: 'Retrieval as structure', meta: 'CODEVIZ / 2025' },
    { at: 8, label: 'Nothing fails quietly', meta: 'OXLY / 2026' },
    { at: 12, label: 'Crowds, simulated', meta: 'CROWD FLOW / 2025' },
    { at: 16, label: 'An agent on your PC', meta: 'SHADOW / 2026' },
    { at: 20, label: 'Systems that hold', meta: 'RAMA KRISHNA / 2026' }
  ]
}

export interface CaseStudy {
  num: string
  title: string
  type: string
  year: string
  role: string
  desc: string
  tags: string[]
  url: string
  repo?: string
  art: 'trace' | 'parallel' | 'blocks' | 'graph' | 'flow' | 'shadow'
  thumbs: { label: string; tone: string }[]
}

export const cases: CaseStudy[] = [
  {
    num: '01',
    title: 'Oxly',
    type: 'Agent observability platform',
    year: '2026',
    role: 'Design & engineering',
    desc: 'Real-time distributed tracing, replay and cost analysis for non-deterministic agent swarms. Time Machine replay makes a failed run reproducible step by step.',
    tags: ['Python', 'LangGraph', 'CrewAI', 'OpenTelemetry'],
    url: 'https://github.com/Ramakrishna1967/Oxly',
    art: 'trace',
    thumbs: [
      { label: 'OXLY / TRACE', tone: 'teal' },
      { label: 'SPAN 04', tone: 'ink' },
      { label: 'TIME MACHINE', tone: 'paper' },
      { label: 'TOKEN BURN', tone: 'teal' },
      { label: 'SECURITY', tone: 'ink' },
      { label: 'REPLAY', tone: 'paper' },
      { label: 'LANGGRAPH', tone: 'teal' }
    ]
  },
  {
    num: '02',
    title: 'Swarm',
    type: 'Parallel coding agent orchestrator',
    year: '2026',
    role: 'Design & engineering',
    desc: 'A dependency-free Python terminal orchestrator that runs coding agents on isolated git worktrees and catches interface contract conflicts before merge.',
    tags: ['Python', 'Tree-Sitter', 'Git', 'Multi-Agent'],
    url: 'https://github.com/Ramakrishna1967/Swarm',
    art: 'parallel',
    thumbs: [
      { label: 'SWARM / CLI', tone: 'ink' },
      { label: 'WORKTREE 01', tone: 'teal' },
      { label: 'AST DIFF', tone: 'paper' },
      { label: 'MERGE GATE', tone: 'ink' },
      { label: 'AGENT B', tone: 'teal' },
      { label: 'AGENT C', tone: 'ink' },
      { label: 'CONTRACT', tone: 'paper' }
    ]
  },
  {
    num: '03',
    title: 'Construct',
    type: 'Four-agent coding assistant',
    year: '2025',
    role: 'Design & engineering',
    desc: 'Supervisor-routed cyclic workflows with real-time token streaming, sandboxed execution, and Tree-Sitter intelligence behind every edit.',
    tags: ['LangGraph', 'FastAPI', 'Docker', 'WebSockets'],
    url: 'https://github.com/Ramakrishna1967/Construct',
    art: 'blocks',
    thumbs: [
      { label: 'CONSTRUCT / IDE', tone: 'paper' },
      { label: 'SUPERVISOR', tone: 'ink' },
      { label: 'SANDBOX', tone: 'teal' },
      { label: 'STREAM', tone: 'ink' },
      { label: 'REDIS', tone: 'paper' },
      { label: 'CHROMA', tone: 'teal' },
      { label: 'PLAN', tone: 'ink' }
    ]
  },
  {
    num: '04',
    title: 'CodeViz',
    type: 'Automated knowledge graph & RAG',
    year: '2025',
    role: 'Design & engineering',
    desc: 'Any GitHub repository parsed into five node types and six relationships, queried through graph-aware RAG and answered with citations that jump to the line.',
    tags: ['Neo4j', 'Tree-Sitter', 'Gemini', 'React Flow'],
    url: 'https://github.com/Ramakrishna1967/CodeViz',
    art: 'graph',
    thumbs: [
      { label: 'CODEVIZ / MAP', tone: 'ink' },
      { label: 'NODE 248', tone: 'teal' },
      { label: 'CYPHER', tone: 'paper' },
      { label: 'CITATION', tone: 'ink' },
      { label: 'GEMINI', tone: 'teal' },
      { label: 'REACT FLOW', tone: 'paper' },
      { label: 'GRAPH', tone: 'ink' }
    ]
  },
  {
    num: '05',
    title: 'CrowdFlow',
    type: 'Real-time simulation & AI rerouting',
    year: '2025',
    role: 'Design & engineering',
    desc: 'Agent-based crowd simulation, bottleneck detection and AI-powered rerouting mission control for a Formula 1 circuit \u2014 sense, simulate, predict, explain.',
    tags: ['Python', 'Deck.gl', 'SmolLM2', 'FastAPI'],
    url: 'https://github.com/Ramakrishna1967/CrowdFlow',
    art: 'flow',
    thumbs: [
      { label: 'CROWD FLOW / LIVE', tone: 'teal' },
      { label: 'SECTOR 02', tone: 'ink' },
      { label: 'DENSITY', tone: 'paper' },
      { label: 'REROUTE', tone: 'ink' },
      { label: '17:42:08', tone: 'teal' },
      { label: 'AGENTS 4K', tone: 'paper' },
      { label: 'ALERT', tone: 'ink' }
    ]
  },
  {
    num: '06',
    title: 'SHADOW',
    type: 'Autonomous agents for Windows',
    year: '2026',
    role: 'Founder',
    desc: 'A desktop agent that plans, asks, acts and reports across native apps. Local execution, your own model keys, and a hard stop that always stays in reach.',
    tags: ['Windows', 'Agents', 'Local-first', 'Microsoft Store'],
    url: 'https://shadowagents.online/',
    repo: 'https://apps.microsoft.com/detail/9P52N15720DG?hl=en-us&gl=US&ocid=pdpshare',
    art: 'shadow',
    thumbs: [
      { label: 'SHADOW / OS', tone: 'ink' },
      { label: 'PLAN', tone: 'teal' },
      { label: 'ACT', tone: 'paper' },
      { label: 'REPORT', tone: 'ink' },
      { label: 'LOCAL KEYS', tone: 'teal' },
      { label: 'CTRL ALT ESC', tone: 'paper' },
      { label: 'STORE', tone: 'ink' }
    ]
  }
]

export const services = [
  {
    index: '01',
    title: 'AGENT SYSTEMS',
    body: 'Supervisor-routed and cyclic topologies that delegate like a team, with contract checks between agents so parallel work does not break at merge time.',
    items: ['LangGraph', 'CrewAI', 'MCP', 'Supervisor routing']
  },
  {
    index: '02',
    title: 'GRAPH RAG',
    body: 'Retrieval that treats a codebase as structure, not text: ASTs into graphs, vector similarity fused with graph traversal, citations that resolve to a line.',
    items: ['Neo4j', 'Pinecone', 'Tree-Sitter', 'RRF']
  },
  {
    index: '03',
    title: 'OBSERVABILITY',
    body: 'Instruments for non-deterministic software: traces for every run, replay for agent trajectories, cost tracking and pre-merge AST diffing.',
    items: ['OpenTelemetry', 'Tracing', 'Replay', 'Cost tracking']
  },
  {
    index: '04',
    title: 'REAL-TIME',
    body: 'WebSockets, queues and schedulers behind every demo. Conditional routing, self-healing nodes and cron jobs that keep running after the demo ends.',
    items: ['WebSockets', 'Redis', 'Postgres', 'Deck.gl']
  },
  {
    index: '05',
    title: 'DEV TOOLS',
    body: 'The instruments I wish existed. CLIs, dashboards and developer surfaces built with the same care as the product they support.',
    items: ['Python', 'TypeScript', 'FastAPI', 'React']
  }
]

export const team = {
  intro:
    'One engineer, an autonomous agent, and an open-source body of work. I build the systems, ship them, then build the tools that watch them.',
  members: [
    {
      name: 'RAMA KRISHNA',
      role: 'Founder · AI Engineer',
      line: 'Multi-agent systems, graph retrieval and production observability.',
      link: 'mailto:dumpetiiramakrishna@gmail.com',
      linkLabel: 'Email',
      tone: 'rama'
    },
    {
      name: 'SHADOW',
      role: 'Autonomous agent · Windows',
      line: 'Plans, asks, acts and reports across your desktop. Local-first, your keys.',
      link: 'https://shadowagents.online/',
      linkLabel: 'shadowagents.online',
      tone: 'shadow'
    },
    {
      name: 'OPEN SOURCE',
      role: '10 systems · Public by default',
      line: 'Oxly, Swarm, Construct, CodeViz, CrowdFlow \u2014 built in the open.',
      link: 'https://github.com/Ramakrishna1967',
      linkLabel: 'GitHub',
      tone: 'open'
    }
  ]
}

export const footer = {
  indicator: '/06',
  label: 'CONTACT',
  brand: 'RAMA KRISHNA',
  heading: ['Got a project in mind?', 'Let\u2019s build it together.'],
  emailLabel: 'E:',
  nav: [
    { label: 'Intro', href: '#hero' },
    { label: 'About', href: '#about' },
    { label: 'Projects', href: '#cases' },
    { label: 'Services', href: '#services' },
    { label: 'Team', href: '#team' }
  ],
  socials: [
    { label: 'GitHub', href: 'https://github.com/Ramakrishna1967' },
    { label: 'X / Twitter', href: 'https://x.com/1967krish' },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/ramakrishna-d-' },
    { label: 'SHADOW', href: 'https://shadowagents.online/' },
    { label: 'Microsoft Store', href: 'https://apps.microsoft.com/detail/9P52N15720DG?hl=en-us&gl=US&ocid=pdpshare' }
  ],
  credits: 'AI Engineer \u00b7 Built with Nuxt & Three.js',
  copyright: '\u00a9 Rama Krishna 2026'
}

export const projects: Project[] = [
  {
    num: '01',
    title: 'Oxly',
    cat: 'devtools',
    type: 'Agent observability platform',
    date: 'Feb 2026',
    desc: 'Open-source observability platform for AI agents providing real-time distributed tracing, offline storage, cost tracking, security analysis, and step-by-step Time Machine replay for LangGraph, CrewAI and custom Python agents.',
    specs: [
      'Real-time distributed tracing and execution step telemetry across agent swarms',
      'Step-by-step Time Machine replay to debug non-deterministic agent trajectories',
      'Cost tracking, token burn monitoring and automated prompt-injection scanning',
      'Zero-friction integration for LangGraph, CrewAI and native Python agents'
    ],
    tags: ['Python', 'LangGraph', 'CrewAI', 'Observability', 'Telemetry', 'Security'],
    repoUrl: 'https://github.com/Ramakrishna1967/Oxly'
  },
  {
    num: '02',
    title: 'Swarm',
    cat: 'devtools',
    type: 'Parallel coding agent orchestrator',
    date: 'Jan 2026',
    desc: 'Dependency-free Python terminal orchestrator for parallel AI coding agents on isolated git worktrees that detects in-flight interface contract conflicts via AST diffing before merge.',
    specs: [
      'Diffs function shapes via Tree-Sitter / AST rather than text to catch silent signature breakage live',
      'Spawns and monitors parallel coding agents across isolated git worktrees concurrently',
      'Zero external runtime dependencies \u2014 100% Python standard library',
      'Pre-merge contract validation preventing runtime integration breakage'
    ],
    tags: ['Python', 'AST Diffing', 'Git Worktrees', 'Multi-Agent', 'CLI'],
    repoUrl: 'https://github.com/Ramakrishna1967/Swarm'
  },
  {
    num: '03',
    title: 'Oracle',
    cat: 'agents',
    type: 'Autonomous Slack SRE agent',
    date: 'Jan 2026',
    desc: 'Autonomous, real-time Slack agent that acts like an invisible 24/7 Site Reliability Engineer. Detects scattered issue patterns across channels, cross-references via MCP and alerts before incidents escalate.',
    specs: [
      'Real-time event stream monitoring across scattered Slack workspace channels',
      'Cross-system context enrichment using MCP with GitHub and Jira',
      'Bayesian threat level scoring and silent structured DM delivery to on-call engineers',
      'Pre-incident escalation prevention and autonomous post-mortem drafting'
    ],
    tags: ['TypeScript', 'Slack API', 'MCP', 'Incident SRE', 'Real-Time'],
    repoUrl: 'https://github.com/Ramakrishna1967/Oracle'
  },
  {
    num: '04',
    title: 'Arena',
    cat: 'agents',
    type: 'Multi-provider agent CLI',
    date: 'Dec 2025',
    desc: 'Multi-provider agent CLI where autonomous agents level up from real usage without weight fine-tuning \u2014 capability growth through prompt and strategy evolution plus mined skill files.',
    specs: [
      'Multi-provider LLM support (Anthropic, OpenAI, local models) in a unified CLI',
      'Autonomous capability evolution through runtime reflection and mined skill synthesis',
      'No GPU weight fine-tuning required \u2014 pure dynamic context adaptation',
      'Persistent agent memory and battle-tested execution strategies'
    ],
    tags: ['TypeScript', 'CLI', 'Multi-Provider', 'Agent Evolution', 'Skills Mining'],
    repoUrl: 'https://github.com/Ramakrishna1967/Arena'
  },
  {
    num: '05',
    title: 'Construct',
    cat: 'agents',
    type: 'Four-agent coding assistant',
    date: 'Oct 2025',
    desc: 'A four-agent coding assistant with supervisor-routed cyclic workflows and real-time WebSocket token streaming, autonomously delegating tasks across specialist agents.',
    specs: [
      'Supervisor-routed cyclic workflows with real-time WebSocket token streaming',
      'Sandboxed Docker execution with CPU and memory limits plus Tree-Sitter AST intelligence',
      'Redis connection pooling for cross-session state and ChromaDB vector retrieval',
      'Production reliability: LLM/Redis retries, path validation and structured JSON logging'
    ],
    tags: ['LangGraph', 'FastAPI', 'Docker', 'Redis', 'Tree-Sitter', 'ChromaDB', 'WebSockets'],
    repoUrl: 'https://github.com/Ramakrishna1967/Construct'
  },
  {
    num: '06',
    title: 'CodeViz',
    cat: 'graph',
    type: 'Automated knowledge graph & RAG',
    date: 'Aug 2025',
    desc: 'An automated knowledge graph pipeline using Tree-Sitter and Neo4j that parses any GitHub repo across three languages into five node types and six relationship types with zero manual labeling.',
    specs: [
      'Parses any GitHub repo across three languages into five node and six relationship types',
      'Graph-aware RAG using Neo4j Cypher and Gemini 2 Pro across six REST endpoints',
      'Live interactive repository graph visualization powered by React Flow',
      'Citation grounding that turns file-and-line references into jump-to-source links'
    ],
    tags: ['Neo4j', 'Tree-Sitter', 'FastAPI', 'Gemini 2 Pro', 'React Flow', 'Cypher'],
    repoUrl: 'https://github.com/Ramakrishna1967/CodeViz'
  },
  {
    num: '07',
    title: 'GitGraph',
    cat: 'graph',
    type: 'Hybrid vector & graph search',
    date: 'Dec 2025',
    desc: 'Hybrid search combining Pinecone vector similarity, Neo4j Cypher graph traversal and Reciprocal Rank Fusion returning sub-three-second ranked results over 200K+ nodes and 400K relationships.',
    specs: [
      'Sub-three-second ranked results over 200K+ nodes and 400K relationships with RRF',
      'LangGraph cyclic retry logic below a 0.7 confidence threshold for ambiguous queries',
      'Zero-cost production on Streamlit Cloud, Pinecone Serverless, Neo4j Aura and GitHub Actions'
    ],
    tags: ['LangGraph', 'Pinecone', 'Neo4j', 'Streamlit', 'GitHub Actions', 'RRF'],
    repoUrl: 'https://github.com/Ramakrishna1967/GitGraph'
  },
  {
    num: '08',
    title: 'ScamSense',
    cat: 'agents',
    type: 'Five-agent fraud classifier',
    date: 'Jan 2026',
    desc: 'A five-agent pipeline with parallel sub-steps using LangGraph and Gemini 2 Pro that classifies fraudulent messages across three risk tiers in under two seconds.',
    specs: [
      'Classifies fraudulent messages across three risk tiers in under two seconds',
      'FastAPI, PostgreSQL via Supabase and Redis pub/sub serving seven endpoints',
      'Live WebSocket monitoring dashboard with graceful degradation under surges',
      'Elasticsearch vector matching with keyword fallback for partial-failure uptime'
    ],
    tags: ['LangGraph', 'Gemini 2 Pro', 'Elasticsearch', 'FastAPI', 'PostgreSQL', 'Redis', 'Supabase'],
    repoUrl: 'https://github.com/Ramakrishna1967/ScamSense'
  },
  {
    num: '09',
    title: 'CrowdFlow',
    cat: 'realtime',
    type: 'Real-time simulation & AI rerouting',
    date: 'Nov 2025',
    desc: 'Real-time crowd simulation, bottleneck detection and AI-powered rerouting mission control with agent-based modeling, Deck.gl WebGL rendering and SmolLM2.',
    specs: [
      'Agent-based crowd simulation with numpy and a high-performance Deck.gl WebGL layer',
      'Sub-two-second closed loop: sense, simulate, predict, optimise, explain',
      'Natural-language operator alerts powered by SmolLM2-1.7B-Instruct',
      'Built for F1 Grand Prix circuit crowd safety and density optimisation'
    ],
    tags: ['Python', 'Deck.gl', 'Agent-Based Modeling', 'HuggingFace', 'FastAPI', 'WebGL'],
    repoUrl: 'https://github.com/Ramakrishna1967/CrowdFlow'
  },
  {
    num: '10',
    title: 'EchoMind',
    cat: 'realtime',
    type: 'Autonomous creator operating system',
    date: 'Oct 2025',
    desc: 'An autonomous AI creator operating system that ingests a digital existence, writes in the creator\u2019s voice, negotiates collaborations and manages inbound deal flow.',
    specs: [
      'Deep stylistic persona embedding matching the creator\u2019s authentic tone of voice',
      'Automated multi-platform content scheduling and audience engagement tracking',
      'Autonomous inbound deal triage and contract parameter negotiation',
      'TypeScript 5.8 strict typing with a resilient event-driven architecture'
    ],
    tags: ['TypeScript', 'Multi-Agent OS', 'Creator Tooling', 'Automation', 'LLMs'],
    repoUrl: 'https://github.com/Ramakrishna1967/Echomind'
  }
]

export const filters = [
  { label: 'All', value: 'all' },
  { label: 'Agents', value: 'agents' },
  { label: 'DevTools', value: 'devtools' },
  { label: 'Graph', value: 'graph' },
  { label: 'Real-time', value: 'realtime' }
]

export const experience = {
  role: 'AI Engineer',
  company: 'Fosssync',
  meta: 'Remote · Sep 2025 — Present',
  points: [
    {
      head: 'End-to-end agent workflows',
      body: 'Architected autonomous pipelines for 5+ paying clients using n8n, Gemini and OpenAI APIs \u2014 automating lead generation, outreach and data processing across e-commerce and SaaS businesses.'
    },
    {
      head: 'Production-grade orchestration',
      body: 'Deployed systems with conditional routing, cron scheduling and self-healing error recovery running 24/7, removing 20+ hours of manual operations per client every week.'
    },
    {
      head: 'Full lifecycle ownership',
      body: 'Ran delivery from requirements gathering to deployment while holding a 100% client retention rate across every engagement.'
    }
  ],
  stack: ['n8n', 'Gemini API', 'OpenAI API', 'Autonomous Agents', 'Cron Scheduling', 'Self-Healing Nodes', 'Workflow Automation']
}

export const timeline = [
  { year: '2026', title: 'Founder · SHADOW', body: 'Desktop agents for Windows that plan, ask, act and report \u2014 shipped on the Microsoft Store.' },
  { year: '2025', title: 'AI Engineer · Fosssync', body: 'Autonomous client pipelines, production orchestration and full-lifecycle delivery.' },
  { year: '2024', title: 'B.S. Computer Science', body: 'KLR College of Engineering & Technology. Distributed systems, databases, graph theory.' }
]
