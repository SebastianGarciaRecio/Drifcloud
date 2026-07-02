<script setup>
import { useRouter } from "vue-router";
import { useUsersStore } from "../store/users";

const router = useRouter();
const userStore = useUsersStore();

const handleGuest = async () => {
    const guestUser = await userStore.loginAsGuest();
    if (guestUser) {
        router.push("/dashboard");
    }
};
</script>

<template>
    <div class="home">
        <div class="hero">
            <div class="hero-title-row">
                <h1>Bienvenido a Drifcloud</h1>
                <img src="/iconoCloud.png" alt="Drifcloud Logo" />
            </div>

            <p>Guarda tus archivos en la nube como nunca. prueba Drifcloud como invitado o registrate para expirementar todo
                lo que ofrece
            </p>

            <button class="cta" @click="handleGuest" :disabled="userStore.loading">
                {{ userStore.loading ? "Entrando..." : "Comenzar" }}
            </button>
            <p v-if="userStore.error" class="error">{{ userStore.error }}</p>
        </div>

        <video autoplay muted loop playsinline>
            <source src="" type="video/mp4" />
        </video>
    </div>
</template>

<style scoped>
.home {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 7rem 2rem;
}

.hero {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    max-width: 800px;
}

.hero-title-row {
    display: flex;
    align-items: center;
    gap: 28px;
}

.hero-title-row h1 {
    margin: 0;
    max-width: 460px;
    font-size: 4.5rem;
    font-weight: 700;
    line-height: 1.15;
    color: var(--accent);
    text-align: left;
}

.hero-title-row img {
    width: 200px;
    height: 200px;
    flex-shrink: 0;
    object-fit: cover;
    
}

.hero p {
    margin: 2rem 0 0;
    max-width: 640px;
    font-size: 21px;
    line-height: 1.6;
    color: var(--text-secondary);
    text-align: left;
}

.cta {
    align-self: center;
    margin-top: 3.5rem;
    padding: 20px 56px;
    background: var(--accent);
    color: #fff;
    border: none;
    border-radius: 999px;
    font-size: 20px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease;
}

.cta:hover:not(:disabled) {
    background: var(--accent-hover);
}

.cta:disabled {
    background: var(--bg-elevated);
    color: var(--text-secondary);
    cursor: not-allowed;
}

.error {
    align-self: center;
    margin-top: 12px;
    font-size: 15px;
    color: #f85149;
}
</style>