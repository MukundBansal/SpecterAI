"""
Workflows router — manage workflows, steps, and runs with full LLM execution.
"""
import logging
from typing import Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import User, UsageEvent, Workflow, WorkflowRun, WorkflowStep, WorkflowStepType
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


def ensure_workflow_steps(workflow: Workflow, db: Session) -> list[WorkflowStep]:
    """Ensure a workflow has its concrete pipeline steps populated."""
    steps = (
        db.query(WorkflowStep)
        .filter(WorkflowStep.workflow_id == workflow.id)
        .order_by(WorkflowStep.order_index.asc())
        .all()
    )
    if steps:
        return steps

    # Find matching template or fallback
    template_name = workflow.name
    template_def = TEMPLATE_STEPS.get(template_name)
    if not template_def:
        # Check case-insensitive match
        for key, val in TEMPLATE_STEPS.items():
            if key.lower() == (template_name or "").lower():
                template_def = val
                break

    if not template_def:
        template_def = TEMPLATE_STEPS["Contract Review"]

    created_steps = []
    for s in template_def:
        step = WorkflowStep(
            workflow_id=workflow.id,
            type=s["type"],
            order_index=s["order_index"],
            config=s["config"],
            collects_label=s["collects_label"],
        )
        db.add(step)
        created_steps.append(step)

    db.commit()
    for step in created_steps:
        db.refresh(step)
    return created_steps


# ---------- Workflows CRUD ----------

