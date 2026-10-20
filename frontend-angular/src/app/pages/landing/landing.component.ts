import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SaetApiService } from '../../core/services/saet-api.service';

@Component({
    imports: [RouterLink],
    templateUrl: './landing.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './landing.component.css'
})
export class LandingComponent implements OnInit {
  private api = inject(SaetApiService);

  total: number | string = '--';
  activos: number | string = '--';
  verificaciones: number | string = '--';

  ngOnInit(): void {
    this.api.getPublicStats().subscribe({
      next: res => {
        this.total = res.data.totalOperadores;
        this.activos = res.data.operadoresActivos;
        this.verificaciones = res.data.verificacionesRealizadas;
      },
      error: () => {}
    });
  }
}
