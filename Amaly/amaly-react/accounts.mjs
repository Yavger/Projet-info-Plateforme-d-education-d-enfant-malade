import {randomInt,randomBytes} from 'node:crypto';

export function credentials(db,body){
  let email=String(body.email??'').trim().toLowerCase();
  if(!email){
    do {email=({student:'el',parent:'pa',teacher:'pr',admin:'ad'})[body.role]+'-'+randomBytes(4).toString('hex')}
    while(db.prepare('SELECT 1 FROM users WHERE email=?').get(email));
  }
  if(!/^[a-z0-9._+-]{2,80}$|^[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(email)||email.length>150)
    throw Error('Identifiant invalide.');
  let password=body.password;
  if(!password){
    const letters='abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
    const chars=Array.from({length:8},(_,i)=>i<4?letters[randomInt(letters.length)]:String(randomInt(10)));
    for(let i=7;i>0;i--){const j=randomInt(i+1);[chars[i],chars[j]]=[chars[j],chars[i]]}
    password=chars.join('');
  }
  if(typeof password!=='string'||password.length!==8||password.match(/[a-z]/gi)?.length!==4||password.match(/[0-9]/g)?.length!==4)
    throw Error('Le mot de passe doit contenir 4 lettres et 4 chiffres.');
  return {email,password};
}
