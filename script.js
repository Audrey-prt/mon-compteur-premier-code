let compteur = 0;
let animTimer = null;

const affichage = document.getElementById("counter");
const btnPlus = document.getElementById("btnPlus");
const btnMoins = document.getElementById("btnMoins");
const btnReset = document.getElementById("btnReset");
const toggleMode = document.getElementById("toggleMode");

function safeGet(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function safeSet(key, value) {
    try {
        localStorage.setItem(key, String(value));
    } catch {
        // Ignore storage errors in restricted contexts
    }
}

function updateAffichage(animate = true) {
    affichage.textContent = compteur;
    btnMoins.disabled = compteur <= 0;
    safeSet("compteur", compteur);

    if (animate) {
        affichage.classList.remove("active");
        void affichage.offsetWidth;
        affichage.classList.add("active");
        clearTimeout(animTimer);
        animTimer = setTimeout(() => {
            affichage.classList.remove("active");
        }, 200);
    }
}

function applyDarkMode(isDark) {
    document.body.classList.toggle("dark-mode", isDark);
    toggleMode.setAttribute("aria-pressed", String(isDark));
    toggleMode.textContent = isDark ? "Mode clair" : "Mode sombre";
    safeSet("darkMode", isDark ? "1" : "0");
}

const savedCount = Number(safeGet("compteur"));
if (Number.isFinite(savedCount) && savedCount >= 0) {
    compteur = Math.floor(savedCount);
}
updateAffichage(false);

const savedDark = safeGet("darkMode") === "1";
applyDarkMode(savedDark);

btnPlus.addEventListener("click", () => {
    compteur++;
    updateAffichage();
});

btnMoins.addEventListener("click", () => {
    if (compteur > 0) {
        compteur--;
        updateAffichage();
    }
});

btnReset.addEventListener("click", () => {
    compteur = 0;
    updateAffichage();
});

toggleMode.addEventListener("click", () => {
    applyDarkMode(!document.body.classList.contains("dark-mode"));
});
