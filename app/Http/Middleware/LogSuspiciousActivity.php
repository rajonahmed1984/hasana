<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class LogSuspiciousActivity
{
    /**
     * Sensitive keys that must never appear in logs (SOC 2 Confidentiality).
     */
    private array $sensitiveKeys = [
        'password',
        'password_confirmation',
        'current_password',
        'new_password',
        'otp',
        'code',
        'token',
        '_token',
        'reset_token',
        'remember_token',
        'fcm_token',
        'secret',
        'api_key',
        'authorization',
        'cookie',
    ];

    /**
     * Suspicious patterns to detect
     */
    private array $suspiciousPatterns = [
        '/\.\.[\/\\\\]/', // Directory traversal
        '/<script[^>]*>.*?<\/script>/is', // XSS attempts
        '/union\s+(all\s+)?select/i', // SQL injection
        '/exec\s*\(/i', // Code execution
        '/eval\s*\(/i', // Code execution
        '/base64_decode/i', // Obfuscation
        '/system\s*\(/i', // System commands
    ];

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $sanitizedInput = $this->redact($request->all());
        $encodedInput = json_encode($sanitizedInput, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '';
        $pathAndQuery = $request->path() . ($request->getQueryString() ? '?' . $request->getQueryString() : '');

        foreach ($this->suspiciousPatterns as $pattern) {
            if (preg_match($pattern, $encodedInput) || preg_match($pattern, $pathAndQuery)) {
                Log::channel('security')->warning('Suspicious activity detected', [
                    'event' => 'security.suspicious_request',
                    'request_id' => $request->attributes->get('request_id'),
                    'ip' => $request->ip(),
                    'method' => $request->method(),
                    'path' => $request->path(),
                    'user_id' => $request->user()?->id,
                    'user_agent' => mb_substr((string) $request->userAgent(), 0, 255),
                    'pattern' => $pattern,
                    'input_redacted' => mb_substr($encodedInput, 0, 500),
                ]);
                break;
            }
        }

        return $next($request);
    }

    private function redact(array $data): array
    {
        $result = [];
        foreach ($data as $key => $value) {
            $lowerKey = strtolower((string) $key);
            if (in_array($lowerKey, $this->sensitiveKeys, true)) {
                $result[$key] = '[REDACTED]';
                continue;
            }

            if (is_array($value)) {
                $result[$key] = $this->redact($value);
            } elseif (is_string($value)) {
                $result[$key] = mb_substr($value, 0, 200);
            } else {
                $result[$key] = $value;
            }
        }

        return $result;
    }
}
