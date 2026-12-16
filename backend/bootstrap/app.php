<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use App\Http\Middleware\CorsMiddleware;
use App\Http\Middleware\RequireAppToken;
use App\Http\Middleware\RequireLogin;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        // Mantém as rotas como você quis
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // ❌ Remove o CORS padrão (que envia '*')
        $middleware->remove(\Illuminate\Http\Middleware\HandleCors::class);

        // ✅ Adiciona o seu CORS personalizado (lista de origens + checagem de Origin)
        $middleware->append(CorsMiddleware::class);

        // O nginx fica na mesma máquina e repassa o IP real em X-Forwarded-For.
        // Sem isso todo mundo teria o IP 127.0.0.1 e o limite de requisições
        // (throttle) valeria para todos juntos.
        $middleware->trustProxies(
            at: ['127.0.0.1', '::1'],
            headers: Request::HEADER_X_FORWARDED_FOR | Request::HEADER_X_FORWARDED_PROTO
        );

        $middleware->alias([
            'app.token' => RequireAppToken::class,
            'login' => RequireLogin::class,
        ]);

        // ✅ ESSENCIAL: garante o funcionamento de sessões e autenticação
        $middleware->group('web', [
            \Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse::class,
            \Illuminate\Session\Middleware\StartSession::class,
            \Illuminate\View\Middleware\ShareErrorsFromSession::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })
    ->create();