"""Turns the report numbers into a one-page PDF: headline figures, two tables and a daily revenue chart."""
from fpdf import FPDF

money = lambda v: f"Rs {v:,.0f}"


def render(d: dict, path: str, title="Shahbaz Kiryana Store - Sales Report") -> str:
    pdf = FPDF(format="A4")
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 16)
    pdf.cell(0, 10, title, new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 6, f"Period: {d['start']} to {d['end']}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(3)
    pdf.set_font("Helvetica", "B", 12)
    for label, value in (("Revenue", money(d["revenue"])), ("Units sold", f"{d['units']:,}"), ("Sale lines", f"{d['sales_lines']:,}")):
        pdf.cell(60, 9, f"{label}: {value}", border=1, align="C")
    pdf.ln(14)

    def table(heading, cols, rows, widths):
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(0, 7, heading, new_x="LMARGIN", new_y="NEXT")
        pdf.set_fill_color(230, 236, 245)
        for c, w in zip(cols, widths):
            pdf.cell(w, 7, c, border=1, fill=True)
        pdf.ln()
        pdf.set_font("Helvetica", "", 10)
        for r in rows:
            for v, w in zip(r, widths):
                pdf.cell(w, 6, money(v) if isinstance(v, int) and v > 999 else str(v), border=1)
            pdf.ln()
        pdf.ln(4)

    table("Revenue by category", ["Category", "Revenue", "Units"], d["by_category"], [70, 50, 30])
    table("Top 5 products", ["Product", "Units", "Revenue"], d["top_products"], [70, 30, 50])

    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 7, "Daily revenue", new_x="LMARGIN", new_y="NEXT")
    days = d["daily"]
    if days:
        x0, y0, h, w = pdf.get_x(), pdf.get_y() + 45, 40, 180 / len(days)
        top = max(v for _, v in days)
        pdf.set_fill_color(60, 110, 180)
        for i, (_, v) in enumerate(days):
            bar = h * v / top
            pdf.rect(x0 + i * w, y0 - bar, max(w - 0.6, 0.4), bar, style="F")
        pdf.set_font("Helvetica", "", 8)
        pdf.text(x0, y0 + 4, days[0][0])
        pdf.text(x0 + 180 - 16, y0 + 4, days[-1][0])
        pdf.text(x0, y0 - h - 2, f"max {money(top)}")
    pdf.output(path)
    return path
