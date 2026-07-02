<script setup>
import { ref, onMounted, computed, watch, reactive } from "vue";
import { useRouter, useRoute } from "vue-router";
import ItemList from "../components/ItemList.vue";
import { useFoldersStore } from "../store/folders";
import { useUsersStore } from "../store/users";
import { API_BASE_URL } from "../config/api";

const router = useRouter();
const route = useRoute();
const currentFolderId = ref(null);
const viewingTrash = ref(false);
const searchQuery = ref("");
const folderStore = useFoldersStore();
const usersStore = useUsersStore();
const fileInput = ref(null);
const uploading = ref(false);
const creatingFolder = ref(false);

const searchResults = ref(null);
const searchActive = ref(false);
const searchLoading = ref(false);

const expandedFolderIds = reactive(new Set());

const folderHistory = ref([]);
const historyIndex = ref(-1);

const isRegisteredUser = computed(() => usersStore.user?.tipo === 'registrado');

const activePrincipalFolder = computed(() =>
    isRegisteredUser.value ? folderStore.principalPrivateFolder : folderStore.principalPublicFolder
);

const folderChildrenCache = ref({});

const loadFolderChildren = async (folderId) => {
    if (folderChildrenCache.value[folderId]) return;
    try {
        const folder = await folderStore.fetchFolderContents(folderId);
        const subs = (folder.subfolders || []).filter(f => f.papelera !== 'Si');
        folderChildrenCache.value[folderId] = subs;
        return subs;
    } catch {
        folderChildrenCache.value[folderId] = [];
        return [];
    }
};

const toggleFolder = async (folderId, event) => {
    if (event) event.stopPropagation();
    if (expandedFolderIds.has(folderId)) {
        expandedFolderIds.delete(folderId);
        return;
    }
    await loadFolderChildren(folderId);
    expandedFolderIds.add(folderId);
};

const ensureFolderVisibleInTree = async (folderId) => {
    if (!folderId) return;
    const visited = new Set();
    const expandChain = async (fid) => {
        if (!fid || visited.has(fid)) return;
        visited.add(fid);
        try {
            const folder = await folderStore.getFolderById(fid);
            if (folder && folder.parentFolderId) {
                await expandChain(folder.parentFolderId);
                await loadFolderChildren(folder.parentFolderId);
            }
        } catch {}
        expandedFolderIds.add(fid);
    };
    await expandChain(folderId);
};

onMounted(async () => {
    if (usersStore.user && usersStore.user.id) {
        if (isRegisteredUser.value) {
            await folderStore.fetchPrincipalPrivateFolder(usersStore.user.id);
        } else {
            await folderStore.fetchPrincipalPublicFolder(usersStore.user.id);
        }
        if (activePrincipalFolder.value) {
            expandedFolderIds.add(activePrincipalFolder.value.id);
            const initialSubs = (activePrincipalFolder.value.subfolders || []).filter(f => f.papelera !== 'Si');
            folderChildrenCache.value[activePrincipalFolder.value.id] = initialSubs;
        }
        const joinFolderId = route.query.folder;
        if (joinFolderId) {
            await ensureFolderVisibleInTree(Number(joinFolderId));
            navigateTo(Number(joinFolderId));
        } else if (activePrincipalFolder.value) {
            navigateTo(activePrincipalFolder.value.id);
        }
    }
});

watch(() => route.query.folder, (folderId) => {
    if (folderId && currentFolderId.value) {
        navigateTo(Number(folderId));
    }
});

const navigateTo = (folderId) => {
    searchActive.value = false;
    searchResults.value = null;
    viewingTrash.value = false;
    currentFolderId.value = folderId;
    if (historyIndex.value < folderHistory.value.length - 1) {
        folderHistory.value = folderHistory.value.slice(0, historyIndex.value + 1);
    }
    folderHistory.value.push(folderId);
    historyIndex.value = folderHistory.value.length - 1;
};

