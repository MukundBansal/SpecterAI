export type Language = "en" | "hi";

export const translations = {
  en: {
    // Common & Nav
    brand: "SpecterAI",
    nav: {
      home: "Home",
      features: "Features",
      about: "About",
      contact: "Contact",
      dashboard: "Dashboard ↗",
      logOut: "Log Out",
      logIn: "Log In",
      getStarted: "Get Started",
      rights: "All rights reserved.",
    },
    lang: {
      label: "Language",
      english: "English",
      hindi: "हिन्दी",
      switchAria: "Switch language between English and Hindi",
    },

    // Home page
    home: {
      watermark: "LAWYER",
      heroTitle1: "High Quality Legal",
      heroTitle2: "Intelligence",
      heroLeft1: "Specialist AI-powered Legal",
      heroLeft2: "Intelligence and Compliance Tools.",
      heroRight:
        "Our platform leverages over 60 years of combined legal knowledge. We have powered compliance research for over 10,000 legal queries.",
      practiceTitle1: "The Area Where We",
      practiceTitle2: "Practise Law",
      practiceSub:
        "We offer a wide range of services to our customers and we go the extra length to make sure justice is served.",
      bizTitle: "Business Law",
      bizDesc:
        "There are various forms of legal business entities ranging from the sole trader.",
      crimTitle: "Criminal Law",
      crimDesc:
        "Criminal law is the body of law that relates to crime. Conduct perceived as threatening, harmful.",
      famTitle: "Family Law",
      famDesc:
        "Family law is a legal practice area that focuses on issues involving family relationships.",
      attorneysTitle1: "Meet Your Always-On",
      attorneysTitle2: "AI Legal Assistant",
      attorneysSubTitle: "Legal Expert on Demand",
      attorneysDesc:
        "Get instant, reliable legal guidance 24/7. Our AI assistant has been trained on the most comprehensive legal database, providing you with accurate insights for every scenario.",
      learnMore: "Learn More",
      statSolution: "Legal Solution",
      statSuccess: "Project Success",
      statDone: "Project Done",
      benefitsTitle1: "What Benefits",
      benefitsTitle2: "Will You Get",
      benefitsTitle3: "From Us?",
      benefitsDesc:
        "We provide high quality law service for you with best integrated people.",
      benefit1Title: "Legal representation",
      benefit1Desc:
        "This can include criminal defence, civil litigation, and various legal negotiations.",
      benefit2Title: "Allegations",
      benefit2Desc: "You have a right to know every detail of the allegations.",
      benefit3Title: "Support",
      benefit3Desc:
        "Our team is available 24/7 to provide help and guidance.",
      ctaTitle: "Need Legal Assistance?",
      contactUs: "Contact Us",
      letsTalk: "Let's Talk",
    },

    // Features page
    features: {
      badge: "Platform Capabilities",
      heroTitle: "Legal Intelligence Engineered for Precision",
      heroSubtitle:
        "From encrypted matter vaults to Indian statutory RAG and multi-step compliance workflows, SpecterAI unifies every stage of legal research and contract analysis.",
      openWorkspace: "Open Workspace",
      getStarted: "Get Started",
      requestDemo: "Request Demo",
      previewLabel: "Preview",
      openPrefix: "Open",
      tryPrefix: "Try",
      whyLabel: "Why SpecterAI",
      whyTitle: "Everything Legal Teams Need in One Workspace",
      ctaBadge: "Start Today",
      ctaTitle: "Bring AI Legal Clarity to Your Organization",
      ctaDesc:
        "Create a private workspace in seconds or speak with our team about enterprise onboarding.",
      goToDashboard: "Go to Dashboard",
      createAccount: "Create Account",
      modules: [
        {
          id: "assistant",
          label: "Assistant",
          badge: "Cited Legal Q&A",
          title: "AI Legal Assistant",
          summary:
            "Ask complex legal and compliance questions grounded in your uploaded Vault files and Indian statutory corpus, with persistent conversation threads and source citations.",
          route: "/assistant",
          highlights: [
            "Scoped Q&A across specific Vault projects or full workspace",
            "Source-cited answers backed by Indian statutes & uploaded contracts",
            "Multi-turn thread history with instant context switching",
            "Fast synthesis powered by Groq LLM inference",
          ],
          previewTitle: "Thread: Series A Indemnity Review",
          previewSubtitle: "Grounded in Vault · MSA_Vendor_2026.pdf",
          previewItems: [
            {
              title: "Section 73 & 74 — Indian Contract Act, 1872",
              meta: "Statutory cap & liquidated damages enforceability",
              status: "Cited",
            },
            {
              title: "Clause 8.2 — Limitation of Liability",
              meta: "1-month fee cap flagged below standard 12-month floor",
              status: "Risk Flag",
            },
            {
              title: "Clause 15 — Governing Law & Seat",
              meta: "Foreign seat vs. domestic arbitration enforceability",
              status: "Reviewed",
            },
          ],
        },
        {
          id: "vault",
          label: "Vault",
          badge: "Document Dossiers",
          title: "Encrypted Legal Vault",
          summary:
            "Organize matter files into isolated project dossiers. Upload PDFs, Word documents, and text records with automatic text extraction, LLM type classification, and vector indexing.",
          route: "/vault",
          highlights: [
            "Matter-based projects with private workspace isolation",
            "Automatic PDF, DOCX, DOC, and TXT parsing on upload",
            "Auto-tagging across Contracts, Governance, Employment & Tax",
            "Interactive frosted dossier inspection and instant file search",
          ],
          previewTitle: "Dossier: NeoScale Diligence Room",
          previewSubtitle: "4 indexed files · Auto-classified",
          previewItems: [
            {
              title: "Shareholders_Agreement_Final.pdf",
              meta: "Corporate Governance · Extracted & indexed",
              status: "Contracts",
            },
            {
              title: "Form_PAS3_Allotment_RoC.pdf",
              meta: "Statutory Filing · Companies Act 2013",
              status: "Regulatory",
            },
            {
              title: "ESOP_Trust_Deed_2025.docx",
              meta: "Employment · Vesting & grant schedule",
              status: "Employment",
            },
          ],
        },
        {
          id: "knowledge",
          label: "Knowledge",
          badge: "Indian Law Corpus",
          title: "Statutory Knowledge Base",
          summary:
            "Search across curated Indian statutory frameworks—IPC, CrPC, Indian Contract Act, Companies Act 2013, Constitution, and NI Act—or ingest custom internal legal playbooks.",
          route: "/knowledge",
          highlights: [
            "Full-text & semantic search over Indian legal corpus",
            "One-click sample queries for common statutory sections",
            "Add custom jurisdiction notes, memos, and precedents",
            "Live corpus statistics and source management",
          ],
          previewTitle: "Query: Section 166 Companies Act, 2013",
          previewSubtitle: "Jurisdiction: India · Statutory Reference",
          previewItems: [
            {
              title: "Fiduciary Duties of Directors",
              meta: "Act in good faith to promote objects of the company",
              status: "Sec 166(2)",
            },
            {
              title: "Duty of Reasonable Care & Skill",
              meta: "Independent judgment and avoidance of undue gain",
              status: "Sec 166(3)",
            },
            {
              title: "Conflict of Interest Prohibition",
              meta: "Penalty between ₹1,00,000 and ₹5,00,000 for contravention",
              status: "Sec 166(7)",
            },
          ],
        },
        {
          id: "workflows",
          label: "Workflows",
          badge: "Multi-Step Pipelines",
          title: "Automated Legal Workflows",
          summary:
            "Run structured, repeatable legal analysis pipelines—from clause-by-clause Contract Review to Companies Act Due Diligence Checklists and SEBI/RBI/DPDP Compliance Audits.",
          route: "/workflows",
          highlights: [
            "Pre-built templates for Contracts, M&A Diligence & Compliance",
            "Configurable multi-step blocks with custom focus prompts",
            "Executive-ready markdown reports generated per run",
            "Full run history and audit trail across your workspace",
          ],
          previewTitle: "Pipeline: DPDP Act 2023 Compliance Audit",
          previewSubtitle: "3-stage workflow execution",
          previewItems: [
            {
              title: "Step 1 · Regulatory Framework",
              meta: "Scope: Consent Notices, Fiduciary Duties & Transfers",
              status: "Complete",
            },
            {
              title: "Step 2 · Gap Analyzer",
              meta: "Scanned 14 clauses against MeitY rule requirements",
              status: "Complete",
            },
            {
              title: "Step 3 · Compliance Scorecard",
              meta: "2 remediation items · Executive report exported",
              status: "Ready",
            },
          ],
        },
        {
          id: "contracts",
          label: "Command Center",
          badge: "Telemetry & Playbooks",
          title: "Playbooks & Command Center",
          summary:
            "Define custom contract review playbooks, populate structured Review Tables across Vault documents, and track workspace-wide legal activity in real time.",
          route: "/dashboard",
          highlights: [
            "Custom rule playbooks with automated verdict logic",
            "Structured extraction into multi-column Review Tables",
            "Real-time metrics for documents, threads, and workflow runs",
            "Audit event feed for team accountability",
          ],
          previewTitle: "Workspace Telemetry",
          previewSubtitle: "Live operational overview",
          previewItems: [
            {
              title: "Playbook Pass Rate",
              meta: "Automated clause checks against internal standards",
              status: "Tracked",
            },
            {
              title: "Review Table Extraction",
              meta: "Governing law, indemnity caps & renewal terms",
              status: "Structured",
            },
            {
              title: "Workspace Audit Log",
              meta: "Uploads, workflow runs & research events logged",
              status: "Live",
            },
          ],
        },
      ],
      capabilities: [
        {
          title: "Grounded in Indian Law",
          description:
            "Purpose-built around Indian statutes—Companies Act 2013, Indian Contract Act 1872, DPDP Act 2023, SEBI LODR, RBI FEMA, and CrPC/IPC.",
        },
        {
          title: "Workspace Isolation",
          description:
            "Every organization operates inside its own authenticated workspace with JWT-secured APIs and isolated Vault document collections.",
        },
        {
          title: "Instant Document Ingestion",
          description:
            "Upload PDF, DOCX, or plain-text agreements and immediately extract text, auto-classify document types, and query inside Assistant.",
        },
        {
          title: "Structured Review Tables",
          description:
            "Turn dozens of unstructured contracts into comparable rows and columns for diligence, renewal tracking, and liability audits.",
        },
        {
          title: "Zero-Fluff Synthesis",
          description:
            "Clear legal memos and risk flags formatted cleanly with citations—built for founders, in-house counsel, and compliance teams.",
        },
        {
          title: "Composable Workflows",
          description:
            "Start from battle-tested legal templates or assemble custom multi-step workflows tailored to your firm's review standards.",
        },
      ],
    },

    // About page
    about: {
      badge: "About SpecterAI",
      heroTitle: "Institutional Legal Intelligence for Growing India",
      heroP1:
        "SpecterAI was built to close the gap between fast-moving Indian startups, MSMEs, and the complex regulatory and contractual landscape they navigate every day.",
      heroP2:
        "By uniting Retrieval-Augmented Generation over Indian statutes with private document Vaults and automated legal workflows, we help founders, compliance leads, and legal teams move from raw clauses to verified answers in minutes.",
      exploreFeatures: "Explore Features",
      talkToTeam: "Talk to Our Team",
      cardBadge: "Always-On Legal Desk",
      cardText: "Grounded in Indian statutory & contract law",
      metrics: [
        { value: "60+ yrs", label: "Combined legal & statutory reference depth" },
        { value: "10,000+", label: "Compliance & contract queries powered" },
        { value: "24/7", label: "Always-on AI legal workspace availability" },
      ],
      principlesLabel: "Our Principles",
      principlesTitle: "Built Around Trust, Rigor, and Jurisdiction",
      principles: [
        {
          title: "Citation-First Research",
          description:
            "Every insight is anchored to Indian statutory sections, regulatory circulars, or exact clauses inside your uploaded Vault documents—never ungrounded guesswork.",
        },
        {
          title: "Privileged by Design",
          description:
            "Each organization operates inside an isolated workspace with private document vaults, scoped retrieval, and encrypted transport.",
        },
        {
          title: "Built for Indian Practice",
          description:
            "Tuned around Indian corporate, commercial, employment, and data-protection law so startups and MSMEs get locally accurate guidance.",
        },
      ],
      domainLabel: "Domain Coverage",
      domainTitle: "Indian Legal & Regulatory Scope",
      domainSub:
        "Every workspace pairs your private contracts with structured Indian legal knowledge across four core practice pillars.",
      frameworks: [
        {
          title: "Corporate & Governance",
          statutes: "Companies Act 2013 · RoC Filings · Board & SHA Audits",
          detail:
            "Streamline diligence on share allotments, PAS-3 filings, director duties under Section 166, and cap-table governance.",
        },
        {
          title: "Commercial Contracts",
          statutes: "Indian Contract Act 1872 · MSAs · Vendor & SaaS Terms",
          detail:
            "Identify liability caps, one-sided termination clauses, indemnity imbalances, and foreign-seat arbitration risks in seconds.",
        },
        {
          title: "Data & Digital Regulation",
          statutes: "DPDP Act 2023 · IT Act · Consent & Cross-Border Rules",
          detail:
            "Audit privacy notices, data fiduciary obligations, and vendor processing addenda against evolving Indian rules.",
        },
        {
          title: "Regulatory & Financial",
          statutes: "SEBI LODR · RBI FEMA · Negotiable Instruments Act",
          detail:
            "Accelerate compliance reviews across statutory notices, cheque dishonour remedies under Section 138, and FEMA reporting.",
        },
      ],
      howLabel: "How SpecterAI Works",
      howTitle: "From Raw Agreements to Actionable Clarity",
      steps: [
        {
          step: "01",
          title: "Ingest & Organize",
          description:
            "Upload PDFs, Word contracts, and statutory memos into matter-specific Vault projects with automated parsing and classification.",
        },
        {
          step: "02",
          title: "Ground & Analyze",
          description:
            "Pair your private records with our Indian legal corpus to run cited research threads, playbook checks, and compliance audits.",
        },
        {
          step: "03",
          title: "Review & Act",
          description:
            "Surface flagged clauses, structured Review Tables, and executive workflow reports ready for founders and legal counsel.",
        },
      ],
      teamLabel: "Our Team",
      teamTitle: "The Builders Behind SpecterAI",
      teamSub:
        "Designed and engineered to make Indian legal research and contract compliance faster, clearer, and accessible.",
      team: [
        {
          name: "Kavya Gujral",
          initials: "KG",
          email: "kavya8543.beaift24@chitkara.edu.in",
        },
        {
          name: "Mukund Bansal",
          initials: "MB",
          email: "mukund8605.beaift24@chitkara.edu.in",
        },
        {
          name: "Madhav Mehta",
          initials: "MM",
          email: "madhav8549.beaift24@chitkara.edu.in",
        },
      ],
      ctaBadge: "Get Started",
      ctaTitle: "Ready to Transform How Your Team Researches Law?",
      ctaDesc:
        "Launch your SpecterAI workspace or reach out for a tailored walkthrough with our team.",
      openDashboard: "Open Dashboard",
      createWorkspace: "Create Workspace",
    },

    // Contact page
    contact: {
      subtitle: "Contact SpecterAI",
      title: "Need Legal Assistance?",
      description:
        "Questions about Indian regulatory research, contract intelligence, or enterprise onboarding? Reach out and our team will assist you.",
      letsTalk: "Let's Talk",
      talkDesc:
        "Connect with our Indian legal intelligence & compliance desk via any channel below. We typically reply within one business day.",
      formTitle: "Send a message",
      formSubtitle:
        "Share your compliance, contract analysis, or enterprise inquiry and we'll get back to you promptly.",
      receivedTitle: "Inquiry received",
      receivedPrefix: "Thank you,",
      receivedMiddle: "Our SpecterAI team will reply to",
      receivedSuffix: "within one business day. For urgent matters, email",
      sendAnother: "Send another message",
      fullName: "Full Name",
      fullNamePh: "Aarav Sharma",
      company: "Company / Firm",
      companyPh: "Acme Ventures Pvt. Ltd.",
      workEmail: "Work Email",
      workEmailPh: "aarav@company.in",
      message: "Message",
      messagePh:
        "Tell us about your compliance research or contract review needs...",
      submit: "Submit",
    },

    // Login & AuthModal
    auth: {
      leftLabel: "Indian Legal Intelligence",
      leftHeadline: "Precision compliance research & contract analysis.",
      signIn: "Sign in",
      signUp: "Sign up",
      signInSub: "Welcome back! Please sign in to continue",
      signUpSub: "Create your SpecterAI legal workspace",
      continueGoogle: "Continue with Google",
      orSignInEmail: "or sign in with email",
      orSignUpEmail: "or sign up with email",
      googleNotice:
        "Google sign-in is not configured yet. Please continue with email and password.",
      forgotNotice:
        "Need to reset your password? Reach out to mukund8605.beaift24@chitkara.edu.in for assistance.",
      contactSupport: "Contact support",
      fullNamePh: "Full name",
      workspacePh: "Workspace name",
      emailPh: "Email id",
      passwordPh: "Password",
      rememberMe: "Remember me",
      forgotPassword: "Forgot password?",
      signingIn: "Signing in...",
      creatingAccount: "Creating account...",
      loginBtn: "Login",
      createAccountBtn: "Create Account",
      noAccount: "Don't have an account?",
      hasAccount: "Already have an account?",
      modalWelcome: "Welcome Back",
      modalCreate: "Create Account",
      modalSubLogin: "Sign in to continue to SpecterAI",
      modalSubRegister: "Get started with SpecterAI",
      fullNameLabel: "Full Name",
      workspaceLabel: "Workspace Name",
      emailLabel: "Email",
      passwordLabel: "Password",
      pleaseWait: "Please wait...",
      signInBtn: "Sign In",
    },

    // Sidebar
    sidebar: {
      search: "Search",
      newThread: "New Thread",
      assistant: "Assistant",
      vaults: "Vaults",
      knowledge: "Knowledge",
      commandCenter: "Command Center",
      workflows: "Workflows",
      calendar: "Compliance Calendar",
      spaces: "Spaces",
      noProjects: "No projects yet",
      settings: "Settings",
      logOut: "Log Out",
      logIn: "Log In",
    },

    // Vault & VaultProject
    vault: {
      title: "Vault",
      projectSingular: "project",
      projectPlural: "projects",
      newProject: "New Project",
      projectNamePh: "Project name",
      cancel: "Cancel",
      creating: "Creating…",
      create: "Create",
      projectsTitle: "Projects",
      searchPh: "Search",
      refresh: "⟳ Refresh",
      loadingProjects: "Loading projects…",
      emptyProjects: "No projects yet. Create your first project to get started.",
      noMatchProjects: "No projects match your search.",
      colName: "Name",
      colType: "Type",
      colFiles: "Files",
      colCreated: "Created",
      colCategory: "Category",
      colUploaded: "Uploaded",
      deleteBtn: "Delete",
      confirmDeleteProject: "Delete this project and all its documents?",
      dossierSubtitleEmpty: "Confidential Legal Archive",
      dossierFooter: "Privileged & Encrypted",
      openDossier: "Open vault dossier",
      closeDossier: "Close vault dossier",
      matterPrefix: "Matter",
      noFilesYet: "No files uploaded yet",
      clickToOpen: "Click to open project",
      uploadFile: "Upload File",
      uploading: "Uploading…",
      documentsTitle: "Documents",
      loadingProject: "Loading project…",
      emptyDocs: "No documents yet. Upload your first file to get started.",
      noMatchDocs: "No documents match your search.",
      confirmDeleteDoc: "Delete this document?",
      fileSingular: "file",
      filePlural: "files",
      starterMatters: [
        {
          code: "Template 01",
          title: "MSA & Vendor Contracts",
          detail: "Click to create project",
          badge: "Contracts",
          previewLines: [
            "Master Services Agreement",
            "Data Processing Addendum",
            "Indemnity & Liability Caps",
            "Termination & SLA Schedule",
          ],
        },
        {
          code: "Template 02",
          title: "Corporate & Cap Table",
          detail: "Click to create project",
          badge: "Governance",
          previewLines: [
            "Shareholders' Agreement",
            "Board & EGM Resolutions",
            "ROC Compliance Filings",
            "Articles of Association",
          ],
        },
        {
          code: "Template 03",
          title: "Employment & ESOPs",
          detail: "Click to create project",
          badge: "Employment",
          previewLines: [
            "Executive Employment Deed",
            "ESOP Plan & Grant Letters",
            "IP Assignment & NDA",
            "Non-Solicit Covenants",
          ],
        },
        {
          code: "Template 04",
          title: "Regulatory Filings",
          detail: "Click to create project",
          badge: "Regulatory",
          previewLines: [
            "DPDP Act Consent Notice",
            "FEMA / RBI Reporting",
            "GST & Tax Assessments",
            "Sectoral License Dossier",
          ],
        },
      ],
    },

    // Knowledge
    knowledge: {
      title: "Knowledge Base",
      subtitle:
        "Statutory legal corpus, precedents, and firm-specific uploaded knowledge.",
      addSource: "Add Source",
      corpusTitle: "Indian Law Statutory & Precedent Corpus",
      recordsActive: "Records Active",
      corpusDesc:
        "Comprehensive full-text searchable corpus powered by BM25 retrieval and vector embeddings. Covers Indian statutory provisions, landmark judgments, and legal reasoning.",
      categoriesLabel: "Categories:",
      quickQueriesLabel: "Quick Queries:",
      addModalTitle: "Add Knowledge Source",
      titlePh: "Title (e.g. Companies Act 2013, Section 166)",
      jurisdictionPh: "Jurisdiction",
      textPh: "Paste the legal text here...",
      adding: "Adding…",
      searchPh:
        "Ask any legal question across 47,789 Indian statutes & precedents...",
      searching: "Searching…",
      searchBtn: "Search",
      resultsFor: "Results for:",
      sourcesMatched: "sources matched",
      noDirectMatches:
        "No direct matches found. Try searching for specific legal keywords, statute names, or section numbers.",
      indianCorpusBadge: "Indian Law Corpus",
      matchLabel: "Match:",
      analysisLabel: "Analysis:",
      customSourcesTitle: "Custom Workspace Sources",
      customSourcesDesc:
        "Firm-specific legal documents, agreements, or internal guidelines uploaded by your team.",
      filterPh: "Filter custom sources...",
      loadingSources: "Loading sources…",
      emptySources:
        "No custom knowledge sources uploaded yet. Click 'Add Source' above to add private legal documents.",
      noMatchSources: "No sources match your filter.",
      confirmDeleteSource: "Delete this knowledge source?",
    },

    // Dashboard / Command Center
    dashboard: {
      workspacePrefix: "Your Workspace's Command Center",
      fallbackTitle: "Command Center",
      askSpecter: "Ask SpecterAI",
      loading: "Loading dashboard…",
      totalDocs: "Total Documents in Vault",
      totalQueries: "Total Queries Run",
      activitySummary: "Activity Summary",
      workflowRuns: "Workflow Runs",
      playbookRuns: "Playbook Runs",
      activeUsers: "Active Users",
      recentActivity: "Recent Activity",
      latestEvents: "Latest usage events",
      noEvents:
        "No events yet — start using SpecterAI to see activity here.",
    },

    // Workflows
    workflows: {
      title: "Workflows",
      subtitle:
        "Automated legal pipelines powered by Indian statutory intelligence & Groq AI",
      tabTemplates: "Templates",
      tabMine: "My Workflows",
      tabHistory: "Run History",
      quickRun: "Quick Run ⚡",
      useTemplate: "Use Template",
      adding: "Adding…",
      loading: "Loading your workflows…",
      emptyMineTitle: "No workflows added yet",
      emptyMineDesc:
        "Select from one of our pre-built Indian corporate and compliance templates to begin.",
      browseTemplates: "Browse Templates",
      activePipeline: "Active Pipeline",
      run: "Run",
      runs: "runs",
      runSingular: "run",
      runBtn: "▶ Run",
      emptyHistoryTitle: "No execution history",
      emptyHistoryDesc:
        "Run any workflow to see timestamped reports, AI analysis, and generated drafts here.",
      selectWorkflow: "Select a Workflow to Run",
      completed: "Completed",
      parameter: "Parameter:",
      viewOutput: "View Output 📄",
      modalSubtitle:
        "Autonomous AI Agent Pipeline • Indian Regulatory & Legal Reasoning",
      close: "Close",
      focusArea: "Focus Area / Parameter",
      focusDesc:
        "Configure the specific statutory criteria or review standard:",
      matterContext: "Matter Context / Input Clauses",
      matterDesc:
        "Pre-loaded with sample Indian corporate legal matter context. Edit or paste your own document text:",
      matterPh: "Paste contract provisions, company details, or legal question here...",
      executingTitle: "⚡ Executing Workflow with Groq AI Agent…",
      executingDesc:
        "Reasoning over Indian statutory frameworks, case precedents, and enforceability standards.",
      execComplete: "✓ Execution Complete",
      copied: "Copied! ✓",
      copyOutput: "Copy Output 📋",
      runAgain: "Run Again ⟳",
      modelLabel: "Model:",
      viaGroq: "via Groq",
      executingBtn: "Executing Pipeline…",
      runWorkflowAgent: "🚀 Run Workflow Agent",
      confirmDelete: "Delete this workflow?",
      newWorkflow: "+ New Workflow",
      createTitle: "Create Custom Workflow",
      createSubtitle: "Configure your own pipeline focus options and AI instructions",
      wfName: "Workflow Name",
      wfNamePh: "e.g. SaaS MSA Negotiation Audit",
      wfCategory: "Category",
      wfDesc: "Description",
      wfDescPh: "Briefly describe what this pipeline evaluates or produces...",
      wfFocusOptions: "Focus Options (one per line)",
      wfFocusOptionsPh: "Vendor Liability & Indemnity\nData Protection (DPDP Act 2023)\nTermination & Lock-in",
      wfPrompt: "AI Agent Instructions",
      wfPromptPh: "Describe the legal checks, statutes, or output structure the agent should follow...",
      createBtn: "Create Workflow",
      creatingBtn: "Creating…",
      vaultDoc: "Ground with Vault Document (optional)",
      vaultDocNone: "None — paste or dictate text below",
      loadSample: "Insert Sample",
      clearInput: "Clear",
      customFocusPh: "Or type a custom focus area...",
      exportPdf: "Export PDF",
      deleteRun: "Delete",
      confirmDeleteRun: "Delete this run from history?",
      matterDescNew: "Select a Vault document above, paste contract/matter text, or insert a sample:",
      inputRequired: "Please select a Vault document or enter matter context before running.",
    },

    // Assistant
    assistant: {
      newThread: "New Thread",
      insights: "Insights",
      sources: "Sources",
      vault: "Vault",
      togglePanel: "Toggle Context Panel",
      startBlank: "+ Start Fresh Blank Thread",
      readyPrompts: "Ready-to-Run Legal Prompts",
      savedInsights: "Saved Insights",
      savedInsightsSub: "Bookmarked statutory analysis and clauses",
      noSavedInsights:
        "No saved insights yet. Click the bookmark icon on any AI answer in the chat to save it here.",
      remove: "Remove",
      copy: "Copy",
      copied: "Copied! ✓",
      quoteInChat: "Quote in Chat",
      statKnowledgeTitle: "Statutory Knowledge Base",
      statKnowledgeSub: "Indian legal corpora available for RAG",
      statKnowledgeIntro:
        "Every query is automatically grounded across indexed Indian statutes and precedents:",
      quickSearchCorpus: "Quick Search Corpus",
      corpusSearchPh: "e.g. Section 166 duties...",
      searchStatutes: "Search Statutes",
      searching: "Searching…",
      linkVaultTitle: "Link Virtual Data Room (Vault)",
      linkVaultSub: "Select a matter or folder to link to your chat bar",
      linkVaultDesc:
        "Click any document or project folder to link it to your chat bar:",
      uploadedDocs: "Uploaded Documents",
      clickToLinkDoc: "Click to link this document directly to your chat bar.",
      vaultMatters: "Vault Matters & Projects",
      scopeQueryDesc: "Scope query across all documents in this project.",
      goToVault: "Go to Full Vault Manager ↗",
      emptyChat: "Start a conversation with SpecterAI",
      save: "🔖 Save",
      saved: "★ Saved",
      reasoning: "SpecterAI is reasoning over legal corpus…",
      stop: "Stop",
      placeholderSending:
        "SpecterAI is reasoning over legal corpus... Click Stop or press Esc to cancel",
      placeholderDefault: "Ask SpecterAI anything...",
      filesBtn: "Files",
      sourcesBtn: "Sources",
      improveBtn: "Improve",
      improving: "Polishing…",
      pdfModeBtn: "PDF Doc",
      pdfModeTitle: "Provide legal documentation in downloadable PDF format",
      pdfModeBadge: "PDF Legal Document Mode",
      pdfReadyTitle: "Legal Document Ready (PDF)",
      openPdf: "Open PDF",
      openingPdf: "Opening…",
      openInNewTab: "Open in New Tab",
      closePreview: "Close",
      downloadPdf: "Download PDF",
      downloadingPdf: "Preparing PDF…",
      placeholderPdf: "Describe the legal document you want in PDF (e.g. NDA, Employment Deed, Legal Notice)...",
      threads: "Threads",
      totalSuffix: "total",
      noThreads: "No threads yet",
      untitledThread: "Untitled thread",
      context: "Context",
      outputs: "Outputs",
      linkedScope: "Linked Scope:",
      defaultSourcesNote: "Indian Statutes & Regulatory Corpus",
      outputsActive: "Legal analysis outputs active in chat",
      noOutputs: "No outputs yet",
      properties: "Properties",
      agent: "Agent",
      knowledgeProp: "Knowledge",
      indianStatutes: "Indian Statutes",
      model: "Model",
      relevanceScore: "Relevance score:",
      suggestions: [
        "Analyze change of control",
        "SEBI compliance checklist",
        "Draft NDA review table",
        "Summarize Companies Act §166",
      ],
    },

    // Settings
    settings: {
      title: "Settings",
      loading: "Loading…",
      saved: "✓ Saved",
      profile: "Profile",
      fullName: "Full Name",
      email: "Email",
      role: "Role",
      saving: "Saving…",
      saveProfile: "Save Profile",
      workspace: "Workspace",
      workspaceName: "Workspace Name",
      saveWorkspace: "Save Workspace",
      preferences: "Preferences",
      languageTitle: "Interface & Assistant Language",
      languageDesc:
        "Choose between English and Hindi across the platform and AI responses",
      autoSaveTitle: "Auto-save threads",
      autoSaveDesc:
        "Automatically save all conversation threads to your history",
      citationsTitle: "Show citations",
      citationsDesc: "Display source citations inline in assistant responses",
      darkModeTitle: "Dark mode",
      darkModeDesc: "Switch to a dark color scheme (coming soon)",
      sessionTitle: "Session & Authentication",
      guestUser: "Guest User",
      authorizedMember: "Authorized Member",
      signedInPrefix: "Signed in as",
      guestNote:
        "You are currently exploring SpecterAI in unauthenticated guest mode.",
      workspacePrefix: "Workspace:",
    },

    // Space
    space: {
      title: "Shared Space",
      desc: "Lightweight multi-user workspace view.",
    },

    // Speech to text
    speech: {
      start: "Voice dictation",
      stop: "Stop dictation",
      listening: "Listening… speak now",
      transcribing: "Transcribing audio…",
      micDenied: "Microphone access was denied. Please allow microphone permissions.",
      noSpeech: "No speech detected. Please try again.",
      unsupported: "Voice dictation is not supported in this browser.",
      failed: "Could not transcribe audio. Please try again.",
    },
  },

  hi: {
    brand: "SpecterAI",
    nav: {
      home: "होम",
      features: "विशेषताएँ",
      about: "हमारे बारे में",
      contact: "संपर्क",
      dashboard: "डैशबोर्ड ↗",
      logOut: "लॉग आउट",
      logIn: "लॉग इन",
      getStarted: "शुरू करें",
      rights: "सर्वाधिकार सुरक्षित।",
    },
    lang: {
      label: "भाषा",
      english: "English",
      hindi: "हिन्दी",
      switchAria: "अंग्रेज़ी और हिन्दी के बीच भाषा बदलें",
    },

    home: {
      watermark: "कानून",
      heroTitle1: "उच्च गुणवत्ता वाली",
      heroTitle2: "विधिक बुद्धिमत्ता",
      heroLeft1: "विशेषज्ञ AI-संचालित विधिक",
      heroLeft2: "बुद्धिमत्ता और अनुपालन उपकरण।",
      heroRight:
        "हमारा प्लेटफ़ॉर्म 60+ वर्षों के संचित विधिक ज्ञान का उपयोग करता है। हमने 10,000 से अधिक विधिक प्रश्नों के अनुपालन अनुसंधान को सशक्त बनाया है।",
      practiceTitle1: "वे क्षेत्र जहाँ हम",
      practiceTitle2: "विधि सेवा प्रदान करते हैं",
      practiceSub:
        "हम अपने ग्राहकों को व्यापक सेवाएँ प्रदान करते हैं और न्याय सुनिश्चित करने के लिए हर संभव प्रयास करते हैं।",
      bizTitle: "व्यापार एवं कॉर्पोरेट विधि",
      bizDesc:
        "एकल स्वामित्व से लेकर कॉर्पोरेट संस्थाओं तक व्यवसाय के विभिन्न विधिक स्वरूपों में मार्गदर्शन।",
      crimTitle: "दंड विधि",
      crimDesc:
        "दंड विधि वह कानून है जो अपराधों तथा सुरक्षात्मक विधिक प्रक्रियाओं से संबंधित है।",
      famTitle: "पारिवारिक विधि",
      famDesc:
        "पारिवारिक विधि वह विधिक क्षेत्र है जो पारिवारिक मामलों और अधिकारों पर केंद्रित है।",
      attorneysTitle1: "अपने सदैव-उपलब्ध",
      attorneysTitle2: "AI विधिक सहायक से मिलें",
      attorneysSubTitle: "मांग पर विधिक विशेषज्ञ",
      attorneysDesc:
        "24/7 त्वरित और विश्वसनीय विधिक मार्गदर्शन प्राप्त करें। हमारा AI सहायक व्यापक भारतीय विधिक डेटाबेस पर प्रशिक्षित है और हर परिस्थिति के लिए सटीक अंतर्दृष्टि देता है।",
      learnMore: "और जानें",
      statSolution: "विधिक समाधान",
      statSuccess: "परियोजना सफलता",
      statDone: "पूर्ण परियोजनाएँ",
      benefitsTitle1: "आपको हमसे",
      benefitsTitle2: "क्या प्रमुख लाभ",
      benefitsTitle3: "प्राप्त होंगे?",
      benefitsDesc:
        "हम श्रेष्ठ विशेषज्ञता के साथ आपको उच्च गुणवत्ता वाली विधिक सेवा प्रदान करते हैं।",
      benefit1Title: "विधिक प्रतिनिधित्व",
      benefit1Desc:
        "इसमें आपराधिक बचाव, दीवानी मुकदमे और विभिन्न विधिक समझौते शामिल हैं।",
      benefit2Title: "आरोप एवं समीक्षा",
      benefit2Desc:
        "आपको हर आरोप और अनुबंध के प्रत्येक विवरण को जानने का पूरा अधिकार है।",
      benefit3Title: "निरंतर सहायता",
      benefit3Desc:
        "हमारी टीम और प्लेटफ़ॉर्म सहायता व मार्गदर्शन के लिए 24/7 उपलब्ध हैं।",
      ctaTitle: "क्या विधिक सहायता चाहिए?",
      contactUs: "संपर्क करें",
      letsTalk: "आइए बात करें",
    },

    features: {
      badge: "प्लेटफ़ॉर्म क्षमताएँ",
      heroTitle: "सटीकता के लिए निर्मित विधिक बुद्धिमत्ता",
      heroSubtitle:
        "एन्क्रिप्टेड मैटर वॉल्ट से लेकर भारतीय वैधानिक RAG और बहु-चरणीय अनुपालन वर्कफ़्लो तक, SpecterAI विधिक अनुसंधान और अनुबंध विश्लेषण के हर चरण को एकीकृत करता है।",
      openWorkspace: "वर्कस्पेस खोलें",
      getStarted: "शुरू करें",
      requestDemo: "डेमो का अनुरोध करें",
      previewLabel: "पूर्वावलोकन",
      openPrefix: "खोलें",
      tryPrefix: "आज़माएँ",
      whyLabel: "SpecterAI ही क्यों",
      whyTitle: "विधिक टीमों के लिए सब कुछ एक ही वर्कस्पेस में",
      ctaBadge: "आज ही शुरू करें",
      ctaTitle: "अपने संगठन में AI विधिक स्पष्टता लाएँ",
      ctaDesc:
        "कुछ ही सेकंड में एक निजी वर्कस्पेस बनाएँ या एंटरप्राइज़ ऑनबोर्डिंग के लिए हमारी टीम से बात करें।",
      goToDashboard: "डैशबोर्ड पर जाएँ",
      createAccount: "खाता बनाएँ",
      modules: [
        {
          id: "assistant",
          label: "सहायक",
          badge: "संदर्भ-सहित विधिक प्रश्नोत्तर",
          title: "AI विधिक सहायक",
          summary:
            "अपनी अपलोड की गई वॉल्ट फ़ाइलों और भारतीय वैधानिक संग्रह के आधार पर जटिल विधिक एवं अनुपालन प्रश्न पूछें—सतत थ्रेड्स और स्रोत उद्धरणों के साथ।",
          route: "/assistant",
          highlights: [
            "विशिष्ट वॉल्ट प्रोजेक्ट्स या पूरे वर्कस्पेस पर केंद्रित प्रश्नोत्तर",
            "भारतीय अधिनियमों और अपलोड किए गए अनुबंधों पर आधारित उद्धरण",
            "तत्काल संदर्भ स्विचिंग के साथ बहु-चरणीय संवाद इतिहास",
            "Groq LLM द्वारा तेज़ और सटीक विधिक विश्लेषण",
          ],
          previewTitle: "थ्रेड: सीरीज़ A क्षतिपूर्ति समीक्षा",
          previewSubtitle: "वॉल्ट आधारित · MSA_Vendor_2026.pdf",
          previewItems: [
            {
              title: "धारा 73 एवं 74 — भारतीय संविदा अधिनियम, 1872",
              meta: "वैधानिक सीमा और क्षतिपूर्ति प्रवर्तनीयता",
              status: "उद्धृत",
            },
            {
              title: "खंड 8.2 — दायित्व की सीमा",
              meta: "1-माह शुल्क सीमा मानक 12-माह सीमा से कम चिह्नित",
              status: "जोखिम",
            },
            {
              title: "खंड 15 — शासी कानून एवं मध्यस्थता",
              meta: "विदेशी बनाम भारतीय मध्यस्थता प्रवर्तनीयता",
              status: "समीक्षित",
            },
          ],
        },
        {
          id: "vault",
          label: "वॉल्ट",
          badge: "दस्तावेज़ डोज़ियर",
          title: "एन्क्रिप्टेड विधिक वॉल्ट",
          summary:
            "मामले से संबंधित फ़ाइलों को सुरक्षित प्रोजेक्ट डोज़ियर में व्यवस्थित करें। स्वचालित टेक्स्ट निष्कर्षण, LLM वर्गीकरण और वेक्टर इंडेक्सिंग के साथ PDF, Word और टेक्स्ट अपलोड करें।",
          route: "/vault",
          highlights: [
            "निजी वर्कस्पेस अलगाव के साथ मैटर-आधारित प्रोजेक्ट्स",
            "अपलोड पर स्वचालित PDF, DOCX, DOC और TXT पार्सिंग",
            "अनुबंध, कॉर्पोरेट गवर्नेंस, रोज़गार व कर के अनुसार ऑटो-टैगिंग",
            "इंटरैक्टिव फ्रॉस्टेड फ़ोल्डर डोज़ियर और त्वरित फ़ाइल खोज",
          ],
          previewTitle: "डोज़ियर: नियोस्केल डिलिजेंस रूम",
          previewSubtitle: "4 अनुक्रमित फ़ाइलें · स्वतः वर्गीकृत",
          previewItems: [
            {
              title: "Shareholders_Agreement_Final.pdf",
              meta: "कॉर्पोरेट गवर्नेंस · निकाला और इंडेक्स किया गया",
              status: "अनुबंध",
            },
            {
              title: "Form_PAS3_Allotment_RoC.pdf",
              meta: "वैधानिक फाइलिंग · कंपनी अधिनियम 2013",
              status: "नियामक",
            },
            {
              title: "ESOP_Trust_Deed_2025.docx",
              meta: "रोज़गार · वेस्टिंग एवं अनुदान अनुसूची",
              status: "रोज़गार",
            },
          ],
        },
        {
          id: "knowledge",
          label: "ज्ञानकोष",
          badge: "भारतीय विधि संग्रह",
          title: "वैधानिक ज्ञान आधार",
          summary:
            "भारतीय वैधानिक ढाँचों—IPC/BNS, CrPC/BNSS, संविदा अधिनियम, कंपनी अधिनियम 2013, संविधान और NI अधिनियम—में खोजें या अपनी आंतरिक नीतियाँ जोड़ें।",
          route: "/knowledge",
          highlights: [
            "भारतीय विधिक संग्रह पर फुल-टेक्स्ट और सेमैंटिक खोज",
            "सामान्य धाराओं के लिए एक-क्लिक नमूना प्रश्न",
            "कस्टम क्षेत्राधिकार नोट्स, मेमो और नज़ीरें जोड़ें",
            "लाइव संग्रह आँकड़े और स्रोत प्रबंधन",
          ],
          previewTitle: "खोज: कंपनी अधिनियम 2013 की धारा 166",
          previewSubtitle: "क्षेत्राधिकार: भारत · वैधानिक संदर्भ",
          previewItems: [
            {
              title: "निदेशकों के न्यासी कर्तव्य",
              meta: "कंपनी के उद्देश्यों के हित में सद्भावना से कार्य करना",
              status: "धारा 166(2)",
            },
            {
              title: "उचित सावधानी और कौशल का कर्तव्य",
              meta: "स्वतंत्र निर्णय और अनुचित लाभ से बचाव",
              status: "धारा 166(3)",
            },
            {
              title: "हितों के टकराव का निषेध",
              meta: "उल्लंघन पर ₹1,00,000 से ₹5,00,000 तक जुर्माना",
              status: "धारा 166(7)",
            },
          ],
        },
        {
          id: "workflows",
          label: "वर्कफ़्लो",
          badge: "बहु-चरणीय पाइपलाइन",
          title: "स्वचालित विधिक वर्कफ़्लो",
          summary:
            "संरचित और दोहराने योग्य विधिक विश्लेषण पाइपलाइन चलाएँ—खंड-दर-खंड अनुबंध समीक्षा से लेकर कंपनी अधिनियम ड्यू डिलिजेंस और SEBI/RBI/DPDP ऑडिट तक।",
          route: "/workflows",
          highlights: [
            "अनुबंध, M&A डिलिजेंस और अनुपालन के लिए पूर्व-निर्मित टेम्पलेट्स",
            "कस्टम फ़ोकस प्रॉम्प्ट्स के साथ बहु-चरणीय ब्लॉक",
            "प्रत्येक रन के लिए कार्यकारी-स्तरीय रिपोर्ट निर्माण",
            "पूरे वर्कस्पेस में रन इतिहास और ऑडिट ट्रेल",
          ],
          previewTitle: "पाइपलाइन: DPDP अधिनियम 2023 अनुपालन ऑडिट",
          previewSubtitle: "3-चरणीय वर्कफ़्लो निष्पादन",
          previewItems: [
            {
              title: "चरण 1 · नियामक ढाँचा",
              meta: "दायरा: सहमति सूचना, डेटा न्यासी कर्तव्य एवं स्थानांतरण",
              status: "पूर्ण",
            },
            {
              title: "चरण 2 · अंतर विश्लेषक",
              meta: "MeitY नियमों के विरुद्ध 14 खंडों की जाँच की गई",
              status: "पूर्ण",
            },
            {
              title: "चरण 3 · अनुपालन स्कोरकार्ड",
              meta: "2 सुधार बिंदु · कार्यकारी रिपोर्ट तैयार",
              status: "तैयार",
            },
          ],
        },
        {
          id: "contracts",
          label: "कमांड सेंटर",
          badge: "टेलीमेट्री व प्लेबुक",
          title: "प्लेबुक और कमांड सेंटर",
          summary:
            "कस्टम अनुबंध समीक्षा प्लेबुक बनाएँ, वॉल्ट दस्तावेज़ों से संरचित रिव्यू टेबल्स भरें और रियल-टाइम में वर्कस्पेस की विधिक गतिविधियों को ट्रैक करें।",
          route: "/dashboard",
          highlights: [
            "स्वचालित निर्णय तर्क के साथ कस्टम नियम प्लेबुक",
            "बहु-स्तंभ रिव्यू टेबल्स में संरचित डेटा निष्कर्षण",
            "दस्तावेज़ों, थ्रेड्स और वर्कफ़्लो रनों के लाइव आँकड़े",
            "टीम जवाबदेही के लिए गतिविधि और ऑडिट लॉग",
          ],
          previewTitle: "वर्कस्पेस टेलीमेट्री",
          previewSubtitle: "लाइव परिचालन अवलोकन",
          previewItems: [
            {
              title: "प्लेबुक अनुपालन दर",
              meta: "आंतरिक मानकों के विरुद्ध स्वचालित खंड जाँच",
              status: "ट्रैक्ड",
            },
            {
              title: "रिव्यू टेबल निष्कर्षण",
              meta: "शासी कानून, क्षतिपूर्ति सीमा और नवीनीकरण शर्तें",
              status: "संरचित",
            },
            {
              title: "वर्कस्पेस ऑडिट लॉग",
              meta: "अपलोड, वर्कफ़्लो रन और अनुसंधान ईवेंट दर्ज",
              status: "लाइव",
            },
          ],
        },
      ],
      capabilities: [
        {
          title: "भारतीय कानून पर आधारित",
          description:
            "कंपनी अधिनियम 2013, भारतीय संविदा अधिनियम 1872, DPDP अधिनियम 2023, SEBI LODR, RBI FEMA और BNS/IPC के अनुरूप निर्मित।",
        },
        {
          title: "वर्कस्पेस अलगाव",
          description:
            "प्रत्येक संगठन JWT-सुरक्षित API और अलग वॉल्ट दस्तावेज़ संग्रह के साथ अपने निजी वर्कस्पेस में कार्य करता है।",
        },
        {
          title: "त्वरित दस्तावेज़ प्रोसेसिंग",
          description:
            "PDF, DOCX या टेक्स्ट अनुबंध अपलोड करें और तुरंत टेक्स्ट निष्कर्षण, ऑटो-टैगिंग और सहायक में प्रश्नोत्तर शुरू करें।",
        },
        {
          title: "संरचित रिव्यू टेबल्स",
          description:
            "दर्जनों असंरचित अनुबंधों को डिलिजेंस, नवीनीकरण और दायित्व ऑडिट के लिए तुलनात्मक तालिकाओं में बदलें।",
        },
        {
          title: "सटीक एवं स्पष्ट निष्कर्ष",
          description:
            "संस्थापकों, इन-हाउस काउंसल और अनुपालन टीमों के लिए उद्धरण-सहित स्पष्ट विधिक मेमो और जोखिम संकेत।",
        },
        {
          title: "लचीले वर्कफ़्लो",
          description:
            "तैयार विधिक टेम्पलेट्स से शुरू करें या अपनी फर्म के मानकों के अनुरूप बहु-चरणीय वर्कफ़्लो बनाएँ।",
        },
      ],
    },

    about: {
      badge: "SpecterAI के बारे में",
      heroTitle: "बढ़ते भारत के लिए संस्थागत विधिक बुद्धिमत्ता",
      heroP1:
        "SpecterAI को तेज़ी से बढ़ते भारतीय स्टार्टअप्स, MSMEs और उनके द्वारा प्रतिदिन सामना की जाने वाली जटिल नियामक व संविदात्मक चुनौतियों के बीच की दूरी पाटने के लिए बनाया गया है।",
      heroP2:
        "भारतीय अधिनियमों पर आधारित RAG तकनीक को निजी दस्तावेज़ वॉल्ट और स्वचालित विधिक वर्कफ़्लो के साथ जोड़कर, हम संस्थापकों और विधिक टीमों को मिनटों में सत्यापित उत्तर पाने में सक्षम बनाते हैं।",
      exploreFeatures: "विशेषताएँ देखें",
      talkToTeam: "हमारी टीम से बात करें",
      cardBadge: "सदैव उपलब्ध विधिक डेस्क",
      cardText: "भारतीय वैधानिक एवं संविदा विधि पर आधारित",
      metrics: [
        { value: "60+ वर्ष", label: "संचित विधिक एवं वैधानिक संदर्भ गहराई" },
        { value: "10,000+", label: "अनुपालन एवं अनुबंध प्रश्न हल किए गए" },
        { value: "24/7", label: "निरंतर AI विधिक वर्कस्पेस उपलब्धता" },
      ],
      principlesLabel: "हमारे सिद्धांत",
      principlesTitle: "विश्वास, सटीकता और भारतीय क्षेत्राधिकार पर केंद्रित",
      principles: [
        {
          title: "उद्धरण-प्रथम अनुसंधान",
          description:
            "प्रत्येक उत्तर भारतीय अधिनियमों की धाराओं, नियामक परिपत्रों या आपकी वॉल्ट फ़ाइलों के सटीक खंडों पर आधारित होता है।",
        },
        {
          title: "डिज़ाइन से गोपनीयता",
          description:
            "प्रत्येक संगठन निजी दस्तावेज़ वॉल्ट, स्कोप्ड रिट्रीवल और सुरक्षित एन्क्रिप्टेड कनेक्शन के साथ अलग वर्कस्पेस में काम करता है।",
        },
        {
          title: "भारतीय अभ्यास के लिए निर्मित",
          description:
            "भारतीय कॉर्पोरेट, वाणिज्यिक, रोज़गार और डेटा सुरक्षा कानूनों के लिए ट्यून किया गया ताकि हर मार्गदर्शन स्थानीय रूप से सटीक हो।",
        },
      ],
      domainLabel: "कार्यक्षेत्र",
      domainTitle: "भारतीय विधिक एवं नियामक दायरा",
      domainSub:
        "प्रत्येक वर्कस्पेस आपके निजी अनुबंधों को चार प्रमुख भारतीय विधिक स्तंभों के ज्ञान से जोड़ता है।",
      frameworks: [
        {
          title: "कॉर्पोरेट एवं गवर्नेंस",
          statutes: "कंपनी अधिनियम 2013 · RoC फाइलिंग · बोर्ड एवं SHA ऑडिट",
          detail:
            "शेयर आवंटन, PAS-3 फाइलिंग, धारा 166 के तहत निदेशकों के कर्तव्यों और कैप-टेबल गवर्नेंस की समीक्षा सरल बनाएँ।",
        },
        {
          title: "वाणिज्यिक अनुबंध",
          statutes: "भारतीय संविदा अधिनियम 1872 · MSA · विक्रेता व SaaS शर्तें",
          detail:
            "दायित्व सीमाओं, एकतरफा समाप्ति खंडों, क्षतिपूर्ति असंतुलन और मध्यस्थता जोखिमों को सेकंडों में पहचानें।",
        },
        {
          title: "डेटा एवं डिजिटल विनियमन",
          statutes: "DPDP अधिनियम 2023 · IT अधिनियम · सहमति एवं स्थानांतरण नियम",
          detail:
            "गोपनीयता नीतियों, डेटा न्यासी दायित्वों और विक्रेता डेटा प्रोसेसिंग शर्तों का भारतीय नियमों के अनुसार ऑडिट करें।",
        },
        {
          title: "नियामक एवं वित्तीय",
          statutes: "SEBI LODR · RBI FEMA · परक्राम्य लिखत अधिनियम",
          detail:
            "वैधानिक नोटिस, धारा 138 के तहत चेक अनादरण उपायों और FEMA रिपोर्टिंग की अनुपालन समीक्षा तेज़ करें।",
        },
      ],
      howLabel: "SpecterAI कैसे काम करता है",
      howTitle: "कच्चे अनुबंधों से स्पष्ट विधिक निर्णय तक",
      steps: [
        {
          step: "01",
          title: "अपलोड और व्यवस्थित करें",
          description:
            "स्वचालित पार्सिंग और वर्गीकरण के साथ PDF, Word अनुबंध और मेमो को मैटर-विशिष्ट वॉल्ट प्रोजेक्ट्स में अपलोड करें।",
        },
        {
          step: "02",
          title: "विश्लेषण और जाँच करें",
          description:
            "संदर्भित अनुसंधान थ्रेड्स, प्लेबुक जाँच और अनुपालन ऑडिट चलाने के लिए अपने निजी दस्तावेज़ों को भारतीय विधि संग्रह से जोड़ें।",
        },
        {
          step: "03",
          title: "समीक्षा और कार्रवाई करें",
          description:
            "संस्थापकों और विधिक सलाहकारों के लिए तैयार जोखिम बिंदु, रिव्यू टेबल्स और कार्यकारी रिपोर्ट प्राप्त करें।",
        },
      ],
      teamLabel: "हमारी टीम",
      teamTitle: "SpecterAI के निर्माता",
      teamSub:
        "भारतीय विधिक अनुसंधान और अनुबंध अनुपालन को अधिक तेज़, स्पष्ट और सुलभ बनाने के लिए निर्मित।",
      team: [
        {
          name: "काव्या गुजराल",
          initials: "KG",
          email: "kavya8543.beaift24@chitkara.edu.in",
        },
        {
          name: "मुकुंद बंसल",
          initials: "MB",
          email: "mukund8605.beaift24@chitkara.edu.in",
        },
        {
          name: "माधव मेहता",
          initials: "MM",
          email: "madhav8549.beaift24@chitkara.edu.in",
        },
      ],
      ctaBadge: "शुरू करें",
      ctaTitle: "क्या आप अपनी टीम के विधिक अनुसंधान को बदलने के लिए तैयार हैं?",
      ctaDesc:
        "अपना SpecterAI वर्कस्पेस शुरू करें या हमारी टीम के साथ डेमो के लिए संपर्क करें।",
      openDashboard: "डैशबोर्ड खोलें",
      createWorkspace: "वर्कस्पेस बनाएँ",
    },

    contact: {
      subtitle: "SpecterAI से संपर्क करें",
      title: "क्या विधिक सहायता चाहिए?",
      description:
        "भारतीय नियामक अनुसंधान, अनुबंध विश्लेषण या एंटरप्राइज़ ऑनबोर्डिंग से जुड़े प्रश्न हैं? हमसे संपर्क करें।",
      letsTalk: "आइए बात करें",
      talkDesc:
        "नीचे दिए गए किसी भी माध्यम से हमारे भारतीय विधिक एवं अनुपालन डेस्क से जुड़ें। हम सामान्यतः एक कार्यदिवस में उत्तर देते हैं।",
      formTitle: "संदेश भेजें",
      formSubtitle:
        "अपनी अनुपालन, अनुबंध समीक्षा या एंटरप्राइज़ आवश्यकता साझा करें, हम शीघ्र संपर्क करेंगे।",
      receivedTitle: "संदेश प्राप्त हुआ",
      receivedPrefix: "धन्यवाद,",
      receivedMiddle: "हमारी SpecterAI टीम",
      receivedSuffix:
        "पर एक कार्यदिवस के भीतर उत्तर देगी। त्वरित सहायता के लिए ईमेल करें:",
      sendAnother: "एक और संदेश भेजें",
      fullName: "पूरा नाम",
      fullNamePh: "आरव शर्मा",
      company: "कंपनी / फर्म",
      companyPh: "एक्मे वेंचर्स प्रा. लि.",
      workEmail: "कार्य ईमेल",
      workEmailPh: "aarav@company.in",
      message: "संदेश",
      messagePh: "अपनी अनुपालन या अनुबंध समीक्षा आवश्यकताएँ लिखें...",
      submit: "भेजें",
    },

    auth: {
      leftLabel: "भारतीय विधिक बुद्धिमत्ता",
      leftHeadline: "सटीक अनुपालन अनुसंधान एवं अनुबंध विश्लेषण।",
      signIn: "साइन इन",
      signUp: "साइन अप",
      signInSub: "वापसी पर स्वागत है! जारी रखने के लिए साइन इन करें",
      signUpSub: "अपना SpecterAI विधिक वर्कस्पेस बनाएँ",
      continueGoogle: "Google के साथ जारी रखें",
      orSignInEmail: "या ईमेल से साइन इन करें",
      orSignUpEmail: "या ईमेल से साइन अप करें",
      googleNotice:
        "Google साइन-इन अभी सक्षम नहीं है। कृपया ईमेल और पासवर्ड से जारी रखें।",
      forgotNotice:
        "पासवर्ड रीसेट करने के लिए सहायता हेतु mukund8605.beaift24@chitkara.edu.in पर संपर्क करें।",
      contactSupport: "सहायता से संपर्क करें",
      fullNamePh: "पूरा नाम",
      workspacePh: "वर्कस्पेस का नाम",
      emailPh: "ईमेल आईडी",
      passwordPh: "पासवर्ड",
      rememberMe: "मुझे याद रखें",
      forgotPassword: "पासवर्ड भूल गए?",
      signingIn: "साइन इन हो रहा है...",
      creatingAccount: "खाता बन रहा है...",
      loginBtn: "लॉग इन",
      createAccountBtn: "खाता बनाएँ",
      noAccount: "क्या आपका खाता नहीं है?",
      hasAccount: "क्या आपका पहले से खाता है?",
      modalWelcome: "वापसी पर स्वागत है",
      modalCreate: "खाता बनाएँ",
      modalSubLogin: "SpecterAI जारी रखने के लिए साइन इन करें",
      modalSubRegister: "SpecterAI के साथ शुरुआत करें",
      fullNameLabel: "पूरा नाम",
      workspaceLabel: "वर्कस्पेस नाम",
      emailLabel: "ईमेल",
      passwordLabel: "पासवर्ड",
      pleaseWait: "कृपया प्रतीक्षा करें...",
      signInBtn: "साइन इन",
    },

    sidebar: {
      search: "खोजें",
      newThread: "नया थ्रेड",
      assistant: "सहायक",
      vaults: "वॉल्ट्स",
      knowledge: "ज्ञानकोष",
      commandCenter: "कमांड सेंटर",
      workflows: "वर्कफ़्लो",
      calendar: "अनुपालन कैलेंडर",
      spaces: "स्पेसेज़",
      noProjects: "अभी कोई प्रोजेक्ट नहीं",
      settings: "सेटिंग्स",
      logOut: "लॉग आउट",
      logIn: "लॉग इन",
    },

    vault: {
      title: "वॉल्ट",
      projectSingular: "प्रोजेक्ट",
      projectPlural: "प्रोजेक्ट्स",
      newProject: "नया प्रोजेक्ट",
      projectNamePh: "प्रोजेक्ट का नाम",
      cancel: "रद्द करें",
      creating: "बन रहा है…",
      create: "बनाएँ",
      projectsTitle: "प्रोजेक्ट्स",
      searchPh: "खोजें",
      refresh: "⟳ रीफ़्रेश",
      loadingProjects: "प्रोजेक्ट्स लोड हो रहे हैं…",
      emptyProjects: "अभी कोई प्रोजेक्ट नहीं है। शुरू करने के लिए पहला प्रोजेक्ट बनाएँ।",
      noMatchProjects: "आपकी खोज से कोई प्रोजेक्ट मेल नहीं खाता।",
      colName: "नाम",
      colType: "प्रकार",
      colFiles: "फ़ाइलें",
      colCreated: "निर्मित",
      colCategory: "श्रेणी",
      colUploaded: "अपलोड तिथि",
      deleteBtn: "हटाएँ",
      confirmDeleteProject: "क्या इस प्रोजेक्ट और इसके सभी दस्तावेज़ों को हटाना है?",
      dossierSubtitleEmpty: "गोपनीय विधिक संग्रह",
      dossierFooter: "विशेषाधिकार प्राप्त एवं एन्क्रिप्टेड",
      openDossier: "वॉल्ट डोज़ियर खोलें",
      closeDossier: "वॉल्ट डोज़ियर बंद करें",
      matterPrefix: "मामला",
      noFilesYet: "अभी कोई फ़ाइल अपलोड नहीं",
      clickToOpen: "प्रोजेक्ट खोलने के लिए क्लिक करें",
      uploadFile: "फ़ाइल अपलोड करें",
      uploading: "अपलोड हो रहा है…",
      documentsTitle: "दस्तावेज़",
      loadingProject: "प्रोजेक्ट लोड हो रहा है…",
      emptyDocs: "अभी कोई दस्तावेज़ नहीं है। शुरू करने के लिए पहली फ़ाइल अपलोड करें।",
      noMatchDocs: "आपकी खोज से कोई दस्तावेज़ मेल नहीं खाता।",
      confirmDeleteDoc: "क्या इस दस्तावेज़ को हटाना है?",
      fileSingular: "फ़ाइल",
      filePlural: "फ़ाइलें",
      starterMatters: [
        {
          code: "टेम्पलेट 01",
          title: "MSA एवं विक्रेता अनुबंध",
          detail: "प्रोजेक्ट बनाने के लिए क्लिक करें",
          badge: "अनुबंध",
          previewLines: [
            "मास्टर सर्विसेज़ एग्रीमेंट",
            "डेटा प्रोसेसिंग परिशिष्ट",
            "क्षतिपूर्ति एवं दायित्व सीमा",
            "समाप्ति और SLA अनुसूची",
          ],
        },
        {
          code: "टेम्पलेट 02",
          title: "कॉर्पोरेट एवं कैप टेबल",
          detail: "प्रोजेक्ट बनाने के लिए क्लिक करें",
          badge: "गवर्नेंस",
          previewLines: [
            "शेयरधारक समझौता",
            "बोर्ड एवं EGM प्रस्ताव",
            "ROC अनुपालन फाइलिंग",
            "संस्था के अंतर्नियम",
          ],
        },
        {
          code: "टेम्पलेट 03",
          title: "रोज़गार एवं ESOP",
          detail: "प्रोजेक्ट बनाने के लिए क्लिक करें",
          badge: "रोज़गार",
          previewLines: [
            "कार्यकारी रोज़गार अनुबंध",
            "ESOP योजना एवं अनुदान पत्र",
            "IP असाइनमेंट एवं NDA",
            "गैर-प्रलोभन शर्तें",
          ],
        },
        {
          code: "टेम्पलेट 04",
          title: "नियामक फाइलिंग",
          detail: "प्रोजेक्ट बनाने के लिए क्लिक करें",
          badge: "नियामक",
          previewLines: [
            "DPDP अधिनियम सहमति सूचना",
            "FEMA / RBI रिपोर्टिंग",
            "GST एवं कर आकलन",
            "क्षेत्रीय लाइसेंस डोज़ियर",
          ],
        },
      ],
    },

    knowledge: {
      title: "ज्ञानकोष",
      subtitle:
        "वैधानिक विधि संग्रह, नज़ीरें और फर्म-विशिष्ट अपलोड किया गया ज्ञान।",
      addSource: "स्रोत जोड़ें",
      corpusTitle: "भारतीय विधि वैधानिक एवं नज़ीर संग्रह",
      recordsActive: "सक्रिय रिकॉर्ड",
      corpusDesc:
        "BM25 रिट्रीवल और वेक्टर एम्बेडिंग द्वारा संचालित पूर्ण-पाठ खोज योग्य संग्रह। इसमें भारतीय वैधानिक प्रावधान, प्रमुख निर्णय और विधिक तर्क शामिल हैं।",
      categoriesLabel: "श्रेणियाँ:",
      quickQueriesLabel: "त्वरित प्रश्न:",
      addModalTitle: "ज्ञान स्रोत जोड़ें",
      titlePh: "शीर्षक (जैसे कंपनी अधिनियम 2013, धारा 166)",
      jurisdictionPh: "क्षेत्राधिकार",
      textPh: "यहाँ विधिक पाठ पेस्ट करें...",
      adding: "जोड़ा जा रहा है…",
      searchPh: "47,789 भारतीय अधिनियमों और नज़ीरों में कोई भी विधिक प्रश्न पूछें...",
      searching: "खोजा जा रहा है…",
      searchBtn: "खोजें",
      resultsFor: "परिणाम:",
      sourcesMatched: "स्रोत मिले",
      noDirectMatches:
        "कोई सीधा मिलान नहीं मिला। विशिष्ट विधिक कीवर्ड, अधिनियम नाम या धारा संख्या खोजें।",
      indianCorpusBadge: "भारतीय विधि संग्रह",
      matchLabel: "मिलान:",
      analysisLabel: "विश्लेषण:",
      customSourcesTitle: "कस्टम वर्कस्पेस स्रोत",
      customSourcesDesc:
        "आपकी टीम द्वारा अपलोड किए गए फर्म-विशिष्ट विधिक दस्तावेज़, समझौते या आंतरिक दिशानिर्देश।",
      filterPh: "कस्टम स्रोत फ़िल्टर करें...",
      loadingSources: "स्रोत लोड हो रहे हैं…",
      emptySources:
        "अभी कोई कस्टम ज्ञान स्रोत अपलोड नहीं है। निजी दस्तावेज़ जोड़ने के लिए ऊपर 'स्रोत जोड़ें' पर क्लिक करें।",
      noMatchSources: "आपके फ़िल्टर से कोई स्रोत मेल नहीं खाता।",
      confirmDeleteSource: "क्या इस ज्ञान स्रोत को हटाना है?",
    },

    dashboard: {
      workspacePrefix: "आपके वर्कस्पेस का कमांड सेंटर",
      fallbackTitle: "कमांड सेंटर",
      askSpecter: "SpecterAI से पूछें",
      loading: "डैशबोर्ड लोड हो रहा है…",
      totalDocs: "वॉल्ट में कुल दस्तावेज़",
      totalQueries: "चलाए गए कुल प्रश्न",
      activitySummary: "गतिविधि सारांश",
      workflowRuns: "वर्कफ़्लो रन",
      playbookRuns: "प्लेबुक रन",
      activeUsers: "सक्रिय उपयोगकर्ता",
      recentActivity: "हाल की गतिविधि",
      latestEvents: "नवीनतम उपयोग ईवेंट",
      noEvents:
        "अभी कोई ईवेंट नहीं — गतिविधि देखने के लिए SpecterAI का उपयोग शुरू करें।",
    },

    workflows: {
      title: "वर्कफ़्लो",
      subtitle:
        "भारतीय वैधानिक बुद्धिमत्ता और Groq AI द्वारा संचालित स्वचालित विधिक पाइपलाइन",
      tabTemplates: "टेम्पलेट्स",
      tabMine: "मेरे वर्कफ़्लो",
      tabHistory: "रन इतिहास",
      quickRun: "त्वरित रन ⚡",
      useTemplate: "टेम्पलेट चुनें",
      adding: "जोड़ा जा रहा है…",
      loading: "आपके वर्कफ़्लो लोड हो रहे हैं…",
      emptyMineTitle: "अभी कोई वर्कफ़्लो नहीं जोड़ा गया",
      emptyMineDesc:
        "शुरू करने के लिए हमारे पूर्व-निर्मित भारतीय कॉर्पोरेट और अनुपालन टेम्पलेट्स में से चुनें।",
      browseTemplates: "टेम्पलेट्स देखें",
      activePipeline: "सक्रिय पाइपलाइन",
      run: "रन",
      runs: "रन",
      runSingular: "रन",
      runBtn: "▶ चलाएँ",
      emptyHistoryTitle: "कोई निष्पादन इतिहास नहीं",
      emptyHistoryDesc:
        "रिपोर्ट, AI विश्लेषण और तैयार ड्राफ़्ट देखने के लिए कोई भी वर्कफ़्लो चलाएँ।",
      selectWorkflow: "चलाने के लिए वर्कफ़्लो चुनें",
      completed: "पूर्ण",
      parameter: "मानदंड:",
      viewOutput: "परिणाम देखें 📄",
      modalSubtitle:
        "स्वायत्त AI एजेंट पाइपलाइन • भारतीय नियामक एवं विधिक तर्क",
      close: "बंद करें",
      focusArea: "फ़ोकस क्षेत्र / मानदंड",
      focusDesc: "विशिष्ट वैधानिक मानदंड या समीक्षा स्तर चुनें:",
      matterContext: "मामले का संदर्भ / इनपुट खंड",
      matterDesc:
        "भारतीय कॉर्पोरेट विधिक संदर्भ पहले से लोड है। अपना दस्तावेज़ पाठ संपादित या पेस्ट करें:",
      matterPh: "यहाँ अनुबंध प्रावधान, कंपनी विवरण या विधिक प्रश्न पेस्ट करें...",
      executingTitle: "⚡ Groq AI एजेंट के साथ वर्कफ़्लो चल रहा है…",
      executingDesc:
        "भारतीय वैधानिक ढाँचों, नज़ीरों और प्रवर्तनीयता मानकों पर विश्लेषण हो रहा है।",
      execComplete: "✓ निष्पादन पूर्ण",
      copied: "कॉपी हो गया! ✓",
      copyOutput: "आउटपुट कॉपी करें 📋",
      runAgain: "फिर से चलाएँ ⟳",
      modelLabel: "मॉडल:",
      viaGroq: "Groq द्वारा",
      executingBtn: "पाइपलाइन चल रही है…",
      runWorkflowAgent: "🚀 वर्कफ़्लो एजेंट चलाएँ",
      confirmDelete: "क्या इस वर्कफ़्लो को हटाना है?",
      newWorkflow: "+ नया वर्कफ़्लो",
      createTitle: "कस्टम वर्कफ़्लो बनाएँ",
      createSubtitle: "अपने पाइपलाइन फ़ोकस विकल्प और AI निर्देश कॉन्फ़िगर करें",
      wfName: "वर्कफ़्लो का नाम",
      wfNamePh: "जैसे: SaaS MSA अनुबंध ऑडिट",
      wfCategory: "श्रेणी",
      wfDesc: "विवरण",
      wfDescPh: "यह पाइपलाइन क्या विश्लेषण या तैयार करती है, संक्षेप में लिखें...",
      wfFocusOptions: "फ़ोकस विकल्प (प्रति पंक्ति एक)",
      wfFocusOptionsPh: "विक्रेता दायित्व एवं क्षतिपूर्ति\nडेटा सुरक्षा (DPDP अधिनियम 2023)\nसमाप्ति शर्तें",
      wfPrompt: "AI एजेंट निर्देश",
      wfPromptPh: "एजेंट को किन विधिक बिंदुओं, अधिनियमों या प्रारूप का पालन करना है, वह लिखें...",
      createBtn: "वर्कफ़्लो बनाएँ",
      creatingBtn: "बनाया जा रहा है…",
      vaultDoc: "वॉल्ट दस्तावेज़ जोड़ें (वैकल्पिक)",
      vaultDocNone: "कोई नहीं — नीचे पाठ पेस्ट या बोलकर लिखें",
      loadSample: "नमूना भरें",
      clearInput: "साफ़ करें",
      customFocusPh: "या कस्टम फ़ोकस क्षेत्र लिखें...",
      exportPdf: "PDF निर्यात",
      deleteRun: "हटाएँ",
      confirmDeleteRun: "क्या इस रन को इतिहास से हटाना है?",
      matterDescNew: "ऊपर वॉल्ट दस्तावेज़ चुनें, अनुबंध/मामले का पाठ पेस्ट करें, या नमूना भरें:",
      inputRequired: "चलाने से पहले कृपया एक वॉल्ट दस्तावेज़ चुनें या मामले का विवरण दर्ज करें।",
    },

    assistant: {
      newThread: "नया थ्रेड",
      insights: "अंतर्दृष्टि",
      sources: "स्रोत",
      vault: "वॉल्ट",
      togglePanel: "संदर्भ पैनल टॉगल करें",
      startBlank: "+ नया खाली थ्रेड शुरू करें",
      readyPrompts: "तैयार विधिक प्रॉम्प्ट्स",
      savedInsights: "सहेजी गई अंतर्दृष्टि",
      savedInsightsSub: "बुकमार्क किए गए वैधानिक विश्लेषण और खंड",
      noSavedInsights:
        "अभी कोई सहेजी गई अंतर्दृष्टि नहीं है। सहेजने के लिए किसी भी AI उत्तर पर बुकमार्क आइकन दबाएँ।",
      remove: "हटाएँ",
      copy: "कॉपी",
      copied: "कॉपी हो गया! ✓",
      quoteInChat: "चैट में उद्धृत करें",
      statKnowledgeTitle: "वैधानिक ज्ञानकोष",
      statKnowledgeSub: "RAG के लिए उपलब्ध भारतीय विधि संग्रह",
      statKnowledgeIntro:
        "प्रत्येक प्रश्न स्वचालित रूप से भारतीय अधिनियमों और नज़ीरों पर आधारित होता है:",
      quickSearchCorpus: "संग्रह में त्वरित खोज",
      corpusSearchPh: "जैसे धारा 166 कर्तव्य...",
      searchStatutes: "अधिनियम खोजें",
      searching: "खोजा जा रहा है…",
      linkVaultTitle: "वर्चुअल डेटा रूम (वॉल्ट) जोड़ें",
      linkVaultSub: "चैट बार से जोड़ने के लिए कोई मामला या फ़ोल्डर चुनें",
      linkVaultDesc:
        "चैट बार से जोड़ने के लिए किसी भी दस्तावेज़ या प्रोजेक्ट फ़ोल्डर पर क्लिक करें:",
      uploadedDocs: "अपलोड किए गए दस्तावेज़",
      clickToLinkDoc: "इस दस्तावेज़ को सीधे चैट से जोड़ने के लिए क्लिक करें।",
      vaultMatters: "वॉल्ट मामले और प्रोजेक्ट्स",
      scopeQueryDesc: "इस प्रोजेक्ट के सभी दस्तावेज़ों पर प्रश्न पूछें।",
      goToVault: "पूर्ण वॉल्ट प्रबंधक पर जाएँ ↗",
      emptyChat: "SpecterAI के साथ संवाद शुरू करें",
      save: "🔖 सहेजें",
      saved: "★ सहेजा गया",
      reasoning: "SpecterAI विधिक संग्रह पर विश्लेषण कर रहा है…",
      stop: "रोकें",
      placeholderSending:
        "SpecterAI विधिक संग्रह पर विश्लेषण कर रहा है... रोकने के लिए रोकें या Esc दबाएँ",
      placeholderDefault: "SpecterAI से कुछ भी पूछें...",
      filesBtn: "फ़ाइलें",
      sourcesBtn: "स्रोत",
      improveBtn: "सुधारें",
      improving: "सुधार हो रहा है…",
      pdfModeBtn: "PDF दस्तावेज़",
      pdfModeTitle: "डाउनलोड योग्य PDF प्रारूप में विधिक दस्तावेज़ तैयार करें",
      pdfModeBadge: "PDF विधिक दस्तावेज़ मोड",
      pdfReadyTitle: "विधिक दस्तावेज़ तैयार है (PDF)",
      openPdf: "PDF खोलें",
      openingPdf: "खुल रहा है…",
      openInNewTab: "नए टैब में खोलें",
      closePreview: "बंद करें",
      downloadPdf: "PDF डाउनलोड करें",
      downloadingPdf: "PDF तैयार हो रहा है…",
      placeholderPdf: "PDF में आवश्यक विधिक दस्तावेज़ लिखें (जैसे NDA, रोज़गार अनुबंध, विधिक नोटिस)...",
      threads: "थ्रेड्स",
      totalSuffix: "कुल",
      noThreads: "अभी कोई थ्रेड नहीं",
      untitledThread: "बिना शीर्षक थ्रेड",
      context: "संदर्भ",
      outputs: "परिणाम",
      linkedScope: "जुड़ा दायरा:",
      defaultSourcesNote: "भारतीय अधिनियम एवं नियामक संग्रह",
      outputsActive: "चैट में विधिक विश्लेषण सक्रिय है",
      noOutputs: "अभी कोई परिणाम नहीं",
      properties: "गुण",
      agent: "एजेंट",
      knowledgeProp: "ज्ञानकोष",
      indianStatutes: "भारतीय अधिनियम",
      model: "मॉडल",
      relevanceScore: "प्रासंगिकता स्कोर:",
      suggestions: [
        "चेंज ऑफ़ कंट्रोल का विश्लेषण करें",
        "SEBI अनुपालन चेकलिस्ट",
        "NDA समीक्षा तालिका बनाएँ",
        "कंपनी अधिनियम धारा 166 का सारांश",
      ],
    },

    settings: {
      title: "सेटिंग्स",
      loading: "लोड हो रहा है…",
      saved: "✓ सहेजा गया",
      profile: "प्रोफ़ाइल",
      fullName: "पूरा नाम",
      email: "ईमेल",
      role: "भूमिका",
      saving: "सहेजा जा रहा है…",
      saveProfile: "प्रोफ़ाइल सहेजें",
      workspace: "वर्कस्पेस",
      workspaceName: "वर्कस्पेस का नाम",
      saveWorkspace: "वर्कस्पेस सहेजें",
      preferences: "प्राथमिकताएँ",
      languageTitle: "इंटरफ़ेस और सहायक की भाषा",
      languageDesc:
        "पूरे प्लेटफ़ॉर्म और AI उत्तरों के लिए अंग्रेज़ी या हिन्दी चुनें",
      autoSaveTitle: "थ्रेड स्वतः सहेजें",
      autoSaveDesc: "सभी संवाद थ्रेड्स को इतिहास में स्वतः सहेजें",
      citationsTitle: "उद्धरण दिखाएँ",
      citationsDesc: "सहायक के उत्तरों में स्रोत उद्धरण दिखाएँ",
      darkModeTitle: "डार्क मोड",
      darkModeDesc: "डार्क रंग थीम पर स्विच करें (जल्द आ रहा है)",
      sessionTitle: "सत्र और प्रमाणीकरण",
      guestUser: "अतिथि उपयोगकर्ता",
      authorizedMember: "अधिकृत सदस्य",
      signedInPrefix: "साइन इन ईमेल:",
      guestNote:
        "आप वर्तमान में बिना प्रमाणीकरण के अतिथि मोड में SpecterAI देख रहे हैं।",
      workspacePrefix: "वर्कस्पेस:",
    },

    space: {
      title: "साझा स्पेस",
      desc: "हल्का बहु-उपयोगकर्ता वर्कस्पेस दृश्य।",
    },

    speech: {
      start: "बोलकर लिखें",
      stop: "डिक्टेशन रोकें",
      listening: "सुन रहा है… बोलिए",
      transcribing: "ऑडियो बदला जा रहा है…",
      micDenied: "माइक्रोफ़ोन की अनुमति अस्वीकृत है। कृपया ब्राउज़र में अनुमति दें।",
      noSpeech: "कोई आवाज़ नहीं मिली। कृपया पुनः प्रयास करें।",
      unsupported: "इस ब्राउज़र में वॉइस डिक्टेशन समर्थित नहीं है।",
      failed: "ऑडियो ट्रांसक्राइब नहीं हो सका। कृपया पुनः प्रयास करें।",
    },
  },
} as const;

export type TranslationDict = typeof translations.en;
