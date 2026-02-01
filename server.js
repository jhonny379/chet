const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');

const app = express();
const PORT = 3000;
const SECRET_KEY = 'acorda-brasil-secret-key'; // Em produção, usar variável de ambiente

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configuração do Multer para upload de imagens
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage: storage });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Middleware de Autenticação
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
}

// Rota de Registro
app.post('/api/register', upload.single('photo'), (req, res) => {
    const { name, email, password } = req.body;
    const photo_url = req.file ? '/uploads/' + req.file.filename : null;

    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
    }

    const hashedPassword = bcrypt.hashSync(password, 8);
    const id = uuidv4();

    const stmt = db.prepare('INSERT INTO users (id, name, email, password, photo_url) VALUES (?, ?, ?, ?, ?)');
    stmt.run(id, name, email, hashedPassword, photo_url, function(err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ error: 'Email já cadastrado.' });
            }
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Usuário registrado com sucesso!' });
    });
    stmt.finalize();
});

// Rota de Login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    db.get('SELECT * FROM users WHERE email = ?', [email], (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.status(400).json({ error: 'Usuário não encontrado.' });

        const validPassword = bcrypt.compareSync(password, user.password);
        if (!validPassword) return res.status(400).json({ error: 'Senha incorreta.' });
        if (!user.approved) return res.status(400).json({ error: 'Acesso pendente de liberação.' });

        const token = jwt.sign({ id: user.id, name: user.name, photo_url: user.photo_url }, SECRET_KEY, { expiresIn: '24h' });

        // Robô inteligente comenta ao fazer login (simulação)
        triggerBotComment(user.name);

        res.json({ token, user: { id: user.id, name: user.name, photo_url: user.photo_url } });
    });
});

// Rota para pegar mensagens
app.get('/api/messages', authenticateToken, (req, res) => {
    db.all('SELECT * FROM messages ORDER BY created_at ASC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Rota para enviar mensagem
app.post('/api/messages', authenticateToken, (req, res) => {
    const { content } = req.body;
    const { id, name, photo_url } = req.user;
    const msgId = uuidv4();

    const stmt = db.prepare('INSERT INTO messages (id, user_id, user_name, user_photo, content) VALUES (?, ?, ?, ?, ?)');
    stmt.run(msgId, id, name, photo_url, content, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: msgId, user_id: id, user_name: name, user_photo: photo_url, content, created_at: new Date() });
    });
    stmt.finalize();
});

// Rota para salvar dados do questionário
app.post('/api/quiz', (req, res) => {
    const { answers, correct_count, traps_hit, reason, meaning, agree, passed, email } = req.body || {};
    const id = uuidv4();
    const payloadAnswers = JSON.stringify(Object.assign({ email: email || null }, answers || []));
    const stmt = db.prepare('INSERT INTO quiz_attempts (id, answers, correct_count, traps_hit, reason, meaning, agree, passed) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    stmt.run(
        id,
        payloadAnswers,
        Number(correct_count || 0),
        Number(traps_hit || 0),
        String(reason || ''),
        String(meaning || ''),
        agree ? 1 : 0,
        passed ? 1 : 0,
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id });
        }
    );
    stmt.finalize();
});

// Painel Admin: listar pendentes com dados de questionário
app.get('/api/admin/pending', (req, res) => {
    db.all('SELECT id, name, email, photo_url, approved FROM users WHERE approved = 0', [], (err, users) => {
        if (err) return res.status(500).json({ error: err.message });
        const results = [];
        let remaining = users.length;
        if (remaining === 0) return res.json([]);
        users.forEach(u => {
            db.get("SELECT * FROM quiz_attempts WHERE answers LIKE ? ORDER BY created_at DESC LIMIT 1", [`%${u.email}%`], (e2, qa) => {
                results.push({
                    user: u,
                    quiz: qa || null
                });
                remaining--;
                if (remaining === 0) res.json(results);
            });
        });
    });
});

// Painel Admin: aprovar usuário
app.post('/api/admin/approve', (req, res) => {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ error: 'Email é obrigatório' });
    const stmt = db.prepare('UPDATE users SET approved = 1 WHERE email = ?');
    stmt.run(email, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Usuário aprovado', changed: this.changes });
    });
    stmt.finalize();
});

// Status de aprovação por email
app.get('/api/status', (req, res) => {
    const email = req.query.email;
    if (!email) return res.status(400).json({ error: 'Email é obrigatório' });
    db.get('SELECT approved FROM users WHERE email = ?', [email], (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.json({ approved: false });
        res.json({ approved: !!user.approved });
    });
});

// Função do Robô
function triggerBotComment(userName) {
    const botId = 'bot-001';
    const botName = 'Acorda Brasil Bot';
    const botPhoto = 'https://ui-avatars.com/api/?name=Bot&background=0D8ABC&color=fff'; // Avatar genérico
    const msgId = uuidv4();
    
    const messages = [
        `Bem-vindo(a) ao front, ${userName}! A luta continua.`,
        `Olá ${userName}, importante ter você aqui no Acorda Brasil.`,
        `${userName} acabou de chegar. Vamos fortalecer nossa união!`,
        `Atenção patriota ${userName}, confira os últimos avisos no topo.`
    ];

    const randomMsg = messages[Math.floor(Math.random() * messages.length)];

    // Pequeno delay para parecer natural
    setTimeout(() => {
        const stmt = db.prepare('INSERT INTO messages (id, user_id, user_name, user_photo, content, is_bot) VALUES (?, ?, ?, ?, ?, 1)');
        stmt.run(msgId, botId, botName, botPhoto, randomMsg, (err) => {
            if (err) console.error('Erro no bot:', err);
        });
        stmt.finalize();
    }, 2000);
}

if (process.env.VERCEL) {
    module.exports = app;
} else {
    app.listen(PORT, () => {
        console.log(`Servidor rodando na porta ${PORT}`);
    });
}
