<?php

use App\Http\Middleware\EnglishDigits;
use App\Http\Middleware\SecurityHeaders;
use App\Http\Middleware\LogSuspiciousActivity;
use App\Http\Middleware\SetLocale; // <-- import it
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Session\TokenMismatchException;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // nginx on the same server proxies every request, so the visitor's IP is in X-Forwarded-For
        $middleware->trustProxies(at: '127.0.0.1', headers: Request::HEADER_X_FORWARDED_FOR);

        // Register globally for all web routes
        $middleware->web(append: [
            SetLocale::class,
            SecurityHeaders::class,
            LogSuspiciousActivity::class,
            EnglishDigits::class,
        ]);

        $middleware->validateCsrfTokens(except: [
            'api/*',
        ]);

        // Redirect guests to the admin login so Laravel's default auth helpers work.
        $middleware->redirectGuestsTo(fn () => route('admin.login'));
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $handlePageExpired = function (Request $request) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Your session has expired. Please refresh and try again.',
                ], 419);
            }

            if (Auth::check()) {
                Auth::logout();
            }

            return redirect()
                ->route('admin.login')
                ->with('status', 'Your session expired. Please sign in again.');
        };

        $exceptions->render(function (TokenMismatchException $e, Request $request) use ($handlePageExpired) {
            return $handlePageExpired($request);
        });

        $exceptions->render(function (HttpExceptionInterface $e, Request $request) use ($handlePageExpired) {
            if ($e->getStatusCode() === 419) {
                return $handlePageExpired($request);
            }

            return null;
        });
    })->create();
