"""
Workflows router — manage workflows, steps, and runs with full LLM execution.
MongoDB-backed (replaces SQLAlchemy).
"""
import logging
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database

from app.core.auth import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.models.models import (
    DOCUMENTS, PROJECTS, USAGE_EVENTS, WORKFLOWS, WORKFLOW_RUNS, WORKFLOW_STEPS,
    WorkflowStepType,
    new_usage_event, new_workflow, new_workflow_run, new_workflow_step, to_schema,
)
from app.schemas.schemas import (
    WorkflowCreate,
    WorkflowDetail,
    WorkflowOut,
    WorkflowRunCreate,
    WorkflowRunOut,
    WorkflowStepCreate,
    WorkflowStepOut,
)
from app.services import llm_service

logger = logging.getLogger(__name__)
router = APIRouter()

# ---------- Predefined Templates with Real Execution Pipelines ----------

TEMPLATE_STEPS: dict[str, list[dict[str, Any]]] = {
    "Contract Review": [
        {
            "type": WorkflowStepType.selection,
            "order_index": 0,
            "collects_label": "Review Focus",
            "config": {
                "title": "Select Contract Review Focus",
                "description": "Choose the risk profile and primary legal objective for this review.",
                "options": [
                    {"label": "M&A Due Diligence & Change of Control", "value": "M&A Due Diligence & Change of Control"},
                    {"label": "Vendor Risk & Indemnity Assessment", "value": "Vendor Risk & Indemnity Assessment"},
                    {"label": "Employment & IP Assignment Audit", "value": "Employment & IP Assignment Audit"},
                    {"label": "General Regulatory & Enforceability Review", "value": "General Regulatory & Enforceability Review"},
                ],
                "default": "M&A Due Diligence & Change of Control",
            },
        },
        {
            "type": WorkflowStepType.prompt,
            "order_index": 1,
            "collects_label": "Risk Analysis",
            "config": {
                "title": "AI Clause Risk & Enforceability Scan",
                "description": "Scans clauses for non-standard terms, unilateral liabilities, and statutory red flags under Indian law.",
                "default_context": (
                    "Agreement between Alpha Tech Services Pvt Ltd ('Vendor') and Zeta Retail India Ltd ('Customer'). "
                    "Section 8: 'Vendor maximum aggregate liability shall under no circumstances exceed the total fees paid in the preceding 1 month.' "
                    "Section 12: 'Vendor may terminate for convenience upon 7 days written notice. Customer shall have no right of termination for convenience.' "
                    "Section 15: 'Governing Law: England and Wales. Dispute Resolution: LCIA London.'"
                ),
                "prompt_template": (
                    "You are SpecterAI's senior contract analysis intelligence agent. Review the following contract / legal matter "
                    "with focus on: {focus}.\n\n"
                    "Matter Context / Contract Text:\n{matter_input}\n\n"
                    "Perform a thorough legal analysis under Indian Law (Indian Contract Act 1872, Companies Act 2013, Specific Relief Act):\n"
                    "1. Clause-by-clause risk identification (Classified as HIGH, MEDIUM, or LOW risk)\n"
                    "2. Enforceability flags under Indian jurisprudence (e.g., Section 27 non-compete restraint of trade, Section 73/74 limitation of liability vs indemnity)\n"
                    "3. Key missing protective covenants\n"
                    "4. Precise redline counter-proposals to safeguard the client"
                ),
            },
        },
        {
            "type": WorkflowStepType.response,
            "order_index": 2,
            "collects_label": "Executive Summary & Redlines",
            "config": {
                "title": "Executive Summary & Redlines",
                "description": "Formats findings into an executive matrix with actionable counsel recommendations.",
                "format": "markdown",
            },
        },
    ],
    "Due Diligence Checklist": [
        {
            "type": WorkflowStepType.selection,
            "order_index": 0,
            "collects_label": "Target Entity & Scope",
            "config": {
                "title": "Select Target Entity Type",
                "description": "Choose the corporate structure and regulatory scope for due diligence.",
                "options": [
                    {"label": "Private Limited Company (Startup / Growth Stage)", "value": "Private Limited Company"},
                    {"label": "Listed Public Company (SEBI LODR Compliance)", "value": "Listed Public Company"},
                    {"label": "DPIIT-Recognized Startup (Angel Tax & Exemptions)", "value": "DPIIT-Recognized Startup"},
                    {"label": "Limited Liability Partnership (LLP Act 2008)", "value": "Limited Liability Partnership"},
                ],
                "default": "Private Limited Company",
            },
        },
        {
            "type": WorkflowStepType.prompt,
            "order_index": 1,
            "collects_label": "Diligence Verification",
            "config": {
                "title": "Statutory Due Diligence Engine",
                "description": "Audits corporate records against MCA, secretarial compliance, and regulatory disclosure standards.",
                "default_context": (
                    "Target: NeoScale Logistics Pvt Ltd (Incorporated Jan 2021, Bangalore). "
                    "Authorized Capital: Rs. 50,00,000; Paid-up: Rs. 10,00,000. "
                    "Form PAS-3 for Series A round filed with 45 days delay. "
                    "2 independent software contractors engaged without signed IP assignment agreements. "
                    "Lease deed for primary fulfillment center un-registered under Registration Act 1908."
                ),
                "prompt_template": (
                    "You are a senior M&A Due Diligence Counsel in India conducting a legal audit for: {focus}.\n\n"
                    "Matter / Data Room Context:\n{matter_input}\n\n"
                    "Perform a systematic diligence verification across these key heads:\n"
                    "1. Corporate Organization & Secretarial Compliance (MoA/AoA, Board/General Meeting minutes, statutory registers under Companies Act 2013)\n"
                    "2. Capital Structure & Shareholding (Authorized vs Paid-up capital, RoC Form PAS-3, SH-7, ESOP pool validity)\n"
                    "3. Material Contracts & Licenses (Change of control restrictions, assignment clauses, regulatory approvals)\n"
                    "4. Regulatory Compliance & Litigation (MCA filings AOC-4/MGT-7, tax claims, pending show cause notices)\n\n"
                    "Categorize each finding into 'Red Flag' (Deal breaker), 'Yellow Flag' (Regularizable), or 'Green Flag' (Compliant)."
                ),
            },
        },
        {
            "type": WorkflowStepType.response,
            "order_index": 2,
            "collects_label": "Diligence Report",
            "config": {
                "title": "Due Diligence Memorandum",
                "description": "Compiles executive summary, risk ratings, and conditions precedent (CPs) / conditions subsequent (CSs).",
                "format": "markdown",
            },
        },
    ],
    "Compliance Audit": [
        {
            "type": WorkflowStepType.selection,
            "order_index": 0,
            "collects_label": "Regulatory Regime",
            "config": {
                "title": "Select Regulatory Framework",
                "description": "Specify the regulatory authority guidelines to evaluate against.",
                "options": [
                    {"label": "MCA — Companies Act 2013 & Secretarial Standards", "value": "MCA — Companies Act 2013"},
                    {"label": "SEBI — LODR & Insider Trading (PIT) Regulations", "value": "SEBI — LODR & PIT Regulations"},
                    {"label": "RBI — Digital Lending Guidelines & NBFC Norms", "value": "RBI — Digital Lending & NBFC Norms"},
                    {"label": "DPDP Act 2023 — Data Protection & Privacy Governance", "value": "DPDP Act 2023"},
                ],
                "default": "MCA — Companies Act 2013",
            },
        },
        {
            "type": WorkflowStepType.prompt,
            "order_index": 1,
            "collects_label": "Compliance Audit",
            "config": {
                "title": "Regulatory Gap Analyzer",
                "description": "Cross-references institutional policies with statutory obligations and penalty thresholds.",
                "default_context": (
                    "Company: FinBridge Technologies India Pvt Ltd (Operating as a digital lending service provider partnered with an NBFC). "
                    "Audit scope: Compliance with RBI Digital Lending Guidelines 2022, storage of borrower KYC data, "
                    "First Loss Default Guarantee (FLDG) covenants, and annual secretarial return MGT-7 under Companies Act 2013."
                ),
                "prompt_template": (
                    "You are an Indian Regulatory Compliance specialist auditing organizational records against: {focus}.\n\n"
                    "Organizational Context / Audit Input:\n{matter_input}\n\n"
                    "Conduct a comprehensive compliance audit:\n"
                    "1. Statutory Obligations Assessment: Check adherence to key mandates, mandatory committees, and appointment rules.\n"
                    "2. Filing & Disclosure Calendar: Review statutory timelines, reporting mandates, and disclosure requirements.\n"
                    "3. Non-Compliance Liabilities: Identify potential compounding fees, adjudication proceedings, or penal provisions.\n"
                    "4. Corrective Action Plan (CAP): Actionable steps to regularize any identified non-compliance immediately."
                ),
            },
        },
        {
            "type": WorkflowStepType.response,
            "order_index": 2,
            "collects_label": "Audit Scorecard",
            "config": {
                "title": "Compliance Scorecard & Action Plan",
                "description": "Actionable scorecard with statutory deadlines and risk mitigations.",
                "format": "markdown",
            },
        },
    ],
    "Legal Research": [
        {
            "type": WorkflowStepType.selection,
            "order_index": 0,
            "collects_label": "Primary Subject Domain",
            "config": {
                "title": "Select Legal Domain",
                "description": "Target the research corpus to the relevant statutory domain.",
                "options": [
                    {"label": "Corporate Law & Shareholder Disputes (Companies Act 2013 / NCLT)", "value": "Corporate Law & Shareholder Disputes"},
                    {"label": "Commercial Contracts, Injunctions & Damages (Contract Act 1872)", "value": "Commercial Contracts, Injunctions & Damages"},
                    {"label": "Domestic & International Commercial Arbitration (A&C Act 1996)", "value": "Domestic & International Commercial Arbitration"},
                    {"label": "Digital Economy & Data Privacy (DPDP Act 2023 / IT Act 2000)", "value": "Digital Economy & Data Privacy"},
                ],
                "default": "Commercial Contracts, Injunctions & Damages",
            },
        },
        {
            "type": WorkflowStepType.prompt,
            "order_index": 1,
            "collects_label": "Jurisprudential Research",
            "config": {
                "title": "Precedent & Statutory Synthesizer",
                "description": "Synthesizes statutory text, amendments, notifications, and authoritative judicial interpretations.",
                "default_context": (
                    "What is the enforceability of post-termination non-solicitation of customers and employees "
                    "under Section 27 of the Indian Contract Act, 1872, and can an interim injunction be granted under the Specific Relief Act, 1963?"
                ),
                "prompt_template": (
                    "You are SpecterAI's Senior Legal Research Counsel in India. Conduct in-depth legal research on the topic:\n"
                    "Domain: {focus}\n"
                    "Research Proposition / Query:\n{matter_input}\n\n"
                    "Provide an authoritative legal research memorandum:\n"
                    "1. Statutory Framework: Exact sections, definitions, and legislative objectives under Indian law.\n"
                    "2. Judicial Interpretation: Landmark Supreme Court and High Court precedents, ratio decidendi, and prevailing judicial consensus.\n"
                    "3. Conflicting Jurisprudence: Any divergent views between High Courts or recent referral benches.\n"
                    "4. Practical Counsel Advice: How courts apply this doctrine in practice and tactical litigation/advisory recommendations."
                ),
            },
        },
        {
            "type": WorkflowStepType.response,
            "order_index": 2,
            "collects_label": "Research Memorandum",
            "config": {
                "title": "Legal Research Memorandum",
                "description": "Fully cited research brief ready for court submission or client advisory.",
                "format": "markdown",
            },
        },
    ],
    "Draft Generation": [
        {
            "type": WorkflowStepType.selection,
            "order_index": 0,
            "collects_label": "Agreement Type",
            "config": {
                "title": "Select Agreement / Document Type",
                "description": "Choose the legal instrument template to generate.",
                "options": [
                    {"label": "Mutual Non-Disclosure Agreement (NDA)", "value": "Mutual Non-Disclosure Agreement (NDA)"},
                    {"label": "Consultancy & Professional Services Agreement", "value": "Consultancy & Professional Services Agreement"},
                    {"label": "Board Resolution (Section 179 Companies Act)", "value": "Board Resolution (Section 179 Companies Act)"},
                    {"label": "Director Independence Declaration (Section 149(6))", "value": "Director Independence Declaration (Section 149(6))"},
                ],
                "default": "Mutual Non-Disclosure Agreement (NDA)",
            },
        },
        {
            "type": WorkflowStepType.prompt,
            "order_index": 1,
            "collects_label": "Drafting Engine",
            "config": {
                "title": "Tailored Legal Drafting Engine",
                "description": "Generates complete, publication-ready legal instruments with balanced covenants and jurisdiction clauses.",
                "default_context": (
                    "Disclosing Party: Specter Technologies India Pvt Ltd. Receiving Party: Meridian Capital Advisors LLP. "
                    "Purpose: Evaluation of AI legal technology integration and potential commercial distribution. "
                    "Term: 2 years. Governing Law: Laws of India. Seat of arbitration: New Delhi under A&C Act 1996."
                ),
                "prompt_template": (
                    "You are a master legal draftsman specializing in Indian corporate and commercial law.\n"
                    "Draft a complete, professionally worded legal document:\n"
                    "Document Type: {focus}\n"
                    "Specifications / Commercial Terms:\n{matter_input}\n\n"
                    "Ensure the draft includes:\n"
                    "1. Formal legal title, preamble, recitals (WHEREAS clauses), and effective date.\n"
                    "2. Precise definitions, confidentiality obligations, permitted disclosures, and standard carve-outs.\n"
                    "3. Dispute resolution with Arbitration under the Arbitration and Conciliation Act, 1996 (Seat/Venue in New Delhi / Mumbai).\n"
                    "4. Governing law (Laws of India) and exclusive jurisdiction of competent courts.\n"
                    "5. Execution block with signature lines for authorized signatories."
                ),
            },
        },
        {
            "type": WorkflowStepType.response,
            "order_index": 2,
            "collects_label": "Executable Draft",
            "config": {
                "title": "Completed Legal Document Draft",
                "description": "Full formal legal agreement formatted for immediate use.",
                "format": "markdown",
            },
        },
    ],
    "Clause Comparison": [
        {
            "type": WorkflowStepType.selection,
            "order_index": 0,
            "collects_label": "Clause Category",
            "config": {
                "title": "Select Clause Category to Compare",
                "description": "Choose the clause type to evaluate across contracting party positions.",
                "options": [
                    {"label": "Limitation of Liability & Indemnity Caps", "value": "Limitation of Liability & Indemnity Caps"},
                    {"label": "Non-Compete, Non-Solicit & Exclusivity (Section 27)", "value": "Non-Compete, Non-Solicit & Exclusivity"},
                    {"label": "Termination for Convenience & Material Breach Remedies", "value": "Termination for Convenience & Material Breach Remedies"},
                    {"label": "Intellectual Property Ownership & Moral Rights Waiver", "value": "Intellectual Property Ownership & Moral Rights Waiver"},
                ],
                "default": "Limitation of Liability & Indemnity Caps",
            },
        },
        {
            "type": WorkflowStepType.prompt,
            "order_index": 1,
            "collects_label": "Comparative Analysis",
            "config": {
                "title": "Clause Variance & Leverage Analyzer",
                "description": "Compares variations side-by-side, analyzing leverage, risk exposure, and enforceability under Indian law.",
                "default_context": (
                    "Clause Version A (Customer Draft): 'The Vendor shall unconditionally defend, indemnify, and hold harmless the Customer against any and all claims, losses, damages, liabilities, and expenses arising out of any breach, negligence, or willful misconduct without any monetary cap.'\n\n"
                    "vs\n\n"
                    "Clause Version B (Vendor Redline): 'Vendor liability under this indemnity shall be strictly limited to direct damages and shall not exceed the fees paid in the last 12 months, excluding all indirect, consequential, or punitive damages.'"
                ),
                "prompt_template": (
                    "You are a contract negotiation expert in India. Conduct a comparative clause analysis on: {focus}.\n\n"
                    "Clauses / Matter Input:\n{matter_input}\n\n"
                    "Provide a structured side-by-side comparative analysis:\n"
                    "1. Standard Market Practice: Typical balanced terms in Indian corporate transactions.\n"
                    "2. Party Positions Breakdown: Customer-favorable stance vs Vendor-favorable stance.\n"
                    "3. Risk & Exposure Evaluation: Hidden liabilities, statutory limits (e.g. liquidated damages under Section 74).\n"
                    "4. Compromise / Fallback Language: Battle-tested fallback clauses acceptable to both parties."
                ),
            },
        },
        {
            "type": WorkflowStepType.response,
            "order_index": 2,
            "collects_label": "Comparison Matrix",
            "config": {
                "title": "Clause Comparison Matrix & Fallbacks",
                "description": "Side-by-side comparison table with compromise language and negotiation notes.",
                "format": "markdown",
            },
        },
    ],
}


