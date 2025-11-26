// teste-upload.ts
import { readFileSync } from 'fs';
import { bucket } from './lib/firebase-admin'; // ou './lib/firebase-admin' conforme o nome do arquivo

async function main() {
    const buffer = readFileSync('./teste.png');
    const path = `test/${Date.now()}.png`;
    const file = bucket.file(path);

    await file.save(buffer, {
        metadata: { contentType: 'image/png' },
        public: true,
        resumable: false,
    });

    console.log(
        'OK:',
        `https://storage.googleapis.com/${file.bucket.name}/${path}`
    );
}

main().catch((e) => {
    console.error('Erro no teste:', e);
});
