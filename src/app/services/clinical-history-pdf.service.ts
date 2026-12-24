import { Injectable } from '@angular/core';

export interface ClinicalHistoryPdfField {
    label: string;
    value: string;
    wide?: boolean;
}

export interface ClinicalHistoryPdfGroup {
    title: string;
    fields: ClinicalHistoryPdfField[];
}

export interface ClinicalHistoryPdfSection {
    title: string;
    fields: ClinicalHistoryPdfField[];
    groups?: ClinicalHistoryPdfGroup[];
}

@Injectable({ providedIn: 'root' })
export class ClinicalHistoryPdfService {
    generateHtml(title: string, patientName: string, patientId: string, clinicalRecordNumber: string, sections: ClinicalHistoryPdfSection[], generalSectionTitle = 'Datos Generales y Filiación'): Blob {
        const generatedAt = new Intl.DateTimeFormat('es-EC', {
            dateStyle: 'medium',
            timeStyle: 'short'
        }).format(new Date());
        const logoUrl = new URL('branding/logo-main.png', document.baseURI).href;
        const institutionName = 'CONSULTORIO DE PSICOLOGÍA Y PSICOTERAPIA';
        const address = 'Cayambe, Calles Terán y Junín. Edificio Abalco, tercer piso, consultorio 10, frente al gimnasio Iron Bull';
        const phoneNumbers = '0983231159 – 0968370808';
        const email = 'psicologanadiasalazar@gmail.com';
        const html = `<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${this.escapeHtml(title)} · ${this.escapeHtml(patientName)}</title>
    <style>
        :root {
            color-scheme: light;
            font-family: Arial, Helvetica, sans-serif;
            color: #1e293b;
            background: #f1f5f9;
            font-synthesis: none;
            text-rendering: optimizeLegibility;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }
        * { box-sizing: border-box; }
        body { margin: 0; padding: 28px 16px; }
        .report { position: relative; isolation: isolate; width: min(100%, 900px); margin: 0 auto; padding: 28px 48px 32px; background: #fff; }
        .report-watermark {
            position: fixed; z-index: 0; top: 50%; left: 50%; width: 110mm; height: 110mm;
            object-fit: contain; opacity: .045; mix-blend-mode: multiply; pointer-events: none;
            transform: translate(-50%, -50%);
        }
        .institutional-header {
            display: grid; grid-template-columns: 58px 1fr; align-items: center; gap: 16px;
            padding-bottom: 12px; border-bottom: 1px solid #d8d2df;
        }
        .institutional-logo { display: block; width: 58px; height: 58px; object-fit: contain; }
        .institutional-name {
            margin: 0; color: #532e78; font-family: Georgia, 'Times New Roman', serif;
            font-size: 14px; font-weight: 700; letter-spacing: .025em; text-align: center;
        }
        .report-title { margin: 20px 0 16px; color: #532e78; font-size: 22px; letter-spacing: .035em; }
        .field-label {
            display: block; margin-bottom: 4px; color: #64748b; font-size: 9px;
            font-weight: 700; letter-spacing: .06em; text-transform: uppercase;
        }
        .report-section { margin-top: 24px; }
        .section-title {
            margin: 0 0 12px; padding: 0 0 8px; border-bottom: 1px solid #cbd5e1;
            color: #0f172a; font-size: 14px; font-weight: 700; break-after: avoid-page;
        }
        .section-group { margin: 16px 0 0; }
        .group-title {
            margin: 0 0 9px; color: #334155; font-size: 11px; font-weight: 700;
            break-after: avoid-page;
        }
        .fields {
            display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px;
        }
        .field {
            min-width: 0; padding: 9px 10px; border: 1px solid #e2e8f0; border-radius: 3px;
            background: #fff; break-inside: avoid; page-break-inside: avoid;
        }
        .field.wide { grid-column: 1 / -1; }
        .field-label { margin-bottom: 5px; }
        .field-value { color: #1e293b; font-size: 11px; line-height: 1.45; overflow-wrap: anywhere; white-space: pre-wrap; }
        .empty-state { color: #64748b; font-size: 11px; font-style: italic; }
        .evolution-group { margin-top: 12px; padding-top: 12px; border-top: 1px solid #e2e8f0; }
        .report-footer {
            margin-top: 32px; padding: 10px 8px 0; border-top: 2px solid #7b3fa1;
            color: #5b5562; font-size: 9px; line-height: 1.55; text-align: center;
        }
        .report-footer p { margin: 2px 0; }
        .report-footer strong { color: #45404b; }
        @page {
            size: A4;
            margin: 25mm 14mm 25mm;
            @top-right {
                content: counter(page) "/" counter(pages);
                color: #77727c; border-bottom: 1px solid #d8d2df;
                font: 8pt Arial, Helvetica, sans-serif; text-align: right;
            }
            @bottom-center {
                content: "Dirección: ${this.escapeCssString(address)}\\A Teléfonos: ${this.escapeCssString(phoneNumbers)}\\A E-mail: ${this.escapeCssString(email)}\\A Documento confidencial · Generado: ${this.escapeCssString(generatedAt)}";
                color: #5b5562; border-top: 1px solid #7b3fa1; padding-top: 3px;
                font: 7pt Arial, Helvetica, sans-serif; line-height: 1.35; text-align: center;
                white-space: pre-line;
            }
        }
        @media screen {
            .report-footer { display: block; }
        }
        @media print {
            :root { background: #fff; }
            body { padding: 0; }
            .report { width: auto; margin: 0; padding: 0; background: transparent; }
            .report > :not(.report-watermark) { position: relative; z-index: 1; }
            .report-header { padding-bottom: 18px; border-bottom: 2px solid #532e78; break-after: avoid-page; }
            .field { background: #fff; }
            .report-section { break-inside: auto; }
            .section-group { break-inside: auto; }
            .report-footer { display: none; }
        }
        @media (max-width: 640px) {
            body { padding: 0; }
            .report { padding: 24px 18px; }
            .institutional-header { grid-template-columns: 48px 1fr; gap: 10px; }
            .institutional-logo { width: 48px; height: 48px; }
            .institutional-name { font-size: 11px; }
            .fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 420px) {
            .fields { grid-template-columns: 1fr; }
            .field.wide { grid-column: auto; }
        }
    </style>
</head>
<body>
    <main class="report">
        <img class="report-watermark" src="${this.escapeHtml(logoUrl)}" alt="" aria-hidden="true">
        <header class="institutional-header">
            <img class="institutional-logo" src="${this.escapeHtml(logoUrl)}" alt="Logotipo de Psicoinner">
            <h1 class="institutional-name">${this.escapeHtml(institutionName)}</h1>
        </header>
        <header class="report-header">
            <h1 class="report-title">${this.escapeHtml(title)}</h1>
            <section class="general-section" aria-label="Datos generales y filiación">
                <h2 class="section-title">${this.escapeHtml(generalSectionTitle)}</h2>
                ${this.renderFields(
                    sections[0]?.fields ?? [
                        { label: 'Paciente', value: patientName },
                        { label: 'Identificación', value: patientId },
                        { label: 'Número de historia clínica', value: clinicalRecordNumber || 'No registrada' }
                    ]
                )}
            </section>
        </header>
        ${sections
            .slice(1)
            .map((section) => this.renderSection(section))
            .join('')}
        <footer class="report-footer">
            <p><strong>Dirección:</strong> ${this.escapeHtml(address)}</p>
            <p><strong>Teléfonos:</strong> ${this.escapeHtml(phoneNumbers)}</p>
            <p><strong>E-mail:</strong> ${this.escapeHtml(email)}</p>
            <p>Documento confidencial · Generado: ${this.escapeHtml(generatedAt)}</p>
        </footer>
    </main>
</body>
</html>`;
        return new Blob([html], { type: 'text/html;charset=utf-8' });
    }