TEMPLATE_METADATA: dict[str, dict[str, str]] = {
    "Contract Review": {
        "category": "contracts",
        "badge": "Contracts",
        "description": "Analyze contracts clause-by-clause against your playbook. Flags risks, missing terms, and non-standard language under Indian law.",
    },
    "Due Diligence Checklist": {
        "category": "due_diligence",
        "badge": "M&A Diligence",
        "description": "Systematically review all data room documents against a configurable due diligence matrix under Companies Act 2013.",
    },
    "Compliance Audit": {
        "category": "compliance",
        "badge": "Regulatory",
        "description": "Scan organizational documents against SEBI, RBI, MCA, and DPDP Act 2023 regulatory requirements.",
    },
    "Legal Research": {
        "category": "research",
        "badge": "Research",
        "description": "Multi-step research across Indian statute corpus and judicial precedents with cited doctrines.",
    },
    "Draft Generation": {
        "category": "drafting",
        "badge": "Drafting",
        "description": "Generate professional, ready-to-execute legal documents tailored to Indian jurisdiction and dispute resolution.",
    },
    "Clause Comparison": {
        "category": "contracts",
        "badge": "Comparison",
        "description": "Compare contract clauses side-by-side, analyzing leverage, legal exposure, and compromise fallbacks.",
    },
}


