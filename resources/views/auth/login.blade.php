<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Hasana Admin Login</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"/>
    <link rel="stylesheet" href="{{ asset('assets/auth-style.css') }}?v={{ file_exists(public_path('assets/auth-style.css')) ? filemtime(public_path('assets/auth-style.css')) : time() }}">
</head>
<body class="bg-light">
    <div class="auth-container">
        <div class="auth-card card">
            <div class="card-body">
                <div class="auth-header">
                    <div class="auth-logo-badge">
                        <img src="{{ logo_url() }}" alt="{{ setting('site_name', 'Hasana') }} Logo">
                    </div>
                    <h1>Hasana Admin</h1>
                    <p class="text-muted mb-0">Sign in to continue</p>
                </div>

                <form id="loginForm" method="POST" action="{{ route('admin.login.attempt') }}" class="auth-form">
                    @csrf
                    @if (session('status'))
                        <div class="alert alert-warning py-2 px-3 mb-3" style="font-size: 0.78rem;" role="alert">
                            {{ session('status') }}
                        </div>
                    @endif
                    <div class="mb-2.5" style="margin-bottom: 0.75rem;">
                        <label for="email" class="form-label form-label-sm">Email</label>
                        <input type="email" name="email" value="{{ old('email') }}" class="form-control @error('email') is-invalid @enderror" id="email" placeholder="name@example.com" required autofocus>
                        @error('email')
                            <span class="invalid-feedback d-block small" role="alert">
                                <strong>{{ $message }}</strong>
                            </span>
                        @enderror
                    </div>

                    <div style="margin-bottom: 0.75rem;">
                        <label for="password" class="form-label form-label-sm">Password</label>
                        <div class="position-relative">
                            <input type="password" name="password" class="form-control pe-5 @error('password') is-invalid @enderror" id="password" placeholder="••••••••" required>
                            <button type="button" class="password-toggle-btn" id="togglePassword" aria-label="Show password" tabindex="-1">
                                <i class="fa-solid fa-eye" id="togglePasswordIcon"></i>
                            </button>
                        </div>
                        @error('password')
                            <span class="invalid-feedback d-block small" role="alert">
                                <strong>{{ $message }}</strong>
                            </span>
                        @enderror
                    </div>

                    <div class="d-flex justify-content-between align-items-center mb-3" style="font-size: 0.78rem;">
                        <div class="form-check mb-0">
                            <input class="form-check-input" type="checkbox" name="remember" id="rememberMe" {{ old('remember') ? 'checked' : '' }}>
                            <label class="form-check-label text-muted" for="rememberMe">Remember me</label>
                        </div>
                        @if (Route::has('password.request'))
                            <a href="{{ route('password.request') }}" class="forgot-password-link">Forgot password?</a>
                        @endif
                    </div>

                    <div class="d-grid">
                        <button type="submit" class="btn btn-primary">Sign in</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <script>
        document.addEventListener('DOMContentLoaded', function () {
            const togglePasswordBtn = document.getElementById('togglePassword');
            const passwordInput = document.getElementById('password');
            const togglePasswordIcon = document.getElementById('togglePasswordIcon');

            if (togglePasswordBtn && passwordInput && togglePasswordIcon) {
                togglePasswordBtn.addEventListener('click', function () {
                    const isPassword = passwordInput.getAttribute('type') === 'password';
                    passwordInput.setAttribute('type', isPassword ? 'text' : 'password');
                    togglePasswordIcon.classList.toggle('fa-eye', !isPassword);
                    togglePasswordIcon.classList.toggle('fa-eye-slash', isPassword);
                    togglePasswordBtn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
                });
            }
        });
    </script>
</body>
</html>
