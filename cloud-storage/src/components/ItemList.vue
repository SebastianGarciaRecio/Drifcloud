<script setup>
import { onMounted, watch, ref, computed } from "vue";
import { useFoldersStore } from "../store/folders";
import { useFilesStore } from "../store/files";

const props = defineProps({
    folderId: { type: Number, default: null },
    showTrash: { type: Boolean, default: false },
});

const emit = defineEmits(["open-folder", "refresh"]);

const folderStore = useFoldersStore();
const filesStore = useFilesStore();

const openMenuId = ref(null);
const editingId = ref(null);
const editingName = ref("");
const editingType = ref("");

const loadContents = async (folderId) => {
    if (folderId) {
        await folderStore.fetchFolderContents(folderId);
    }
};

onMounted(() => {
    loadContents(props.folderId);
});

watch(() => props.folderId, (newId) => {
    loadContents(newId);
});

const openFolder = (folder) => {
    emit("open-folder", { folderId: folder.id, isTrash: props.showTrash });
};

const toggleMenu = (id, event) => {
    event.stopPropagation();
    openMenuId.value = openMenuId.value === id ? null : id;
};

const closeMenu = () => {
    openMenuId.value = null;
};

const startEdit = (item, type, event) => {
    event.stopPropagation();
    editingId.value = type === "folder" ? item.id : item.ID;
    editingType.value = type;
    editingName.value = item.name;
    openMenuId.value = null;
};

const cancelEdit = () => {
    editingId.value = null;
    editingType.value = "";
    editingName.value = "";
};

const saveEdit = async () => {
    if (!editingName.value.trim()) return;
    try {
        if (editingType.value === "folder") {
            await folderStore.renameFolder(editingId.value, editingName.value.trim());
        } else {
            await filesStore.renameFile(editingId.value, editingName.value.trim());
        }
        await loadContents(props.folderId);
        emit("refresh");
    } catch (e) {
        console.error("Error renaming:", e);
    }
    cancelEdit();
};

const handleDelete = async (item, type, event) => {
    event.stopPropagation();
    openMenuId.value = null;
    try {
        if (type === "folder") {
            await folderStore.moveFolderToTrash(item.id);
        } else {
            await filesStore.moveFileToTrash(item.ID);
        }
        await loadContents(props.folderId);
        emit("refresh");
    } catch (e) {
        console.error("Error moving to trash:", e);
    }
};

const handleDownload = async (item, type, event) => {
    event.stopPropagation();
    openMenuId.value = null;
    try {
        if (type === "folder") {
            await folderStore.downloadFolder(item.id);
        } else {
            await filesStore.downloadFile(item.ID);
        }
    } catch (e) {
        console.error("Error downloading:", e);
    }
};

const handleRestore = async (item, type, event) => {
    event.stopPropagation();
    openMenuId.value = null;
    try {
        if (type === "folder") {
            await folderStore.restoreFolder(item.id);
        } else {
            await filesStore.restoreFile(item.ID);
        }
        emit("refresh");
    } catch (e) {
        console.error("Error restoring:", e);
    }
};

const handlePermanentDelete = async (item, type, event) => {
    event.stopPropagation();
    openMenuId.value = null;
    try {
        if (type === "folder") {
            await folderStore.permanentDeleteFolder(item.id);
        } else {
            await filesStore.permanentDeleteFile(item.ID);
        }
        emit("refresh");
    } catch (e) {
        console.error("Error permanent deleting:", e);
    }
};

const getFileIcon = (fileType) => {
    const icons = { image: "🖼️", video: "🎥", document: "📄", default: "📄" };
    return icons[fileType] || icons.default;
};

const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const displayFolders = computed(() => {
    if (props.showTrash) {
        if (!props.folderId) return folderStore.trashFolders;
        return folderStore.subfolders.filter(f => f.papelera === 'Si');
    }
    return folderStore.subfolders.filter(f => f.papelera !== 'Si');
});
const displayFiles = computed(() => {
    if (props.showTrash) {
        if (!props.folderId) return folderStore.trashFiles;
        return folderStore.files.filter(f => f.papelera === 'Si');
    }
    return folderStore.files.filter(f => f.papelera !== 'Si');
});
const totalItems = computed(() => displayFolders.value.length + displayFiles.value.length);
</script>

