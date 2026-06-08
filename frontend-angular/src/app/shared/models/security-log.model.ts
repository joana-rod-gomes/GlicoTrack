export interface SecurityLog {
  _id?: string;
  userId?: string;
  email?: string;
  role?: string;
  action: string;
  resource?: string;
  method?: string;
  route?: string;
  statusCode?: number;
  success: boolean;
  message?: string;
  ip?: string;
  userAgent?: string;
  createdAt?: string;
}
