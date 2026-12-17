<?php

namespace App\Repository;

use App\Models\SocialProject;
use App\Models\PersonalizedPage;

class SocialProjectRepositoryInRD implements SocialProjectRepository
{
    /**
     * Retorna um projeto social pelo ID.
     */
    public function findById(int $id)
    {
        return SocialProject::find($id);
    }

    public function create(array $data)
    {   
        return SocialProject::create($data);
    }
    /**
     * Lista pública: só as colunas que a tela usa (sem user_id nem e-mail de contato)
     * e o endereço da página personalizada numa subconsulta, para o front não fazer uma chamada por projeto.
     */
    public function allProjects()
    {
        return SocialProject::query()
            ->select([
                'social_projects.id', 'name', 'description', 'address', 'district', 'city', 'state', 'zip_code',
                'phone', 'website_url', 'instagram_url', 'facebook_url', 'operating_hours', 'mission', 'needs',
                'visual_color', 'activity_area', 'target_audiences', 'image_path', 'lat', 'lng',
            ])
            ->selectSub(
                PersonalizedPage::query()->select('url')->whereColumn('social_project_id', 'social_projects.id')->limit(1),
                'personalized_slug'
            )
            ->orderBy('social_projects.id')
            ->get();
    }
    public function projectsByUserId(int $userId)
    {
        $projects = SocialProject::where('user_id', $userId)->get();
        $slugs = PersonalizedPage::whereIn('social_project_id', $projects->pluck('id'))
            ->pluck('url', 'social_project_id');
        return $projects->map(function ($p) use ($slugs) {
            $p->has_personalized_page = $slugs->has($p->id);
            $p->personalized_slug = $slugs->get($p->id);
            return $p;
        });
    }
    public function deleteProject(int $id)
    {
        $project = SocialProject::find($id);
        if ($project) {
            return $project->delete();
        }
        return false;
    }
    public function updateProject(int $id, array $data)
    {
        $project = SocialProject::find($id);
        if ($project) {
            $project->update($data);
            return $project;
        }
        return null;
    }
}