def _extract_step_summary(steps: list[dict[str, Any]]) -> tuple[list[str], list[str]]:
    """Derive human-readable pipeline labels and selection options from concrete steps."""
    step_labels: list[str] = []
    focus_options: list[str] = []
    for step in steps:
        label = step.get("collects_label") or (step.get("config") or {}).get("title") or step.get("type", "").title()
        if label:
            step_labels.append(str(label))
        if step.get("type") == "selection" and not focus_options:
            raw_opts = (step.get("config") or {}).get("options") or []
            for opt in raw_opts:
                if isinstance(opt, dict):
                    val = opt.get("label") or opt.get("value")
                    if val:
                        focus_options.append(str(val))
                elif isinstance(opt, str) and opt.strip():
                    focus_options.append(opt.strip())
    return step_labels, focus_options


def _build_custom_steps(
    name: str,
    category: Optional[str] = None,
    description: Optional[str] = None,
    focus_options: Optional[list[str]] = None,
    prompt_template: Optional[str] = None,
    step_labels: Optional[list[str]] = None,
) -> list[dict[str, Any]]:
    """Build a 3-stage pipeline definition for a user-defined workflow."""
    clean_opts = [o.strip() for o in (focus_options or []) if o and o.strip()]
    if not clean_opts:
        clean_opts = [
            f"{name} — Standard Indian Law Review",
            "Risk & Statutory Compliance Check",
            "Executive Action & Redline Recommendations",
        ]

    clean_labels = [s.strip() for s in (step_labels or []) if s and s.strip()]
    label_1 = clean_labels[0] if len(clean_labels) > 0 else "Focus & Scope"
    label_2 = clean_labels[1] if len(clean_labels) > 1 else "AI Legal Analysis"
    label_3 = clean_labels[2] if len(clean_labels) > 2 else "Executive Report"

    custom_prompt = (prompt_template or "").strip()
    if custom_prompt:
        if "{matter_input}" not in custom_prompt:
            custom_prompt += "\n\nMatter Context / Document Text:\n{matter_input}"
        if "{focus}" not in custom_prompt:
            custom_prompt = "Focus Area: {focus}\n\n" + custom_prompt
    else:
        desc_line = f"Objective: {description}\n" if description else ""
        cat_line = f"Practice Category: {category}\n" if category else ""
        custom_prompt = (
            f"You are SpecterAI's Senior Legal Counsel running the '{name}' workflow.\n"
            f"{cat_line}{desc_line}"
            "Focus Area: {focus}\n\n"
            "Matter Context / Document Text:\n{matter_input}\n\n"
            "Deliver a structured, thorough legal analysis under applicable Indian statutes and judicial precedents, "
            "including key findings, risk ratings, statutory citations, and actionable next steps."
        )

    return [
        {
            "type": WorkflowStepType.selection,
            "order_index": 0,
            "collects_label": label_1,
            "config": {
                "title": f"Select {label_1}",
                "description": description or f"Choose the focus criteria for {name}.",
                "options": [{"label": opt, "value": opt} for opt in clean_opts],
                "default": clean_opts[0],
            },
        },
        {
            "type": WorkflowStepType.prompt,
            "order_index": 1,
            "collects_label": label_2,
            "config": {
                "title": f"{name} — {label_2}",
                "description": description or "AI-powered statutory & matter analysis.",
                "default_context": "",
                "prompt_template": custom_prompt,
            },
        },
        {
            "type": WorkflowStepType.response,
            "order_index": 2,
            "collects_label": label_3,
            "config": {
                "title": label_3,
                "description": "Structured legal report formatted for review.",
                "format": "markdown",
            },
        },
    ]


