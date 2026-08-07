#!/usr/bin/env python3
"""Generate an optimized one/two-page CV PDF for Christian Gracia."""

from pathlib import Path

from fpdf import FPDF

OUTPUT = Path(__file__).resolve().parent / "Christian_Gracia_CV_Optimized.pdf"

# Professional navy/slate palette (not purple/glow)
NAVY = (20, 40, 70)
SLATE = (55, 65, 80)
MUTED = (100, 110, 125)
LINE = (210, 216, 224)
ACCENT = (25, 95, 140)


class CV(FPDF):
    def __init__(self):
        super().__init__(format="A4", unit="mm")
        self.set_auto_page_break(auto=True, margin=14)
        self.set_margins(14, 12, 14)

    def header_block(self):
        self.set_y(12)
        self.set_font("Helvetica", "B", 22)
        self.set_text_color(*NAVY)
        self.cell(0, 9, "Christian Gracia", ln=True)

        self.set_font("Helvetica", "", 10.5)
        self.set_text_color(*ACCENT)
        self.cell(
            0,
            5.5,
            "Software Engineer  |  Flutter & NestJS  |  Mobile + Backend  |  11+ years",
            ln=True,
        )

        self.set_font("Helvetica", "", 8.5)
        self.set_text_color(*MUTED)
        self.cell(
            0,
            4.5,
            "Ibague, Colombia  |  Remote  |  github.com/crisari666  |  quantum-devs.xyz",
            ln=True,
        )
        self.set_text_color(*MUTED)
        self.cell(
            0,
            4.5,
            "Email: your.email@domain.com  |  LinkedIn: linkedin.com/in/your-profile  |  English B2  |  Spanish Native",
            ln=True,
        )
        self.ln(2)
        self._rule()

    def _rule(self):
        x1, x2 = self.l_margin, self.w - self.r_margin
        y = self.get_y()
        self.set_draw_color(*LINE)
        self.set_line_width(0.3)
        self.line(x1, y, x2, y)
        self.ln(3.5)

    def section(self, title: str):
        self.set_font("Helvetica", "B", 10.5)
        self.set_text_color(*NAVY)
        self.cell(0, 6, title.upper(), ln=True)
        self.set_draw_color(*ACCENT)
        self.set_line_width(0.6)
        y = self.get_y()
        self.line(self.l_margin, y, self.l_margin + 18, y)
        self.ln(3)

    def job_header(self, title: str, date: str):
        # Title left, date right
        self.set_font("Helvetica", "B", 9.5)
        self.set_text_color(*NAVY)
        title_w = self.get_string_width(title) + 2
        date_w = self.get_string_width(date) + 1
        avail = self.w - self.l_margin - self.r_margin
        self.cell(avail - date_w, 4.8, title, ln=0)
        self.set_font("Helvetica", "", 8.5)
        self.set_text_color(*MUTED)
        self.cell(date_w, 4.8, date, ln=True, align="R")

    def meta(self, text: str):
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(*SLATE)
        self.multi_cell(0, 4, text)
        self.ln(0.5)

    def bullets(self, items: list[str]):
        self.set_font("Helvetica", "", 8.5)
        self.set_text_color(*SLATE)
        bullet_indent = 3.5
        for item in items:
            x = self.l_margin
            y = self.get_y()
            if y > self.h - 18:
                self.add_page()
                y = self.get_y()
            self.set_xy(x, y)
            self.cell(bullet_indent, 4.1, "-")
            self.set_x(x + bullet_indent)
            self.multi_cell(self.w - self.l_margin - self.r_margin - bullet_indent, 4.1, item)
        self.ln(1.8)

    def para(self, text: str):
        self.set_font("Helvetica", "", 8.5)
        self.set_text_color(*SLATE)
        self.multi_cell(0, 4.2, text)
        self.ln(2)

    def skills_line(self, label: str, value: str):
        label_w = 28
        y = self.get_y()
        self.set_xy(self.l_margin, y)
        self.set_font("Helvetica", "B", 8.5)
        self.set_text_color(*NAVY)
        self.cell(label_w, 4.2, label)
        self.set_xy(self.l_margin + label_w, y)
        self.set_font("Helvetica", "", 8.5)
        self.set_text_color(*SLATE)
        avail = self.w - self.l_margin - self.r_margin - label_w
        self.multi_cell(avail, 4.2, value)
        self.set_x(self.l_margin)


