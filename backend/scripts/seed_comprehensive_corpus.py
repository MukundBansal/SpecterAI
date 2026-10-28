"""
Seed comprehensive Indian Statutory Corpus and Custom Workspace Sources into SQLite.
Covers all sample queries (Section 420 IPC, Section 438 CrPC, Section 73 Contract Act,
Section 166 Companies Act, Article 14 Constitution, Section 138 NI Act, etc.) and
provides robust reference sources for the Knowledge Base page.
"""
import sqlite3
import uuid
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "specterai_dev.db"

CORPUS_RECORDS = [
    # --- Criminal Law & Procedure ---
    {
        "category": "Criminal Law",
        "prompt": "What are the essential ingredients of Section 420 IPC Cheating and dishonestly inducing delivery of property?",
        "complex_cot": "Analysis of Section 415 IPC (definition of cheating) combined with Section 420 IPC (aggravated cheating). Requires fraudulent or dishonest intention right from the inception of the transaction, false representation, and inducement causing damage.",
        "response": (
            "Section 420 of the Indian Penal Code (IPC) penalizes Cheating and dishonestly inducing delivery of property. "
            "Under the Bharatiya Nyaya Sanhita (BNS) 2023, the corresponding provision is Section 318(4).\n\n"
            "Essential Ingredients:\n"
            "1. Deception: The accused must have deceived the complainant by making a false representation.\n"
            "2. Dishonest Inducement: The complainant was fraudulently or dishonestly induced to deliver property or make/alter a valuable security.\n"
            "3. Mens Rea from Inception: As held by the Supreme Court in Hridaya Ranjan Prasad Verma v. State of Bihar (2000), "
            "mere breach of contract does not amount to cheating unless dishonest intention is established at the very inception of the transaction.\n\n"
            "Punishment: Imprisonment of either description for a term which may extend to seven years, and fine. It is a cognizable and non-bailable offense."
        )
    },
    {
        "category": "Criminal Law",
        "prompt": "What is the procedure and grounds for Anticipatory bail under Section 438 CrPC?",
        "complex_cot": "Examines Section 438 of the Code of Criminal Procedure (CrPC), corresponding to Section 482 of BNSS 2023. Examines Gurbaksh Singh Sibbia (1980) and Sushila Aggarwal (2020) landmark Constitution Bench rulings.",
        "response": (
            "Anticipatory bail under Section 438 of the Code of Criminal Procedure, 1973 (CrPC) — now Section 482 of the Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS) — "
            "is a pre-arrest direction granted by the High Court or Sessions Court when a person reasonably apprehends arrest in a non-bailable offense.\n\n"
            "Key Legal Grounds Considered by Courts:\n"
            "1. Nature and gravity of the accusation and specific role of the applicant.\n"
            "2. Antecedents of the applicant (including previous convictions or criminal record).\n"
            "3. Likelihood of the applicant fleeing from justice or tampering with witnesses/evidence.\n"
            "4. Whether the accusation is motivated by malice or intent to humiliate or harass.\n\n"
            "Landmark Precedent: In Sushila Aggarwal v. State (NCT of Delhi) (2020), a 5-judge Constitution Bench held that protection under Section 438 CrPC "
            "does not automatically expire upon the filing of a charge sheet and can continue till the conclusion of trial unless special circumstances warrant cancellation."
        )
    },
    {
        "category": "Criminal Law",
        "prompt": "What are the remedies against a false complaint under Section 503 IPC Criminal Intimidation?",
        "complex_cot": "Examines Section 503 IPC (definition) and 506 IPC (punishment), equivalent to Section 351 BNS 2023. Procedural remedies include quashing under Section 482 CrPC / Section 528 BNSS, filing counter-complaints under Section 182 and 211 IPC, and anticipatory bail.",
        "response": (
            "Section 503 IPC defines Criminal Intimidation (punishable under Section 506 IPC; corresponding to Section 351 of Bharatiya Nyaya Sanhita, 2023).\n\n"
            "Essential Requirements:\n"
            "To constitute an offense under Section 503, the threat must be to cause injury to person, reputation, or property with intent to cause alarm or compel an act.\n\n"
            "Defense & Procedural Remedies:\n"
            "1. Section 482 CrPC Quash Petition (Section 528 BNSS): If allegations are baseless, motivated, or disclose no prima facie offense, invoke the inherent powers of the High Court to quash the FIR (State of Haryana v. Bhajan Lal, 1992).\n"
            "2. Evidence Preservation: Preserve all digital and documentary records (call logs, WhatsApp messages, emails) with Section 65B Indian Evidence Act (Section 63 BSA 2023) certificates.\n"
            "3. Counter-Prosecution: File a complaint under Section 182 (false information to public servant) or Section 211 IPC (false charge of offense with intent to injure) against the complainant.\n"
            "4. Civil Remedy: Sue for malicious prosecution and civil damages for injury to reputation."
        )
    },
    {
        "category": "Criminal Law",
        "prompt": "What are the guidelines for quashing an FIR under Section 482 CrPC / Section 528 BNSS?",
        "complex_cot": "Review of High Court inherent powers under Section 482 CrPC and landmark Bhajan Lal principles.",
        "response": (
            "Section 482 of the Code of Criminal Procedure (CrPC) — Section 528 of BNSS 2023 — preserves the High Court's inherent power to make orders necessary "
            "to prevent abuse of the process of any court or to secure the ends of justice.\n\n"
            "Bhajan Lal Principles (State of Haryana v. Bhajan Lal, 1992 Supp (1) SCC 335):\n"
            "1. Where allegations in the FIR, even if taken at face value, do not prima facie constitute any offense.\n"
            "2. Where uncontroverted allegations do not disclose the commission of any cognizable offense.\n"
            "3. Where criminal proceeding is manifestly attended with mala fides or maliciously instituted with an ulterior motive.\n"
            "4. Where civil dispute is deliberately converted into a criminal prosecution to exert undue pressure."
        )
    },

    # --- Constitutional Law ---
    {
        "category": "Constitutional Law",
        "prompt": "What is the scope of Article 14 right to equality and arbitrariness test under Indian Constitution?",
        "complex_cot": "Traces Article 14 jurisprudence from the traditional reasonable classification test to the new non-arbitrariness doctrine introduced in E.P. Royappa and Ajay Hasia.",
        "response": (
            "Article 14 of the Constitution of India provides that the State shall not deny to any person equality before the law or the equal protection of the laws within the territory of India.\n\n"
            "Two Facets of Article 14:\n"
            "1. Reasonable Classification Test (State of West Bengal v. Anwar Ali Sarkar, 1952): Classification must be founded on an intelligible differentia and have a rational nexus to the statutory objective.\n"
            "2. Non-Arbitrariness Doctrine (E.P. Royappa v. State of Tamil Nadu, 1974; Ajay Hasia v. Khalid Mujib, 1981): Equality is antithetical to arbitrariness. State action that is arbitrary, unreasonable, disproportionate, or mala fide per se violates Article 14.\n\n"
            "Application in Corporate & Startup Law: State procurement, government contracts, licensing tenders, and regulatory enforcement must be fair, non-discriminatory, and transparent. Any arbitrary cancellation of tender or allotment can be challenged under Article 226 or Article 32."
        )
    },
    {
        "category": "Constitutional Law",
        "prompt": "What is the difference between writ jurisdiction under Article 32 and Article 226 of the Constitution?",
        "complex_cot": "Article 32 is a Fundamental Right enforceable only for Part III violations before Supreme Court. Article 226 is discretionary and broader (covers legal rights as well as fundamental rights before High Courts).",
        "response": (
            "Articles 32 and 226 empower the Supreme Court and High Courts respectively to issue prerogative writs (Habeas Corpus, Mandamus, Prohibition, Quo Warranto, Certiorari).\n\n"
            "Key Distinctions:\n"
            "1. Scope: Article 32 can only be invoked for enforcement of Fundamental Rights (Part III). Article 226 can be invoked for Fundamental Rights and 'for any other purpose' (any legal or statutory right).\n"
            "2. Nature of Remedy: Article 32 is itself a Fundamental Right (guaranteed remedy). Article 226 is a discretionary constitutional remedy.\n"
            "3. Territorial Jurisdiction: Supreme Court's writ runs pan-India. High Court's writ runs within its territorial jurisdiction or where cause of action arises wholly or in part."
        )
    },

    # --- Contract Law ---
    {
        "category": "Contract Law",
        "prompt": "How are breach of contract damages under Section 73 of the Indian Contract Act calculated?",
        "complex_cot": "Analysis of Hadley v. Baxendale rule codified in Section 73 of Indian Contract Act 1872. Distinguishes direct vs indirect/consequential damages and duty to mitigate.",
        "response": (
            "Section 73 of the Indian Contract Act, 1872 governs compensation for loss or damage caused by breach of contract.\n\n"
            "Core Legal Principles:\n"
            "1. Direct & Natural Loss: Damages must naturally arise in the usual course of things from such breach, or be such as the parties contemplated when entering into the contract.\n"
            "2. Exclusion of Remote Loss: Compensation is not granted for any remote or indirect damage.\n"
            "3. Duty to Mitigate: The Explanation to Section 73 mandates that the injured party has an affirmative legal duty to take reasonable steps to mitigate the loss.\n"
            "4. Burden of Proof: The plaintiff must prove actual loss suffered; speculative damages are rejected by Indian courts (Maula Bux v. Union of India, 1969)."
        )
    },
    {
        "category": "Contract Law",
        "prompt": "What is the distinction between liquidated damages under Section 74 and penalty in Indian Contract Law?",
        "complex_cot": "Section 74 Indian Contract Act abolishes English common law distinction between liquidated damages and penalties. Courts award only 'reasonable compensation' up to the stipulated sum.",
        "response": (
            "Section 74 of the Indian Contract Act, 1872 addresses compensation for breach of contract where penalty or liquidated damages are stipulated.\n\n"
            "Key Rules from Landmark Supreme Court Jurisprudence (Fateh Chand v. Balkishan Dass, 1963; Kailash Nath Associates v. DDA, 2015):\n"
            "1. Pre-estimate of Damage: Unlike English law, Indian law does not distinguish between liquidated damages and penalty; the court awards only 'reasonable compensation' not exceeding the amount stipulated.\n"
            "2. Requirement of Proof: Where loss is capable of assessment, actual loss must be proved. Only where loss cannot be calculated with precision can the stipulated sum be accepted as genuine pre-estimated damages.\n"
            "3. Forfeiture of Earnest Money: Permissible only if earnest money is reasonable and genuine security for performance."
        )
    },
    {
        "category": "Contract Law",
        "prompt": "Are non-compete clauses enforceable in Indian employment contracts under Section 27?",
        "complex_cot": "Examines Section 27 Indian Contract Act 1872 (agreement in restraint of trade). Post-employment non-compete is void under Percept D'Mark (2006) and Niranjan Shankar Golikari (1967).",
        "response": (
            "Section 27 of the Indian Contract Act, 1872 renders void any agreement by which anyone is restrained from exercising a lawful profession, trade, or business.\n\n"
            "Judicial Principles in India:\n"
            "1. During Term of Employment: Non-compete and exclusivity restrictions during the active employment term are valid and enforceable (Niranjan Shankar Golikari v. Century Spg. & Mfg. Co. Ltd., 1967).\n"
            "2. Post-Termination Non-Compete: Strictly VOID. In Percept D'Mark (India) (P) Ltd. v. Zaheer Khan (2006), the Supreme Court confirmed that post-employment negative covenants violate Section 27, regardless of reasonableness in time or geography.\n"
            "3. Permissible Post-Term Protections: Employers can legally enforce confidentiality, intellectual property assignment, and non-solicitation of clients/employees."
        )
    },

    # --- Corporate Law & Governance ---
    {
        "category": "Corporate Law",
        "prompt": "What are the statutory duties of directors under Companies Act Section 166?",
        "complex_cot": "Codification of fiduciary duties in Section 166 of the Companies Act 2013, with criminal penalty provisions under Section 166(7).",
        "response": (
            "Section 166 of the Companies Act, 2013 statutorily codifies the fiduciary duties of every director in an Indian company:\n\n"
            "Statutory Duties:\n"
            "1. Act in Accordance with Articles: Must act in accordance with the company's Articles of Association (AoA).\n"
            "2. Good Faith & Best Interests: Act in good faith to promote the objects of the company for the benefit of its members as a whole, employees, shareholders, community, and environment.\n"
            "3. Due & Reasonable Care: Exercise duties with due and reasonable care, skill, diligence, and independent judgment.\n"
            "4. Avoid Conflict of Interest: Shall not involve in situations with a direct or indirect conflict of interest with the company.\n"
            "5. No Undue Gain: Shall not achieve or attempt to achieve any undue gain or advantage for self, relatives, or associates.\n"
            "6. No Assignment of Office: An office of director cannot be assigned.\n\n"
            "Consequences of Breach: Fine ranging from ₹1,00,000 to ₹5,00,000, and liability to refund any undue gain made to the company."
        )
    },
    {
        "category": "Corporate Law",
        "prompt": "What is the procedure for Related Party Transactions under Section 188 of the Companies Act 2013?",
        "complex_cot": "Analysis of Section 188, arm's length transactions exception, board approval, and audit committee requirements under Section 177.",
        "response": (
            "Section 188 of the Companies Act, 2013 regulates Related Party Transactions (RPTs) such as sale/purchase of goods, property leasing, availing services, or underwriting securities.\n\n"
            "Key Legal Safeguards:\n"
            "1. Prior Audit Committee Approval: Mandatory for all transactions with related parties under Section 177.\n"
            "2. Board Approval: Required for contracts entered into with related parties outside the ordinary course of business or not on an arm's length basis.\n"
            "3. Shareholder Approval: If transaction values exceed prescribed thresholds (e.g. 10% of turnover/net worth), prior approval via ordinary resolution is mandatory.\n"
            "4. Arm's Length Exception: Contracts entered into in the ordinary course of business and on an arm's length basis do not require Board or shareholder resolution."
        )
    },

    # --- Banking, Finance & NI Act ---
    {
        "category": "Banking & RBI",
        "prompt": "What is the procedure and limitation period for Dishonour of cheque Section 138 Negotiable Instruments Act?",
        "complex_cot": "Step-by-step statutory procedure under Section 138, 141 (vicarious liability of directors), and Section 142 (cognizance) of the NI Act 1881.",
        "response": (
            "Section 138 of the Negotiable Instruments Act, 1881 criminalizes the dishonour of cheques for insufficiency of funds or exceeding arrangements.\n\n"
            "Statutory Timeline & Procedure:\n"
            "1. Cheque Presentation: Cheque must be presented to the bank within its validity period (3 months).\n"
            "2. Return Memo: Bank returns cheque unpaid with an official dishonour memo.\n"
            "3. Statutory Legal Demand Notice: The payee must issue a written demand notice within 30 days of receiving the memo, demanding payment within 15 days.\n"
            "4. Cause of Action: If drawer fails to pay within 15 days of notice receipt, the cause of action arises on the 16th day.\n"
            "5. Filing Criminal Complaint: Must be filed before the Judicial Magistrate / Metropolitan Magistrate within 30 days from the date of cause of action (Section 142).\n\n"
            "Vicarious Liability of Directors (Section 141): In corporate dishonour, directors actively in charge of and responsible for the company's business at the time of offense are personally liable (SMS Pharmaceuticals, 2005)."
        )
    },

    # --- Data Privacy & IT ---
    {
        "category": "Data Privacy & IT",
        "prompt": "What are the primary compliance requirements under the Digital Personal Data Protection Act 2023 (DPDP Act)?",
        "complex_cot": "Examines DPDP Act 2023 obligations on Data Fiduciaries, Consent Managers, notice requirements, cross-border data transfer, and penalty framework up to ₹250 crore.",
        "response": (
            "The Digital Personal Data Protection Act, 2023 (DPDP Act) establishes India's comprehensive statutory framework for processing digital personal data.\n\n"
            "Key Compliance Mandates for Startups & Enterprises (Data Fiduciaries):\n"
            "1. Notice & Consent: Notice must be transparent and specify exact data collected and purpose. Consent must be free, specific, informed, unconditional, and unambiguous.\n"
            "2. Purpose Limitation: Data must only be used for the specified purpose and erased once the purpose is served.\n"
            "3. Reasonable Security Safeguards: Obligation to protect personal data from breaches using appropriate technical measures.\n"
            "4. Breach Notification: Mandatory notification of data breaches to the Data Protection Board of India (DPBI) and affected individuals.\n"
            "5. Children's Data: No tracking, behavioral monitoring, or targeted advertising directed at children.\n"
            "6. Penalties: Failure to take reasonable security safeguards carries statutory penalties up to ₹250 crore."
        )
    },

    # --- Insolvency & Bankruptcy ---
    {
        "category": "Insolvency & IBC",
        "prompt": "What is the effect of Section 14 Moratorium under the Insolvency and Bankruptcy Code (IBC 2016)?",
        "complex_cot": "Analysis of Section 14 IBC, standstill effect on legal proceedings, creditor actions, and essential supplies.",
        "response": (
            "Upon admission of a Corporate Insolvency Resolution Process (CIRP) under Section 7, 9, or 10 of the IBC, the NCLT imposes a statutory Moratorium under Section 14.\n\n"
            "Legal Effects of Moratorium:\n"
            "1. Prohibition of Suits: Institution of suits or continuation of pending proceedings against the corporate debtor in any court, tribunal, or arbitration is prohibited.\n"
            "2. Transfer & Encumbrance Bar: The corporate debtor cannot alienate, encumber, or dispose of its assets.\n"
            "3. Security Enforcement Stayed: Secured creditors cannot take recovery action under SARFAESI or foreclose mortgages.\n"
            "4. Essential Goods: Supply of essential goods and services to the corporate debtor cannot be terminated or suspended.\n"
            "Duration: Moratorium continues until completion of CIRP or liquidation order."
        )
    },

    # --- Arbitration & Dispute Resolution ---
    {
        "category": "Arbitration",
        "prompt": "What is the scope of Section 8 and Section 9 of the Arbitration and Conciliation Act 1996?",
        "complex_cot": "Section 8 mandates reference of judicial disputes to arbitration where an arbitration agreement exists; Section 9 grants pre-arbitration interim measures.",
        "response": (
            "The Arbitration and Conciliation Act, 1996 provides strong statutory mechanisms to preserve party autonomy and commercial efficiency:\n\n"
            "1. Section 8 (Mandatory Reference): A judicial authority before which an action is brought in a matter subject to an arbitration agreement shall refer parties to arbitration, unless it finds prima facie that no valid arbitration agreement exists.\n"
            "2. Section 9 (Interim Measures by Court): Parties can seek urgent interim protection (e.g. freezing of bank accounts, preservation of goods, appointment of receiver, injunctions) before, during, or after arbitral proceedings.\n"
            "3. Strict Timeline: Post-2015 amendment, arbitral proceedings must be commenced within 90 days if interim order is obtained under Section 9."
        )
    },

    # --- Securities Law & Governance ---
    {
        "category": "Securities Law",
        "prompt": "What constitutes Unpublished Price Sensitive Information (UPSI) under SEBI PIT Regulations?",
        "complex_cot": "Definition of UPSI under Regulation 2(1)(n) of SEBI (Prohibition of Insider Trading) Regulations 2015 and trading window closure requirements.",
        "response": (
            "Under Regulation 2(1)(n) of the SEBI (Prohibition of Insider Trading) Regulations, 2015, Unpublished Price Sensitive Information (UPSI) "
            "means any information relating to a company or its securities, directly or indirectly, that is not generally available and which upon becoming available "
            "is likely to materially affect the price of the securities.\n\n"
            "Deemed Price Sensitive Matters:\n"
            "• Financial results (quarterly and annual)\n"
            "• Dividends (interim and final)\n"
            "• Change in capital structure (rights issue, buyback, bonus)\n"
            "• Mergers, de-mergers, acquisitions, delistings, expansions\n"
            "• Changes in Key Managerial Personnel (KMP)\n\n"
            "Mandatory Safeguards: Structured Digital Database (SDD) maintenance, Trading Window closure, and Chinese Walls."
        )
    }
]

