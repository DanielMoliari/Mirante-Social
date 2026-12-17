<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;

/** Faz o papel do Google nos testes: um certificado próprio e credenciais assinadas com ele. */
trait GoogleFalso
{
    private string $certificadoGoogle = '';
    private \OpenSSLAsymmetricKey $chaveGoogle;

    private function prepararGoogle(): void
    {
        $this->chaveGoogle = openssl_pkey_new(['private_key_bits' => 2048]);
        $csr = openssl_csr_new(['commonName' => 'google-falso'], $this->chaveGoogle);
        openssl_x509_export(openssl_csr_sign($csr, null, $this->chaveGoogle, 1), $this->certificadoGoogle);
        config(['mirante.google_client_id' => 'mirante.apps.googleusercontent.com', 'mirante.google_cache' => 'array']);
        Http::preventStrayRequests();
        Http::fake(['www.googleapis.com/oauth2/v1/certs' => Http::response(['teste' => $this->certificadoGoogle])]);
    }

    private function credencial(array $troca = [], ?\OpenSSLAsymmetricKey $chave = null, string $kid = 'teste'): string
    {
        $b64 = fn (string $x) => rtrim(strtr(base64_encode($x), '+/', '-_'), '=');
        $dados = array_merge([
            'iss' => 'https://accounts.google.com', 'aud' => 'mirante.apps.googleusercontent.com', 'sub' => '123', 'email' => 'Ana@example.org',
            'email_verified' => true, 'name' => 'Ana Teste', 'iat' => time(), 'exp' => time() + 3600,
        ], $troca);
        $base = $b64(json_encode(['alg' => 'RS256', 'kid' => $kid])) . '.' . $b64(json_encode($dados));
        openssl_sign($base, $assinatura, $chave ?? $this->chaveGoogle, OPENSSL_ALGO_SHA256);

        return $base . '.' . $b64($assinatura);
    }

    private function entrar(array $troca = []): TestResponse
    {
        return $this->postJson('/api/login/google', ['credential' => $this->credencial($troca)], $this->h());
    }
}
