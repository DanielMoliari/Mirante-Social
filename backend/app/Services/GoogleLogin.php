<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/**
 * Confere o "ID token" que o botão do Google entrega ao navegador: assinatura, emissor, destinatário, validade e e-mail confirmado.
 * Regras: https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
 */
class GoogleLogin
{
    private const CERTIFICADOS = 'https://www.googleapis.com/oauth2/v1/certs'; // certificados PEM por "kid"
    private const FOLGA = 60; // segundos de diferença aceitos entre os relógios

    /** @return array{id: string, email: string, nome: string}|null null = token que não vale */
    public function conferir(string $token): ?array
    {
        $cliente = (string) config('mirante.google_client_id');
        $partes = explode('.', $token);
        if ($cliente === '' || count($partes) !== 3) {
            return null;
        }
        [$cabecalho, $dados] = [$this->json($partes[0]), $this->json($partes[1])];
        $assinatura = $this->base64url($partes[2]);

        // O algoritmo é fixo: nunca o que o token pedir.
        if (($cabecalho['alg'] ?? '') !== 'RS256' || ! is_string($cabecalho['kid'] ?? null) || ! $dados || ! $assinatura) {
            return null;
        }
        $certificado = $this->certificado($cabecalho['kid']);
        if (! $certificado || openssl_verify("{$partes[0]}.{$partes[1]}", $assinatura, $certificado, OPENSSL_ALGO_SHA256) !== 1) {
            return null;
        }

        $vale = in_array($dados['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true)
            && ($dados['aud'] ?? null) === $cliente
            && (int) ($dados['exp'] ?? 0) > time() - self::FOLGA
            && (int) ($dados['iat'] ?? PHP_INT_MAX) < time() + self::FOLGA
            && filter_var($dados['email_verified'] ?? false, FILTER_VALIDATE_BOOL)
            && is_string($dados['sub'] ?? null) && $dados['sub'] !== ''
            && filter_var($dados['email'] ?? '', FILTER_VALIDATE_EMAIL);
        if (! $vale) {
            return null;
        }

        $email = mb_strtolower($dados['email']);
        $nome = trim((string) ($dados['name'] ?? '')) ?: strstr($email, '@', true);

        return ['id' => $dados['sub'], 'email' => $email, 'nome' => mb_substr($nome, 0, 100)];
    }

    /** O Google troca os certificados de tempos em tempos: um "kid" desconhecido busca de novo, no máximo uma vez por minuto (senão, um robô faria o site buscar sem parar). */
    private function certificado(string $kid): ?string
    {
        $cache = Cache::store(config('mirante.google_cache', 'file'));
        $certs = $cache->get('google-certs', []);
        if (! $certs || (! isset($certs[$kid]) && $cache->add('google-certs-busca', 1, 60))) {
            $certs = Http::timeout(5)->retry(2, 200)->get(self::CERTIFICADOS)->throw()->json() ?? [];
            $cache->put('google-certs', $certs, 3600);
        }

        return $certs[$kid] ?? null;
    }

    private function json(string $parte): ?array
    {
        $r = json_decode((string) $this->base64url($parte), true);

        return is_array($r) ? $r : null;
    }

    private function base64url(string $s): ?string
    {
        $r = base64_decode(strtr($s, '-_', '+/'), true);

        return $r === false ? null : $r;
    }
}
