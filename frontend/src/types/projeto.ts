/** Projeto como a API devolve (`/api/socialProjects` e afins). Campos opcionais podem faltar. */
export interface ProjetoApi {
  id: number
  name: string
  description: string
  address?: string | null
  district?: string | null
  city?: string | null
  state?: string | null
  zip_code?: string | null
  phone?: string | null
  contact_email?: string | null
  website_url?: string | null
  instagram_url?: string | null
  facebook_url?: string | null
  operating_hours?: string | null
  mission?: string | null
  needs?: string | null
  visual_color?: string | null
  activity_area?: string | null
  target_audiences?: string[] | string | null
  image_path?: string | null
  lat?: number | string | null
  lng?: number | string | null
  personalized_slug?: string | null
  status?: string | null
  has_personalized_page?: boolean
}
