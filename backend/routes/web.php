<?php

use Illuminate\Support\Facades\Route;

// As rotas da API ficam em routes/api.php.
Route::get('/', fn () => response()->json(['success' => true, 'message' => 'API Mirante Social']));