const handleOpenFolder = async (payload) => {
    const fid = typeof payload === 'object' ? payload.folderId : payload;
    const isTrash = typeof payload === 'object' && payload.isTrash;
    if (isTrash) {
        viewingTrash.value = true;
        currentFolderId.value = fid;
    } else {
        searchActive.value = false;
        searchResults.value = null;
        navigateTo(fid);
        await ensureFolderVisibleInTree(fid);
        await loadFolderChildren(fid);
        expandedFolderIds.add(fid);
    }
};

const goToPrincipal = () => {
    if (activePrincipalFolder.value) {
        searchActive.value = false;
        searchResults.value = null;
        navigateTo(activePrincipalFolder.value.id);
        expandedFolderIds.add(activePrincipalFolder.value.id);
    }
};

const goBack = () => {
    if (historyIndex.value > 0) {
        historyIndex.value--;
        searchActive.value = false;
        searchResults.value = null;
        viewingTrash.value = false;
        currentFolderId.value = folderHistory.value[historyIndex.value];
    }
};

const goForward = () => {
    if (historyIndex.value < folderHistory.value.length - 1) {
        historyIndex.value++;
        searchActive.value = false;
        searchResults.value = null;
        viewingTrash.value = false;
        currentFolderId.value = folderHistory.value[historyIndex.value];
    }
};

const canGoBack = computed(() => historyIndex.value > 0);
const canGoForward = computed(() => historyIndex.value < folderHistory.value.length - 1);

const goToTrash = async () => {
    searchActive.value = false;
    searchResults.value = null;
    viewingTrash.value = true;
    currentFolderId.value = null;
    if (usersStore.user && usersStore.user.id) {
        await folderStore.fetchTrashItems(usersStore.user.id);
    }
};

const triggerFileInput = () => {
    fileInput.value.click();
};

const handleFileSelected = async (event) => {
    const files = event.target.files;
    if (files.length === 0) return;

    const file = files[0];
    uploading.value = true;

    try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('userId', usersStore.user.id);
        formData.append('folderId', currentFolderId.value || activePrincipalFolder.value.id);

        const response = await fetch(`${API_BASE_URL}/upload`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Error al subir el archivo');
        }

        await response.json();

        if (currentFolderId.value) {
            await folderStore.fetchFolderContents(currentFolderId.value);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al subir el archivo: ' + error.message);
    } finally {
        uploading.value = false;
        event.target.value = '';
    }
};

const handleDownloadAll = async () => {
    const folderId = activePrincipalFolder.value?.id;
    if (folderId) {
        try {
            await folderStore.downloadFolder(folderId);
        } catch (e) {
            alert('Error al descargar: ' + e.message);
        }
    }
};

const showCreateModal = ref(false);
const newFolderName = ref("");

const openCreateModal = () => {
    newFolderName.value = "";
    showCreateModal.value = true;
};

const handleCreateFolder = async () => {
    if (!newFolderName.value.trim()) return;
    creatingFolder.value = true;
    try {
        const targetFolderId = currentFolderId.value || activePrincipalFolder.value?.id;
        await folderStore.createFolder({
            nombre: newFolderName.value.trim(),
            idUsuario: usersStore.user.id,
            parentFolderId: targetFolderId
        });
        showCreateModal.value = false;
        if (targetFolderId) {
            await folderStore.fetchFolderContents(targetFolderId);
            await loadFolderChildren(targetFolderId);
            expandedFolderIds.add(targetFolderId);
        }
        if (usersStore.user?.id) {
            if (isRegisteredUser.value) {
                await folderStore.fetchPrincipalPrivateFolder(usersStore.user.id);
            } else {
                await folderStore.fetchPrincipalPublicFolder(usersStore.user.id);
            }
            const principal = activePrincipalFolder.value;
            if (principal) {
                const initialSubs = (principal.subfolders || []).filter(f => f.papelera !== 'Si');
                folderChildrenCache.value[principal.id] = initialSubs;
            }
        }
    } catch (e) {
        alert('Error al crear carpeta: ' + e.message);
    } finally {
        creatingFolder.value = false;
    }
};

const goToJoinFolder = () => {
    router.push('/join-folder');
};

