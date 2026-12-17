import {readFileSync} from "node:fs";
import {brotliDecompressSync} from "node:zlib";

// Transcriptions Wikisource repaginées. Les crédits des éditions figurent en dernière page.
const editions = [
  [910000001,"Sciences","Géographie","Histoire d’un ruisseau","Élisée Reclus","💧","#bde8fa"],
  [910000002,"Sciences","Géologie","Histoire d’une montagne","Élisée Reclus","🏔️","#ddd4fd"],
  [910000003,"Sciences","Nature","Souvenirs entomologiques · Première série","Jean-Henri Fabre","🐝","#bde7cd"],
  [910000004,"Histoire","Explorations","Découverte de la Terre","Jules Verne","🧭","#f9d3ac"],
  [910000005,"Histoire","Récit de voyage","Le Tour de la France par deux enfants","G. Bruno","🗺️","#ffe39b"],
  [910000006,"Histoire","Histoire de France","Histoire de France - Cours élémentaire","Ernest Lavisse","🏰","#ffd1cc"],
  [910000007,"Littérature","Roman jeunesse","Les Malheurs de Sophie","Comtesse de Ségur","📚","#ddd7ff"],
  [910000008,"Littérature","Aventure","Le Tour du monde en quatre-vingts jours","Jules Verne","🌍","#c6ecd8"]
];

const pages = new Map();
export const readers = editions.map(([id,category,genre,title,author,art,color])=>{
  const file = new URL("./library-texts/"+id+".json.br",import.meta.url);
  const text = JSON.parse(brotliDecompressSync(readFileSync(file)).toString("utf8"));
  pages.set(id,text);
  const slug = id===910000003 ? "Souvenirs_entomologiques/Série_1" : title.replaceAll(" ","_");
  return {id,category,genre,title,author,art,color,total:text.length,source:"Wikisource",
    sourceUrl:"https://fr.wikisource.org/wiki/"+encodeURI(slug)};
});

export function readerPage(id,n) {
  const body=pages.get(id)?.[n-1];
  return body ? {body} : null;
}
