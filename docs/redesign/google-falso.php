<?php
// Só para testes neste Mac: põe um certificado próprio no cache da API local e imprime uma credencial assinada com ele.
// Uso: php docs/redesign/google-falso.php e-mail
require __DIR__ . '/../../backend/vendor/autoload.php';
$app = require __DIR__ . '/../../backend/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
if (! $app->environment('local')) { fwrite(STDERR, "Só roda com APP_ENV=local\n"); exit(1); }
$chave = openssl_pkey_new(['private_key_bits' => 2048]);
openssl_x509_export(openssl_csr_sign(openssl_csr_new(['commonName' => 'teste'], $chave), null, $chave, 1), $cert);
Illuminate\Support\Facades\Cache::store('file')->put('google-certs', ['teste' => $cert], 3600);
$b64 = fn ($x) => rtrim(strtr(base64_encode($x), '+/', '-_'), '=');
$base = $b64(json_encode(['alg' => 'RS256', 'kid' => 'teste'])) . '.' . $b64(json_encode([
    'iss' => 'https://accounts.google.com', 'aud' => config('mirante.google_client_id'), 'sub' => 'teste-' . $argv[1], 'email' => $argv[1],
    'email_verified' => true, 'name' => 'Pessoa de Teste', 'iat' => time(), 'exp' => time() + 3600,
]));
openssl_sign($base, $a, $chave, OPENSSL_ALGO_SHA256);
echo $base . '.' . $b64($a);