const rebuildSidebarCache = async () => {
    if (!activePrincipalFolder.value) return;
    const rebuildRecursive = async (folderId) => {
        if (!expandedFolderIds.has(folderId)) return;
        try {
            const folder = await folderStore.fetchFolderContents(folderId);
            const subs = (folder.subfolders || []).filter(f => f.papelera !== 'Si');
            folderChildrenCache.value[folderId] = subs;
            for (const sub of subs) {
                await rebuildRecursive(sub.id);
            }
        } catch {}
    };
    await rebuildRecursive(activePrincipalFolder.value.id);
};

const handleRefresh = async () => {
    searchActive.value = false;
    searchResults.value = null;
    if (usersStore.user?.id) {
        if (isRegisteredUser.value) {
            await folderStore.fetchPrincipalPrivateFolder(usersStore.user.id);
        } else {
            await folderStore.fetchPrincipalPublicFolder(usersStore.user.id);
        }
        const principal = activePrincipalFolder.value;
        if (principal) {
            const initialSubs = (principal.subfolders || []).filter(f => f.papelera !== 'Si');
            folderChildrenCache.value[principal.id] = initialSubs;
            await rebuildSidebarCache();
        }
    }
    if (viewingTrash.value && usersStore.user) {
        if (currentFolderId.value) {
            await folderStore.fetchFolderContents(currentFolderId.value);
        } else {
            await folderStore.fetchTrashItems(usersStore.user.id);
        }
    } else if (currentFolderId.value) {
        await folderStore.fetchFolderContents(currentFolderId.value);
    }
};

const handleSearch = async () => {
    const q = searchQuery.value.trim();
    if (!q) return;
    searchLoading.value = true;
    searchActive.value = true;
    viewingTrash.value = false;
    try {
        const result = await folderStore.searchInFolder(q, currentFolderId.value);
        searchResults.value = result.results;
    } catch (e) {
        console.error("Search error:", e);
        searchResults.value = { folders: [], files: [] };
    } finally {
        searchLoading.value = false;
    }
};

const clearSearch = () => {
    searchQuery.value = "";
    searchActive.value = false;
    searchResults.value = null;
    if (currentFolderId.value) {
        navigateTo(currentFolderId.value);
    } else if (activePrincipalFolder.value) {
        navigateTo(activePrincipalFolder.value.id);
    }
};

const flatTreeItems = computed(() => {
    const items = [];
    if (!activePrincipalFolder.value) return items;
    const principal = activePrincipalFolder.value;
    items.push({ folder: principal, depth: 0, visible: true });
    addChildren(principal.id, 1, items);
    return items;
});

function addChildren(parentId, depth, items) {
    if (!expandedFolderIds.has(parentId)) return;
    const children = folderChildrenCache.value[parentId] || [];
    for (const child of children) {
        items.push({ folder: child, depth, visible: true });
        addChildren(child.id, depth + 1, items);
    }
}

const trashCount = computed(() => folderStore.trashFolders.length + folderStore.trashFiles.length);
</script>

