"""
PDF Report Service — ReportLab.
Comprehensive career guidance report.
"""
import io
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

_PURPLE    = "#6366f1"
_LPURPLE   = "#ede9fe"
_DARK      = "#1e1b4b"
_GRAY      = "#6b7280"
_GREEN     = "#16a34a"
_LGREEN    = "#dcfce7"
_RED       = "#dc2626"
_LRED      = "#fee2e2"
_ORANGE    = "#ea580c"
_LBLUE     = "#dbeafe"
_BLUE      = "#2563eb"
_BG        = "#f9fafb"
_BORDER    = "#e5e7eb"
_WHITE     = "#ffffff"


def generate_career_report(user: dict, recommendations: list[dict]) -> bytes:
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm
        from reportlab.lib import colors
        from reportlab.platypus import (
            SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
            HRFlowable, KeepTogether, PageBreak,
        )
        from reportlab.lib.enums import TA_CENTER

        from app.models.market_trend import MarketTrend
        from app.models.skill_taxonomy import SkillTaxonomy
        from app.services.ml_service import analyze_skill_gap

        market_lookup = {mt.job_title.lower(): mt for mt in MarketTrend.query.all()}
        taxonomy_urls = {s.skill_name: s.learning_url for s in SkillTaxonomy.query.all()}

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer, pagesize=A4,
            rightMargin=1.8*cm, leftMargin=1.8*cm,
            topMargin=1.8*cm, bottomMargin=1.8*cm,
        )

        def c(hex_val):
            return colors.HexColor(hex_val)

        styles = getSampleStyleSheet()

        def sty(name, **kw):
            return ParagraphStyle(name, parent=styles["Normal"], **kw)

        S_h1    = sty("h1",    textColor=c(_PURPLE), fontSize=22, spaceAfter=2,  fontName="Helvetica-Bold")
        S_h2    = sty("h2",    textColor=c(_DARK),   fontSize=13, spaceBefore=12, spaceAfter=4, fontName="Helvetica-Bold")
        S_h3    = sty("h3",    textColor=c(_PURPLE), fontSize=10, spaceBefore=6,  spaceAfter=2, fontName="Helvetica-Bold")
        S_body  = sty("body",  textColor=c(_DARK),   fontSize=9,  leading=13)
        S_small = sty("small", textColor=c(_GRAY),   fontSize=8,  leading=11)
        S_foot  = sty("foot",  textColor=c(_GRAY),   fontSize=7,  alignment=TA_CENTER)
        S_green = sty("green", textColor=c(_GREEN),  fontSize=9,  leading=13)
        S_red   = sty("red",   textColor=c(_RED),    fontSize=9,  leading=13)

        def hr(col=_BORDER, thick=0.5):
            return HRFlowable(width="100%", thickness=thick, color=c(col), spaceAfter=4)

        def section(title):
            return [Spacer(1, 0.15*cm), Paragraph(title, S_h2), hr(_PURPLE, 1.5)]

        story = []
        profile    = user.get("profile", {})
        user_skills = profile.get("skills", [])
        user_skills_lower = {s.lower() for s in user_skills}

        # ── COVER ────────────────────────────────────────────────────────────
        story.append(Spacer(1, 1*cm))
        story.append(Paragraph("TalentForge AI", S_h1))
        story.append(Paragraph("AI-Powered Career Guidance Report", sty("st", textColor=c(_GRAY), fontSize=11)))
        story.append(hr(_PURPLE, 2))
        story.append(Spacer(1, 0.3*cm))

        prof_rows = [
            ["Full Name",   user.get("fullName", "—")],
            ["Email",       user.get("email", "—")],
            ["Education",   profile.get("education") or "Not specified"],
            ["Location",    profile.get("location") or "Not specified"],
            ["Report Date", datetime.now().strftime("%B %d, %Y")],
        ]
        pt = Table(prof_rows, colWidths=[4*cm, 13.4*cm])
        pt.setStyle(TableStyle([
            ("BACKGROUND",  (0,0),(0,-1), c(_LPURPLE)),
            ("FONTNAME",    (0,0),(0,-1), "Helvetica-Bold"),
            ("FONTSIZE",    (0,0),(-1,-1), 9),
            ("ROWBACKGROUNDS",(1,0),(1,-1), [c(_WHITE), c(_BG)]),
            ("GRID",        (0,0),(-1,-1), 0.4, c(_BORDER)),
            ("PADDING",     (0,0),(-1,-1), 6),
        ]))
        story.append(pt)
        story.append(Spacer(1, 0.4*cm))

        recs_count = len(recommendations)
        avg_match  = (sum(r.get("matchPercentage",0) for r in recommendations)/recs_count) if recs_count else 0
        top_career = recommendations[0].get("careerTitle","—") if recommendations else "—"

        stat_rows = [
            ["Career Matches", "Avg Match", "Skills", "Top Career"],
            [str(recs_count), f"{avg_match:.1f}%", str(len(user_skills)), top_career],
        ]
        st_tbl = Table(stat_rows, colWidths=[4.25*cm]*4)
        st_tbl.setStyle(TableStyle([
            ("BACKGROUND",  (0,0),(-1,0), c(_LPURPLE)),
            ("FONTNAME",    (0,0),(-1,0), "Helvetica"),
            ("FONTNAME",    (0,1),(-1,1), "Helvetica-Bold"),
            ("FONTSIZE",    (0,0),(-1,0), 8),
            ("FONTSIZE",    (0,1),(-1,1), 13),
            ("TEXTCOLOR",   (0,1),(-1,1), c(_PURPLE)),
            ("ALIGN",       (0,0),(-1,-1), "CENTER"),
            ("GRID",        (0,0),(-1,-1), 0.4, c(_BORDER)),
            ("PADDING",     (0,0),(-1,-1), 7),
        ]))
        story.append(st_tbl)

        # ── SECTION 1: SKILLS ────────────────────────────────────────────────
        story += section("Skills Inventory")
        if user_skills:
            cols = 5
            rows_data = []
            chunk = [user_skills[i:i+cols] for i in range(0, min(len(user_skills),30), cols)]
            for row in chunk:
                rows_data.append([Paragraph(s, sty(f"sk{s}", textColor=c(_PURPLE), fontSize=8, fontName="Helvetica-Bold")) for s in row])
            skill_tbl = Table(rows_data, colWidths=[3.4*cm]*cols)
            skill_tbl.setStyle(TableStyle([
                ("BACKGROUND", (0,0),(-1,-1), c(_LPURPLE)),
                ("GRID",       (0,0),(-1,-1), 0.3, c(_WHITE)),
                ("PADDING",    (0,0),(-1,-1), 5),
                ("ALIGN",      (0,0),(-1,-1), "CENTER"),
            ]))
            story.append(skill_tbl)
        else:
            story.append(Paragraph("No skills on profile yet.", S_small))

        # ── SECTION 2: RECOMMENDATIONS ───────────────────────────────────────
        story += section("Career Recommendations (Hybrid ML Pipeline)")
        story.append(Paragraph("TF-IDF content-based (60%) + SVD collaborative filtering (40%)", S_small))
        story.append(Spacer(1, 0.2*cm))

        for i, rec in enumerate(recommendations[:5], 1):
            title      = rec.get("careerTitle","Unknown")
            match_pct  = rec.get("matchPercentage", 0)
            c_score    = (rec.get("contentScore") or 0) * 100
            cf_score   = (rec.get("cfScore") or 0) * 100
            missing    = rec.get("recommendedSkills", [])
            mt         = market_lookup.get(title.lower())

            blk = []
            blk.append(Paragraph(f"{i}. {title}", S_h3))

            score_data = [
                [Paragraph("<b>Match</b>",   S_small), Paragraph("<b>Skill Match</b>", S_small),
                 Paragraph("<b>Peer Match</b>", S_small), Paragraph("<b>Salary</b>", S_small),
                 Paragraph("<b>Demand</b>",  S_small), Paragraph("<b>Growth</b>", S_small)],
                [Paragraph(f"<b>{match_pct:.1f}%</b>", sty(f"mp{i}", textColor=c(_GREEN), fontSize=11, fontName="Helvetica-Bold")),
                 Paragraph(f"{c_score:.0f}%",  S_body),
                 Paragraph(f"{cf_score:.0f}%", S_body),
                 Paragraph(f"Rs.{mt.average_salary_lpa} LPA" if mt else "—", S_body),
                 Paragraph(str(mt.demand_score) if mt else "—", S_body),
                 Paragraph(f"{mt.growth_rate}%" if mt else "—", S_body)],
            ]
            sc_tbl = Table(score_data, colWidths=[2.9*cm]*6)
            sc_tbl.setStyle(TableStyle([
                ("BACKGROUND",  (0,0),(-1,0), c(_LPURPLE)),
                ("BACKGROUND",  (0,1),(-1,1), c(_BG)),
                ("GRID",        (0,0),(-1,-1), 0.4, c(_BORDER)),
                ("ALIGN",       (0,0),(-1,-1), "CENTER"),
                ("PADDING",     (0,0),(-1,-1), 5),
            ]))
            blk.append(sc_tbl)

            if missing:
                blk.append(Spacer(1, 0.1*cm))
                blk.append(Paragraph(
                    "<b>Skills to Learn:</b> " + ", ".join(f'<font color="{_RED}">{s}</font>' for s in missing[:8]),
                    S_body
                ))
            blk.append(Spacer(1, 0.25*cm))
            story.append(KeepTogether(blk))

        # ── SECTION 3: SKILL GAP ─────────────────────────────────────────────
        story.append(PageBreak())
        story += section("Skill Gap Analysis — Top 3 Careers")
        story.append(Paragraph("Matched vs missing skills for each of your top career matches.", S_small))
        story.append(Spacer(1, 0.2*cm))

        for rec in recommendations[:3]:
            title = rec.get("careerTitle","Unknown")
            gap   = analyze_skill_gap(user_skills, title)
            matched  = gap.get("matchedSkills", [])
            missing2 = gap.get("missingSkills", [])
            pct      = gap.get("matchPercentage", 0)

            story.append(Paragraph(f"► {title}  —  {pct:.1f}% Ready", S_h3))
            gap_data = [
                [Paragraph(f"<b>You Have ({len(matched)})</b>",
                           sty(f"gh{title}", textColor=c(_GREEN), fontSize=9, fontName="Helvetica-Bold")),
                 Paragraph(f"<b>Need to Learn ({len(missing2)})</b>",
                           sty(f"rh{title}", textColor=c(_RED),   fontSize=9, fontName="Helvetica-Bold"))],
                [Paragraph(", ".join(matched)  if matched  else "None yet",    S_green),
                 Paragraph(", ".join(missing2) if missing2 else "All covered!", S_red)],
            ]
            g_tbl = Table(gap_data, colWidths=[8.7*cm, 8.7*cm])
            g_tbl.setStyle(TableStyle([
                ("BACKGROUND", (0,0),(0,0), c(_LGREEN)),
                ("BACKGROUND", (1,0),(1,0), c(_LRED)),
                ("BACKGROUND", (0,1),(0,1), c(_WHITE)),
                ("BACKGROUND", (1,1),(1,1), c(_WHITE)),
                ("GRID",       (0,0),(-1,-1), 0.4, c(_BORDER)),
                ("PADDING",    (0,0),(-1,-1), 6),
                ("VALIGN",     (0,0),(-1,-1), "TOP"),
            ]))
            story.append(g_tbl)
            story.append(Spacer(1, 0.3*cm))

        # ── SECTION 4: UPSKILLING RESOURCES ─────────────────────────────────
        story += section("Personalized Upskilling Plan")
        story.append(Paragraph("Free courses for your top missing skills from the skill taxonomy database.", S_small))
        story.append(Spacer(1, 0.2*cm))

        seen_skills = set()
        all_missing = []
        for rec in recommendations[:3]:
            for skill in rec.get("recommendedSkills", []):
                if skill not in seen_skills:
                    all_missing.append(skill)
                    seen_skills.add(skill)

        if all_missing:
            res_rows = [[Paragraph("<b>Skill</b>", S_small), Paragraph("<b>Free Resource</b>", S_small)]]
            for skill in all_missing[:15]:
                url = taxonomy_urls.get(skill) or f"https://www.google.com/search?q=learn+{skill.replace(' ','+')}"
                short_url = url[:70] + ("…" if len(url) > 70 else "")
                res_rows.append([
                    Paragraph(skill, S_body),
                    Paragraph(f'<link href="{url}"><font color="{_BLUE}">{short_url}</font></link>', S_small),
                ])
            r_tbl = Table(res_rows, colWidths=[4.5*cm, 12.9*cm])
            r_tbl.setStyle(TableStyle([
                ("BACKGROUND",    (0,0),(-1,0), c(_LPURPLE)),
                ("ROWBACKGROUNDS",(0,1),(-1,-1), [c(_WHITE), c(_BG)]),
                ("GRID",          (0,0),(-1,-1), 0.4, c(_BORDER)),
                ("PADDING",       (0,0),(-1,-1), 5),
                ("VALIGN",        (0,0),(-1,-1), "TOP"),
            ]))
            story.append(r_tbl)
        else:
            story.append(Paragraph("No missing skills — your profile is well-rounded!", S_green))

        # ── SECTION 5: MARKET INSIGHTS ───────────────────────────────────────
        story.append(PageBreak())
        story += section("Labor Market Insights (India 2026)")
        story.append(Paragraph("Salary, demand, and growth data for your top recommended careers.", S_small))
        story.append(Spacer(1, 0.2*cm))

        mkt_rows = [[
            Paragraph("<b>Career</b>",   S_small),
            Paragraph("<b>Industry</b>", S_small),
            Paragraph("<b>Salary</b>",   S_small),
            Paragraph("<b>Demand</b>",   S_small),
            Paragraph("<b>Growth</b>",   S_small),
            Paragraph("<b>Hot</b>",      S_small),
        ]]
        for rec in recommendations[:5]:
            title = rec.get("careerTitle","—")
            mt    = market_lookup.get(title.lower())
            mkt_rows.append([
                Paragraph(title, S_body),
                Paragraph(mt.industry if mt else "—", S_small),
                Paragraph(f"Rs.{mt.average_salary_lpa}L" if mt else "—", S_body),
                Paragraph(str(mt.demand_score) if mt else "—", S_body),
                Paragraph(f"{mt.growth_rate}%" if mt else "—", S_body),
                Paragraph("Yes" if (mt and mt.is_trending) else "No", S_body),
            ])
        m_tbl = Table(mkt_rows, colWidths=[4.8*cm, 2.8*cm, 2.4*cm, 2*cm, 2*cm, 1.4*cm])
        m_tbl.setStyle(TableStyle([
            ("BACKGROUND",    (0,0),(-1,0), c(_LPURPLE)),
            ("ROWBACKGROUNDS",(0,1),(-1,-1), [c(_WHITE), c(_BG)]),
            ("GRID",          (0,0),(-1,-1), 0.4, c(_BORDER)),
            ("PADDING",       (0,0),(-1,-1), 5),
            ("ALIGN",         (2,0),(-1,-1), "CENTER"),
        ]))
        story.append(m_tbl)

        # ── SECTION 6: 30/60/90 ACTION PLAN ─────────────────────────────────
        story += section("30 / 60 / 90 Day Action Plan")
        top_missing_skills = recommendations[0].get("recommendedSkills", [])[:4] if recommendations else []

        phases = [
            ("Days 1–30", "Foundation", _LGREEN, _GREEN, [
                "Complete your TalentForge profile — add all skills, education, and goals",
                f"Start 1 foundational course for: {', '.join(top_missing_skills[:2]) or 'your top missing skill'}",
                "Run the Skill Gap Analyzer for each of your top 3 career matches",
                "Explore Market Trends to understand salary expectations",
                f"Set up LinkedIn aligned with your target: {top_career}",
            ]),
            ("Days 31–60", "Skill Building", _LBLUE, _BLUE, [
                f"Complete courses for: {', '.join(top_missing_skills[2:4]) or 'remaining missing skills'}",
                "Build 1 portfolio project demonstrating your top skills",
                "Use the AI Career Mentor chat for mock interview preparation",
                "Connect with 5 professionals in your target field on LinkedIn",
                "Apply to 3–5 internships or entry-level roles",
            ]),
            ("Days 61–90", "Launch", _LRED, _ORANGE, [
                "Finalize portfolio with 2–3 strong projects",
                f"Obtain 1 industry certification relevant to {top_career}",
                "Apply to 10+ positions — track responses and iterate on resume",
                "Re-run Career Recommendations to see improved match score",
                "Request informational interviews from LinkedIn connections",
            ]),
        ]

        for period, phase_name, bg_hex, fg_hex, steps in phases:
            blk2 = []
            blk2.append(Paragraph(
                f"<b>{period} — {phase_name}</b>",
                sty(f"ph{period}", textColor=c(fg_hex), fontSize=10, fontName="Helvetica-Bold", spaceBefore=6)
            ))
            step_data = [[Paragraph(f"  {j+1}. {step}", S_body)] for j, step in enumerate(steps)]
            s_tbl = Table(step_data, colWidths=[17.4*cm])
            s_tbl.setStyle(TableStyle([
                ("BACKGROUND",  (0,0),(-1,-1), c(bg_hex)),
                ("GRID",        (0,0),(-1,-1), 0, colors.white),
                ("PADDING",     (0,0),(-1,-1), 5),
                ("LEFTPADDING", (0,0),(-1,-1), 10),
            ]))
            blk2.append(s_tbl)
            story.append(KeepTogether(blk2))
            story.append(Spacer(1, 0.2*cm))

        # ── FOOTER ───────────────────────────────────────────────────────────
        story.append(Spacer(1, 0.6*cm))
        story.append(hr(_PURPLE, 1))
        story.append(Paragraph(
            f"Generated by TalentForge AI on {datetime.now().strftime('%B %d, %Y')} · "
            "Powered by Groq · spaCy · scikit-learn · ReportLab",
            S_foot
        ))

        doc.build(story)
        return buffer.getvalue()

    except Exception as exc:
        logger.error("PDF generation error: %s", exc)
        raise