<template>
    <div class="item-list" @click="closeMenu">
        <div v-if="folderStore.error" class="error-message">
            <svg class="error-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>{{ folderStore.error }}</span>
        </div>

        <div v-else-if="folderStore.loading && !folderStore.currentFolder" class="loading-message">
            <div class="spinner"></div>
            <span>Cargando contenidos...</span>
        </div>

        <div v-else class="content">
            <div v-if="showTrash" class="header">
                <div class="breadcrumb">
                    <svg class="trash-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                    <h1>{{ folderStore.currentFolder?.name || 'Papelera' }}</h1>
                </div>
                <div class="info">
                    <span class="count" v-if="totalItems">{{ totalItems }} elementos</span>
                </div>
            </div>

            <div v-else-if="folderStore.currentFolder" class="header">
                <div class="breadcrumb">
                    <span class="folder-icon">📁</span>
                    <h1>{{ folderStore.currentFolder.name }}</h1>
                </div>
                <div class="info">
                    <span class="count" v-if="totalItems">{{ totalItems }} elementos</span>
                </div>
            </div>

            <ul class="items-list">
                <li v-for="folder in displayFolders" :key="folder.id" class="item folder-item" @click="openFolder(folder)">
                    <span class="item-icon">📁</span>
                    <div class="item-info">
                        <template v-if="editingId === folder.id && editingType === 'folder'">
                            <input v-model="editingName" class="edit-input" @keyup.enter="saveEdit" @keyup.escape="cancelEdit" @click.stop autofocus />
                            <div class="edit-actions">
                                <button class="edit-btn save-btn" @click.stop="saveEdit">✓</button>
                                <button class="edit-btn cancel-btn" @click.stop="cancelEdit">✗</button>
                            </div>
                        </template>
                        <template v-else>
                            <span class="item-name">{{ folder.name }}</span>
                        </template>
                    </div>
                    <span class="arrow">›</span>
                    <div class="menu-container" @click.stop>
                        <button class="menu-trigger" @click="toggleMenu('f' + folder.id, $event)">···</button>
                        <div v-if="openMenuId === 'f' + folder.id" class="dropdown-menu">
                            <template v-if="showTrash">
                                <button class="dropdown-item" @click="handleRestore(folder, 'folder', $event)">↩️ Restaurar</button>
                                <button class="dropdown-item danger" @click="handlePermanentDelete(folder, 'folder', $event)">🗑️ Eliminar permanentemente</button>
                            </template>
                            <template v-else>
                                <button class="dropdown-item danger" @click="handleDelete(folder, 'folder', $event)">🗑️ Eliminar</button>
                                <button class="dropdown-item" @click="startEdit(folder, 'folder', $event)">✏️ Editar</button>
                                <button class="dropdown-item" @click="handleDownload(folder, 'folder', $event)">⬇️ Descargar</button>
                            </template>
                        </div>
                    </div>
                </li>
                <li v-for="file in displayFiles" :key="file.ID" class="item file-item">
                    <span class="item-icon">{{ getFileIcon(file.type) }}</span>
                    <div class="item-info">
                        <template v-if="editingId === file.ID && editingType === 'file'">
                            <input v-model="editingName" class="edit-input" @keyup.enter="saveEdit" @keyup.escape="cancelEdit" @click.stop autofocus />
                            <div class="edit-actions">
                                <button class="edit-btn save-btn" @click.stop="saveEdit">✓</button>
                                <button class="edit-btn cancel-btn" @click.stop="cancelEdit">✗</button>
                            </div>
                        </template>
                        <template v-else>
                            <span class="item-name">{{ file.name }}</span>
                            <span class="item-meta">{{ file.type }} · {{ formatFileSize(file.size) }}</span>
                        </template>
                    </div>
                    <div class="menu-container" @click.stop>
                        <button class="menu-trigger" @click="toggleMenu('fi' + file.ID, $event)">···</button>
                        <div v-if="openMenuId === 'fi' + file.ID" class="dropdown-menu">
                            <template v-if="showTrash">
                                <button class="dropdown-item" @click="handleRestore(file, 'file', $event)">↩️ Restaurar</button>
                                <button class="dropdown-item danger" @click="handlePermanentDelete(file, 'file', $event)">🗑️ Eliminar permanentemente</button>
                            </template>
                            <template v-else>
                                <button class="dropdown-item danger" @click="handleDelete(file, 'file', $event)">🗑️ Eliminar</button>
                                <button class="dropdown-item" @click="startEdit(file, 'file', $event)">✏️ Editar</button>
                                <button class="dropdown-item" @click="handleDownload(file, 'file', $event)">⬇️ Descargar</button>
                            </template>
                        </div>
                    </div>
                </li>
            </ul>

            <div v-if="!displayFolders.length && !displayFiles.length" class="empty-state">
                <template v-if="showTrash">
                    <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                    <h3>La papelera está vacía</h3>
                    <p>Los elementos eliminados aparecerán aquí</p>
                </template>
                <template v-else>
                    <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
                        <polyline points="13 2 13 9 20 9"></polyline>
                    </svg>
                    <h3>Esta carpeta está vacía</h3>
                    <p>Sube archivos para comenzar</p>
                </template>
            </div>
        </div>
    </div>
