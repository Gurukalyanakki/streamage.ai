import io
import csv
from typing import List, Dict, Any
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

def generate_csv_report(tasks_data: List[Dict[str, Any]]) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow([
        "Task Code", "Title", "Department", "Assignee", "Priority", 
        "Status", "AI Priority Score", "SLA Due Date", "Estimated Hours", "Actual Hours"
    ])
    
    for task in tasks_data:
        writer.writerow([
            task.get("task_code", ""),
            task.get("title", ""),
            task.get("department_name", ""),
            task.get("assignee_name", "Unassigned"),
            task.get("priority", ""),
            task.get("status", ""),
            task.get("ai_priority_score", 50.0),
            task.get("sla_due_date", ""),
            task.get("estimated_hours", 0.0),
            task.get("actual_hours", 0.0)
        ])
        
    return output.getvalue()

def generate_pdf_executive_report(kpi_data: Dict[str, Any], tasks_data: List[Dict[str, Any]]) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    story = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'TitleStyle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=22,
        textColor=colors.HexColor('#0f172a'),
        spaceAfter=12
    )
    
    subtitle_style = ParagraphStyle(
        'SubtitleStyle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.HexColor('#64748b'),
        spaceAfter=20
    )
    
    section_style = ParagraphStyle(
        'SectionStyle',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=colors.HexColor('#1e293b'),
        spaceBefore=14,
        spaceAfter=8
    )
    
    normal_style = styles['Normal']

    # Document Header
    story.append(Paragraph("Streamage.ai - COE Operations & KPI Executive Report", title_style))
    story.append(Paragraph(f"Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S UTC')} | Confidential COE Operational Report", subtitle_style))
    
    # Executive KPI Summary Table
    story.append(Paragraph("Executive Performance Summary", section_style))
    
    kpi_table_data = [
        ["Metric", "Value", "Metric", "Value"],
        ["Total Tasks Tracked", str(kpi_data.get("total_tasks", 0)), "SLA Compliance Rate", f"{kpi_data.get('sla_compliance_rate', 100.0)}%"],
        ["Completed Tasks", str(kpi_data.get("completed_tasks", 0)), "Avg Resolution Time", f"{kpi_data.get('avg_resolution_hours', 0.0)} hrs"],
        ["Active Blockers", str(kpi_data.get("active_blockers_count", 0)), "Overdue Tasks", str(kpi_data.get("overdue_tasks", 0))],
        ["High-Risk AI Tasks", str(kpi_data.get("high_risk_tasks_count", 0)), "Blocker Turnaround", f"{kpi_data.get('blocker_turnaround_days', 0.0)} days"]
    ]
    
    t_kpi = Table(kpi_table_data, colWidths=[140, 100, 140, 100])
    t_kpi.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e293b')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f8fafc')),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(t_kpi)
    story.append(Spacer(1, 15))

    # Top Operational Tasks Table
    story.append(Paragraph("Priority Operational Master Tasks", section_style))
    
    task_rows = [["Code", "Task Title", "Dept", "Status", "Priority", "AI Score"]]
    for t in tasks_data[:12]:  # Limit top 12 for clean PDF page fit
        task_rows.append([
            t.get("task_code", ""),
            t.get("title", "")[:35],
            t.get("department_name", ""),
            t.get("status", ""),
            t.get("priority", ""),
            str(t.get("ai_priority_score", 50.0))
        ])

    t_tasks = Table(task_rows, colWidths=[65, 190, 75, 70, 60, 60])
    t_tasks.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0f172a')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]))
    story.append(t_tasks)

    doc.build(story)
    return buffer.getvalue()

