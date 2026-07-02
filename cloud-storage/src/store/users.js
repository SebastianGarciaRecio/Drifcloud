import { defineStore } from "pinia";
import { ref } from "vue";
import { apiFetch } from "../config/api";

export const useUsersStore = defineStore("users", () => {
    const user = ref(null);
    const email = ref("");
    const password = ref("");
    const rol = ref("user");
    const loading = ref(false);
    const error = ref(null);
    const successMessage = ref("");

    const login = async (loginEmail, loginPassword) => {
        loading.value = true;
        error.value = null;
        try {
            const loggedUser = await apiFetch("/usuarios/login", {
                method: "POST",
                body: JSON.stringify({
                    email: loginEmail ?? email.value,
                    password: loginPassword ?? password.value,
                }),
            });
            user.value = loggedUser;
            return loggedUser;
        } catch (err) {
            error.value = err.message;
            return null;
        } finally {
            loading.value = false;
        }
    };

    const createUser = async (userData) => {
        loading.value = true;
        error.value = null;
        successMessage.value = "";
        try {
            const payload = {
                nombre: userData?.nombre ?? null,
                email: userData?.email ?? email.value,
                password: userData?.password ?? password.value,
                rol: userData?.rol ?? rol.value,
                tipo: userData?.tipo ?? "registrado",
            };

            const createdUser = await apiFetch("/usuarios", {
                method: "POST",
                body: JSON.stringify(payload),
            });

            successMessage.value = "Usuario registrado correctamente";
            email.value = "";
            password.value = "";
            rol.value = "user";
            return createdUser;
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const loginAsGuest = async () => {
        loading.value = true;
        error.value = null;
        try {
            const guestUser = await createUser({ tipo: "invitado" });
            user.value = guestUser;
            return guestUser;
        } catch (err) {
            error.value = err.message;
            return null;
        } finally {
            loading.value = false;
        }
    };

    const logout = async () => {
        loading.value = true;
        error.value = null;
        try {
            await apiFetch("/usuarios/logout", { method: "POST" });
            user.value = null;
        } catch (err) {
            error.value = err.message;
        } finally {
            loading.value = false;
        }
    };

    return {
        user,
        email,
        password,
        rol,
        loading,
        error,
        successMessage,
        login,
        createUser,
        loginAsGuest,
        logout,
    };
});