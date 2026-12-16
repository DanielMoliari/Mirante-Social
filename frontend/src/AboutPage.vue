<script setup>
import { useRouter } from 'vue-router'
import { Search, Map, ClipboardPen } from 'lucide-vue-next'

const router = useRouter()

function goToCreateUser() {
  router.push('/createUser')
}

const features = [
  {
    iconComponent: Search,
    title: 'Descubra Projetos',
    description: 'Explore iniciativas sociais por área de atuação, bairro ou palavra-chave. Tudo em um só lugar, fácil de encontrar.',
  },
  {
    iconComponent: Map,
    title: 'Veja no Mapa',
    description: 'Encontre projetos próximos de você de forma visual e intuitiva. Basta olhar o mapa e clicar.',
  },
  {
    iconComponent: ClipboardPen,
    title: 'Cadastre o Seu',
    description: 'Crie uma conta gratuitamente e registre sua iniciativa social para que mais pessoas possam conhecer e apoiar.',
  },
]
</script>

<template>
  <div class="about-root">

    <!-- ── Hero ─────────────────────────────────────────── -->
    <section class="hero">
      <div class="hero-glow"></div>
      <div class="hero-content">
        <img src="/MiranteSocial.png" alt="Mirante Social" class="hero-logo" />
        <h1 class="hero-title">O que é o<br><span class="green">Mirante Social?</span></h1>
        <p class="hero-subtitle">
          Uma plataforma criada para conectar pessoas às iniciativas sociais de Nova Friburgo:
          simples, acessível e aberta a toda a comunidade.
        </p>
      </div>
    </section>

    <!-- ── Em que pé estamos ─────────────────────────────── -->
    <section class="status-section">
      <div class="status-card">
        <span class="status-pill"><span class="status-dot"></span>Começando agora</span>
        <h2 class="status-title">Ainda não há projetos cadastrados.</h2>
        <p class="status-text">
          O Mirante Social está pronto para receber as primeiras iniciativas de Nova Friburgo.
          Quando elas chegarem, vão aparecer aqui, na lista e no mapa.
        </p>
      </div>
    </section>

    <!-- ── Cards de funcionalidades ─────────────────────── -->
    <section class="features-section">
      <h2 class="section-title">O que você pode fazer</h2>
      <p class="section-subtitle">Três coisas simples, em um só lugar.</p>
      <div class="features-grid">
        <div v-for="f in features" :key="f.title" class="feature-card">
          <div class="feature-icon">
            <component :is="f.iconComponent" :size="28" :stroke-width="1.5" />
          </div>
          <h3 class="feature-title">{{ f.title }}</h3>
          <p class="feature-desc">{{ f.description }}</p>
        </div>
      </div>
    </section>

    <!-- ── CTA banner ────────────────────────────────────── -->
    <section class="cta-section">
      <div class="cta-inner">
        <h2 class="cta-title">Quer cadastrar seu projeto?</h2>
        <p class="cta-sub">
          Seja o primeiro a aparecer no Mirante Social.
          Criar a conta é gratuito.
        </p>
        <button class="cta-btn" @click="goToCreateUser">
          Criar conta grátis →
        </button>
      </div>
    </section>

  </div>
</template>

<style scoped>
/* ── Raiz ────────────────────────────────────────────────── */
.about-root {
  width: 100%;
  min-height: 100vh;
  padding-top: 88px;
  background: #F0FDF4;
  font-family: 'Nunito', sans-serif;
  overflow-x: hidden;
}

/* ── Hero ────────────────────────────────────────────────── */
.hero {
  position: relative;
  background: linear-gradient(160deg, #ECFDF5 0%, #D1FAE5 55%, #F0FDF4 100%);
  padding: 80px 24px 80px;
  text-align: center;
  overflow: hidden;
}

.hero-glow {
  position: absolute;
  top: -100px;
  left: 50%;
  transform: translateX(-50%);
  width: 700px;
  height: 500px;
  background: radial-gradient(ellipse at center, rgba(16, 185, 129, 0.18) 0%, transparent 68%);
  pointer-events: none;
}

.hero-content {
  position: relative;
  max-width: 700px;
  margin: 0 auto;
}

.hero-logo {
  height: 100px;
  width: auto;
  border-radius: 24px;
  display: block;
  margin: 0 auto 32px;
  box-shadow: 0 10px 40px rgba(16, 185, 129, 0.32);
}

.hero-title {
  font-size: 52px;
  font-weight: 900;
  color: #022C22;
  line-height: 1.15;
  letter-spacing: -1px;
  margin: 0 0 24px;
}

.hero-title .green {
  color: #059669;
}

.hero-subtitle {
  font-size: 21px;
  color: #065F46;
  line-height: 1.7;
  max-width: 560px;
  margin: 0 auto;
}

/* ── Status ──────────────────────────────────────────────── */
.status-section {
  padding: 64px 24px;
  background: #fff;
}

.status-card {
  max-width: 720px;
  margin: 0 auto;
  background: #F0FDF4;
  border: 2px solid #A7F3D0;
  border-radius: 20px;
  padding: 44px 40px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #D1FAE5;
  color: #047857;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding: 7px 16px;
  border-radius: 999px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10B981;
  animation: status-pulse 2s ease-out infinite;
}

@keyframes status-pulse {
  0%   { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.5); }
  100% { box-shadow: 0 0 0 10px rgba(16, 185, 129, 0); }
}

