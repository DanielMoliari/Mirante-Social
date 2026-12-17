<?php

namespace App\Providers;

use App\Repository\UserRepository;
use App\Repository\UserRepositoryInRD;
use Illuminate\Support\ServiceProvider;
use App\Repository\PersonalizedPageRepository;
use App\Repository\PersonalizedPageRepositoryInRD;
use App\Repository\SocialProjectRepository;
use App\Repository\SocialProjectRepositoryInRD;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Bind Repository interface to its implementation
        $this->app->bind(UserRepository::class, UserRepositoryInRD::class);
        $this->app->bind(PersonalizedPageRepository::class, PersonalizedPageRepositoryInRD::class);
        $this->app->bind(SocialProjectRepository::class, SocialProjectRepositoryInRD::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureRateLimiting();
    }

    /** Limites de requisições por IP ou por usuário. */
    private function configureRateLimiting(): void
    {
        // Login com Google (várias pessoas podem dividir o mesmo IP).
        RateLimiter::for('login', fn (Request $r) => Limit::perMinute(30)->by('login-ip:' . $r->ip()));

        // Leituras públicas.
        RateLimiter::for('api', fn (Request $r) => Limit::perMinute(120)->by('api:' . $r->ip()));

        // Escritas e uploads de quem está logado.
        RateLimiter::for('escrita', fn (Request $r) => Limit::perMinute(60)->by('escrita:' . ($r->user()?->id ?? $r->ip())));
    }
}