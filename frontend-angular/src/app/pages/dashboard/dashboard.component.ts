import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SaetApiService } from '../../core/services/saet-api.service';
import { Operator, QRGenerateResponse } from '../../models/api.models';

@Component({
    imports: [CommonModule, FormsModule, RouterLink],
    templateUrl: './dashboard.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private api = inject(SaetApiService);
  private auth = inject(AuthService);

  operators: Operator[] = [];
  total = 0;
  activos = 0;
  suspendidos = 0;
  revocados = 0;

  search = '';
  message = '';
  error = '';
  loading = false;
  demoReadOnly = false;

  operatorModalOpen = false;
  qrModalOpen = false;
  editingId: number | null = null;
  qr: QRGenerateResponse | null = null;
  form: Partial<Operator> = this.emptyForm();

  get userName(): string {
    const user = this.auth.currentUser();
    return user ? `${user.nombres} ${user.apellidos}` : 'Administrador SAET';
  }

  get isAdmin(): boolean {
    return this.auth.currentUser()?.rol === 'ADMIN';
  }

  ngOnInit(): void {
    this.api.getPublicConfig().subscribe({
      next: res => this.demoReadOnly = res.data.demoReadOnly,
      error: () => this.demoReadOnly = false
    });
    this.load();
  }

  load(): void {
    this.error = '';
    this.api.listOperators({ limit: 100, search: this.search }).subscribe({
      next: res => {
        this.operators = res.data.operators;
        this.total = res.data.pagination.total;
        this.activos = this.operators.filter(o => o.estado === 'ACTIVO').length;
        this.suspendidos = this.operators.filter(o => o.estado === 'SUSPENDIDO').length;
        this.revocados = this.operators.filter(o => o.estado === 'REVOCADO').length;
      },
      error: err => this.error = err?.error?.error || 'Error cargando información.'
    });
  }

  emptyForm(): Partial<Operator> {
    return {
      tipo: 'GUIA',
      nombres: '',
      apellidos: '',
      razonSocial: '',
      documento: '',
      codigoAutorizacion: '',
      telefono: '',
      correo: '',
      direccion: '',
      estado: 'ACTIVO'
    };
  }

  nameOf(op: Operator): string {
    return op.displayName || op.razonSocial || `${op.nombres} ${op.apellidos || ''}`.trim();
  }

  openNewModal(): void {
    if (this.rejectDemoWrite()) return;
    this.editingId = null;
    this.form = this.emptyForm();
    this.operatorModalOpen = true;
  }

  openEditModal(op: Operator): void {
    if (this.rejectDemoWrite()) return;
    this.editingId = op.id;
    this.form = { ...op };
    this.operatorModalOpen = true;
  }

  closeOperatorModal(): void {
    this.operatorModalOpen = false;
    this.loading = false;
  }

  save(): void {
    if (this.rejectDemoWrite()) return;
    this.loading = true;
    this.error = '';
    this.message = '';

    const data = { ...this.form };
    if (data.tipo === 'AGENCIA') data.apellidos = null;

    const request = this.editingId
      ? this.api.updateOperator(this.editingId, data)
      : this.api.createOperator(data);

    request.subscribe({
      next: res => {
        this.message = res.message || 'Operador guardado correctamente.';
        this.loading = false;
        this.closeOperatorModal();
        this.load();
      },
      error: err => {
        this.error = err?.error?.error || 'Error al guardar operador.';
        this.loading = false;
      }
    });
  }

  change(op: Operator, estado: string): void {
    if (this.rejectDemoWrite()) return;
    if (!this.isAdmin) {
      this.error = 'No cuenta con permisos para cambiar estados.';
      return;
    }

    this.api.changeStatus(op.id, estado).subscribe({
      next: res => {
        this.message = res.message || 'Estado actualizado.';
        this.load();
      },
      error: err => this.error = err?.error?.error || 'No se pudo cambiar el estado.'
    });
  }

  remove(op: Operator): void {
    if (this.rejectDemoWrite()) return;
    if (!this.isAdmin) {
      this.error = 'No cuenta con permisos para eliminar operadores.';
      return;
    }

    if (!confirm(`¿Eliminar a ${this.nameOf(op)}?`)) return;
    this.api.deleteOperator(op.id).subscribe({
      next: res => {
        this.message = res.message || 'Operador eliminado.';
        this.load();
      },
      error: err => this.error = err?.error?.error || 'No se pudo eliminar.'
    });
  }

  generate(op: Operator): void {
    if (this.rejectDemoWrite()) return;
    this.api.generateQR(op.id).subscribe({
      next: res => {
        this.qr = res.data;
        this.qrModalOpen = true;
      },
      error: err => this.error = err?.error?.error || 'No se pudo generar QR.'
    });
  }

  logout(): void {
    this.auth.logout();
  }

  private rejectDemoWrite(): boolean {
    if (!this.demoReadOnly) return false;
    this.error = 'La demo pública es de solo lectura. Puede explorar los datos y verificar credenciales QR.';
    return true;
  }
}
