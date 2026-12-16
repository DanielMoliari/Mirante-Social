<?php

namespace App\Providers;

use App\Repository\UserRepository;
use App\Repository\UserRepositoryInRD;
use App\Services\UserService;
use Illuminate\Support\ServiceProvider;
use App\Repository\ValidationRepository;
use App\Repository\ValidationRepositoryInRD;
use App\Services\ValidationService;
use App\Repository\PersonalizedPageRepository;
use App\Repository\PersonalizedPageRepositoryInRD;
use App\Repository\SocialProjectRepository;
use App\Repository\SocialProjectRepositoryInRD;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Bind Repository interface to its implementation
        $this->app->bind(UserRepository::class, UserRepositoryInRD::class);
        $this->app->bind(ValidationRepository::class, ValidationRepositoryInRD::class);
        $this->app->bind(PersonalizedPageRepository::class, PersonalizedPageRepositoryInRD::class);
        $this->app->bind(SocialProjectRepository::class, SocialProjectRepositoryInRD::class);

        // Register UserService as singleton
        $this->app->singleton(UserService::class, function ($app) {
            return new UserService($app->make(UserRepository::class), $app->make(ValidationService::class));
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureRateLimiting();
    }

    /**
     * Limites de requisições. Chaves com e-mail + IP evitam que um robô
     * trave o login de todo mundo; os limites por IP são a rede de segurança.
     */
    private function configureRateLimiting(): void
    {
        $email = fn (Request $r) => is_string($r->input('email')) ? Str::lower($r->input('email')) : '';

        // Tentativas de senha.
        RateLimiter::for('login', fn (Request $r) => [
            Limit::perMinute(5)->by('login:' . $email($r) . '|' . $r->ip()),
            Limit::perMinute(60)->by('login-ip:' . $r->ip()),
        ]);

        // Criação de conta (também dispara e-mail).
        RateLimiter::for('cadastro', fn (Request $r) => [
            Limit::perHour(10)->by('cadastro-ip:' . $r->ip()),
            Limit::perDay(3)->by('cadastro-email:' . $email($r)),
        ]);

        // Códigos de 6 dígitos (verifyEmail e resetPassword compartilham o limite):
        // 10 tentativas por e-mail dentro dos 30 minutos de validade do código.
        RateLimiter::for('codigo', fn (Request $r) => [
            Limit::perMinute(5)->by('codigo:' . $email($r) . '|' . $r->ip()),
            Limit::perMinutes(30, 10)->by('codigo-email:' . $email($r)),
            Limit::perHour(60)->by('codigo-ip:' . $r->ip()),
        ]);

        // E-mails de recuperação de senha (evita enxurrada na caixa de alguém).
        RateLimiter::for('envia-email', fn (Request $r) => [
            Limit::perHour(3)->by('envia-email:' . $email($r)),
            Limit::perHour(15)->by('envia-email-ip:' . $r->ip()),
        ]);

        // Leituras públicas.
        RateLimiter::for('api', fn (Request $r) => Limit::perMinute(120)->by('api:' . $r->ip()));

        // Escritas e uploads de quem está logado.
        RateLimiter::for('escrita', fn (Request $r) => Limit::perMinute(60)->by('escrita:' . ($r->user()?->id ?? $r->ip())));
    }
}