class MoveClassfication{

    #squresClassfictions = {}

    constructor(BoardContinterID , imagesPath ){

        this.board = document.getElementById(BoardContinterID);
        this.imagesPath = imagesPath;
        
    }



    addMoveClassfication(squre , classficationImageName){

        if (!/^[a-h][1-8]$/.test(squre)) {
            throw new Error(`Invalid chess square: "${squre}".`);
        }
        const mySqure = this.board.querySelector(`[data-square="${squre}"]`);
        if (!mySqure) {
            throw new Error(`Chess square "${squre}" was not found.`);
        }
        const check_classfiction = mySqure.querySelector(`#${squre}-classfication`);

        if (check_classfiction){
            this.replaceClassfication(squre, classficationImageName);
            return;
        }


        const imageClassfication = document.createElement("img");
        imageClassfication.src = this.imagesPath.replaceAll("{imageClassfiction}" , classficationImageName);
        imageClassfication.style.zIndex = "100000";
        imageClassfication.style.position = "absolute";
        imageClassfication.style.width = "25px";
        imageClassfication.style.right = "-5px";
        imageClassfication.style.top = "-5px" ;
        imageClassfication.style.userSelect  = 'none'
        imageClassfication.draggable = false;
        imageClassfication.id = `${squre}-classfication`;
        imageClassfication.dataset.image = classficationImageName;
        mySqure.appendChild(imageClassfication)
        this.#squresClassfictions[squre] = classficationImageName
        
    }

    removeClassfication(squre){
        const mySqure = this.board.querySelector(`[data-square="${squre}"]`);
        const check_classfiction = mySqure.querySelector(`#${squre}-classfication`);

        delete this.#squresClassfictions[squre];
        if (!check_classfiction){
            return;
        }

        mySqure.removeChild(check_classfiction)
    }

    removeAllcalfication(){
        for(const key in this.#squresClassfictions){
            this.removeClassfication(key);
            
        }
    }
    replaceClassfication(squre , classficationImageName){
        const mySqure = this.board.querySelector(`[data-square="${squre}"]`);
        if (!mySqure) {
            throw new Error(`Chess square "${squre}" was not found.`);
        }

        const classfictionImage = mySqure.querySelector(`#${squre}-classfication`);

        if (!classfictionImage){
            this.addMoveClassfication(squre, classficationImageName);
            return;
        }

        classfictionImage.src = this.imagesPath.replaceAll("{imageClassfiction}" , classficationImageName);
        classfictionImage.dataset.image = classficationImageName;
        this.#squresClassfictions[squre] = classficationImageName

    }
}