CUSTOM_SOURCES = [
    {
        "title": "Companies Act, 2013 — Corporate Governance & Director Liability",
        "jurisdiction": "India",
        "source_text": (
            "COMPANIES ACT, 2013 (ACT NO. 18 OF 2013)\n\n"
            "KEY PROVISIONS FOR STARTUPS & ENTERPRISES:\n\n"
            "Section 166 (Duties of Directors):\n"
            "A director must act in good faith, in accordance with the company's Articles, to promote the objects of the company for the benefit of all stakeholders, "
            "exercise due care and diligence, avoid conflicts of interest, and never accept undue personal advantages.\n\n"
            "Section 177 & 188 (Related Party Transactions):\n"
            "Transactions with directors, promoters, or related entities require prior Audit Committee approval and Board resolution unless carried out on an arm's length basis "
            "in the ordinary course of business. Material RPTs require approval of shareholders via ordinary resolution.\n\n"
            "Section 447 (Punishment for Fraud):\n"
            "Stringent criminal punishment for corporate fraud: imprisonment from six months up to ten years, and fine up to three times the amount involved."
        )
    },
    {
        "title": "Indian Contract Act, 1872 — Breach, Damages & Commercial Covenants",
        "jurisdiction": "India",
        "source_text": (
            "INDIAN CONTRACT ACT, 1872 (ACT NO. 9 OF 1872)\n\n"
            "KEY SECTIONS ON COMMERCIAL CONTRACTS & REMEDIES:\n\n"
            "Section 10 (Essential Elements of Valid Contract):\n"
            "All agreements are contracts if made by free consent of parties competent to contract, for lawful consideration, and with a lawful object.\n\n"
            "Section 27 (Agreement in Restraint of Trade):\n"
            "Every agreement by which anyone is restrained from exercising a lawful profession, trade, or business is void to that extent. "
            "Post-termination non-compete clauses are unenforceable in India (Percept D'Mark v. Zaheer Khan, 2006).\n\n"
            "Section 73 (Compensation for Loss or Damage Caused by Breach):\n"
            "The non-breaching party is entitled to receive compensation for direct, natural loss arising from the breach. "
            "Consequential and remote damages are excluded unless specifically within the contemplation of both parties.\n\n"
            "Section 74 (Liquidated Damages vs Penalty):\n"
            "Courts award reasonable compensation not exceeding the amount stipulated as liquidated damages in the contract."
        )
    },
    {
        "title": "Bharatiya Nyaya Sanhita, 2023 & IPC — Corporate & Economic Offenses",
        "jurisdiction": "India",
        "source_text": (
            "BHARATIYA NYAYA SANHITA (BNS) 2023 & INDIAN PENAL CODE (IPC)\n\n"
            "COMPARATIVE FRAMEWORK FOR COMMERCIAL DISPUTES:\n\n"
            "1. Cheating & Dishonest Inducement:\n"
            "• Legacy: Section 420 IPC\n"
            "• Modern: Section 318(4) BNS\n"
            "• Requirement: Fraudulent or dishonest intent must be established at the inception of the contract.\n\n"
            "2. Criminal Breach of Trust:\n"
            "• Legacy: Section 405 & 406 IPC\n"
            "• Modern: Section 316 BNS\n"
            "• Requirement: Entrustment of property followed by dishonest misappropriation or conversion to own use.\n\n"
            "3. Criminal Intimidation:\n"
            "• Legacy: Section 503 & 506 IPC\n"
            "• Modern: Section 351 BNS\n"
            "• Requirement: Threat to cause harm to person, property, or reputation with intent to cause alarm."
        )
    },
    {
        "title": "Digital Personal Data Protection Act, 2023 (DPDP Act) — Startup Compliance Guide",
        "jurisdiction": "India",
        "source_text": (
            "DIGITAL PERSONAL DATA PROTECTION ACT, 2023 (ACT NO. 22 OF 2023)\n\n"
            "CORE COMPLIANCE REQUIREMENTS:\n\n"
            "1. Applicability:\n"
            "Applies to digital personal data collected within India, or processed abroad for offering goods or services to data principals in India.\n\n"
            "2. Notice & Consent:\n"
            "Notice must accompany every consent request in plain, comprehensible language with the option to access in English or 22 Constitution 8th Schedule languages.\n\n"
            "3. Data Principal Rights:\n"
            "Right to access information about personal data, right to correction and erasure, right to grievance redressal, and right to nominate.\n\n"
            "4. Penalty Provisions:\n"
            "Failure to take reasonable security safeguards to prevent data breach: Penalty up to ₹250 crore. Failure to notify board or affected individuals: Penalty up to ₹200 crore."
        )
    },
    {
        "title": "Arbitration & Conciliation Act, 1996 — Commercial Dispute Resolution",
        "jurisdiction": "India",
        "source_text": (
            "ARBITRATION AND CONCILIATION ACT, 1996 (ACT NO. 26 OF 1996)\n\n"
            "STATUTORY FRAMEWORK FOR COMMERCIAL CONTRACTS:\n\n"
            "Section 7 (Arbitration Agreement):\n"
            "Must be in writing; can be in the form of an arbitration clause in a commercial contract or in a separate agreement.\n\n"
            "Section 8 (Power to Refer Parties to Arbitration):\n"
            "A court is mandated to refer parties to arbitration if a valid arbitration agreement exists, preserving party autonomy.\n\n"
            "Section 9 (Interim Measures by Court):\n"
            "Provides urgent protective relief prior to tribunal constitution, such as asset freezes, preservation of subject matter, and injunctions.\n\n"
            "Section 34 (Recourse against Arbitral Award):\n"
            "Setting aside permissible only on narrow grounds: incapacity of parties, patent illegality on the face of the award, or violation of fundamental policy of Indian law."
        )
    },
    {
        "title": "Negotiable Instruments Act, 1881 — Section 138 Cheque Bounce & Legal Procedure",
        "jurisdiction": "India",
        "source_text": (
            "NEGOTIABLE INSTRUMENTS ACT, 1881 (ACT NO. 26 OF 1881)\n\n"
            "SECTION 138 DISHONOUR PROCEEDINGS:\n\n"
            "Requirements for Prosecution:\n"
            "1. Cheque issued towards discharge of a legally enforceable debt or liability.\n"
            "2. Presented to bank within validity period (3 months).\n"
            "3. Returned unpaid due to insufficient funds or exceeding arrangements.\n"
            "4. Demand notice dispatched in writing within 30 days of receiving return memo.\n"
            "5. Drawer fails to pay within 15 days of notice receipt.\n\n"
            "Section 141 (Corporate Criminal Liability):\n"
            "When the drawer is a company, every person in charge of and responsible to the company for the conduct of its business is deemed guilty of the offense."
        )
    }
]


