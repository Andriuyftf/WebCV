const restify = require('restify');
const path = require('node:path');
const { mkdir, appendFile } = require('node:fs/promises');
const { randomUUID } = require('node:crypto');

const server = restify.createServer();
const publicDir = path.join(__dirname, 'public');
const dataDir = path.join(__dirname, 'data');

server.use(restify.plugins.bodyParser({
    maxBodySize: 10 * 1024
}));

server.get('/*', restify.plugins.serveStaticFiles(publicDir));

server.post('/api/contact', async (req, res) => {
    const body = req.body;

    if (!req.is('application/json') || !body ||
        typeof body !== 'object' || Array.isArray(body)) {
        return res.send(400, {
            ok: false,
            error: 'JSON object required.'
        });
    }

    let { name, email, subject, message, phone = '' } = body;

    if ([name, email, subject, message, phone].some(
        value => typeof value !== 'string'
    )) {
        return res.send(400, {
            ok: false,
            error: 'All fields must be strings.'
        });
    }

    if (phone.length > 40 || !/^[0-9+() -]*$/.test(phone)) {
        return res.send(400, {
            ok: false,
            error: 'Invalid phone number.'
        });
    }

    name = name.trim();
    email = email.trim();
    subject = subject.trim();
    message = message.trim();
    phone = phone.trim();

    if (!name || !email || !subject || !message) {
        return res.send(400, {
            ok: false,
            error: 'Required fields are empty.'
        });
    }

    if (name.length > 100 || email.length > 254 ||
        subject.length > 150 || message.length > 3000) {
        return res.send(400, {
            ok: false,
            error: 'Field is too long.'
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.send(400, {
            ok: false,
            error: 'Invalid email address.'
        });
    }

    const record = {
        id: randomUUID(),
        createdAt: new Date().toISOString(),
        name, email, subject, message, phone
    };

    try {
        await mkdir(dataDir, { recursive: true });

        await appendFile(
            path.join(dataDir, 'feedback.jsonl'),
            JSON.stringify(record) + '\n',
            'utf8'
        );

        res.send(201, {
            ok: true,
            message: 'Feedback saved.',
            id: record.id
        });

    } catch (error) {
        console.error(error);

        res.send(500, {
            ok: false,
            error: 'Could not save feedback.'
        });
    }
});

server.listen(3000, '0.0.0.0', () => {
    console.log('Server started: http://localhost:3000');
});