const importGamebBtn = document.getElementById("import-game-btn");
const importGame = document.getElementById("import-game");
if (importGamebBtn){
importGamebBtn.addEventListener("click" , (e)=>{
    if (importGame) {
        importGame.hidden = false;
    }
});}

document.getElementById("Import-game-board").addEventListener("click",(e)=>{
    importGamebBtn.click();
});

const close_import_game_btns = document.querySelectorAll(".close-import-game");

close_import_game_btns.forEach(element =>{
    element.addEventListener("click" , (e)=>{
        importGame.hidden = true;
        if (element.dataset.cansel === "cansel") {
            document.getElementById("Game-pgn").value = "";
        }
    });
});