<template>
    <div id="cloud-storage">
        <input ref="fileInput" type="file" style="display: none" @change="handleFileSelected" />

        <div id="cabecera">
            <div id="logo">
                <img src="/iconoCloud.png" alt="Driftcloud" class="logo-img" />
                <span class="logo-text">Driftcloud</span>
            </div>

            <div class="nav-arrows">
                <button class="nav-btn" :disabled="!canGoBack" @click="goBack" title="Atrás">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M19 12H5M12 19l-7-7 7-7"></path>
                    </svg>
                </button>
                <button class="nav-btn" :disabled="!canGoForward" @click="goForward" title="Adelante">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M5 12h14M12 5l7 7-7 7"></path>
                    </svg>
                </button>
            </div>

            <div id="search" class="search-container">
                <button class="search-btn" @click="handleSearch" title="Buscar">
                    <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="11" cy="11" r="8"></circle>
                        <path d="m21 21-4.35-4.35"></path>
                    </svg>
                </button>
                <input v-model="searchQuery" type="text" placeholder="Buscar archivos y carpetas..." @keyup.enter="handleSearch" class="search-input" />
                <button v-if="searchQuery" class="search-clear" @click="clearSearch" title="Limpiar búsqueda">✕</button>
            </div>

            <div class="header-actions">
                <button class="btn-upload" title="Subir archivos" @click="triggerFileInput" :disabled="uploading">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 2v20M2 12h20"></path>
                    </svg>
                    <span>{{ uploading ? 'Subiendo...' : 'Subir' }}</span>
                </button>
                <button class="btn-upload" title="Crear carpeta" @click="openCreateModal" :disabled="creatingFolder">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
                        <line x1="12" y1="11" x2="12" y2="17"></line>
                        <line x1="9" y1="14" x2="15" y2="14"></line>
                    </svg>
                    <span>{{ creatingFolder ? 'Creando...' : 'Crear carpeta' }}</span>
                </button>
                <button class="btn-upload" title="Descargar todo" @click="handleDownloadAll" :disabled="!activePrincipalFolder?.id">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"></path>
                    </svg>
                    <span>Descargar todo</span>
                </button>
                <button v-if="isRegisteredUser" class="btn-action" title="Unirse a carpeta" @click="goToJoinFolder">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M16 16v4M14 18h4M4 21v-4a4 4 0 0 1 4-4h1M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"></path>
                    </svg>
                    <span>Unirse a carpeta</span>
                </button>
                <div class="btn-profile" title="Perfil">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                    <span class="profile-name">{{ usersStore.user?.nombre || 'Usuario' }}</span>
                    <span v-if="isRegisteredUser && folderStore.currentFolderClave" class="clave-badge">{{ folderStore.currentFolderClave }}</span>
                </div>
            </div>
        </div>

        <div id="contenido">
            <div id="menu">
                <div class="sidebar-header">
                    <span class="sidebar-title">Explorador</span>
                </div>
                <div v-if="activePrincipalFolder" class="folder-tree">
                    <div
                        v-for="item in flatTreeItems"
                        :key="item.folder.id"
                        class="tree-node"
                        :class="{
                            active: !viewingTrash && !searchActive && currentFolderId === item.folder.id,
                            expanded: expandedFolderIds.has(item.folder.id)
                        }"
                        :style="{ paddingLeft: (item.depth * 20 + 8) + 'px' }"
                    >
                        <button
                            class="tree-toggle"
                            @click="toggleFolder(item.folder.id, $event)"
                            :class="{ invisible: folderChildrenCache[item.folder.id] !== undefined && folderChildrenCache[item.folder.id].length === 0 }"
                        >
                            <svg v-if="expandedFolderIds.has(item.folder.id)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="chevron">
                                <path d="M6 9l6 6 6-6"></path>
                            </svg>
                            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="chevron">
                                <path d="M9 18l6-6-6-6"></path>
                            </svg>
                        </button>
                        <span class="tree-icon" @click="handleOpenFolder(item.folder.id)">
                            {{ expandedFolderIds.has(item.folder.id) ? '📂' : '📁' }}
                        </span>
                        <span
                            class="tree-name"
                            @click="handleOpenFolder(item.folder.id)"
                            :title="item.folder.name"
                        >{{ item.folder.name }}</span>
                    </div>
                    <div v-if="flatTreeItems.length === 1 && !folderChildrenCache[activePrincipalFolder.id]?.length" class="empty-tree">
                        Carpeta vacía
                    </div>
                </div>

                <div class="menu-divider"></div>

                <div class="trash-section" @click="goToTrash" :class="{ active: viewingTrash }">
                    <svg class="trash-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                    <span>Papelera</span>
                    <span v-if="trashCount > 0" class="trash-badge">{{ trashCount }}</span>
                </div>
            </div>

            <div id="vista-archivos">
                <div v-if="searchActive" class="search-results-view">
                    <div class="search-header">
                        <div class="search-header-left">
                            <svg class="search-results-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="11" cy="11" r="8"></circle>
                                <path d="m21 21-4.35-4.35"></path>
                            </svg>
                            <h2>Resultados para "{{ searchQuery }}"</h2>
                        </div>
                        <button class="btn-clear-search" @click="clearSearch">✕ Cerrar búsqueda</button>
                    </div>
                    <div v-if="searchLoading" class="search-loading">
                        <div class="spinner"></div>
                        <span>Buscando...</span>
                    </div>
                    <div v-else-if="searchResults && (searchResults.folders.length > 0 || searchResults.files.length > 0)" class="search-items">
                        <div v-for="fld in searchResults.folders" :key="fld.id" class="search-item folder" @click="handleOpenFolder(fld.id)">
                            <span class="search-item-icon">📁</span>
                            <span class="search-item-name">{{ fld.name }}</span>
                            <span class="search-item-type">Carpeta</span>
                        </div>
                        <div v-for="fl in searchResults.files" :key="fl.ID" class="search-item file" @click="fl.folderId ? handleOpenFolder(fl.folderId) : null">
                            <span class="search-item-icon">{{ fl.type === 'image' ? '🖼️' : fl.type === 'video' ? '🎥' : '📄' }}</span>
                            <span class="search-item-name">{{ fl.name }}</span>
                            <span class="search-item-type">{{ fl.type }}</span>
                        </div>
                    </div>
                    <div v-else class="search-empty">
                        <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="11" cy="11" r="8"></circle>
                            <path d="m21 21-4.35-4.35"></path>
                        </svg>
                        <h3>No se encontraron resultados</h3>
                        <p>Prueba con otros términos de búsqueda</p>
                    </div>
                </div>
                <ItemList
                    v-show="!searchActive"
                    :folder-id="currentFolderId"
                    :show-trash="viewingTrash"
                    @open-folder="handleOpenFolder"
                    @refresh="handleRefresh"
                />
            </div>
        </div>

        <div v-if="showCreateModal" class="modal-overlay" @click.self="showCreateModal = false">
            <div class="modal-card">
                <h3>Crear carpeta</h3>
                <form @submit.prevent="handleCreateFolder">
                    <input
                        v-model="newFolderName"
                        type="text"
                        placeholder="Nombre de la carpeta"
                        autofocus
                        required
                    />
                    <div class="modal-actions">
                        <button type="button" class="btn-cancel" @click="showCreateModal = false">Cancelar</button>
                        <button type="submit" class="btn-confirm" :disabled="creatingFolder || !newFolderName.trim()">
                            {{ creatingFolder ? 'Creando...' : 'Crear' }}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</template>