def ensure_workflow_steps(
    workflow: dict,
    db: Database,
    custom_spec: Optional[dict[str, Any]] = None,
) -> list[dict]:
    """Ensure a workflow has its concrete pipeline steps populated."""
    wf_id = workflow.get("id") or workflow.get("_id")
    raw_steps = list(
        db[WORKFLOW_STEPS]
        .find({"workflow_id": wf_id})
        .sort("order_index", 1)
    )
    if raw_steps:
        return [to_schema(s) for s in raw_steps]

    template_def = None
    if not custom_spec:
        template_name = workflow.get("name")
        template_def = TEMPLATE_STEPS.get(template_name)
        if not template_def:
            for key, val in TEMPLATE_STEPS.items():
                if key.lower() == (template_name or "").lower():
                    template_def = val
                    break

    if not template_def:
        spec = custom_spec or {}
        template_def = _build_custom_steps(
            name=workflow.get("name") or "Custom Workflow",
            category=workflow.get("category"),
            description=workflow.get("description"),
            focus_options=spec.get("focus_options"),
            prompt_template=spec.get("prompt_template"),
            step_labels=spec.get("step_labels"),
        )

    created_steps = []
    for s in template_def:
        step_type = s["type"]
        step = new_workflow_step(
            workflow_id=wf_id,
            type=step_type.value if hasattr(step_type, "value") else str(step_type),
            order_index=s["order_index"],
            config=s["config"],
            collects_label=s["collects_label"],
        )
        db[WORKFLOW_STEPS].insert_one(step)
        created_steps.append(to_schema(step))

    return created_steps


