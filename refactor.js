const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src', 'app');
const envPath = path.join(__dirname, 'src', 'environments', 'environment.ts');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('http://localhost:3001/api')) {
        // Compute relative path
        const relativeEnv = path.relative(path.dirname(fullPath), envPath).replace(/\\/g, '/').replace('.ts', '');
        
        let newContent = content.replace(/'http:\/\/localhost:3001\/api\/([^']+)'/g, "`${environment.apiUrl}/$1`");
        newContent = newContent.replace(/'http:\/\/localhost:3001\/api'/g, 'environment.apiUrl');
        newContent = newContent.replace(/`http:\/\/localhost:3001\/api\/([^`]+)`/g, "`${environment.apiUrl}/$1`");
        
        if (!newContent.includes('import { environment }')) {
          newContent = `import { environment } from '${relativeEnv}';\n${newContent}`;
        }
        
        fs.writeFileSync(fullPath, newContent, 'utf8');
        console.log(`Refactored ${fullPath}`);
      }
    }
  }
}

processDir(srcDir);
console.log('Done!');
