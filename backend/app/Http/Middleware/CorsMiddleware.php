<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * CORS restrito + checagem de Origin.
 *
 * - Só ecoa Access-Control-Allow-Origin para origens da lista (nunca "*").
 * - Requisição que altera dados (POST/PUT/PATCH/DELETE) só passa com Origin
 *   autorizado: bloqueia CSRF de outros sites, já que o cookie de sessão é
 *   SameSite=None.
 */
class CorsMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $origin = $request->headers->get('Origin');
        $allowed = $origin !== null && in_array($this->normalize($origin), $this->allowedOrigins(), true);
        $isPreflight = $request->getMethod() === 'OPTIONS';
        $isUnsafe = ! in_array($request->getMethod(), ['GET', 'HEAD', 'OPTIONS'], true);

        // Preflight de origem desconhecida, ou escrita sem Origin autorizado.
        if (($isPreflight && ! $allowed) || ($isUnsafe && ! $allowed)) {
            return response()->json([
                'success' => false,
                'message' => 'Origem não autorizada',
            ], 403)->header('Vary', 'Origin');
        }

        $response = $isPreflight ? response('', 204) : $next($request);

        $response->headers->set('Vary', 'Origin', false);

        if ($allowed) {
            $response->headers->set('Access-Control-Allow-Origin', $this->normalize($origin));
            $response->headers->set('Access-Control-Allow-Credentials', 'true');
            if ($isPreflight) {
                $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
                $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, Accept, X-Requested-With, X-App-Key');
                $response->headers->set('Access-Control-Max-Age', '600');
            }
        }

        return $response;
    }

    /** @return list<string> */
    private function allowedOrigins(): array
    {
        $list = explode(',', (string) config('mirante.cors_allowed_origins'));
        $list[] = (string) config('mirante.frontend_url');

        // APP_URL só entra se for https (evita liberar "http://localhost" em produção).
        $appUrl = (string) config('mirante.app_url');
        if (str_starts_with($appUrl, 'https://')) {
            $list[] = $appUrl;
        }

        // Desenvolvimento local.
        if (app()->environment('local', 'testing')) {
            $list[] = 'http://127.0.0.1:5173';
            $list[] = 'http://localhost:5173';
        }

        $list = array_map(fn ($o) => $this->normalize($o), $list);

        return array_values(array_unique(array_filter($list)));
    }

    private function normalize(string $origin): string
    {
        return strtolower(rtrim(trim($origin), '/'));
    }
}
