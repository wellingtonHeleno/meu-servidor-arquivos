const express = require('express');
const fileUpload = require('express-fileupload');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;
const UPLOAD_DIR = path.join(__dirname, 'uploads');


app.use(fileUpload({
    limits: { fileSize: 10 * 1024 * 1024 * 1024 },
    abortOnLimit: true
}));
app.use(express.static('public'));
app.use('/files', express.static(UPLOAD_DIR));

// Função auxiliar para listar pastas e arquivos recursivamente
function getFolderStructure(dir, baseDir = '') {
    let results = {};
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const list = fs.readdirSync(dir, { withFileTypes: true });

    list.forEach(file => {
        const resPath = path.resolve(dir, file.name);
        const relativePath = path.join(baseDir, file.name);

        if (file.isDirectory()) {
            results[file.name] = getFolderStructure(resPath, relativePath);
        }
    });

    return results;
}

// Rota para listar pastas e arquivos de forma estruturada
app.get('/api/structure', (req, res) => {
    try {
        const structure = {};
        if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

        // Lê as pastas principais dentro de uploads
        const items = fs.readdirSync(UPLOAD_DIR, { withFileTypes: true });
        
        // Pasta padrão "Geral" para arquivos soltos na raiz
        structure['Geral'] = [];

        items.forEach(item => {
            if (item.isDirectory()) {
                const subDirPath = path.join(UPLOAD_DIR, item.name);
                const subFiles = fs.readdirSync(subDirPath).filter(f => !fs.statSync(path.join(subDirPath, f)).isDirectory());
                structure[item.name] = subFiles;
            } else {
                structure['Geral'].push(item.name);
            }
        });

        res.json(structure);
    } catch (err) {
        res.status(500).json({ error: 'Erro ao ler estrutura de pastas.' });
    }
});

// Rota para receber o upload (agora suporta escolher a pasta)
app.post('/upload', (req, res) => {
    if (!req.files || Object.keys(req.files).length === 0) {
        return res.status(400).send('Nenhum arquivo enviado.');
    }

    let uploadedFile = req.files.arquivo;
    let targetFolder = req.body.folder || 'Geral';
    
    // Se a pasta não for "Geral", cria o diretório caso não exista
    let uploadPath = UPLOAD_DIR;
    if (targetFolder !== 'Geral') {
        uploadPath = path.join(UPLOAD_DIR, targetFolder);
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
    }


   const ext = path.extname(uploadedFile.name).toLowerCase() || '.bin';
const base = path.basename(uploadedFile.name, path.extname(uploadedFile.name))
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_');
const safeName = `${base || 'arquivo'}${ext}`;
const filePath = path.join(uploadPath, safeName);

    uploadedFile.mv(filePath, function(err) {
        if (err) return res.status(500).send(err);
        res.redirect('/');
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor de arquivos rodando em http://0.0.0.0:${PORT}`);
});