<style scoped>
#cloud-storage {
    display: flex;
    flex-direction: column;
    height: 100vh;
    background: var(--bg);
}

/* CABECERA */
#cabecera {
    display: flex;
    align-items: center;
    gap: 1.5rem;
    padding: 1rem 2rem;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
}

#logo {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-right: 1rem;
}

.logo-img {
    width: 32px;
    height: 32px;
    border-radius: 8px;
}

.logo-text {
    font-size: 1.1rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.5px;
}

/* BUSCADOR */
.search-container {
    display: flex;
    align-items: center;
    flex: 1;
    max-width: 500px;
    gap: 0.75rem;
    padding: 0.625rem 1rem;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    border-radius: 8px;
    transition: all 0.2s ease;
}

.search-container:focus-within {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px rgba(31, 111, 235, 0.1);
}

.nav-arrows {
    display: flex;
    gap: 0.25rem;
    margin-right: 0.5rem;
}

.nav-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    color: var(--text-primary);
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.15s;
}

.nav-btn:hover:not(:disabled) {
    background: var(--bg);
    border-color: var(--accent);
}

.nav-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.nav-btn svg {
    width: 18px;
    height: 18px;
}

.search-icon {
    width: 18px;
    height: 18px;
    color: var(--text-secondary);
    flex-shrink: 0;
}

.search-input {
    flex: 1;
    background: none;
    border: none;
    color: var(--text-primary);
    font-size: 14px;
    outline: none;
}

.search-input::placeholder {
    color: var(--text-secondary);
}

/* BOTONES DE ACCIÓN */
.header-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.btn-upload,
.btn-action {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.625rem 1rem;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    color: var(--text-primary);
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    transition: all 0.2s ease;
}

.btn-upload {
    background: var(--accent);
    border-color: var(--accent);
    color: white;
}

.btn-upload:hover:not(:disabled) {
    background: var(--accent-hover);
    border-color: var(--accent-hover);
}

