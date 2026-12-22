import {SmartSearch} from "../static/js/serch.js"

const PIECE_SETS = [
    "3d_chesskid", "3d_plastic", "3d_staunton", "3d_wood",
    "8_bit", "8qetl", "alpha", "bases", "book", "bubblegum",
    "ca09k", "cases", "chess_1Kbyte_gambit", "chess_kaneo",
    "chess_kaneo_midnight", "chess_maestro_bw", "classic", "club",
    "condal", "dash", "ejgfv", "game_room", "glass", "gothic",
    "graffiti", "icy_sea", "light", "lolz", "luca", "marble",
    "maya", "metal", "modern", "nature", "neo_wood", "neon",
    "newspaper", "ocean", "sky", "space", "tigers", "tournament",
    "vintage", "wood", "sittuyin_black_red", "sittuyin_green_red"
];

const pieceSearch = new SmartSearch(PIECE_SETS);

console.log(pieceSearch.search("d"))