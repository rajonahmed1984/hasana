<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify OTP — Hasana Admin</title>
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
                    <h1>OTP Verification</h1>
                    <p class="text-muted mb-0">
                        @if ($mode === 'email')
                            Code sent to {{ $email }}
                        @else
                            Enter your admin OTP to continue
                        @endif
                    </p>
                </div>

                <form method="POST" action="{{ route('admin.login.otp.verify') }}" class="auth-form">
                    @csrf

                    <div class="mb-3">
                        <label for="otp" class="form-label form-label-sm">OTP Code</label>
                        <input
                            type="text"
                            name="otp"
                            id="otp"
                            inputmode="numeric"
                            autocomplete="one-time-code"
                            class="form-control text-center fw-bold @error('otp') is-invalid @enderror"
                            style="letter-spacing: 0.35em; font-size: 1.05rem;"
                            placeholder="••••••"
                            required
                            autofocus
                        >
                        @error('otp')
                            <span class="invalid-feedback d-block small text-center mt-1" role="alert">
                                <strong>{{ $message }}</strong>
                            </span>
                        @enderror
                    </div>

                    <div class="d-grid" style="margin-bottom: 0.75rem;">
                        <button type="submit" class="btn btn-primary">Verify & Sign in</button>
                    </div>
                </form>

                <form method="POST" action="{{ route('admin.login.otp.cancel') }}" class="text-center pb-3">
                    @csrf
                    <button type="submit" class="btn btn-link p-0 back-to-login-link" style="font-size: 0.78rem; text-decoration: none;">
                        <i class="fa-solid fa-arrow-left me-1"></i> Back to Sign in
                    </button>
                </form>
            </div>
        </div>
    </div>
</body>
</html>
