import { defineStore } from "pinia";
import { ref } from "vue";
import { apiFetch, API_BASE_URL } from "../config/api";

export const useFilesStore = defineStore("files", () => {
    const files = ref([]);
    const loading = ref(false);
    const error = ref(null);

    const createFile = async (fileData) => {
        loading.value = true;
        error.value = null;
        try {
            const file = await apiFetch("/archivos", {
                method: "POST",
                body: JSON.stringify(fileData),
            });
            files.value.push(file);
            return file;
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const updateFile = async (id, fileData) => {
        loading.value = true;
        error.value = null;
        try {
            const updated = await apiFetch(`/archivos/${id}`, {
                method: "PUT",
                body: JSON.stringify(fileData),
            });
            const index = files.value.findIndex((f) => f.ID === id);
            if (index !== -1) {
                files.value[index] = updated;
            }
            return updated;
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const deleteFile = async (id) => {
        loading.value = true;
        error.value = null;
        try {
            await apiFetch(`/archivos/${id}`, { method: "DELETE" });
            files.value = files.value.filter((f) => f.ID !== id);
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const setFiles = (newFiles) => {
        files.value = newFiles;
    };

    const moveFileToTrash = async (id) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch(`/archivos/${id}/papelera`, {
                method: "PATCH",
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const renameFile = async (id, newName) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch(`/archivos/${id}`, {
                method: "PUT",
                body: JSON.stringify({ name: newName }),
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const downloadFile = async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/archivos/${id}/download`, {
                credentials: "include",
            });
            if (!response.ok) throw new Error("Error al descargar");
            const blob = await response.blob();
            const disposition = response.headers.get("Content-Disposition") || "";
            const match = disposition.match(/filename="?(.+?)"?$/);
            const filename = match ? match[1] : "descarga";
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            error.value = err.message;
            throw err;
        }
    };

    const restoreFile = async (id) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch(`/archivos/${id}/restaurar`, {
                method: "PATCH",
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const permanentDeleteFile = async (id) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch(`/archivos/${id}/permanente`, {
                method: "DELETE",
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    return {
        files,
        loading,
        error,
        createFile,
        updateFile,
        deleteFile,
        setFiles,
        moveFileToTrash,
        renameFile,
        downloadFile,
        restoreFile,
        permanentDeleteFile,
    };
});
