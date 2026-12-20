<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Foundation\Auth\AuthenticatesUsers;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\View\View;

class LoginController extends Controller
{
    use AuthenticatesUsers;

    private const MAX_OTP_ATTEMPTS = 5;

    protected $redirectTo = '/admin';

    public function __construct()
    {
        $this->middleware('guest')->except('logout');
        $this->middleware('auth')->only('logout');
    }

    private function audit(Request $request, string $event, array $context = []): void
    {
        Log::channel('security')->info($event, array_merge([
            'event' => $event,
            'request_id' => $request->attributes->get('request_id'),
            'ip' => $request->ip(),
            'user_agent' => mb_substr((string) $request->userAgent(), 0, 255),
        ], $context));
    }

    /**
     * Intercept successful password login to enforce OTP verification on every admin sign-in.
     */
    protected function authenticated(Request $request, $user)
    {
        if (! config('auth.admin_otp.enabled', true)) {
            $this->audit($request, 'auth.login.succeeded', [
                'user_id' => $user->id,
                'mfa' => false,
            ]);
            return null;
        }

        $remember = $request->boolean('remember');
        $userId = $user->id;
        $email = $user->email;

        // Log out immediately so /admin remains blocked until OTP is verified
        $this->guard()->logout();
        $request->session()->regenerate();

        $staticCode = trim((string) config('auth.admin_otp.code', ''));
        $ttlMinutes = max(1, (int) config('auth.admin_otp.ttl_minutes', 5));

        $payload = [
            'user_id' => $userId,
            'email' => $email,
            'remember' => $remember,
            'mode' => $staticCode !== '' ? 'env' : 'email',
            'attempts' => 0,
            'expires_at' => now()->addMinutes($ttlMinutes)->timestamp,
        ];

        if ($payload['mode'] === 'email') {
            $otp = (string) random_int(100000, 999999);
            $payload['code_hash'] = Hash::make($otp);
            try {
                Mail::raw(
                    "Your Hasana Admin login OTP code is: {$otp}\n\nThis code will expire in {$ttlMinutes} minutes.",
                    function ($message) use ($email) {
                        $message->to($email)->subject('Hasana Admin Login OTP');
                    }
                );
            } catch (\Throwable $e) {
                Log::channel('security')->error('Admin OTP email failed', [
                    'event' => 'auth.otp.email_failed',
                    'user_id' => $userId,
                    'error' => $e->getMessage(),
                ]);
                $request->session()->forget('admin_otp');

                return redirect()->route('admin.login')->withErrors([
                    'email' => 'Could not send OTP email. Check mail settings or set ADMIN_LOGIN_OTP_CODE in .env.',
                ]);
            }
        }

        $request->session()->put('admin_otp', $payload);
        $this->audit($request, 'auth.login.otp_required', [
            'user_id' => $userId,
            'mode' => $payload['mode'],
        ]);

        return redirect()->route('admin.login.otp');
    }

    public function showOtpForm(Request $request): View|RedirectResponse
    {
        $pending = $request->session()->get('admin_otp');
        if (! $pending || empty($pending['user_id'])) {
            return redirect()->route('admin.login');
        }

        if (now()->timestamp > (int) ($pending['expires_at'] ?? 0)) {
            $this->audit($request, 'auth.otp.expired', ['user_id' => $pending['user_id']]);
            $request->session()->forget('admin_otp');

            return redirect()->route('admin.login')->withErrors([
                'email' => 'OTP session expired. Please sign in again.',
            ]);
        }

        return view('auth.otp', [
            'email' => $pending['email'] ?? '',
            'mode' => $pending['mode'] ?? 'env',
        ]);
    }

    public function verifyOtp(Request $request): RedirectResponse
    {
        $request->validate([
            'otp' => ['required', 'string', 'max:20'],
        ]);

        $pending = $request->session()->get('admin_otp');
        if (! $pending || empty($pending['user_id'])) {
            return redirect()->route('admin.login')->withErrors([
                'email' => 'Session expired. Please sign in again.',
            ]);
        }

        if (now()->timestamp > (int) ($pending['expires_at'] ?? 0)) {
            $this->audit($request, 'auth.otp.expired', ['user_id' => $pending['user_id']]);
            $request->session()->forget('admin_otp');

            return redirect()->route('admin.login')->withErrors([
                'email' => 'OTP expired. Please sign in again.',
            ]);
        }

        $entered = trim((string) $request->input('otp'));
        $valid = false;

        if (($pending['mode'] ?? 'env') === 'env') {
            $expected = trim((string) config('auth.admin_otp.code', ''));
            $valid = $expected !== '' && hash_equals($expected, $entered);
        } else {
            $valid = Hash::check($entered, (string) ($pending['code_hash'] ?? ''));
        }

        if (! $valid) {
            $attempts = (int) ($pending['attempts'] ?? 0) + 1;
            $this->audit($request, 'auth.otp.failed', [
                'user_id' => $pending['user_id'],
                'attempt' => $attempts,
            ]);

            if ($attempts >= self::MAX_OTP_ATTEMPTS) {
                $request->session()->forget('admin_otp');
                $this->audit($request, 'auth.otp.locked_out', [
                    'user_id' => $pending['user_id'],
                ]);

                return redirect()->route('admin.login')->withErrors([
                    'email' => 'Too many invalid OTP attempts. Please sign in again.',
                ]);
            }

            $pending['attempts'] = $attempts;
            $request->session()->put('admin_otp', $pending);

            return back()->withErrors([
                'otp' => 'Invalid OTP code. Please try again.',
            ]);
        }

        $user = User::find($pending['user_id']);
        $remember = (bool) ($pending['remember'] ?? false);
        $request->session()->forget('admin_otp');

        if (! $user) {
            return redirect()->route('admin.login')->withErrors([
                'email' => 'Account not found.',
            ]);
        }

        $request->session()->regenerate();
        $this->guard()->login($user, $remember);
        $this->audit($request, 'auth.login.succeeded', [
            'user_id' => $user->id,
            'mfa' => true,
            'mode' => $pending['mode'] ?? 'env',
        ]);

        return redirect()->intended($this->redirectPath());
    }

    public function cancelOtp(Request $request): RedirectResponse
    {
        $pending = $request->session()->get('admin_otp');
        if (! empty($pending['user_id'])) {
            $this->audit($request, 'auth.otp.cancelled', ['user_id' => $pending['user_id']]);
        }
        $request->session()->forget('admin_otp');

        return redirect()->route('admin.login');
    }

    protected function loggedOut(Request $request)
    {
        $this->audit($request, 'auth.logout');
        return redirect()->route('admin.login');
    }
}
