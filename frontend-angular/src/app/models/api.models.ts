export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  error?: string;
  data: T;
}

export interface User {
  id: number;
  nombres: string;
  apellidos: string;
  usuario: string;
  rol: string;
  estado: string;
}

export interface LoginResponse {
  token: string;
  user: User;
  expiresIn: string;
}

export interface Operator {
  id: number;
  tipo: 'GUIA' | 'AGENCIA';
  nombres: string;
  apellidos?: string | null;
  razonSocial?: string | null;
  documento: string;
  codigoAutorizacion: string;
  telefono?: string | null;
  correo?: string | null;
  direccion?: string | null;
  estado: 'ACTIVO' | 'SUSPENDIDO' | 'REVOCADO';
  displayName?: string;
  isActive?: boolean;
}

export interface OperatorsResponse {
  operators: Operator[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface PublicStats {
  totalOperadores: number;
  operadoresActivos: number;
  verificacionesRealizadas: number;
}

export interface PublicConfig {
  demoReadOnly: boolean;
}

export interface QRGenerateResponse {
  qrToken: { id: number; estado: string; fechaExpiracion: string };
  qrImage: string;
  token: string;
  operator: Operator;
  expiresAt: string;
}

export interface QRVerifyResponse {
  valid: boolean;
  operator: Operator | null;
  message: string;
}