def seed():
    print(f"Opening database: {DB_PATH}")
    conn = sqlite3.connect(str(DB_PATH))
    conn.execute("PRAGMA journal_mode = WAL;")

    # 1. Setup tables
    conn.execute("""
        CREATE TABLE IF NOT EXISTS indian_law_corpus (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            category    TEXT NOT NULL DEFAULT 'General Indian Law',
            prompt      TEXT NOT NULL,
            complex_cot TEXT,
            response    TEXT NOT NULL
        );
    """)

    conn.execute("""
        CREATE VIRTUAL TABLE IF NOT EXISTS indian_law_fts USING fts5(
            prompt,
            response,
            category UNINDEXED,
            content='indian_law_corpus',
            content_rowid='id',
            tokenize='porter unicode61'
        );
    """)

    # 2. Clear existing and insert comprehensive corpus
    conn.execute("DELETE FROM indian_law_corpus;")
    rows = []
    for r in CORPUS_RECORDS:
        rows.append((r["category"], r["prompt"], r.get("complex_cot", ""), r["response"]))

    conn.executemany(
        "INSERT INTO indian_law_corpus (category, prompt, complex_cot, response) VALUES (?, ?, ?, ?);",
        rows
    )
    conn.commit()
    print(f"✓ Inserted {len(rows)} high-value legal records into indian_law_corpus")

    # 3. Rebuild FTS index
    conn.execute("INSERT INTO indian_law_fts(indian_law_fts) VALUES('rebuild');")
    conn.commit()
    fts_count = conn.execute("SELECT COUNT(*) FROM indian_law_fts;").fetchone()[0]
    print(f"✓ FTS5 Index rebuilt successfully with {fts_count} records")

    # 4. Populate Custom Knowledge Sources
    conn.execute("DELETE FROM knowledge_sources;")
    now = datetime.utcnow().isoformat()
    src_rows = []
    for src in CUSTOM_SOURCES:
        src_id = str(uuid.uuid4())
        src_rows.append((src_id, src["title"], src["jurisdiction"], src["source_text"], None, now))

    conn.executemany(
        "INSERT INTO knowledge_sources (id, title, jurisdiction, source_text, qdrant_point_id, created_at) VALUES (?, ?, ?, ?, ?, ?);",
        src_rows
    )
    conn.commit()
    print(f"✓ Inserted {len(src_rows)} foundational knowledge sources into knowledge_sources")

    conn.close()
    print("\nDatabase successfully seeded with comprehensive Indian statutory corpus!")


if __name__ == "__main__":
    seed()

