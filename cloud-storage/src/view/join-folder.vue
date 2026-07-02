<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useFoldersStore } from "../store/folders";
import { useUsersStore } from "../store/users";

const router = useRouter();
const folderStore = useFoldersStore();
const usersStore = useUsersStore();
const claveInput = ref("");
const error = ref(null);
const loading = ref(false);

const handleJoin = async () => {
    if (!claveInput.value.trim()) return;
    loading.value = true;
    error.value = null;
    try {
        const folder = await folderStore.joinFolderByKey(claveInput.value.trim(), usersStore.user.id);
        if (folder) {
            router.push(`/dashboard?folder=${folder.id}`);
        }
    } catch (err) {
        error.value = err.message;
    } finally {
        loading.value = false;
    }
};
</script>

<template>
    <div class="join-page">
        <div class="join-card">
            <h2>Unirse a una carpeta</h2>
            <p class="desc">Ingresa la clave de la carpeta a la que quieres acceder</p>
            <form @submit.prevent="handleJoin">
                <div>
                    <label for="clave">Clave de la carpeta:</label>
                    <input
                        type="text"
                        id="clave"
                        v-model="claveInput"
                        placeholder="Ej: A1B2C3D4"
                        required
                        maxlength="20"
                    />
                </div>
                <button type="submit" :disabled="loading || !claveInput.trim()">
                    {{ loading ? "Buscando..." : "Unirse" }}
                </button>
            </form>
            <p v-if="error" class="error">{{ error }}</p>
        </div>
    </div>
</template>

<style scoped>
.join-page {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: calc(100vh - 60px);
    padding: 24px;
}

.join-card {
    width: 100%;
    max-width: 400px;
    padding: 32px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 12px;
}

.join-card h2 {
    margin: 0 0 8px;
    text-align: center;
    font-size: 22px;
    font-weight: 600;
    color: var(--text-primary);
}

.desc {
    text-align: center;
    font-size: 13px;
    color: var(--text-secondary);
    margin: 0 0 24px;
}

.join-card form {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.join-card form > div {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.join-card label {
    font-size: 13px;
    font-weight: 500;
    color: var(--text-secondary);
}

.join-card input {
    width: 100%;
    padding: 10px 12px;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    border-radius: 8px;
    color: var(--text-primary);
    font-size: 14px;
    outline: none;
    transition: border-color 0.15s ease;
    font-family: monospace;
    letter-spacing: 2px;
    text-transform: uppercase;
}

.join-card input:focus {
    border-color: var(--accent);
}

.join-card button {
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

.join-card button:hover:not(:disabled) {
    background: var(--accent-hover);
}

.join-card button:disabled {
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
