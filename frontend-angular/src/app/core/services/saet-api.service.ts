import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse, Operator, OperatorsResponse, PublicConfig, PublicStats, QRGenerateResponse, QRVerifyResponse } from '../../models/api.models';

@Injectable({ providedIn: 'root' })
export class SaetApiService {
  constructor(private http: HttpClient) {}

  listOperators(filters: { page?: number; limit?: number; search?: string; estado?: string; tipo?: string } = {}) {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, String(value));
    });
    return this.http.get<ApiResponse<OperatorsResponse>>(`${environment.apiUrl}/operators`, { params });
  }

  getPublicStats() {
    return this.http.get<ApiResponse<PublicStats>>(`${environment.apiUrl}/public/stats`);
  }

  getPublicConfig() {
    return this.http.get<ApiResponse<PublicConfig>>(`${environment.apiUrl}/public/config`);
  }

  createOperator(data: Partial<Operator>) {
    return this.http.post<ApiResponse<Operator>>(`${environment.apiUrl}/operators`, data);
  }

  updateOperator(id: number, data: Partial<Operator>) {
    return this.http.put<ApiResponse<Operator>>(`${environment.apiUrl}/operators/${id}`, data);
  }

  changeStatus(id: number, estado: string) {
    return this.http.patch<ApiResponse<Operator>>(`${environment.apiUrl}/operators/${id}/status`, { estado });
  }

  deleteOperator(id: number) {
    return this.http.delete<ApiResponse<unknown>>(`${environment.apiUrl}/operators/${id}`);
  }

  generateQR(idOperador: number) {
    return this.http.post<ApiResponse<QRGenerateResponse>>(`${environment.apiUrl}/qr/generate`, { idOperador });
  }

  verifyQR(token: string) {
    return this.http.post<ApiResponse<QRVerifyResponse>>(`${environment.apiUrl}/qr/verify`, { token });
  }
}
