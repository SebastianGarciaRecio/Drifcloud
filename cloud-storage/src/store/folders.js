import { defineStore } from "pinia";
import { ref } from "vue";
import { apiFetch, API_BASE_URL } from "../config/api";

export const useFoldersStore = defineStore("folders", () => {
    const currentFolder = ref(null);
    const subfolders = ref([]);
    const files = ref([]);
    const principalPublicFolder = ref(null);
    const principalPublicSubfolders = ref([]);
    const principalPublicFiles = ref([]);
    const loading = ref(false);
    const error = ref(null);

    const fetchFolderContents = async (folderId) => {
        loading.value = true;
        error.value = null;
        try {
            const folder = await apiFetch(`/carpetas/${folderId}/contents`);
            currentFolder.value = folder;
            subfolders.value = folder.subfolders ?? [];
            files.value = folder.files ?? [];
            return folder;
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const createFolder = async (folderData) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch("/carpetas", {
                method: "POST",
                body: JSON.stringify(folderData),
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const getFolderById = async (folderId) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch(`/carpetas/${folderId}`);
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const updateFolder = async (folderId, folderData) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch(`/carpetas/${folderId}`, {
                method: "PUT",
                body: JSON.stringify(folderData),
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const deleteFolder = async (folderId) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch(`/carpetas/${folderId}`, {
                method: "DELETE",
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const principalPrivateFolder = ref(null);
    const principalPrivateSubfolders = ref([]);
    const principalPrivateFiles = ref([]);
    const currentFolderClave = ref(null);

    const fetchPrincipalPublicFolder = async (userId) => {
        loading.value = true;
        error.value = null;
        try {
            const folder = await apiFetch(`/usuarios/${userId}/carpeta-principal`);
            principalPublicFolder.value = folder;
            principalPublicSubfolders.value = folder.subfolders ?? [];
            principalPublicFiles.value = folder.files ?? [];
            return folder;
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const fetchPrincipalPrivateFolder = async (userId) => {
        loading.value = true;
        error.value = null;
        try {
            const folder = await apiFetch(`/usuarios/${userId}/carpeta-principal-privada`);
            principalPrivateFolder.value = folder;
            principalPrivateSubfolders.value = folder.subfolders ?? [];
            principalPrivateFiles.value = folder.files ?? [];
            currentFolderClave.value = folder.clave ?? null;
            return folder;
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const joinFolderByKey = async (clave, userId) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch("/carpetas/unirse", {
                method: "POST",
                body: JSON.stringify({ clave, userId }),
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const trashFolders = ref([]);
    const trashFiles = ref([]);

    const fetchTrashItems = async (userId) => {
        loading.value = true;
        error.value = null;
        try {
            const data = await apiFetch(`/papelera/${userId}`);
            trashFolders.value = data.folders ?? [];
            trashFiles.value = data.files ?? [];
            return data;
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const moveFolderToTrash = async (folderId) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch(`/carpetas/${folderId}/papelera`, {
                method: "PATCH",
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const renameFolder = async (folderId, newName) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch(`/carpetas/${folderId}`, {
                method: "PUT",
                body: JSON.stringify({ nombre: newName }),
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const downloadFolder = async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/carpetas/${id}/download`, {
                credentials: "include",
            });
            if (!response.ok) throw new Error("Error al descargar");
            const blob = await response.blob();
            const disposition = response.headers.get("Content-Disposition") || "";
            const match = disposition.match(/filename="?(.+?)"?$/);
            const filename = match ? match[1] : "descarga.zip";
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

    const restoreFolder = async (folderId) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch(`/carpetas/${folderId}/restaurar`, {
                method: "PATCH",
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const searchInFolder = async (query, folderId = null) => {
        error.value = null;
        try {
            return await apiFetch('/buscar', {
                method: 'POST',
                body: JSON.stringify({ query, folderId }),
            });
        } catch (err) {
            error.value = err.message;
            throw err;
        }
    };

    const permanentDeleteFolder = async (folderId) => {
        loading.value = true;
        error.value = null;
        try {
            return await apiFetch(`/carpetas/${folderId}/permanente`, {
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
        currentFolder,
        subfolders,
        files,
        principalPublicFolder,
        principalPublicSubfolders,
        principalPublicFiles,
        principalPrivateFolder,
        principalPrivateSubfolders,
        principalPrivateFiles,
        currentFolderClave,
        trashFolders,
        trashFiles,
        loading,
        error,
        fetchFolderContents,
        createFolder,
        getFolderById,
        updateFolder,
        deleteFolder,
        fetchPrincipalPublicFolder,
        fetchPrincipalPrivateFolder,
        joinFolderByKey,
        fetchTrashItems,
        moveFolderToTrash,
        renameFolder,
        downloadFolder,
        restoreFolder,
        permanentDeleteFolder,
        searchInFolder,
    };
});
