"""
Emergency PDF Generator — SORO Guardian

Rules (identical to the emergency QR code):
  - Generated on emergency activation, never before
  - Same 2-hour token as the QR — access it on a paramedic's device
  - After 2 hours: returns 410 Gone, data is gone
  - Never written to the patient's phone — accessed from ANY device via URL
  - No trace after expiry
"""

import io
import base64
from datetime import datetime, timezone
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, Image as RLImage
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT

# ── Colour constants ──────────────────────────────────────────────────────────
C_RED      = colors.HexColor('#DC2626')
C_DARKRED  = colors.HexColor('#991B1B')
C_ORANGE   = colors.HexColor('#EA580C')
C_BLUE     = colors.HexColor('#1D4ED8')
C_GREEN    = colors.HexColor('#166534')
C_PURPLE   = colors.HexColor('#7E22CE')
C_NEARBLK  = colors.HexColor('#111827')
C_DGREY    = colors.HexColor('#475569')
C_MGREY    = colors.HexColor('#94A3B8')
C_LGREY    = colors.HexColor('#F1F5F9')
C_WHITE    = colors.white
C_REDBG    = colors.HexColor('#FEF2F2')
C_BLUEBG   = colors.HexColor('#EFF6FF')
C_PURPBG   = colors.HexColor('#F5F3FF')


def build_styles():
    base = getSampleStyleSheet()
    return {
        'title':      ParagraphStyle('title',   fontName='Helvetica-Bold',  fontSize=18, textColor=C_RED,    spaceAfter=2*mm),
        'hdr_white':  ParagraphStyle('hdrw',    fontName='Helvetica-Bold',  fontSize=10, textColor=C_WHITE,  spaceAfter=1*mm),
        'hdr_red':    ParagraphStyle('hdrr',    fontName='Helvetica-Bold',  fontSize=10, textColor=C_RED,    spaceAfter=1*mm),
        'label':      ParagraphStyle('label',   fontName='Helvetica-Bold',  fontSize=8,  textColor=C_DGREY,  spaceAfter=0),
        'value':      ParagraphStyle('value',   fontName='Helvetica',       fontSize=9,  textColor=C_NEARBLK,spaceAfter=1.5*mm),
        'big_value':  ParagraphStyle('bigv',    fontName='Helvetica-Bold',  fontSize=11, textColor=C_NEARBLK,spaceAfter=1*mm),
        'small':      ParagraphStyle('small',   fontName='Helvetica',       fontSize=7,  textColor=C_MGREY,  spaceAfter=0),
        'note':       ParagraphStyle('note',    fontName='Helvetica-Oblique',fontSize=8, textColor=C_BLUE,   spaceAfter=1*mm),
        'allergy':    ParagraphStyle('allergy', fontName='Helvetica-Bold',  fontSize=10, textColor=C_DARKRED,spaceAfter=1*mm),
        'body':       ParagraphStyle('body',    fontName='Helvetica',       fontSize=9,  textColor=C_NEARBLK,spaceAfter=1*mm, leading=13),
        'footer':     ParagraphStyle('footer',  fontName='Helvetica',       fontSize=7,  textColor=C_MGREY,  alignment=TA_CENTER),
    }

def section_header(text, bg_color=C_RED, text_color=C_WHITE):
    """Returns a table that looks like a coloured section header band."""
    p = Paragraph(f'<b>{text.upper()}</b>', ParagraphStyle('sh', fontName='Helvetica-Bold', fontSize=9, textColor=text_color))
    t = Table([[p]], colWidths=[186*mm])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), bg_color),
        ('TOPPADDING',    (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING',   (0,0), (-1,-1), 4),
    ]))
    return t

