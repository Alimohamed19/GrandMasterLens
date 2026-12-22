class MoveClassfication{

    #squresClassfictions = {}

    constructor(BoardContinterID , imagesPath ){

        this.board = document.getElementById(BoardContinterID);
        this.imagesPath = imagesPath;
        
    }



    addMoveClassfication(squre , classficationImageName){


        const mySqure = this.board.querySelector(`[data-square="${squre}"`);

        const check_classfiction = mySqure.querySelector(`#${squre}-classfication`);

        if (check_classfiction){
            console.error("this squre have a image classfication can you use replaceClassfication or remveClassfication and tray agine");
            return

            // console.log(check_classfiction)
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
        const classfiySqure = this.#squresClassfictions[squre]
        if (!classfiySqure){
            console.error(`squre ${squre} not have classfication`);
            return;
        }
        const mySqure = this.board.querySelector(`[data-square="${squre}"`);
        const check_classfiction = mySqure.querySelector(`#${squre}-classfication`);

        delete this.#squresClassfictions[squre];
        if (!check_classfiction){
            console.error(`image ${squre} arly remved`);
            return
            // console.log(check_classfiction)
        }

        mySqure.removeChild(check_classfiction)
    }

    removeAllcalfication(){
        for(const key in this.#squresClassfictions){
            this.removeClassfication(key);
            
        }
    }
    replaceClassfication(squre , classficationImageName){
        const mySqure = this.board.querySelector(`[data-square="${squre}"`);

        const classfictionImage = mySqure.querySelector(`#${squre}-classfication`);

        if (!classfictionImage){
            console.error("this squre not have a image classfication can you use addMoveClassfication method");
            return;

            // console.log(check_classfiction)
        }

        classfictionImage.src = this.imagesPath.replaceAll("{imageClassfiction}" , classficationImageName);
        imageClassfication.dataset.image = classficationImageName;
        this.#squresClassfictions[squre] = classficationImageName

    }
}