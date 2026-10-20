import { CommonModule } from '@angular/common';
import { Component, OnDestroy, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Html5Qrcode } from 'html5-qrcode';
import { SaetApiService } from '../../core/services/saet-api.service';
import { QRVerifyResponse } from '../../models/api.models';

@Component({
    imports: [CommonModule, FormsModule, RouterLink],
    templateUrl: './scanner.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './scanner.component.css'
})
export class ScannerComponent implements OnDestroy {
  private api = inject(SaetApiService);

  token = '';
  result: QRVerifyResponse | null = null;
  error = '';
  cameraOn = false;
  scanner?: Html5Qrcode;

  async startCamera(): Promise<void> {
    this.error = '';
    try {
      this.scanner = new Html5Qrcode('reader');
      await this.scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText: string) => {
          this.token = decodedText;
          this.verify();
          this.stopCamera();
        },
        undefined
      );
      this.cameraOn = true;
    } catch {
      this.error = 'No se pudo abrir la cámara. En local puedes usar la verificación manual pegando el token.';
    }
  }

  verify(): void {
    this.error = '';
    this.result = null;
    if (!this.token.trim()) {
      this.error = 'Ingrese o escanee un código QR.';
      return;
    }

    this.api.verifyQR(this.token.trim()).subscribe({
      next: res => this.result = res.data,
      error: err => this.error = err?.error?.error || 'Error verificando token.'
    });
  }

  scanAgain(): void {
    this.result = null;
    this.token = '';
  }

  async stopCamera(): Promise<void> {
    if (this.scanner && this.cameraOn) {
      await this.scanner.stop();
      this.cameraOn = false;
    }
  }

  ngOnDestroy(): void {
    this.stopCamera();
  }
}
