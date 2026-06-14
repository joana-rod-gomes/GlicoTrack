import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { XmlExportService } from '../../../core/services/xml-export.service';

@Component({
  selector: 'app-xml-export',
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page-header">
      <span>Interoperabilidade</span>
      <h1>Exportação XML/XSD</h1>
      <p>Exportação estruturada dos dados clínicos do paciente para interoperabilidade.</p>
    </section>

    <section class="cards-grid">
      <article class="info-card"><strong>XML</strong><span>Estrutura os dados clínicos.</span></article>
      <article class="info-card"><strong>XSD</strong><span>Valida o XML gerado e os ficheiros importados.</span></article>
      <article class="info-card"><strong>Objetivo</strong><span>Permitir troca com outros sistemas.</span></article>
    </section>

    <section class="panel">
      <form class="toolbar" (ngSubmit)="exportXml()">
        <input placeholder="ID do paciente" [(ngModel)]="patientId" name="patientId" required>
        <button type="submit">Exportar XML</button>
        <button type="button" class="secondary" (click)="copy()" [disabled]="!xml">Copiar XML</button>
        <button type="button" class="secondary" (click)="download()" [disabled]="!xml">Download XML</button>
      </form>
      <div *ngIf="message" class="message" [class.error]="isError">{{ message }}</div>
      <textarea readonly [value]="xml" placeholder="O XML exportado aparece aqui."></textarea>
    </section>
  `
})
export class XmlExportComponent {
  private readonly xmlService = inject(XmlExportService);
  patientId = '';
  xml = '';
  message = '';
  isError = false;

  exportXml(): void {
    if (!this.patientId.trim()) {
      this.setMessage('Introduza o ID do paciente.', true);
      return;
    }

    this.xmlService.exportPatient(this.patientId.trim()).subscribe({
      next: (xml) => {
        this.xml = xml;
        this.setMessage('XML exportado com sucesso.', false);
      },
      error: () => this.setMessage('Não foi possível exportar XML.', true)
    });
  }

  copy(): void {
    navigator.clipboard.writeText(this.xml);
    this.setMessage('XML copiado.', false);
  }

  download(): void {
    const blob = new Blob([this.xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `paciente-${this.patientId || 'export'}-relatorio.xml`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private setMessage(message: string, isError: boolean): void {
    this.message = message;
    this.isError = isError;
  }
}
