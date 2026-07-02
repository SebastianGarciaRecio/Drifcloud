<script setup>
import Header from "./components/header.vue";
</script>

<template>
  <Header />
  <router-view />
</template>

<style>
:root {
  --bg: #0d1117;
  --bg-surface: #161b22;
  --bg-elevated: #1c2330;
  --border: #232b3a;
  --text-primary: #e6edf3;
  --text-secondary: #8b98a8;
  --accent: #1f6feb;
  --accent-hover: #388bfd;
  --accent-pressed: #1158c7;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--text-primary);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  font-size: 14px;
}


</style>