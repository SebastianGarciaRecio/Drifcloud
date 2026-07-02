<script setup>
import { useRouter } from "vue-router";
import { useUsersStore } from "../store/users";

const router = useRouter();
const userStore = useUsersStore();

const handleSubmit = async () => {
    try {
        await userStore.createUser({
            email: userStore.email,
            password: userStore.password,
            tipo: "registrado",
        });
        router.push("/login");
    } catch {
       
    }
};


</script>

<template>
    <div class="register-page">
        <div class="register">
            <h2>Registro</h2>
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
                    <label for="password">Contraseña (mín. 6 caracteres):</label>
                    <input
                        type="password"
                        id="password"
                        v-model="userStore.password"
                        minlength="6"
                        required
                    />
                </div>
                <button type="submit" :disabled="userStore.loading">
                    {{ userStore.loading ? "Registrando..." : "Registrar" }}
                </button>
            </form>
            <p v-if="userStore.error" class="error">{{ userStore.error }}</p>
            <p v-if="userStore.successMessage" class="success">
                {{ userStore.successMessage }}
            </p>
        </div>
    </div>
</template>

<style scoped>
.register-page {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: calc(100vh - 60px);
    padding: 24px;
}

.register {
    width: 100%;
    max-width: 400px;
    padding: 32px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 12px;
}

.register h2 {
    margin: 0 0 24px;
    text-align: center;
    font-size: 22px;
    font-weight: 600;
    color: var(--text-primary);
}

.register form {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.register form > div {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.register label {
    font-size: 13px;
    font-weight: 500;
    color: var(--text-secondary);
}

.register input,
.register select {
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

.register input:focus,
.register select:focus {
    border-color: var(--accent);
}

.register button {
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

.register button:hover:not(:disabled) {
    background: var(--accent-hover);
}

.register button:disabled {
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

.success {
    margin-top: 16px;
    text-align: center;
    font-size: 13px;
    color: #3fb950;
}
</style>