.btn-upload:disabled {
    opacity: 0.7;
    cursor: not-allowed;
}

.btn-action:hover {
    background: var(--bg);
    border-color: var(--accent);
}

.btn-upload svg,
.btn-action svg {
    width: 18px;
    height: 18px;
}

.btn-profile {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    color: var(--text-primary);
    border-radius: 6px;
    font-size: 14px;
    font-weight: 500;
    cursor: default;
}

.btn-profile svg {
    width: 18px;
    height: 18px;
    color: var(--text-secondary);
    flex-shrink: 0;
}

.profile-name {
    color: var(--text-primary);
    max-width: 120px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.clave-badge {
    background: linear-gradient(135deg, #f59e0b, #d97706);
    color: white;
    font-size: 0.7rem;
    font-weight: 700;
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
    letter-spacing: 1px;
    font-family: monospace;
    margin-left: 0.25rem;
}

/* CONTENIDO PRINCIPAL */
#contenido {
    display: flex;
    flex: 1;
    gap: 1.5rem;
    padding: 1.5rem 2rem;
    overflow: hidden;
}

#menu {
    flex: 0 0 320px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 1.5rem;
    overflow-y: auto;
}

#vista-archivos {
    flex: 1;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 8px;
    overflow-y: auto;
}

/* SIDEBAR HEADER */
.sidebar-header {
    margin-bottom: 1rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--border);
}

.sidebar-title {
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--text-secondary);
}

/* FOLDER TREE */
.folder-tree {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.tree-node {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 8px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.15s ease;
    user-select: none;
    min-height: 32px;
}

.tree-node:hover {
    background: var(--bg-elevated);
}

.tree-node.active {
    background: rgba(31, 111, 235, 0.15);
    border: 1px solid rgba(31, 111, 235, 0.3);
}

.tree-node.active .tree-name {
    color: var(--accent);
    font-weight: 600;
}

.tree-toggle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    background: none;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 0;
    flex-shrink: 0;
    border-radius: 3px;
    transition: all 0.15s;
}

.tree-toggle:hover {
    background: var(--bg);
    color: var(--text-primary);
}

.tree-toggle.invisible {
    visibility: hidden;
}

.chevron {
    width: 14px;
    height: 14px;
    transition: transform 0.2s;
}

.tree-node.expanded > .tree-toggle .chevron {
    transform: rotate(0deg);
}

.tree-icon {
    font-size: 1rem;
    flex-shrink: 0;
    line-height: 1;
}

.tree-name {
    font-size: 0.85rem;
    color: var(--text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
}

.tree-node:hover .tree-name {
    color: var(--accent-hover);
}

.empty-tree {
    color: var(--text-secondary);
    text-align: center;
    padding: 1rem;
    font-size: 0.8rem;
    font-style: italic;
}

/* SEARCH INPUT */
.search-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 0;
    flex-shrink: 0;
    transition: color 0.15s;
}

.search-btn:hover {
    color: var(--accent);
}

.search-clear {
    display: flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 2px 4px;
    flex-shrink: 0;
    font-size: 14px;
    border-radius: 3px;
    transition: all 0.15s;
}

.search-clear:hover {
    color: var(--text-primary);
    background: var(--bg);
}

/* SEARCH RESULTS VIEW */
.search-results-view {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 2rem;
    overflow-y: auto;
}

.search-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 2rem;
    padding-bottom: 1.5rem;
    border-bottom: 1px solid var(--border);
    gap: 1rem;
    flex-wrap: wrap;
}

.search-header-left {
    display: flex;
    align-items: center;
    gap: 0.75rem;
}

.search-results-icon {
    width: 24px;
    height: 24px;
    color: var(--text-secondary);
    flex-shrink: 0;
}

.search-header h2 {
    margin: 0;
    font-size: 1.3rem;
    font-weight: 700;
    color: var(--text-primary);
}

.btn-clear-search {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 1rem;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    color: var(--text-primary);
    border-radius: 6px;
    cursor: pointer;
    font-size: 13px;
    transition: all 0.15s;
}