# ---------- Templates & Workflows CRUD ----------

@router.get("/templates")
def list_templates(current_user: dict = Depends(get_current_user)):
    """Return built-in workflow templates and active AI model metadata."""
    templates = []
    for name, steps in TEMPLATE_STEPS.items():
        meta = TEMPLATE_METADATA.get(name, {})
        step_labels, focus_options = _extract_step_summary(steps)
        prompt_cfg = next(
            (s.get("config") or {} for s in steps if s.get("type") == WorkflowStepType.prompt),
            {},
        )
        templates.append({
            "name": name,
            "category": meta.get("category", "general"),
            "badge": meta.get("badge", "Pipeline"),
            "description": meta.get("description", ""),
            "step_labels": step_labels,
            "focus_options": focus_options,
            "sample_context": prompt_cfg.get("default_context", ""),
        })
    return {
        "active_model": settings.groq_model if settings.has_groq else "mock",
        "llm_configured": settings.has_groq,
        "templates": templates,
    }


@router.get("/", response_model=list[WorkflowOut])
def list_workflows(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List all workflows owned by the current user."""
    workflows = list(
        db[WORKFLOWS].find({"owner_id": current_user["id"]}).sort("created_at", -1)
    )
    result = []
    for w in workflows:
        ws = to_schema(w)
        steps = ensure_workflow_steps(ws, db)
        step_labels, focus_options = _extract_step_summary(steps)
        ws["step_labels"] = step_labels
        ws["focus_options"] = focus_options
        result.append(WorkflowOut(**ws))
    return result


@router.post("/", response_model=WorkflowOut, status_code=201)
def create_workflow(
    body: WorkflowCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Create a new workflow (from a template or custom configuration) and seed its steps."""
    wf = new_workflow(
        name=body.name.strip(),
        owner_id=current_user["id"],
        category=body.category,
        description=body.description,
    )
    db[WORKFLOWS].insert_one(wf)
    ws = to_schema(wf)
    custom_spec = None
    if body.focus_options or body.prompt_template or body.step_labels:
        custom_spec = {
            "focus_options": body.focus_options,
            "prompt_template": body.prompt_template,
            "step_labels": body.step_labels,
        }
    steps = ensure_workflow_steps(ws, db, custom_spec=custom_spec)
    step_labels, focus_options = _extract_step_summary(steps)
    ws["step_labels"] = step_labels
    ws["focus_options"] = focus_options
    return WorkflowOut(**ws)


@router.get("/runs", response_model=list[WorkflowRunOut])
def list_runs(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List all workflow runs for the current user."""
    runs = list(
        db[WORKFLOW_RUNS].find({"user_id": current_user["id"]}).sort("created_at", -1)
    )
    return [WorkflowRunOut(**to_schema(r)) for r in runs]


@router.get("/runs/{run_id}", response_model=WorkflowRunOut)
def get_run(
    run_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Get a specific workflow run."""
    run = db[WORKFLOW_RUNS].find_one({
        "_id": run_id,
        "user_id": current_user["id"],
    })
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return WorkflowRunOut(**to_schema(run))


@router.delete("/runs/{run_id}", status_code=204)
def delete_run(
    run_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Delete a specific workflow run owned by the current user."""
    run = db[WORKFLOW_RUNS].find_one({
        "_id": run_id,
        "user_id": current_user["id"],
    })
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    db[WORKFLOW_RUNS].delete_one({"_id": run_id})


@router.get("/{workflow_id}", response_model=WorkflowDetail)
def get_workflow(
    workflow_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Get a workflow with all its steps."""
    wf = db[WORKFLOWS].find_one({
        "_id": workflow_id,
        "owner_id": current_user["id"],
    })
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")

    ws = to_schema(wf)
    steps = ensure_workflow_steps(ws, db)

    return WorkflowDetail(
        workflow=WorkflowOut(**ws),
        steps=[WorkflowStepOut(**s) for s in steps],
    )


@router.delete("/{workflow_id}", status_code=204)
def delete_workflow(
    workflow_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Delete a workflow, its steps, and runs."""
    wf = db[WORKFLOWS].find_one({
        "_id": workflow_id,
        "owner_id": current_user["id"],
    })
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")

    db[WORKFLOW_RUNS].delete_many({"workflow_id": workflow_id})
    db[WORKFLOW_STEPS].delete_many({"workflow_id": workflow_id})
    db[WORKFLOWS].delete_one({"_id": workflow_id})


@router.post("/{workflow_id}/steps", response_model=WorkflowStepOut, status_code=201)
def add_step(
    workflow_id: str,
    body: WorkflowStepCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Add a step to a workflow."""
    wf = db[WORKFLOWS].find_one({
        "_id": workflow_id,
        "owner_id": current_user["id"],
    })
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")

    step_type = body.type
    step = new_workflow_step(
        workflow_id=workflow_id,
        type=step_type.value if hasattr(step_type, "value") else str(step_type),
        order_index=body.order_index,
        config=body.config,
        collects_label=body.collects_label,
        parent_step_id=body.parent_step_id,
    )
    db[WORKFLOW_STEPS].insert_one(step)
    return WorkflowStepOut(**to_schema(step))


@router.delete("/{workflow_id}/steps/{step_id}", status_code=204)
def delete_step(
    workflow_id: str,
    step_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """Delete a workflow step."""
    step = db[WORKFLOW_STEPS].find_one({
        "_id": step_id,
        "workflow_id": workflow_id,
    })
    if not step:
        raise HTTPException(status_code=404, detail="Step not found")
    db[WORKFLOW_STEPS].delete_one({"_id": step_id})


# ---------- Workflow Runs Execution ----------

@router.post("/runs", response_model=WorkflowRunOut, status_code=201)
def start_run(
    body: WorkflowRunCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """
    Start and execute a workflow run using AI agents, optional Vault documents, and steps.
    """
    wf = db[WORKFLOWS].find_one({
        "_id": body.workflow_id,
        "owner_id": current_user["id"],
    })
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")

    ws = to_schema(wf)
    steps = ensure_workflow_steps(ws, db)
    user_inputs = dict(body.inputs or {})

    # Optional Vault document grounding
    attached_doc_id = user_inputs.get("document_id")
    attached_doc_name = None
    attached_doc_text = ""
    if attached_doc_id:
        doc = db[DOCUMENTS].find_one({"_id": attached_doc_id})
        if not doc:
            raise HTTPException(status_code=404, detail="Vault document not found")
        proj = db[PROJECTS].find_one({
            "_id": doc["project_id"],
            "workspace_id": current_user["workspace_id"],
        })
        if not proj:
            raise HTTPException(status_code=404, detail="Vault document not found")
        attached_doc_name = doc.get("filename") or "Vault Document"
        attached_doc_text = (doc.get("extracted_text") or "").strip()[:24000]

    first_step = steps[0] if steps else None
    first_step_id = (first_step.get("id") or first_step.get("_id")) if first_step else None

    run = new_workflow_run(
        workflow_id=body.workflow_id,
        user_id=current_user["id"],
        current_step_id=first_step_id,
        status="in_progress",
        collected_values={},
    )
    db[WORKFLOW_RUNS].insert_one(run)

    step_results = []
    accumulated_context: dict[str, Any] = dict(user_inputs)
    final_output = ""
    active_model = settings.groq_model if settings.has_groq else "mock"

    for step in steps:
        step_config = step.get("config") or {}
        step_type = step.get("type", "")
        step_id = step.get("id") or step.get("_id")

        if step_type == "selection":
            chosen = (
                user_inputs.get("focus")
                or user_inputs.get("selection")
                or user_inputs.get(step.get("collects_label") or "")
                or step_config.get("default")
            )
            accumulated_context["focus"] = chosen
            accumulated_context[step.get("collects_label") or "selection"] = chosen
            step_results.append({
                "step_id": step_id,
                "label": step.get("collects_label") or "Selection",
                "title": step_config.get("title", "Selection"),
                "status": "completed",
                "output": f"Selected parameter: **{chosen}**",
            })

        elif step_type == "prompt":
            focus_val = str(accumulated_context.get("focus") or "General Indian Corporate Law")
            raw_matter = (
                user_inputs.get("matter_input")
                or user_inputs.get("text")
                or ""
            ).strip()

            if attached_doc_text and raw_matter:
                matter_input = (
                    f"Additional Instructions / Matter Notes:\n{raw_matter}\n\n"
                    f"Attached Vault Document ({attached_doc_name}):\n{attached_doc_text}"
                )
            elif attached_doc_text:
                matter_input = f"Attached Vault Document ({attached_doc_name}):\n{attached_doc_text}"
            elif raw_matter:
                matter_input = raw_matter
            else:
                matter_input = step_config.get("default_context", "")

            accumulated_context["matter_input"] = matter_input

            prompt_tmpl = step_config.get("prompt_template") or (
                "Review the following matter context regarding '{focus}':\n\n{matter_input}"
            )
            formatted_prompt = (
                prompt_tmpl
                .replace("{focus}", focus_val)
                .replace("{matter_input}", matter_input)
            )

            try:
                workflow_system_prompt = (
                    "You are SpecterAI's Senior Legal Intelligence & Corporate Advisory Workflow Agent in India.\n\n"
                    "EXECUTIVE PRESENTATION STANDARDS:\n"
                    "- NEVER output raw hashtag characters ('###', '##', '#') anywhere in the report.\n"
                    "- NEVER output broken asterisks or malformed markdown symbols (+*, *+).\n"
                    "- Organize sections using clean uppercase titles or numbered Roman/Arabic headings.\n"
                    "- When presenting tables or clause matrices, maintain clean markdown table structure with headers.\n"
                    "- Deliver authoritative, rigorous, and actionable legal analysis under Indian statutory law."
                )
                if user_inputs.get("language") == "hi":
                    workflow_system_prompt += (
                        "\n\nLANGUAGE REQUIREMENT (HINDI):\n"
                        "- Write the entire workflow report, headings, table cells, and recommendations in clear, formal Hindi (Devanagari script), "
                        "preserving official Indian Act/section references alongside Hindi where helpful."
                    )
                ai_resp = llm_service.chat_completion(
                    messages=[
                        {"role": "system", "content": workflow_system_prompt},
                        {"role": "user", "content": formatted_prompt},
                    ],
                    temperature=0.2,
                    max_tokens=2500,
                )
                ai_resp = llm_service.sanitize_legal_response(ai_resp)
            except Exception as e:
                logger.error(f"Workflow prompt execution failed: {e}")
                ai_resp = f"Error during AI step execution: {str(e)}"

            accumulated_context["ai_analysis"] = ai_resp
            final_output = ai_resp

            step_results.append({
                "step_id": step_id,
                "label": step.get("collects_label") or "AI Processing",
                "title": step_config.get("title", "AI Processing"),
                "status": "completed",
                "output": ai_resp,
            })

        elif step_type == "response":
            step_results.append({
                "step_id": step_id,
                "label": step.get("collects_label") or "Final Report",
                "title": step_config.get("title", "Final Report"),
                "status": "completed",
                "output": final_output,
            })

    # Complete the run
    collected_values = {
        "inputs": user_inputs,
        "steps": step_results,
        "final_output": final_output,
        "workflow_name": ws["name"],
        "model_used": active_model,
        "document_id": attached_doc_id,
        "document_name": attached_doc_name,
    }
    last_step = steps[-1] if steps else None
    last_step_id = (last_step.get("id") or last_step.get("_id")) if last_step else None

    db[WORKFLOW_RUNS].update_one(
        {"_id": run["_id"]},
        {"$set": {
            "status": "completed",
            "current_step_id": last_step_id,
            "collected_values": collected_values,
        }},
    )

    # Record usage event
    event = new_usage_event(
        workspace_id=current_user["workspace_id"],
        user_id=current_user["id"],
        event_type="workflow_run",
        related_entity_type="workflow",
        related_entity_id=body.workflow_id,
    )
    db[USAGE_EVENTS].insert_one(event)

    # Fetch updated run
    updated_run = db[WORKFLOW_RUNS].find_one({"_id": run["_id"]})
    return WorkflowRunOut(**to_schema(updated_run))


@router.get("/{workflow_id}/runs", response_model=list[WorkflowRunOut])
def list_workflow_runs(
    workflow_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    """List all runs for a specific workflow."""
    runs = list(
        db[WORKFLOW_RUNS]
        .find({"workflow_id": workflow_id, "user_id": current_user["id"]})
        .sort("created_at", -1)
    )
    return [WorkflowRunOut(**to_schema(r)) for r in runs]
