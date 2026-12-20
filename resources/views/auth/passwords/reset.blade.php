<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Password — Hasana Admin</title>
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
                    <h1>Reset Password</h1>
                    <p class="text-muted mb-0">Enter your new password below</p>
                </div>

                <form method="POST" action="{{ route('password.update') }}" class="auth-form">
                    @csrf
                    <input type="hidden" name="token" value="{{ $token }}">

                    <div style="margin-bottom: 0.65rem;">
                        <label for="email" class="form-label form-label-sm">Email</label>
                        <input type="email" name="email" value="{{ $email ?? old('email') }}" class="form-control @error('email') is-invalid @enderror" id="email" placeholder="name@example.com" required autocomplete="email" autofocus>
                        @error('email')
                            <span class="invalid-feedback d-block small" role="alert">
                                <strong>{{ $message }}</strong>
                            </span>
                        @enderror
                    </div>

                    <div style="margin-bottom: 0.65rem;">
                        <label for="password" class="form-label form-label-sm">New Password</label>
                        <input type="password" name="password" class="form-control @error('password') is-invalid @enderror" id="password" placeholder="••••••••" required autocomplete="new-password">
                        @error('password')
                            <span class="invalid-feedback d-block small" role="alert">
                                <strong>{{ $message }}</strong>
                            </span>
                        @enderror
                    </div>

                    <div class="mb-3">
                        <label for="password-confirm" class="form-label form-label-sm">Confirm Password</label>
                        <input type="password" name="password_confirmation" class="form-control" id="password-confirm" placeholder="••••••••" required autocomplete="new-password">
                    </div>

                    <div class="d-grid" style="margin-bottom: 0.75rem;">
                        <button type="submit" class="btn btn-primary">Reset Password</button>
                    </div>

                    <div class="text-center" style="font-size: 0.78rem;">
                        <a href="{{ route('admin.login') }}" class="back-to-login-link">
                            <i class="fa-solid fa-arrow-left me-1"></i> Back to Sign in
                        </a>
                    </div>
                </form>
            </div>
        </div>
    </div>
</body>
</html>
