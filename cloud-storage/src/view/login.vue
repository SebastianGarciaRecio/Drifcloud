<script setup>
import { useRouter } from "vue-router";
import { useUsersStore } from "../store/users";

const router = useRouter();
const userStore = useUsersStore();

const handleSubmit = async () => {
    const loggedUser = await userStore.login(
        userStore.email,
        userStore.password
    );
    if (loggedUser) {
        router.push("/dashboard");
    }
};
</script>

<template>
    <div class="login-page">
        <div class="login">
            <h2>Iniciar sesión</h2>
            <form @submit.prevent="handleSubmit">
                <div>
                    <label for="email">Correo electrónico:</label>
                    <input
                        type="email"
                        id="email"
                        v-model="userStore.email"
                        required
                    />
                </div>
                <div>
                    <label for="password">Contraseña:</label>
                    <input
                        type="password"
                        id="password"
                        v-model="userStore.password"
                        required
                    />
                </div>
                <button type="submit" :disabled="userStore.loading">
                    {{ userStore.loading ? "Entrando..." : "Entrar" }}
                </button>
            </form>
            <p v-if="userStore.error" class="error">{{ userStore.error }}</p>
        </div>
    </div>
</template>

<style scoped>
.login-page {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: calc(100vh - 60px);
    padding: 24px;
}

.login {
    width: 100%;
    max-width: 400px;
    padding: 32px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 12px;
}

.login h2 {
    margin: 0 0 24px;
    text-align: center;
    font-size: 22px;
    font-weight: 600;
    color: var(--text-primary);
}

.login form {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.login form > div {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.login label {
    font-size: 13px;
    font-weight: 500;
    color: var(--text-secondary);
}

.login input {
    width: 100%;
    padding: 10px 12px;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    border-radius: 8px;
    color: var(--text-primary);
    font-size: 14px;
    outline: none;
    transition: border-color 0.15s ease;
}

.login input:focus {
    border-color: var(--accent);
}

.login button {
    margin-top: 8px;
    padding: 10px;
    width: 100%;
    background: var(--accent);
    color: #ffffff;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease;
}

.login button:hover:not(:disabled) {
    background: var(--accent-hover);
}

.login button:disabled {
    background: var(--bg-elevated);
    color: var(--text-secondary);
    cursor: not-allowed;
}

.error {
    margin-top: 16px;
    text-align: center;
    font-size: 13px;
    color: #f85149;
}
</style>