import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { UserRole } from '../../shared/models/user.model';
import { strongPasswordValidator } from '../../shared/utils/password-policy';

const passwordsMatch = (control: AbstractControl): ValidationErrors | null => {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  return password === confirmPassword ? null : { passwordsMismatch: true };
};

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly users = inject(UserService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly changeDetector = inject(ChangeDetectorRef);
  
  showLoginPassword = false;
  showRegisterPassword = false;
  showConfirmPassword = false;
  readonly loginForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  readonly registerForm = this.formBuilder.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, strongPasswordValidator]],
    confirmPassword: ['', Validators.required]
  }, { validators: passwordsMatch });

  readonly demoUsers = {
    medico: { email: 'medico@glicotrack.pt', password: 'medico123' },
    admin: { email: 'maria.admin@email.com', password: '123Maria!' },
    paciente: { email: 'miguel.silva.demo@email.com', password: '123Paci!' }
  } as const;

  isRegisterMode = false;
  loginLoading = false;
  registerLoading = false;
  loginError = '';
  registerError = '';
  registerSuccess = '';

  toggleRegisterMode(): void {
    this.isRegisterMode = true;
    this.loginError = '';
  }

  toggleLoginMode(): void {
    this.isRegisterMode = false;
    this.registerError = '';
  }

  fillDemoCredentials(role: keyof typeof this.demoUsers): void {
    this.loginError = '';
    this.loginForm.patchValue(this.demoUsers[role]);
  }

  submitLogin(): void {
    this.loginError = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    this.loginLoading = true;

    this.auth.login(email.trim().toLowerCase(), password).pipe(
      finalize(() => {
        this.loginLoading = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: (response) => this.redirectByRole(response.user.role),
      error: (error: HttpErrorResponse) => {
        this.loginError = error.error?.error || 'Credenciais inválidas ou serviço indisponível.';
      }
    });
  }

  submitRegister(): void {
    this.registerError = '';
    this.registerSuccess = '';

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { name, email, password } = this.registerForm.getRawValue();
    this.registerLoading = true;

    this.users.publicRegister({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: 'paciente',
      ativo: true
    }).pipe(
      finalize(() => {
        this.registerLoading = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: () => {
        this.registerForm.reset();
        this.registerSuccess = 'Conta criada com sucesso. Já pode iniciar sessão.';
        this.isRegisterMode = false;
      },
      error: (error: HttpErrorResponse) => {
        this.registerError = error.error?.error || 'Não foi possível criar a conta.';
      }
    });
  }

  hasLoginError(controlName: 'email' | 'password', errorName: string): boolean {
    const control = this.loginForm.controls[controlName];
    return control.touched && control.hasError(errorName);
  }

  hasRegisterError(controlName: 'name' | 'email' | 'password' | 'confirmPassword', errorName: string): boolean {
    const control = this.registerForm.controls[controlName];
    return control.touched && control.hasError(errorName);
  }

  private redirectByRole(role: UserRole): void {
    const destinations: Record<UserRole, string> = {
      admin: '/admin/dashboard',
      medico: '/medico/pacientes',
      paciente: '/paciente/dashboard'
    };

    void this.router.navigateByUrl(destinations[role]);
  }
}
