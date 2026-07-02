import { createRouter, createWebHistory } from "vue-router";
import home from "../view/home.vue";
import login from "../view/login.vue";
import register from "../view/register.vue";
import dashboard from "../view/dashboard.vue";
import joinFolder from "../view/join-folder.vue";

const router = createRouter({

    history: createWebHistory(),
    routes: [
        {
            path: "/",
            name: "Home",
            component: home
        },
        {
            path: "/login",
            name: "Login",
            component: login
        },
        {
            path: "/register",
            name: "Register",
            component: register
        },
        {
            path: "/dashboard",
            name: "Dashboard",
            component: dashboard
        },
        {
            path: "/join-folder",
            name: "JoinFolder",
            component: joinFolder
        }
    ]
});

export default router;