@router.get("/", response_model=list[WorkflowOut])
def list_workflows(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all workflows owned by the current user."""
    workflows = (
        db.query(Workflow)
        .filter(Workflow.owner_id == current_user.id)
        .order_by(Workflow.created_at.desc())
        .all()
    )
    # Ensure all have steps populated
    for w in workflows:
        ensure_workflow_steps(w, db)
    return [WorkflowOut.model_validate(w) for w in workflows]


@router.post("/", response_model=WorkflowOut, status_code=201)
def create_workflow(
    body: WorkflowCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new workflow and automatically seed its pipeline steps."""
    workflow = Workflow(
        name=body.name,
        category=body.category,
        description=body.description,
        owner_id=current_user.id,
    )
    db.add(workflow)
    db.commit()
    db.refresh(workflow)

    # Seed steps from matching template
    ensure_workflow_steps(workflow, db)

    return WorkflowOut.model_validate(workflow)


@router.get("/runs", response_model=list[WorkflowRunOut])
def list_runs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all workflow runs for the current user."""
    runs = (
        db.query(WorkflowRun)
        .filter(WorkflowRun.user_id == current_user.id)
        .order_by(WorkflowRun.created_at.desc())
        .all()
    )
    return [WorkflowRunOut.model_validate(r) for r in runs]


@router.get("/runs/{run_id}", response_model=WorkflowRunOut)
def get_run(
    run_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a specific workflow run."""
    run = db.query(WorkflowRun).filter(
        WorkflowRun.id == run_id,
        WorkflowRun.user_id == current_user.id,
    ).first()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return WorkflowRunOut.model_validate(run)


@router.get("/{workflow_id}", response_model=WorkflowDetail)
def get_workflow(
    workflow_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a workflow with all its steps."""
    workflow = db.query(Workflow).filter(
        Workflow.id == workflow_id,
        Workflow.owner_id == current_user.id,
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    steps = ensure_workflow_steps(workflow, db)

    return WorkflowDetail(
        workflow=WorkflowOut.model_validate(workflow),
        steps=[WorkflowStepOut.model_validate(s) for s in steps],
    )


@router.delete("/{workflow_id}", status_code=204)
def delete_workflow(
    workflow_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a workflow, its steps, and runs."""
    workflow = db.query(Workflow).filter(
        Workflow.id == workflow_id,
        Workflow.owner_id == current_user.id,
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    db.query(WorkflowRun).filter(WorkflowRun.workflow_id == workflow_id).delete()
    db.query(WorkflowStep).filter(WorkflowStep.workflow_id == workflow_id).delete()
    db.delete(workflow)
    db.commit()


@router.post("/{workflow_id}/steps", response_model=WorkflowStepOut, status_code=201)
def add_step(
    workflow_id: str,
    body: WorkflowStepCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a step to a workflow."""
    workflow = db.query(Workflow).filter(
        Workflow.id == workflow_id,
        Workflow.owner_id == current_user.id,
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    step = WorkflowStep(
        workflow_id=workflow_id,
        type=body.type,
        order_index=body.order_index,
        config=body.config,
        collects_label=body.collects_label,
        parent_step_id=body.parent_step_id,
    )
    db.add(step)
    db.commit()
    db.refresh(step)
    return WorkflowStepOut.model_validate(step)


@router.delete("/{workflow_id}/steps/{step_id}", status_code=204)
def delete_step(
    workflow_id: str,
    step_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a workflow step."""
    step = db.query(WorkflowStep).filter(
        WorkflowStep.id == step_id,
        WorkflowStep.workflow_id == workflow_id,
    ).first()
    if not step:
        raise HTTPException(status_code=404, detail="Step not found")
    db.delete(step)
    db.commit()


# ---------- Workflow Runs Execution ----------

@router.post("/runs", response_model=WorkflowRunOut, status_code=201)
def start_run(
    body: WorkflowRunCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Start and execute a workflow run using AI agents and steps.
    Accepts optional custom inputs (e.g. chosen focus, custom matter text).
    """
    workflow = db.query(Workflow).filter(Workflow.id == body.workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    steps = ensure_workflow_steps(workflow, db)
    user_inputs = body.inputs or {}

    first_step = steps[0] if steps else None

    # Create run record
    run = WorkflowRun(
        workflow_id=body.workflow_id,
        user_id=current_user.id,
        current_step_id=first_step.id if first_step else None,
        status="in_progress",
        collected_values={},
    )
    db.add(run)
    db.flush()

    # Execute steps sequentially
    step_results = []
    accumulated_context: dict[str, Any] = dict(user_inputs)
    final_output = ""

    for step in steps:
        step_config = step.config or {}
        step_type = step.type.value if hasattr(step.type, "value") else str(step.type)

        if step_type == "selection":
            # Extract chosen value or default
            chosen = (
                user_inputs.get("focus")
                or user_inputs.get("selection")
                or user_inputs.get(step.collects_label or "")
                or step_config.get("default")
            )
            accumulated_context["focus"] = chosen
            accumulated_context[step.collects_label or "selection"] = chosen
            step_results.append({
                "step_id": step.id,
                "label": step.collects_label or "Selection",
                "title": step_config.get("title", "Selection"),
                "status": "completed",
                "output": f"Selected parameter: **{chosen}**",
            })

        elif step_type == "prompt":
            focus_val = accumulated_context.get("focus", "General Indian Corporate Law")
            matter_input = (
                user_inputs.get("matter_input")
                or user_inputs.get("text")
                or step_config.get("default_context", "")
            )
            accumulated_context["matter_input"] = matter_input

            prompt_tmpl = step_config.get("prompt_template") or (
                "Review the following matter context regarding '{focus}':\n\n{matter_input}"
            )
            formatted_prompt = prompt_tmpl.format(
                focus=focus_val,
                matter_input=matter_input,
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
                "step_id": step.id,
                "label": step.collects_label or "AI Processing",
                "title": step_config.get("title", "AI Processing"),
                "status": "completed",
                "output": ai_resp,
            })

        elif step_type == "response":
            step_results.append({
                "step_id": step.id,
                "label": step.collects_label or "Final Report",
                "title": step_config.get("title", "Final Report"),
                "status": "completed",
                "output": final_output,
            })

    # Complete the run
    run.status = "completed"
    run.current_step_id = steps[-1].id if steps else None
    run.collected_values = {
        "inputs": user_inputs,
        "steps": step_results,
        "final_output": final_output,
        "workflow_name": workflow.name,
    }

    # Record usage event
    event = UsageEvent(
        workspace_id=current_user.workspace_id,
        user_id=current_user.id,
        event_type="workflow_run",
        related_entity_type="workflow",
        related_entity_id=body.workflow_id,
    )
    db.add(event)

    db.commit()
    db.refresh(run)
    return WorkflowRunOut.model_validate(run)


@router.get("/{workflow_id}/runs", response_model=list[WorkflowRunOut])
def list_workflow_runs(
    workflow_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all runs for a specific workflow."""
    runs = (
        db.query(WorkflowRun)
        .filter(
            WorkflowRun.workflow_id == workflow_id,
            WorkflowRun.user_id == current_user.id,
        )
        .order_by(WorkflowRun.created_at.desc())
        .all()
    )
    return [WorkflowRunOut.model_validate(r) for r in runs]