def build() -> Path:
    pdf = CV()
    pdf.add_page()
    pdf.header_block()

    # PROFILE
    pdf.section("Profile")
    pdf.para(
        "Software Engineer with 11+ years building scalable mobile and backend systems. "
        "At Sundevs, led feature development for Cinemark native iOS/Android apps across 13 countries "
        "and delivered a multi-tenant Flutter app that replaced legacy clients using Clean Architecture, "
        "BLoC, TDD, and Bitrise CI/CD. Strong in Flutter, NestJS/Node.js, TypeScript, microservices, "
        "and product systems with VoIP, CRM, and AI-assisted workflows."
    )

    # EXPERIENCE
    pdf.section("Experience")

    pdf.job_header("Mobile Developer  |  Sundevs (Cinemark Holdings)", "2021 - 2024")
    pdf.meta("Miami, United States (Remote)")
    pdf.bullets(
        [
            "Led maintenance and feature delivery for native iOS and Android cinema apps across 13 countries.",
            "Built a multi-tenant Flutter application to unify and replace legacy apps (Clean Architecture, BLoC, TDD).",
            "Implemented CI/CD with Bitrise; contributed to DevOps practices, leadership, and cross-functional delivery.",
        ]
    )

    pdf.job_header("Software Engineer  |  Freelance / Contract (Selected Clients)", "2024 - 2026")
    pdf.meta("Ibague, Colombia  |  Clients in Colombia & Panama")
    pdf.bullets(
        [
            "Only Fits (Jul 2026): Fitness social mobile app with 1,300+ categorized exercises, gym/trainer modules, "
            "geolocated run tracking, and web admin panel (Flutter, NestJS, MongoDB, RabbitMQ, microservices).",
            "La Ceiba Real Estate CRM (Apr 2026): Web + mobile CRM for 10k+ lots with VoIP, real-time call tracking, "
            "AI lead qualification, call transcription, and KPI dashboards (Flutter, NestJS, TypeScript, RabbitMQ).",
            "GTower VoIP Call Control (Jun 2024 - Apr 2025): Real-time VoIP monitoring for a real-estate call center "
            "on Android devices; microservices architecture with Twilio, GraphQL, React, Flutter, and GCP.",
            "Duklan Business Fintech - Panama (2025): New version of a microloans platform for a portfolio > USD 500K "
            "(React, NestJS, MongoDB, microservices, Google Cloud Compute).",
            "Parking Admin App (May 2025): Parking operations app with QR entry/exit control, financial tracking, "
            "and reporting (Flutter, NestJS, MongoDB, GCP).",
        ]
    )

    pdf.job_header("Full-Stack Developer  |  Freelancer.com", "2014 - 2021")
    pdf.meta("Ibague, Colombia")
    pdf.bullets(
        [
            "Delivered custom full-stack solutions: POS, control systems, e-commerce, CMS, delivery apps, "
            "and fintech/microloan tools across web and early mobile stacks (PHP, React, Node.js, Ionic/React Native).",
            "Built end-to-end ownership habits: requirements, delivery, and iteration with diverse clients.",
        ]
    )

    # SKILLS
    pdf.section("Technical Skills")
    pdf.skills_line(
        "Advanced",
        "Flutter, BLoC, Clean Architecture, React, Redux, Node.js, NestJS, TypeScript/JavaScript, "
        "MongoDB, MySQL, Software Architecture, GCP, CI/CD (Bitrise)",
    )
    pdf.skills_line(
        "Intermediate",
        "GraphQL, Twilio/VoIP, RabbitMQ, Microservices, Swift, Objective-C, Kotlin, Java, "
        "React Native, AWS, Linux, PHP",
    )
    pdf.skills_line(
        "Practices",
        "SOLID, TDD, DevOps collaboration, multi-tenant mobile architecture",
    )
    pdf.ln(1.5)

    # EDUCATION
    pdf.section("Education & Certifications")
    pdf.job_header("Bachelor's Degree in Software Engineering", "2015 - 2020")
    pdf.meta("Universidad Cooperativa de Colombia")
    pdf.ln(0.5)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.set_text_color(*SLATE)
    pdf.multi_cell(
        0,
        4.2,
        "Platzi: Flutter Mobile (2021)  |  Software Architecture (2024)",
    )
    pdf.ln(2)

    # SELECTED IMPACT
    pdf.section("Selected Impact")
    pdf.bullets(
        [
            "13 countries: production mobile apps for Cinemark via Sundevs.",
            "10k+ real-estate lots managed through CRM with VoIP + AI lead qualification.",
            "USD 500K+ fintech loan portfolio supported by rebuilt microloans platform.",
            "1,300+ exercise library powering a fitness-focused social/mobile product.",
        ]
    )

    pdf.output(str(OUTPUT))
    return OUTPUT


if __name__ == "__main__":
    path = build()
    print(f"Generated: {path}")
