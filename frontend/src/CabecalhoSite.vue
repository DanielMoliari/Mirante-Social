<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { PhCaretDown, PhSignOut, PhFolders } from '@phosphor-icons/vue'
import LogoMarca from '@/components/ui/LogoMarca.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useAuth } from '@/stores/auth'
import { toast } from '@/composables/useToast'

const auth = useAuth()
const router = useRouter()
const menuAberto = ref(false)
const rolou = ref(false)
const raiz = ref<HTMLElement | null>(null)

onMounted(() => {
  auth.verificar()
  const aoRolar = () => { rolou.value = window.scrollY > 4 }
  aoRolar()
  window.addEventListener('scroll', aoRolar, { passive: true })
  document.addEventListener('pointerdown', aoClicarFora)
  document.addEventListener('keydown', aoTeclar)
  cleanup = () => {
    window.removeEventListener('scroll', aoRolar)
    document.removeEventListener('pointerdown', aoClicarFora)
    document.removeEventListener('keydown', aoTeclar)
  }
})
let cleanup = () => {}
onBeforeUnmount(() => cleanup())

function aoClicarFora(e: PointerEvent) { if (menuAberto.value && raiz.value && !raiz.value.contains(e.target as Node)) menuAberto.value = false }
function aoTeclar(e: KeyboardEvent) { if (e.key === 'Escape') menuAberto.value = false }

async function sair() {
  menuAberto.value = false
  const ok = await auth.sair()
  if (ok) { toast.info('Você saiu da conta.'); router.push('/login') }
  else toast.erro('Não foi possível sair agora. Tente de novo.')
}
</script>

<template>
  <header class="cab" :class="{ rolou }">
    <div class="cab-in">
      <RouterLink to="/" class="marca" aria-label="Mirante Social, página inicial">
        <LogoMarca :tamanho="40" />
        <span class="marca-nome">Mirante <b>Social</b></span>
      </RouterLink>

      <nav class="nav" aria-label="Principal">
        <RouterLink to="/" class="nav-l">Início</RouterLink>
        <RouterLink to="/map" class="nav-l">Mapa</RouterLink>
        <RouterLink to="/mySocialProjects" class="nav-l">Meus Projetos</RouterLink>
        <RouterLink to="/createSocialProject" class="nav-l">Cadastrar Projeto</RouterLink>
        <RouterLink to="/about" class="nav-l">Sobre</RouterLink>
      </nav>

      <div ref="raiz" class="conta">
        <template v-if="auth.verificado">
          <UiButton v-if="!auth.logado" to="/login" tamanho="p">Entrar</UiButton>
          <template v-else>
            <button type="button" class="usuario" :aria-expanded="menuAberto" aria-haspopup="true" @click="menuAberto = !menuAberto">
              <span class="avatar" aria-hidden="true">{{ auth.inicial }}</span>
              <span class="usuario-nome">Olá, {{ auth.primeiroNome }}</span>
              <PhCaretDown :size="16" weight="bold" aria-hidden="true" :class="{ gira: menuAberto }" />
              <span class="sr-only">Menu da conta</span>
            </button>
            <Transition name="menu">
              <div v-if="menuAberto" class="menu" role="menu">
                <p class="menu-quem">Logado como <b>{{ auth.nome }}</b></p>
                <RouterLink to="/mySocialProjects" class="menu-i" role="menuitem" @click="menuAberto = false"><PhFolders :size="20" aria-hidden="true" />Meus projetos</RouterLink>
                <button type="button" class="menu-i" role="menuitem" @click="sair"><PhSignOut :size="20" aria-hidden="true" />Sair</button>
              </div>
            </Transition>
          </template>
        </template>
        <span v-else class="esq" style="width:96px;height:44px;border-radius:999px" aria-hidden="true"></span>
      </div>
    </div>
  </header>
</template>

<style scoped>
.cab { position: sticky; top: 0; z-index: 1000; background: rgba(241, 244, 238, .9); backdrop-filter: saturate(1.4) blur(14px); -webkit-backdrop-filter: saturate(1.4) blur(14px); transition: box-shadow var(--t-2), border-color var(--t-2); border-bottom: 1px solid transparent; }
.cab.rolou { border-bottom-color: var(--linha); box-shadow: 0 10px 30px -22px rgba(14, 42, 37, .6); }
.cab-in { width: var(--largura); margin-inline: auto; height: var(--cab); display: flex; align-items: center; gap: 24px; }
.marca { display: flex; align-items: center; min-height: 44px; gap: 12px; text-decoration: none; flex: none; border-radius: 12px; }
.marca-nome { font-family: var(--f-titulo); font-size: 1.3rem; font-weight: 600; letter-spacing: -.02em; white-space: nowrap; }
.marca-nome b { font-weight: 800; color: var(--mata); }
.marca :deep(svg) { transition: transform var(--t-3) var(--ease); }
.marca:hover :deep(svg) { transform: rotate(-6deg) scale(1.05); }
.nav { display: flex; gap: 2px; margin-left: auto; }
.nav-l { position: relative; padding: 0 14px; height: 44px; display: grid; place-items: center; font-weight: 650; font-size: .98rem; text-decoration: none; border-radius: 999px; color: var(--tinta-2); transition: color var(--t-1), background var(--t-1); white-space: nowrap; }
.nav-l:hover { color: var(--serra); background: rgba(14, 42, 37, .06); }
.nav-l.router-link-exact-active { color: var(--serra); }
.nav-l.router-link-exact-active::after { content: ''; position: absolute; left: 14px; right: 14px; bottom: 4px; height: 3px; border-radius: 3px; background: var(--ipe); }
.conta { position: relative; flex: none; margin-left: 8px; }
.usuario { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 12px 0 6px; border-radius: 999px; border: 1.5px solid var(--linha-forte); background: var(--papel); font-weight: 700; transition: border-color var(--t-1); }
.usuario:hover { border-color: var(--serra); }
.usuario .gira { transform: rotate(180deg); }
.usuario :deep(svg) { transition: transform var(--t-2) var(--ease); }
.avatar { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: var(--serra); color: var(--ipe); font-family: var(--f-titulo); font-weight: 800; }
.usuario-nome { max-width: 16ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.menu { position: absolute; right: 0; top: calc(100% + 8px); min-width: 250px; background: var(--papel); border: 1px solid var(--linha); border-radius: var(--r-m); box-shadow: var(--sombra-2); padding: 8px; transform-origin: top right; }
.menu-quem { padding: 10px 12px; font-size: .9rem; color: var(--tinta-2); border-bottom: 1px solid var(--linha); margin-bottom: 6px; overflow-wrap: anywhere; }
.menu-quem b { color: var(--serra); }
.menu-i { width: 100%; display: flex; gap: 12px; align-items: center; min-height: 48px; padding: 0 12px; border-radius: var(--r-s); font-weight: 650; text-decoration: none; text-align: left; }
.menu-i:hover { background: var(--bruma-2); }
.menu-enter-active { transition: opacity var(--t-1) var(--ease), transform var(--t-2) var(--ease); }
.menu-leave-active { transition: opacity 100ms ease-out, transform 100ms ease-out; }
.menu-enter-from, .menu-leave-to { opacity: 0; transform: scale(.96) translateY(-4px); }

@media (max-width: 859px) {
  .nav { display: none; }
  .conta { margin-left: auto; }
  .marca-nome { font-size: 1.15rem; }
  .usuario-nome { display: none; }
  .usuario { padding: 0 8px 0 6px; }
}
</style>
