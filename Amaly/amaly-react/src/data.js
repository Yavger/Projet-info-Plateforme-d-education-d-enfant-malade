export const lessons = [
  {
    "id": "moon",
    "title": "Destination : la Lune !",
    "subject": "Sciences",
    "time": 5,
    "kind": "video",
    "desc": "Pourquoi la Lune change-t-elle de forme ? Observe et mène l’enquête."
  },
  {
    "id": "pizza",
    "title": "La pizza des fractions",
    "subject": "Maths",
    "time": 8,
    "kind": "game",
    "desc": "Un demi, un quart… Partage une pizza et joue avec les fractions."
  },
  {
    "id": "lighthouse",
    "title": "Le mystère du phare",
    "subject": "Français",
    "time": 10,
    "kind": "reading",
    "desc": "Une lumière dans la nuit, un petit bateau… À toi de lire la suite."
  }
];
export const levels = ["3e année primaire", "4e année primaire", "5e année primaire", "6e année primaire"];
export function answerQuestion(question) {
  if (/fraction|pizza|demi|quart/i.test(question)) return "Une fraction représente une ou plusieurs parts égales d’un tout. 🍕\nSi une pizza est découpée en 4 parts égales, une part vaut 1/4. Deux parts valent 2/4, soit 1/2 : la moitié !";
  if (/lune|soleil/i.test(question)) return "La Lune est éclairée par le Soleil. En tournant autour de la Terre, elle nous montre différentes portions de sa partie éclairée. C’est pour cela qu’elle semble changer de forme.";
  if (/phare|faisceau/i.test(question)) return "Un faisceau lumineux est un ensemble de rayons de lumière dirigés dans une même direction. Celui du phare aide les marins à se repérer.";
  return "Dans cette démo, je peux expliquer les fractions, les phases de la Lune et le mot « faisceau ». Pour le reste, garde ta question pour ton enseignant : elle mérite une vraie réponse !";
}
