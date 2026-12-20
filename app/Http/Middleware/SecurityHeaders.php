<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $requestId = $request->headers->get('X-Request-ID');
        if (! is_string($requestId) || ! preg_match('/^[A-Za-z0-9\-_]{8,64}$/', $requestId)) {
            $requestId = (string) Str::uuid();
        }
        $request->attributes->set('request_id', $requestId);

        $response = $next($request);

        // Attach correlation ID for audit trails and incident response
        $response->headers->set('X-Request-ID', $requestId);

        // Hide server/framework fingerprints
        $response->headers->remove('X-Powered-By');

        // Prevent clickjacking
        $response->headers->set('X-Frame-Options', 'SAMEORIGIN');

        // Prevent MIME type sniffing
        $response->headers->set('X-Content-Type-Options', 'nosniff');

        // Legacy XSS filter header (harmless compatibility)
        $response->headers->set('X-XSS-Protection', '1; mode=block');

        // Prevent Flash/PDF cross-domain policy abuse
        $response->headers->set('X-Permitted-Cross-Domain-Policies', 'none');

        // Isolate browsing context and cross-origin resource loading
        $response->headers->set('Cross-Origin-Opener-Policy', 'same-origin');
        $response->headers->set('Cross-Origin-Resource-Policy', 'same-origin');

        // Enforce HTTPS in production
        if (config('app.env') === 'production') {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        // Content Security Policy
        $response->headers->set('Content-Security-Policy',
            "default-src 'self'; " .
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; " .
            "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com https://cdnjs.cloudflare.com; " .
            "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; " .
            "img-src 'self' data: https:; " .
            "connect-src 'self' https://ipapi.co https://api.aladhan.com https://api.bigdatacloud.net https://api.quran.com; " .
            "object-src 'none'; " .
            "base-uri 'self'; " .
            "frame-ancestors 'self'; " .
            "form-action 'self';"
        );

        // Referrer Policy
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');

        // Permissions Policy
        $response->headers->set('Permissions-Policy',
            'geolocation=(self), microphone=(), camera=(), payment=()'
        );

        // Prevent caching of sensitive admin, authentication, and logout responses
        if ($request->is('admin') || $request->is('admin/*') || $request->is('logout')) {
            $response->headers->set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
            $response->headers->set('Pragma', 'no-cache');
            $response->headers->set('Expires', '0');
        }

        return $response;
    }
}