@media (prefers-reduced-motion: reduce) {
  .status-dot { animation: none; }
}

.status-title {
  font-size: 32px;
  font-weight: 900;
  color: #022C22;
  letter-spacing: -0.5px;
  margin: 0;
}

.status-text {
  font-size: 19px;
  color: #065F46;
  line-height: 1.65;
  max-width: 540px;
  margin: 0;
}

/* ── Features ────────────────────────────────────────────── */
.features-section {
  padding: 80px 24px;
  text-align: center;
}

.section-title {
  font-size: 40px;
  font-weight: 900;
  color: #022C22;
  margin: 0 0 12px;
  letter-spacing: -0.5px;
}

.section-subtitle {
  font-size: 19px;
  color: #065F46;
  margin: 0 0 56px;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 28px;
  max-width: 1040px;
  margin: 0 auto;
}

.feature-card {
  background: #fff;
  border: 2px solid #D1FAE5;
  border-radius: 20px;
  padding: 44px 32px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  box-shadow: 0 4px 16px rgba(16, 185, 129, 0.07);
  transition: transform 0.25s, box-shadow 0.25s, border-color 0.25s;
}

.feature-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 18px 48px rgba(16, 185, 129, 0.15);
  border-color: #6EE7B7;
}

.feature-icon {
  width: 64px;
  height: 64px;
  border-radius: 18px;
  background: linear-gradient(135deg, #D1FAE5, #A7F3D0);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  color: #059669;
}

.feature-title {
  font-size: 22px;
  font-weight: 800;
  color: #022C22;
  margin: 0;
}

.feature-desc {
  font-size: 17px;
  color: #065F46;
  line-height: 1.65;
  margin: 0;
}

/* ── CTA ─────────────────────────────────────────────────── */
.cta-section {
  padding: 0 24px 80px;
}

.cta-inner {
  background: linear-gradient(135deg, #047857 0%, #022C22 100%);
  border-radius: 24px;
  max-width: 860px;
  margin: 0 auto;
  padding: 72px 48px;
  text-align: center;
  box-shadow: 0 20px 64px rgba(2, 44, 34, 0.28);
}

.cta-title {
  font-size: 40px;
  font-weight: 900;
  color: #fff;
  margin: 0 0 16px;
  letter-spacing: -0.5px;
}

.cta-sub {
  font-size: 19px;
  color: #A7F3D0;
  line-height: 1.65;
  max-width: 520px;
  margin: 0 auto 40px;
}

.cta-btn {
  display: inline-block;
  background: #fff;
  color: #047857;
  border: none;
  border-radius: 16px;
  padding: 18px 48px;
  font-family: 'Nunito', sans-serif;
  font-size: 19px;
  font-weight: 900;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s, background 0.2s;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.15);
}

.cta-btn:hover {
  transform: scale(1.04) translateY(-2px);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.22);
  background: #ECFDF5;
}

/* ── Responsivo ──────────────────────────────────────────── */
@media (max-width: 960px) {
  .features-grid {
    grid-template-columns: 1fr;
    max-width: 520px;
  }
}

@media (max-width: 640px) {
  .hero-title {
    font-size: 38px;
  }

  .hero-subtitle {
    font-size: 18px;
  }

  .status-card {
    padding: 32px 20px;
  }

  .status-title {
    font-size: 26px;
  }

  .status-text {
    font-size: 17px;
  }

  .section-title {
    font-size: 30px;
  }

  .cta-inner {
    padding: 48px 24px;
  }

  .cta-title {
    font-size: 30px;
  }

  .cta-btn {
    width: 100%;
    font-size: 18px;
  }
}
</style>
