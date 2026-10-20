import { provideZoneChangeDetection } from "@angular/core";
import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { provideRouter, Routes, withInMemoryScrolling } from '@angular/router';
import { AppComponent } from './app/app.component';
import { authInterceptor } from './app/core/services/auth.interceptor';
import { authGuard } from './app/core/guards/auth.guard';
import { LoginComponent } from './app/pages/login/login.component';
import { LandingComponent } from './app/pages/landing/landing.component';
import { DashboardComponent } from './app/pages/dashboard/dashboard.component';
import { ScannerComponent } from './app/pages/scanner/scanner.component';

const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'admin', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'scanner', component: ScannerComponent },
  { path: '**', redirectTo: '' }
];

bootstrapApplication(AppComponent, {
  providers: [
    provideZoneChangeDetection(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withXhr(), withInterceptors([authInterceptor]))
  ]
}).catch(err => console.error(err));
