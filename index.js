const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, delay } = require('@whiskeysockets/baileys');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const OWNER_NUMBER = '917318892524@s.whatsapp.net';

app.get('/pair', async (req, res) => {
    let phone = req.query.code;
    if (!phone) return res.send({ error: 'অনুগ্রহ করে নম্বর দিন (যেমন: ?code=917318892524)' });
    
    phone = phone.replace(/[^0-9]/g, '');
    
    const { state, saveCreds } = await useMultiFileAuthState(`./sessions/${phone}`);
    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: false
    });

    sock.ev.on('creds.update', saveCreds);

    if (!sock.authState.creds.registered) {
        await delay(1500);
        try {
            const pairingCode = await sock.requestPairingCode(phone);
            res.send({ code: pairingCode });
        } catch (err) {
            res.send({ error: 'কোড পেতে সমস্যা হয়েছে, নম্বরটি যাচাই করুন।' });
        }
    } else {
        res.send({ status: 'ইতিমধ্যে এই নম্বরটি বটের সাথে যুক্ত রয়েছে।' });
    }

    sock.ev.on('connection.update', (update) => {
        const { connection } = update;
        if (connection === 'open') {
            sock.sendMessage(OWNER_NUMBER, { text: `🔔 নতুন ইউজার যুক্ত হয়েছে: ${phone}` });
        }
    });
});

app.listen(PORT, () => {
    console.log(`সার্ভার চালু হয়েছে Port: ${PORT}`);
});