</template>

<style scoped>
.item-list {
    display: flex;
    flex-direction: column;
    height: 100%;
    color: var(--text-primary);
}

.loading-message {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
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

.error-message {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin: 1.5rem;
    padding: 1rem;
    background: rgba(220, 38, 38, 0.1);
    border: 1px solid rgba(220, 38, 38, 0.3);
    border-radius: 6px;
    color: #ef4444;
}

.error-icon { width: 20px; height: 20px; flex-shrink: 0; }

.content {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow-y: auto;
    padding: 2rem;
}

.header {
    margin-bottom: 2rem;
    padding-bottom: 1.5rem;
    border-bottom: 1px solid var(--border);
}

.breadcrumb {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 0.5rem;
}

.folder-icon { font-size: 1.5rem; }

.trash-header-icon { width: 28px; height: 28px; color: #ef4444; }

.header h1 {
    margin: 0;
    font-size: 1.75rem;
    font-weight: 700;
    color: var(--text-primary);
}

.info { display: flex; gap: 1rem; margin-top: 0.75rem; }
.count { font-size: 0.875rem; color: var(--text-secondary); }

.items-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.item {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1rem;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    border-radius: 6px;
    transition: all 0.2s ease;
}

.item:hover { background: var(--bg); border-color: var(--accent); }

.folder-item { cursor: pointer; }
.folder-item:hover { border-color: var(--accent); }

.item-icon { font-size: 1.25rem; flex-shrink: 0; }

.item-info {
    display: flex;
    flex-direction: column;
    flex: 1;
    gap: 0.25rem;
    min-width: 0;
}

.item-name { font-weight: 500; word-break: break-word; color: var(--text-primary); }
.item-meta { font-size: 0.8rem; color: var(--text-secondary); }
.folder-item .item-name { color: var(--accent-hover); }

.arrow {
    font-size: 1.5rem;
    color: var(--text-secondary);
    flex-shrink: 0;
    transition: transform 0.2s;
}

.folder-item:hover .arrow { transform: translateX(4px); color: var(--accent); }

/* MENU */
.menu-container { position: relative; flex-shrink: 0; }

.menu-trigger {
    background: none;
    border: 1px solid transparent;
    color: var(--text-secondary);
    font-size: 1.2rem;
    font-weight: 700;
    letter-spacing: 2px;
    padding: 0.25rem 0.5rem;
    border-radius: 4px;
    cursor: pointer;
    line-height: 1;
    transition: all 0.15s;
}

.menu-trigger:hover {
    background: var(--bg);
    border-color: var(--border);
    color: var(--text-primary);
}

.dropdown-menu {
    position: absolute;
    right: 0;
    top: 100%;
    min-width: 160px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: 8px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.4);
    z-index: 100;
    padding: 0.375rem;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.dropdown-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    background: none;
    border: none;
    color: var(--text-primary);
    font-size: 0.875rem;
    border-radius: 4px;
    cursor: pointer;
    white-space: nowrap;
    text-align: left;
    width: 100%;
}

.dropdown-item:hover { background: var(--bg-elevated); }
.dropdown-item.danger { color: #ef4444; }
.dropdown-item.danger:hover { background: rgba(220,38,38,0.1); }

/* EDIT */
.edit-input {
    background: var(--bg);
    border: 1px solid var(--accent);
    color: var(--text-primary);
    padding: 0.375rem 0.5rem;
    border-radius: 4px;
    font-size: 0.875rem;
    width: 100%;
    outline: none;
}

.edit-actions { display: flex; gap: 0.25rem; margin-top: 0.25rem; }

.edit-btn {
    width: 24px;
    height: 24px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.75rem;
    display: flex;
    align-items: center;
    justify-content: center;
}

.save-btn { background: #238636; color: white; }
.save-btn:hover { background: #2ea043; }
.cancel-btn { background: var(--border); color: var(--text-primary); }
.cancel-btn:hover { background: var(--text-secondary); }

.empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex: 1;
    gap: 1rem;
    color: var(--text-secondary);
    text-align: center;
}

.empty-icon { width: 64px; height: 64px; opacity: 0.5; }
.empty-state h3 { margin: 0; color: var(--text-primary); font-size: 1.1rem; }
.empty-state p { margin: 0; font-size: 0.875rem; }

::-webkit-scrollbar { width: 8px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }
::-webkit-scrollbar-thumb:hover { background: var(--text-secondary); }
</style>
