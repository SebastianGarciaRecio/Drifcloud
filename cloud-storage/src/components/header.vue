<script setup></script>

<template>
    <div id="header">
        <div id="logo">
            <a href="/">
                <img src="/logoDrifcloud.png" alt="Logo" />
            </a>
            
        </div>
        <div id="nav-buttons">
            <router-link to="/login" class="btn-nav">Iniciar Sesión</router-link>
            <router-link to="/register" class="btn-nav">Registrarse</router-link>
        </div>
    </div>
</template>

<style scoped>
#header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem 2rem;
    background-color: var(--bg-surface);
    border-bottom: 1px solid var(--border);
}

#logo {
    display: flex;
    align-items: center;
}

#logo img {
    width: 200px;
    height: 50px;
    margin-right: 0.5rem;
    object-fit: cover;
}

#nav-buttons {
    display: flex;
    gap: 1rem;
}

.btn-nav {
    text-decoration: none;
    color: var(--text-primary);
    padding: 0.5rem 1rem;
    border-radius: 4px;
    transition: background-color 0.3s;
    background-color: var(--accent);
}

.btn-nav:hover {
    background-color: var(--accent-hover);
}

</style>

