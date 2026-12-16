<?php

namespace App\Services;
use Illuminate\Support\Facades\Auth;
use App\Models\SocialProject;
use App\Repository\SocialProjectRepository;
use Exception;
use App\Services\GeocodingService;

class SocialProjectService
{
    private SocialProjectRepository $repository;

    public function __construct(SocialProjectRepository $repository)
    {
        $this->repository = $repository;
    }

    /**
     * Retorna um projeto social pelo ID.
     *
     * @param int $id
     * @return SocialProject
     */
    public function findById(int $id): SocialProject
    {
        $project = $this->repository->findById($id);

        return $project;
    }
    public function createSocialProject(array $data, $image = null, array $galleryFiles = [])
    {
        // Tratamento da imagem
        if ($image) {
            $path = $image->store('projectsImages', 'public');
            $data['image_path'] = $path;
        }



        // Usa lat/lng do frontend (pin do mini-mapa) se disponíveis,
        // senão tenta geocodificar pelo CEP
        $lat = isset($data['lat']) && $data['lat'] !== '' ? (float)$data['lat'] : null;
        $lng = isset($data['lng']) && $data['lng'] !== '' ? (float)$data['lng'] : null;
        if (!$lat || !$lng) {
            $coords = (new GeocodingService())->geocode($data['zipCode'] ?? null);
            $lat = $coords['lat'] ?? null;
            $lng = $coords['lng'] ?? null;
        }

        // Normalizar nomes de campos para o Banco
        $normalized = [
            'user_id'          => auth()->id(),
            'name'             => $data['name'],
            'description'      => $data['description'],
            'address'          => $data['address'] ?? null,
            'district'         => $data['district'] ?? null,
            'city'             => $data['city'] ?? null,
            'state'            => $data['state'] ?? null,
            'zip_code'         => $data['zipCode'] ?? null,
            'phone'            => $data['phone'] ?? null,
            'website_url'      => $data['websiteUrl'] ?? null,
            'instagram_url'    => $data['instagramUrl'] ?? null,
            'facebook_url'     => $data['facebookUrl'] ?? null,
            'operating_hours'  => $data['operatingHours'] ?? null,
            'mission'          => $data['mission'] ?? null,
            'visual_color'     => $data['visualColor'] ?? null,
            'activity_area'    => $data['activityArea'] ?? null,
            'target_audiences' => json_encode($data['targetAudiences'] ?? []),
            'image_path'       => $data['image_path'] ?? null,
            'lat'              => $lat,
            'lng'              => $lng,
        ];

        // Envia para o repositório
        $project = $this->repository->create($normalized);

        if($data['wantsPersonalizedPage']) {
            // Cria página personalizada se solicitado
            $page = app(PersonalizedPageService::class)->createPersonalizedPage($project->id, $data['selectedTemplate']);

            // Salva galeria se houver arquivos
            if (!empty($galleryFiles)) {
                $paths = [];
                foreach ($galleryFiles as $file) {
                    $paths[] = $file->store('galleryImages', 'public');
                }
                if ($page) {
                    $page->gallery_images = json_encode($paths);
                    $page->save();
                }
            }
        }
        return $project;
    }
    public function updateSocialProject(int $id, array $data, $image = null)
    {
        $project = $this->repository->findById($id);

        if (!$project) {
            throw new Exception("Projeto não encontrado.");
        }

        // Verifica se o projeto pertence ao usuário autenticado
        if ($project->user_id !== auth()->id()) {
            throw new Exception("Ação não autorizada.");
        }

        // Tratamento da imagem
        if ($image) {
            $path = $image->store('projectsImages', 'public');
            $data['image_path'] = $path;
        }

        // Geocoding via CEP (BrasilAPI). Se falhar, mantém as coordenadas que o projeto já tinha.
        $coords = (new GeocodingService())->geocode($data['zipCode'] ?? null);

        // Normalizar nomes de campos para o Banco
        $normalized = [
            'name'             => $data['name'],
            'description'      => $data['description'],
            'address'          => $data['address'] ?? null,
            'district'         => $data['district'] ?? null,
            'city'             => $data['city'] ?? null,
            'state'            => $data['state'] ?? null,
            'zip_code'         => $data['zipCode'] ?? null,
            'phone'            => $data['phone'] ?? null,
            'website_url'      => $data['websiteUrl'] ?? null,
            'instagram_url'    => $data['instagramUrl'] ?? null,
            'facebook_url'     => $data['facebookUrl'] ?? null,
            'operating_hours'  => $data['operatingHours'] ?? null,
            'mission'          => $data['mission'] ?? null,
            'visual_color'     => $data['visualColor'] ?? null,
            'activity_area'    => $data['activityArea'] ?? null,
            'target_audiences' => json_encode($data['targetAudiences'] ?? []),
            // Sem imagem nova, mantém a que já existe (antes ela era apagada a cada edição).
            'image_path'       => $data['image_path'] ?? $project->image_path,
            'lat'              => $coords['lat'] ?? $project->lat,
            'lng'              => $coords['lng'] ?? $project->lng,
        ];

        $project = $this->repository->updateProject($id, $normalized);

        return $project;
    }   
    public function getAllProjects()
    {
        return $this->repository->allProjects();
    }
    public function getProjectsByUserId()
    {
        $userId = auth()->id();
        return $this->repository->projectsByUserId($userId);
    }
    public function deleteProject(int $id)
    {
        $project = $this->repository->findById($id);

        if (!$project) {
            throw new Exception("Projeto não encontrado.");
        }

        // Verifica se o projeto pertence ao usuário autenticado
        if ($project->user_id !== auth()->id()) {
            throw new Exception("Ação não autorizada.");
        }

        // Deleta o projeto
        $deleted = $this->repository->deleteProject($id);

        return true;
    }
    public function getProjectById(int $id)
    {
        $project = $this->repository->findById($id);

        if (!$project) {
            throw new Exception("Projeto não encontrado.");
        }

        // Verifica se o projeto pertence ao usuário autenticado
        if ($project->user_id !== auth()->id()) {
            throw new Exception("Ação não autorizada.");
        }

        return $project;
    }
}