.btn-clear-search:hover {
    background: var(--bg);
    border-color: var(--accent);
}

.search-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex: 1;
    gap: 1rem;
    color: var(--text-secondary);
}

.spinner {
    width: 32px;
    height: 32px;
    border: 3px solid var(--border);
    border-top-color: var(--accent);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
}

@keyframes spin {
    to { transform: rotate(360deg); }
}

.search-items {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.search-item {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.875rem 1rem;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.15s;
}

.search-item:hover {
    background: var(--bg);
    border-color: var(--accent);
}

.search-item.folder:hover {
    border-color: var(--accent);
}

.search-item-icon {
    font-size: 1.2rem;
    flex-shrink: 0;
}

.search-item-name {
    flex: 1;
    font-weight: 500;
    color: var(--text-primary);
    font-size: 0.9rem;
}

.search-item-type {
    font-size: 0.8rem;
    color: var(--text-secondary);
    text-transform: capitalize;
}

.search-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex: 1;
    gap: 1rem;
    color: var(--text-secondary);
    text-align: center;
}

.search-empty .empty-icon {
    width: 64px;
    height: 64px;
    opacity: 0.5;
}

.search-empty h3 {
    margin: 0;
    color: var(--text-primary);
    font-size: 1.1rem;
}

.search-empty p {
    margin: 0;
    font-size: 0.875rem;
}

/* DIVISOR */
.menu-divider {
    height: 1px;
    background: var(--border);
    margin: 1rem 0;
}

/* PAPELERA */
.trash-section {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 0.875rem;
    color: var(--text-primary);
    cursor: pointer;
    border-radius: 6px;
    transition: all 0.2s ease;
}

.trash-section:hover {
    background: rgba(220, 38, 38, 0.1);
    color: #ef4444;
}

.trash-section.active {
    background: rgba(220, 38, 38, 0.15);
    color: #ef4444;
    border: 1px solid rgba(220, 38, 38, 0.3);
}

.folder-header.active {
    background: var(--bg-elevated);
    border: 1px solid var(--accent);
}

.trash-badge {
    margin-left: auto;
    background: rgba(220, 38, 38, 0.2);
    color: #ef4444;
    font-size: 0.75rem;
    font-weight: 600;
    padding: 0.15rem 0.5rem;
    border-radius: 10px;
    min-width: 20px;
    text-align: center;
}

.trash-icon {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
}

/* SCROLL */
#menu::-webkit-scrollbar,
#vista-archivos::-webkit-scrollbar {
    width: 8px;
}

#menu::-webkit-scrollbar-track,
#vista-archivos::-webkit-scrollbar-track {
    background: transparent;
}

#menu::-webkit-scrollbar-thumb,
#vista-archivos::-webkit-scrollbar-thumb {
    background: var(--border);
    border-radius: 4px;
}

#menu::-webkit-scrollbar-thumb:hover,
#vista-archivos::-webkit-scrollbar-thumb:hover {
    background: var(--text-secondary);
}

.modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.modal-card {
    width: 100%;
    max-width: 400px;
    padding: 2rem;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 12px;
}

.modal-card h3 {
    margin: 0 0 1.5rem;
    font-size: 1.2rem;
    font-weight: 600;
    color: var(--text-primary);
    text-align: center;
}

.modal-card input {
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

.modal-card input:focus {
    border-color: var(--accent);
}

.modal-actions {
    display: flex;
    gap: 0.75rem;
    margin-top: 1.5rem;
    justify-content: flex-end;
}

.modal-actions button {
    padding: 0.5rem 1.25rem;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    border: none;
    transition: background 0.15s ease;
}

.btn-cancel {
    background: var(--bg-elevated);
    color: var(--text-primary);
    border: 1px solid var(--border) !important;
}

.btn-cancel:hover {
    background: var(--bg);
}

.btn-confirm {
    background: var(--accent);
    color: #fff;
}

.btn-confirm:hover:not(:disabled) {
    background: var(--accent-hover);
}

.btn-confirm:disabled {
    background: var(--bg-elevated);
    color: var(--text-secondary);
    cursor: not-allowed;
}
</style>
