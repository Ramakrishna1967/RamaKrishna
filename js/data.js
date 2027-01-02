/* ============================================================
   Rama Krishna — AI Engineer
   Content imported from https://ramakrishna.runs-on.dev/
   Design, layout, shaders and interactions unchanged.
   ============================================================ */
window.SITE = {
  name: "Rama Krishna",
  role: "AI Engineer",
  city: "Remote, India",
  availability: "Open to work",
  email: "krish@shadowagents.online",
  heroLine1: "Software with a pulse.",
  heroLine2: "Quiet by design.",
  heroItalic: "design.",
  socials: [
    { label: "X / Twitter", url: "https://x.com/1967krish" },
    { label: "GitHub", url: "https://github.com/Ramakrishna1967" },
    { label: "LinkedIn", url: "https://linkedin.com/in/ramakrishna-d-" },
    { label: "SHADOW", url: "https://shadowagents.online/" },
    { label: "Microsoft Store", url: "https://apps.microsoft.com/detail/9P52N15720DG?hl=en-us&gl=US&ocid=pdpshare" }
  ],

  aboutStatement: "I build *systems* that don't get to fail quietly. Multi-agent orchestration, graph RAG, developer tools and production observability.",
  aboutLead: "Independent AI engineer · Remote, India. Founder of SHADOW, a local-first multi-agent platform for Windows.",
  aboutBody: "I build the full technical stack: the pipelines that coordinate agents, the graph retrieval that reads a codebase as structure, and the tracing, replay, cost tracking and retry handling that keep non-deterministic software debuggable outside the demo.",

  disciplines: [
    { n: "01", title: "Agent Systems", tag: "LangGraph · CrewAI" },
    { n: "02", title: "Graph RAG", tag: "Neo4j · Pinecone" },
    { n: "03", title: "Observability", tag: "OpenTelemetry · Tracing" },
    { n: "04", title: "Real-Time", tag: "WebSockets · Redis" },
    { n: "05", title: "Dev Tools", tag: "Python · TypeScript" }
  ],

  projects: [
    {
      number: "01",
      title: "SHADOW",
      type: "Platform — Windows",
      category: "Founder · Multi-Agent · Local-First",
      stack: "Windows · Multi-Agent · Local-First · Your Keys",
      year: "2026",
      summary: "SHADOW is a multi-agent platform for your PC. Deploy customized agents that plan, ask, act and report. Local-first, your keys — shipped on the Microsoft Store in 2026.",
      link: "https://shadowagents.online/",
      image: "assets/img/shadow.svg",
      gallery: [
        { src: "assets/img/shadow.svg", layout: "full", caption: "01 / DEPLOY — Spin up an agent from the orchestrator" },
        { src: "assets/img/shadow-b.svg", layout: "l", caption: "02 / CUSTOMIZE — Local-first, your keys" },
        { src: "assets/img/shadow.svg", layout: "r", caption: "03 / RUN & 04 / REPORT — Shipped on Microsoft Store" },
        { src: "assets/img/shadow-b.svg", layout: "full", caption: "Microsoft Store · shadowagents.online" }
      ]
    },
    {
      number: "02",
      title: "Oxly",
      type: "Agent observability platform",
      category: "Design & engineering",
      stack: "Python · LangGraph · CrewAI",
      year: "2026",
      summary: "Real-time distributed tracing, replay and cost analysis for non-deterministic agent swarms. Time Machine replay makes a failed run reproducible step by step.",
      link: "https://github.com/Ramakrishna1967/Oxly",
      image: "assets/img/oxly.svg",
      gallery: [
        { src: "assets/img/oxly.svg", layout: "full", caption: "OXLY / TRACE — Distributed spans for agent runs" },
        { src: "assets/img/oxly-b.svg", layout: "l", caption: "Time Machine step-by-step replay" },
        { src: "assets/img/oxly.svg", layout: "r", caption: "Token burn & security tracking" },
        { src: "assets/img/oxly-b.svg", layout: "full", caption: "Open source · GitHub" }
      ]
    },
    {
      number: "03",
      title: "Swarm",
      type: "Parallel coding agent orchestrator",
      category: "Design & engineering",
      stack: "Python · Tree-Sitter · Git",
      year: "2026",
      summary: "A dependency-free Python terminal orchestrator that runs coding agents on isolated git worktrees and catches interface contract conflicts before merge.",
      link: "https://github.com/Ramakrishna1967/Swarm",
      image: "assets/img/swarm.svg",
      gallery: [
        { src: "assets/img/swarm.svg", layout: "full", caption: "SWARM / CLI — Parallel worktree orchestration" },
        { src: "assets/img/swarm-b.svg", layout: "l", caption: "Pre-merge AST diff & contract checks" },
        { src: "assets/img/swarm.svg", layout: "r", caption: "Isolated git worktrees for every agent" },
        { src: "assets/img/swarm-b.svg", layout: "full", caption: "Open source · GitHub" }
      ]
    },
    {
      number: "04",
      title: "Construct",
      type: "Four-agent coding assistant",
      category: "Design & engineering",
      stack: "LangGraph · FastAPI · Docker",
      year: "2025",
      summary: "Supervisor-routed cyclic workflows with real-time token streaming, sandboxed execution, and Tree-Sitter intelligence behind every edit.",
      link: "https://github.com/Ramakrishna1967/Construct",
      image: "assets/img/construct.svg",
      gallery: [
        { src: "assets/img/construct.svg", layout: "full", caption: "CONSTRUCT / IDE — Supervisor-routed cyclic workflows" },
        { src: "assets/img/construct-b.svg", layout: "l", caption: "Sandboxed execution with Redis & Chroma" },
        { src: "assets/img/construct.svg", layout: "r", caption: "Real-time token streaming" },
        { src: "assets/img/construct-b.svg", layout: "full", caption: "Open source · GitHub" }
      ]
    },
    {
      number: "05",
      title: "CodeViz",
      type: "Automated knowledge graph & RAG",
      category: "Design & engineering",
      stack: "Neo4j · Tree-Sitter · Gemini",
      year: "2025",
      summary: "Any GitHub repository parsed into five node types and six relationships, queried through graph-aware RAG and answered with citations that jump to the line.",
      link: "https://github.com/Ramakrishna1967/CodeViz",
      image: "assets/img/codeviz.svg",
      gallery: [
        { src: "assets/img/codeviz.svg", layout: "full", caption: "CODEVIZ / MAP — ASTs parsed into knowledge graphs" },
        { src: "assets/img/codeviz-b.svg", layout: "l", caption: "Cypher traversal & graph-aware RAG" },
        { src: "assets/img/codeviz.svg", layout: "r", caption: "Line-accurate source citations" },
        { src: "assets/img/codeviz-b.svg", layout: "full", caption: "Open source · GitHub" }
      ]
    },
    {
      number: "06",
      title: "CrowdFlow",
      type: "Real-time simulation & AI rerouting",
      category: "Design & engineering",
      stack: "Python · Deck.gl · SmolLM2",
      year: "2025",
      summary: "Agent-based crowd simulation, bottleneck detection and AI-powered rerouting mission control for a Formula 1 circuit: sense, simulate, predict, explain.",
      link: "https://github.com/Ramakrishna1967/CrowdFlow",
      image: "assets/img/crowdflow.svg",
      gallery: [
        { src: "assets/img/crowdflow.svg", layout: "full", caption: "CROWD FLOW / LIVE — Real-time F1 crowd safety simulation" },
        { src: "assets/img/crowdflow-b.svg", layout: "l", caption: "Bottleneck detection & density prediction" },
        { src: "assets/img/crowdflow.svg", layout: "r", caption: "AI-powered rerouting mission control" },
        { src: "assets/img/crowdflow-b.svg", layout: "full", caption: "Open source · GitHub" }
      ]
    }
  ],

  awards: [
    { year: "2026", project: "SHADOW", org: "Microsoft Store", honor: "Shipped" },
    { year: "2026", project: "Oxly", org: "Open source", honor: "Agent observability" },
    { year: "2026", project: "Swarm", org: "Multi-agent", honor: "Parallel coding agents" },
    { year: "2026", project: "GitHub", org: "2,340 contributions", honor: "122-day longest streak · 265 active days" },
    { year: "2025", project: "CrowdFlow", org: "Real-time", honor: "F1 crowd safety" }
  ]
};
