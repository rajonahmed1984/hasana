<?php

namespace Tests\Feature;

use App\Http\Middleware\LogSuspiciousActivity;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;
    public function test_security_headers_and_request_id_are_present(): void
    {
        $response = $this->get('/admin/login');

        $response->assertStatus(200);
        $response->assertHeader('X-Frame-Options', 'SAMEORIGIN');
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-Permitted-Cross-Domain-Policies', 'none');
        $response->assertHeader('Cross-Origin-Opener-Policy', 'same-origin');
        $response->assertHeader('Cross-Origin-Resource-Policy', 'same-origin');
        $response->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->assertHeader('X-Request-ID');

        $csp = (string) $response->headers->get('Content-Security-Policy');
        $this->assertStringContainsString("object-src 'none'", $csp);
        $this->assertStringContainsString("base-uri 'self'", $csp);
        $this->assertStringContainsString("frame-ancestors 'self'", $csp);
        $this->assertStringContainsString("form-action 'self'", $csp);
    }

    public function test_admin_login_response_is_not_cached(): void
    {
        $response = $this->get('/admin/login');

        $response->assertStatus(200);
        $cacheControl = (string) $response->headers->get('Cache-Control');
        $this->assertStringContainsString('no-store', $cacheControl);
        $this->assertStringContainsString('no-cache', $cacheControl);
        $this->assertStringContainsString('private', $cacheControl);
    }

    public function test_clear_cache_rejects_get_requests(): void
    {
        $response = $this->get('/clear-cache');
        $response->assertStatus(405);
    }

    public function test_clear_cache_post_requires_authentication(): void
    {
        $response = $this->post('/clear-cache');
        $response->assertRedirect(route('admin.login'));
    }

    public function test_suspicious_activity_logger_redacts_sensitive_fields(): void
    {
        $captured = null;
        Log::shouldReceive('channel')->with('security')->once()->andReturnSelf();
        Log::shouldReceive('warning')->once()->andReturnUsing(function ($message, $context) use (&$captured) {
            $captured = $context;
        });

        $request = Request::create('/admin/login', 'POST', [
            'email' => 'admin@example.com',
            'password' => 'SuperSecretPassword!123',
            'otp' => '987654',
            'payload' => '<script>alert(1)</script>',
        ]);
        $request->attributes->set('request_id', 'test-req-id-1234');

        $middleware = new LogSuspiciousActivity();
        $middleware->handle($request, fn () => response('ok'));

        $this->assertNotNull($captured);
        $this->assertSame('security.suspicious_request', $captured['event']);
        $this->assertStringNotContainsString('SuperSecretPassword!123', $captured['input_redacted']);
        $this->assertStringNotContainsString('987654', $captured['input_redacted']);
        $this->assertStringContainsString('[REDACTED]', $captured['input_redacted']);
    }
}
