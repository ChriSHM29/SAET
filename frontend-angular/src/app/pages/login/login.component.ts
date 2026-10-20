import { Component, inject, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SaetApiService } from '../../core/services/saet-api.service';

@Component({
    imports: [FormsModule, RouterLink],
    templateUrl: './login.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {
  private auth = inject(AuthService);
  private api = inject(SaetApiService);
  private router = inject(Router);

  usuario = '';
  password = '';
  remember = false;
  showPassword = false;
  loading = false;
  error = '';
  demoReadOnly = false;

  ngOnInit(): void {
    this.api.getPublicConfig().subscribe({
      next: res => this.demoReadOnly = res.data.demoReadOnly,
      error: () => this.demoReadOnly = false
    });
  }

  login(): void {
    this.loading = true;
    this.error = '';

    this.auth.login(this.usuario, this.password).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/dashboard']);
      },
      error: err => {
        this.error = err?.error?.error || err?.message || 'No se pudo iniciar sesión. Revise backend y MySQL.';
        this.loading = false;
      }
    });
  }
}