    private renderSection(section: ClinicalHistoryPdfSection): string {
        const body = section.groups?.length
            ? section.groups
                  .map(
                      (group) => `
                <div class="section-group">
                    <h3 class="group-title">${this.escapeHtml(group.title)}</h3>
                    ${this.renderFields(group.fields)}
                </div>`
                  )
                  .join('')
            : this.renderFields(section.fields);
        return `<section class="report-section">
            <h2 class="section-title">${this.escapeHtml(section.title)}</h2>
            ${body || '<p class="empty-state">No hay información registrada.</p>'}
        </section>`;
    }

    private renderFields(fields: ClinicalHistoryPdfField[]): string {
        if (fields.length === 0) return '<p class="empty-state">No hay información registrada.</p>';
        return `<div class="fields">${fields
            .map(
                (field) => `
            <div class="field${field.wide ? ' wide' : ''}">
                <span class="field-label">${this.escapeHtml(field.label)}</span>
                <div class="field-value">${this.escapeHtml(field.value)}</div>
            </div>`
            )
            .join('')}
        </div>`;
    }

    private escapeHtml(value: string): string {
        return value.replace(
            /[&<>"']/g,
            (character) =>
                ({
                    '&': '&amp;',
                    '<': '&lt;',
                    '>': '&gt;',
                    '"': '&quot;',
                    "'": '&#39;'
                })[character] ?? character
        );
    }

    private escapeCssString(value: string): string {
        return value
            .replace(/\\/g, '\\\\')
            .replace(/"/g, '\\"')
            .replace(/[\r\n]/g, ' ');
    }
}
