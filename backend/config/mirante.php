<?php

/*
|--------------------------------------------------------------------------
| Segurança da API do Mirante Social
|--------------------------------------------------------------------------
| Todos os valores vêm de variáveis de ambiente (arquivo .env do servidor,
| que NÃO vai para o git). Ler sempre por config('mirante.*'), nunca por
| env() fora dos arquivos de config (com `config:cache` o env() devolve null).
*/

return [

    // Filtro leve (cabeçalho X-App-Key). O front público embute este valor no
    // JavaScript, então ele NÃO é segredo e NÃO protege nada sozinho: serve só
    // para barrar robôs que não conhecem o site. A proteção real é o login.
    // Vazio = filtro desligado.
    'app_token' => env('APP_CLIENT_TOKEN'),

    // Login com Google: o "Client ID" do aplicativo. É público (o navegador também usa); a chave secreta do Google não é necessária.
    'google_client_id' => env('GOOGLE_CLIENT_ID'),

    // Origens (https://dominio) autorizadas a chamar a API a partir do navegador.
    // CORS_ALLOWED_ORIGINS aceita várias, separadas por vírgula. FRONTEND_URL e
    // APP_URL (se https) entram automaticamente.
    'cors_allowed_origins' => env('CORS_ALLOWED_ORIGINS', ''),
    'frontend_url' => env('FRONTEND_URL'),
    'app_url' => env('APP_URL'),

];