def generate_excel_operational_report(report_data: Dict[str, Any]) -> bytes:
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter

    wb = openpyxl.Workbook()
    
    # Sheet 1: Executive Summary
    ws_summary = wb.active
    ws_summary.title = "Executive Summary"
    ws_summary.views.sheetView[0].showGridLines = True

    # Styling helpers
    header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    title_font = Font(name="Calibri", size=16, bold=True, color="0F172A")
    meta_font = Font(name="Calibri", size=10, italic=True, color="64748B")
    bold_font = Font(name="Calibri", size=11, bold=True)
    regular_font = Font(name="Calibri", size=11)
    thin_border = Border(
        left=Side(style='thin', color='CBD5E1'),
        right=Side(style='thin', color='CBD5E1'),
        top=Side(style='thin', color='CBD5E1'),
        bottom=Side(style='thin', color='CBD5E1')
    )

    ws_summary["A1"] = "Streamage.ai - Operational Intelligence & Executive Report"
    ws_summary["A1"].font = title_font
    ws_summary["A2"] = f"Report Type: {report_data.get('report_type', 'Operational Summary')} | Scope: {report_data.get('scope_label', 'Organization-Wide')} | Generated: {datetime.now().strftime('%Y-%m-%d %H:%M UTC')}"
    ws_summary["A2"].font = meta_font

    ws_summary["A4"] = "Executive Metric"
    ws_summary["B4"] = "Value"
    ws_summary["A4"].font = header_font
    ws_summary["A4"].fill = header_fill
    ws_summary["B4"].font = header_font
    ws_summary["B4"].fill = header_fill

    kpis = [
        ("Total Tasks Tracked", report_data.get("total_tasks", 0)),
        ("Completed Tasks", report_data.get("completed_tasks", 0)),
        ("In-Progress Tasks", report_data.get("in_progress_tasks", 0)),
        ("Overdue Tasks", report_data.get("overdue_tasks_count", 0)),
        ("Blocked Tasks", report_data.get("blocked_tasks_count", 0)),
        ("Completion Percentage", f"{report_data.get('completion_percentage', 0.0)}%"),
        ("SLA Compliance Rate", f"{report_data.get('sla_compliance_rate', 100.0)}%"),
        ("Active Operational Blockers", report_data.get("active_blockers_count", 0)),
    ]

    for idx, (label, val) in enumerate(kpis, start=5):
        ws_summary[f"A{idx}"] = label
        ws_summary[f"B{idx}"] = str(val)
        ws_summary[f"A{idx}"].font = bold_font
        ws_summary[f"B{idx}"].font = regular_font
        ws_summary[f"A{idx}"].border = thin_border
        ws_summary[f"B{idx}"].border = thin_border

    # Sheet 2: Master Tasks
    ws_tasks = wb.create_sheet(title="Master Tasks")
    ws_tasks.views.sheetView[0].showGridLines = True
    task_headers = ["Task Code", "Title", "Department", "Assignee", "Priority", "Status", "AI Priority Score", "SLA Due Date", "Hours (Est/Act)"]
    for col_idx, h in enumerate(task_headers, start=1):
        cell = ws_tasks.cell(row=1, column=col_idx, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.border = thin_border

    tasks_list = report_data.get("tasks", [])
    for row_idx, t in enumerate(tasks_list, start=2):
        row_vals = [
            t.get("task_code", ""),
            t.get("title", ""),
            t.get("department_name", ""),
            t.get("assignee_name", "Unassigned"),
            t.get("priority", ""),
            t.get("status", ""),
            t.get("ai_priority_score", 50.0),
            t.get("sla_due_date", ""),
            f"{t.get('estimated_hours', 0.0)} / {t.get('actual_hours', 0.0)}"
        ]
        for col_idx, val in enumerate(row_vals, start=1):
            c = ws_tasks.cell(row=row_idx, column=col_idx, value=val)
            c.font = regular_font
            c.border = thin_border

    # Sheet 3: Department Performance
    ws_dept = wb.create_sheet(title="Department Performance")
    ws_dept.views.sheetView[0].showGridLines = True
    dept_headers = ["Department Name", "Code", "Total Tasks", "Completed Tasks", "Blocked Tasks", "Completion Rate (%)", "SLA Rate (%)"]
    for col_idx, h in enumerate(dept_headers, start=1):
        cell = ws_dept.cell(row=1, column=col_idx, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.border = thin_border

    dept_list = report_data.get("departments", [])
    for row_idx, d in enumerate(dept_list, start=2):
        row_vals = [
            d.get("department_name", ""),
            d.get("department_code", ""),
            d.get("total_tasks", 0),
            d.get("completed_tasks", 0),
            d.get("blocked_tasks", 0),
            d.get("completion_rate", 0.0),
            d.get("sla_compliance_rate", 100.0)
        ]
        for col_idx, val in enumerate(row_vals, start=1):
            c = ws_dept.cell(row=row_idx, column=col_idx, value=val)
            c.font = regular_font
            c.border = thin_border

    # Sheet 4: Blocker Audit
    ws_block = wb.create_sheet(title="Blocker Audit")
    ws_block.views.sheetView[0].showGridLines = True
    block_headers = ["Blocker ID", "Title", "Severity", "Status", "Task Code", "Delay Impact (Days)", "Created By", "Resolved By"]
    for col_idx, h in enumerate(block_headers, start=1):
        cell = ws_block.cell(row=1, column=col_idx, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.border = thin_border

    block_list = report_data.get("blockers", [])
    for row_idx, b in enumerate(block_list, start=2):
        row_vals = [
            b.get("id", ""),
            b.get("title", ""),
            b.get("severity", ""),
            b.get("status", ""),
            b.get("task_code", ""),
            b.get("delay_impact_days", 1),
            b.get("created_by", ""),
            b.get("resolved_by", "Pending")
        ]
        for col_idx, val in enumerate(row_vals, start=1):
            c = ws_block.cell(row=row_idx, column=col_idx, value=val)
            c.font = regular_font
            c.border = thin_border

    # Auto-adjust column widths
    for sheet in wb.worksheets:
        for col in sheet.columns:
            max_len = max(len(str(cell.value or '')) for cell in col)
            col_letter = get_column_letter(col[0].column)
            sheet.column_dimensions[col_letter].width = max(max_len + 3, 12)

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()

