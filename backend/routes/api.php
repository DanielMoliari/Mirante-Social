<?php

use App\Http\Controllers\UserController;
use App\Http\Controllers\PersonalizedPageController;
use App\Http\Controllers\SocialProjectController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Tudo aqui passa pelo filtro X-App-Key (APP_CLIENT_TOKEN; desligado se vazio).
// O filtro NÃO é autenticação: a proteção real é o login (grupo "login" abaixo).
Route::middleware(['app.token'])->group(function () {

    // ---- Públicas (limite de requisições por rota) ----
    Route::middleware('throttle:api')->group(function () {
        Route::get('/personalized-page/{slug}', [PersonalizedPageController::class, 'getPersonalizedPage']);
        Route::get('/socialProjects', [SocialProjectController::class, 'getAllProjects'])->middleware('cache.headers:public;max_age=20;etag');
        Route::get('personalized-page/slug-by-project/{projectId}', [PersonalizedPageController::class, 'getSlugByProjectId']);
    });

    // ---- Precisam de sessão (cookie), mas respondem por conta própria ----
    Route::middleware(['web', 'throttle:api'])->group(function () {
        Route::get('/verifyIfIsLogged', [UserController::class, 'verifyIfIsLogged']);
        Route::post('/logout', [UserController::class, 'logout']);
    });
    Route::middleware(['web', 'throttle:login'])->group(function () {
        Route::post('/login/google', [UserController::class, 'loginGoogle']);
    });

    // ---- Exigem usuário logado (401 sem sessão válida) ----
    Route::middleware(['web', 'login', 'throttle:escrita'])->group(function () {
        Route::get('/socialProjectsByLoggedUser', [SocialProjectController::class, 'getProjectsByLoggedUser']);
        Route::delete('/socialProject/{id}', [SocialProjectController::class, 'deleteProject']);
        Route::get('/socialProject/{id}', [SocialProjectController::class, 'getProjectById']);
        Route::put('/socialProject/{id}', [SocialProjectController::class, 'updateProject']);
        Route::post('/socialProject', [SocialProjectController::class, 'create']);
        Route::post('/personalized-page/{pageId}/gallery', [PersonalizedPageController::class, 'updateGallery']);
    });
});