def kv_table(rows, col1_w=45*mm):
    """Key-value table for medical details."""
    data = []
    for label, value in rows:
        if value is None or value == '':
            continue
        data.append([
            Paragraph(f'<b>{label}</b>', ParagraphStyle('kl', fontName='Helvetica-Bold', fontSize=8, textColor=C_DGREY)),
            Paragraph(str(value),        ParagraphStyle('kv', fontName='Helvetica',      fontSize=9, textColor=C_NEARBLK)),
        ])
    if not data:
        return None
    t = Table(data, colWidths=[col1_w, 186*mm - col1_w])
    t.setStyle(TableStyle([
        ('TOPPADDING',    (0,0), (-1,-1), 2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
        ('LEFTPADDING',   (0,0), (-1,-1), 4),
        ('VALIGN',        (0,0), (-1,-1), 'TOP'),
        ('LINEBELOW',     (0,0), (-1,-1), 0.3, C_LGREY),
    ]))
    return t


def generate_emergency_pdf_bytes(data: dict) -> bytes:
    """
    Generate emergency PDF from the emergency_qr record data.
    Returns raw PDF bytes.
    Called on-demand when a paramedic requests the backup document.
    """
    patient   = data.get('patient', {}) or {}
    cv        = data.get('current_vitals', {}) or {}
    pb        = data.get('personal_baseline', {}) or {}
    ch        = data.get('cardiac_history', {}) or {}
    meds      = data.get('medications', []) or []
    allergies = data.get('allergies', []) or []
    implants  = data.get('implanted_devices', []) or []
    conditions= data.get('medical_conditions', []) or []
    contacts  = data.get('emergency_contacts', []) or []
    doctors   = data.get('treating_doctors', []) or []
    notes     = data.get('paramedic_notes')
    ts_id     = data.get('timestamp_id', '')
    created   = data.get('created_at', '')
    expires   = data.get('expires_at', '')
    defib     = data.get('defibrillator_info') or ch.get('pacemaker_defib') or {}

    buf = io.BytesIO()
    styles = build_styles()

    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=12*mm, rightMargin=12*mm,
        topMargin=14*mm,  bottomMargin=14*mm,
    )

    story = []

    # ── BANNER ─────────────────────────────────────────────────────────────────
    banner_data = [[
        Paragraph('<b>MEDICAL EMERGENCY RECORD</b><br/>'
                  f'<font size="8" color="#FFFFFF80">SORO Guardian  ·  {ts_id}  ·  '
                  f'{created[:19] if created else ""}  ·  '
                  f'BACKUP — use if QR cannot be scanned</font>',
                  ParagraphStyle('bn', fontName='Helvetica-Bold', fontSize=14, textColor=C_WHITE, leading=18))
    ]]
    banner = Table(banner_data, colWidths=[186*mm])
    banner.setStyle(TableStyle([
        ('BACKGROUND',    (0,0), (-1,-1), C_RED),
        ('TOPPADDING',    (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING',   (0,0), (-1,-1), 6),
    ]))
    story.append(banner)
    story.append(Spacer(1, 3*mm))

    # Expiry notice
    if expires:
        exp_dt = None
        try:
            exp_dt = datetime.fromisoformat(expires.replace('Z', '+00:00'))
        except Exception:
            pass
        exp_str = exp_dt.strftime('%H:%M UTC on %d %b %Y') if exp_dt else expires
        story.append(Paragraph(
            f'⚠  This record expires at {exp_str} and will be permanently deleted.',
            ParagraphStyle('exp', fontName='Helvetica-Bold', fontSize=8, textColor=C_RED, spaceAfter=3*mm)
        ))

    # ── PATIENT PHOTO + IDENTITY ───────────────────────────────────────────────
    name_block = [
        [Paragraph(f'<b>{patient.get("full_name") or "Profile not yet populated"}</b>',
                   ParagraphStyle('nm', fontName='Helvetica-Bold', fontSize=18, textColor=C_RED, spaceAfter=2*mm))],
    ]
    detail_rows = [
        ('Date of birth',  patient.get('date_of_birth')),
        ('Blood type',     patient.get('blood_type')),
        ('Medicare',       patient.get('medicare')),
        ('Phone',          patient.get('phone')),
        ('Address',        patient.get('address')),
    ]
    for label, value in detail_rows:
        if value:
            name_block.append([Paragraph(f'<b>{label}:</b>  {value}',
                ParagraphStyle('di', fontName='Helvetica', fontSize=9, textColor=C_NEARBLK, spaceAfter=1*mm))])

    # Photo
    photo_cell = Spacer(30*mm, 30*mm)  # placeholder if no photo
    photo_url = patient.get('photo_url')
    if photo_url:
        try:
            import urllib.request
            import tempfile
            with urllib.request.urlopen(photo_url, timeout=5) as resp:
                photo_data = resp.read()
            tmp = tempfile.NamedTemporaryFile(delete=False, suffix='.jpg')
            tmp.write(photo_data)
            tmp.close()
            photo_cell = RLImage(tmp.name, width=30*mm, height=30*mm)
        except Exception:
            pass

    id_table = Table(
        [[photo_cell, Table(name_block, colWidths=[152*mm])]],
        colWidths=[34*mm, 152*mm]
    )
    id_table.setStyle(TableStyle([
        ('VALIGN',     (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(id_table)
    story.append(HRFlowable(width='100%', thickness=1.5, color=C_RED, spaceAfter=3*mm, spaceBefore=3*mm))

    # ── ALLERGIES ──────────────────────────────────────────────────────────────
    if allergies:
        story.append(section_header('⚠  Allergies', C_RED))
        for a in allergies:
            story.append(Paragraph(f'• {a}', styles['allergy']))
        story.append(HRFlowable(width='100%', thickness=0.5, color=C_LGREY, spaceAfter=3*mm, spaceBefore=2*mm))

    # ── IMPLANTS & DEVICES ─────────────────────────────────────────────────────
    if defib.get('has_device') or implants:
        story.append(section_header('⚡  Implants & Devices — Read Before Defibrillating', C_PURPLE))
        if defib.get('has_device'):
            t = kv_table([
                ('Device',       defib.get('device_type') or 'ICD / Pacemaker-Defibrillator'),
                ('Manufacturer', defib.get('manufacturer')),
                ('Model',        defib.get('model')),
                ('Implanted',    defib.get('implant_date')),
            ])
            if t: story.append(t)
        for d in implants:
            story.append(Paragraph(f'• {d}', styles['value']))
        story.append(HRFlowable(width='100%', thickness=0.5, color=C_LGREY, spaceAfter=3*mm, spaceBefore=2*mm))

    # ── VITALS vs BASELINE ─────────────────────────────────────────────────────
    if cv or pb:
        story.append(section_header('Current Vitals vs Personal Baseline', C_BLUE))
        story.append(Paragraph(
            "These numbers must be read against THIS patient's personal normal — not population averages.",
            styles['note']
        ))
        rows = []
        if cv.get('heart_rate'):
            base = f"  (usual: {pb['usual_hr']})" if pb.get('usual_hr') else ''
            rows.append(('Heart Rate now', f"{cv['heart_rate']} BPM{base}"))
        if cv.get('blood_pressure_systolic'):
            base = f"  (usual: {pb['usual_bp_systolic']})" if pb.get('usual_bp_systolic') else ''
            rows.append(('Blood Pressure now', f"{cv['blood_pressure_systolic']}/{cv.get('blood_pressure_diastolic','')} mmHg{base}"))
        if cv.get('oxygen_saturation'):
            base = f"  (usual: {pb['usual_spo2']})" if pb.get('usual_spo2') else ''
            rows.append(('Oxygen (SpO₂) now', f"{cv['oxygen_saturation']}%{base}"))
        t = kv_table(rows)
        if t: story.append(t)
        story.append(HRFlowable(width='100%', thickness=0.5, color=C_LGREY, spaceAfter=3*mm, spaceBefore=2*mm))

    # ── CARDIAC HISTORY ────────────────────────────────────────────────────────
    if ch:
        story.append(section_header('Cardiac History', C_RED))
        rows = [
            ('Heart attacks',  ch.get('heart_attacks')),
            ('Stents',         ch.get('stents')),
            ('VT episodes',    ch.get('vt_episodes')),
            ('Last episode',   ch.get('last_episode_date')),
        ]
        t = kv_table([r for r in rows if r[1]])
        if t: story.append(t)
        story.append(HRFlowable(width='100%', thickness=0.5, color=C_LGREY, spaceAfter=3*mm, spaceBefore=2*mm))

    # ── MEDICAL CONDITIONS ─────────────────────────────────────────────────────
    if conditions:
        story.append(section_header('Medical Conditions', C_BLUE))
        for c in conditions:
            story.append(Paragraph(f'• {c}', styles['value']))
        story.append(HRFlowable(width='100%', thickness=0.5, color=C_LGREY, spaceAfter=3*mm, spaceBefore=2*mm))

    # ── MEDICATIONS ────────────────────────────────────────────────────────────
    crit_meds  = [m for m in meds if m.get('is_critical')]
    other_meds = [m for m in meds if not m.get('is_critical')]

    if crit_meds:
        story.append(section_header('Critical Medications', C_ORANGE))
        for m in crit_meds:
            story.append(Paragraph(
                f'<b>{m.get("name","")}</b>  {m.get("dosage","") or ""}',
                ParagraphStyle('cm', fontName='Helvetica-Bold', fontSize=9, textColor=C_DARKRED, spaceAfter=1.5*mm)
            ))

    if other_meds:
        story.append(section_header('All Other Medications', C_BLUE))
        rows = [(m.get('name',''), f"{m.get('dosage','')}  {('— ' + m.get('frequency','')) if m.get('frequency') else ''}".strip())
                for m in other_meds]
        t = kv_table(rows)
        if t: story.append(t)

    if meds:
        story.append(HRFlowable(width='100%', thickness=0.5, color=C_LGREY, spaceAfter=3*mm, spaceBefore=2*mm))

    # ── EMERGENCY CONTACTS ─────────────────────────────────────────────────────
    if contacts:
        story.append(section_header('Emergency Contacts', C_GREEN))
        rows = []
        for c in contacts:
            label = f"{c.get('name','')} {'(PRIMARY)' if c.get('is_primary') else ''}"
            value = f"{c.get('relationship','')}  ·  {c.get('phone','')}"
            rows.append((label.strip(), value.strip()))
        t = kv_table(rows, col1_w=60*mm)
        if t: story.append(t)
        story.append(HRFlowable(width='100%', thickness=0.5, color=C_LGREY, spaceAfter=3*mm, spaceBefore=2*mm))

    # ── TREATING DOCTORS ──────────────────────────────────────────────────────
    valid_docs = [d for d in doctors if d.get('name')]
    if valid_docs:
        story.append(section_header('Treating Doctors', C_DGREY))
        rows = [(d.get('name',''), f"{d.get('specialty','')}  {('· ' + d.get('phone','')) if d.get('phone') else ''}".strip())
                for d in valid_docs]
        t = kv_table(rows, col1_w=60*mm)
        if t: story.append(t)
        story.append(HRFlowable(width='100%', thickness=0.5, color=C_LGREY, spaceAfter=3*mm, spaceBefore=2*mm))

    # ── NOTES FROM PATIENT ─────────────────────────────────────────────────────
    if notes:
        story.append(section_header('Notes from Patient', colors.HexColor('#B45309')))
        story.append(Paragraph(notes, styles['body']))
        story.append(HRFlowable(width='100%', thickness=0.5, color=C_LGREY, spaceAfter=3*mm, spaceBefore=2*mm))

    # ── FOOTER ─────────────────────────────────────────────────────────────────
    story.append(Spacer(1, 5*mm))
    story.append(Paragraph(
        f'Record ID: {ts_id}  ·  Generated: {created[:19] if created else ""}  ·  '
        f'Expires: {expires[:19] if expires else ""}  ·  SORO Guardian Emergency Medical Record',
        styles['footer']
    ))
    story.append(Paragraph(
        'This document is protected under emergency medical access. It will be permanently deleted at expiry.',
        styles['footer']
    ))

    doc.build(story)
    buf.seek(0)
    return buf.read()
