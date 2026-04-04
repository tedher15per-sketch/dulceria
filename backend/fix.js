const { Client } = require('pg'); 
const client = new Client({ user: 'postgres', host: 'localhost', database: 'dulceria', password: 'admin', port: 5432 }); 
client.connect().then(async () => { 
  try { 
    await client.query("UPDATE users SET password = $1 WHERE email = 'admin@dulceria.com'", ['$2a$10$ersLuwvbRAk8VeaEqVBsf.Na4iMFrj9mPI./5cLQCD68UBLMF074K']); 
    console.log('Password fixed!'); 
  } catch(e) { 
    console.error('SQL ERROR:', e.message); 
  } 
  client.end(); 
});
