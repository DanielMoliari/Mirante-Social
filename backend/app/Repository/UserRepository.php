<?php

namespace App\Repository;

use App\Models\User;

interface UserRepository
{
    public function porContaGoogle(string $googleId, string $email, string $nome): ?User;
}
