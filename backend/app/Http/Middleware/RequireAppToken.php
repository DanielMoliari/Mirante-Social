<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Filtro por cabeçalho X-App-Key (valor em APP_CLIENT_TOKEN, fora do git).
 * Não é autenticação: o front público conhece o valor. Se APP_CLIENT_TOKEN
 * estiver vazio, o filtro fica desligado.
 */
class RequireAppToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $expected = (string) config('mirante.app_token');

        if ($expected === '') {
            return $next($request);
        }

        $sent = $request->header('X-App-Key');

        if (! is_string($sent) || ! hash_equals($expected, $sent)) {
            return response()->json([
                'success' => false,
                'message' => 'Chave do aplicativo inválida',
            ], 403);
        }

        return $next($request);
    }
}
