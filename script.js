let compteur =0;
const affichage = document.getElementById("counter");
const btnPlus = document.getElementById("btnPlus");
const btnMoins = document.getElementById("btnMoins");
const btnReset = document.getElementById("btnReset");

function updateAffichage(){
    affichage.textContent = compteur;
    localStorage.setItem("compteur", compteur);

    affichage.classList.add("active");
    setTimeout(()=>{
        affichage.classList.remove("active");
    }, 200);
}

if (localStorage.getItem("compteur")) {
    compteur = Number(localStorage.getItem("compteur"));
    updateAffichage();
}

btnPlus.addEventListener("click", function() {
    compteur++;
    updateAffichage()
});
btnMoins.addEventListener("click", function() {
    if (compteur > 0) {
        compteur--;
        updateAffichage();
    }
});
btnReset.addEventListener("click", function(){
    compteur = 0;
    updateAffichage();
});
const toggleMode = document.getElementById("toggleMode");

toggleMode.addEventListener("click", function (){
    document.body.classList.toggle("dark-mode");
});