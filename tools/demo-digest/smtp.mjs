// Small SMTP client with Node built-ins only (no nodemailer).
// Supports port 465 (implicit TLS), port 587 (STARTTLS) and plain SMTP with AUTH LOGIN.
import net from 'node:net';
import tls from 'node:tls';
import { randomUUID } from 'node:crypto';

export function smtpConfig(env) {
  const host = (env.SMTP_HOST || '').trim();
  const portRaw = (env.SMTP_PORT || '').trim();
  const user = env.SMTP_USER || '';
  const pass = env.SMTP_PASS || '';
  const to = (env.DIGEST_TO || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!host || !portRaw || !user || !pass || !to.length) return null;
  const port = Number(portRaw);
  if (!Number.isInteger(port) || port <= 0) return null;
  const secure = env.SMTP_SECURE ? env.SMTP_SECURE === 'true' : port === 465;
  const fromRaw = (env.SMTP_FROM || '').trim();
  const fromMatch = fromRaw.match(/<([^>]+)>/);
  const from = fromMatch ? fromMatch[1].trim() : fromRaw || user;
  return { host, port, user, pass, to, from, secure };
}

function openSocket({ host, port, secure }) {
  return new Promise((resolve, reject) => {
    const socket = secure ? tls.connect({ host, port, servername: host }) : net.connect({ host, port });
    const onError = (err) => reject(err);
    socket.once('error', onError);
    socket.once(secure ? 'secureConnect' : 'connect', () => {
      socket.removeListener('error', onError);
      socket.setTimeout(25000, () => socket.destroy(new Error('SMTP timed out')));
      resolve(socket);
    });
  });
}

class Session {
  constructor(socket) {
    this.buf = '';
    this.lines = [];
    this.wake = null;
    this.error = null;
    this.closed = false;
    this.attach(socket);
  }

  attach(socket) {
    this.socket = socket;
    socket.setEncoding('utf8');
    socket.on('data', (chunk) => {
      this.buf += chunk;
      let i;
      while ((i = this.buf.indexOf('\n')) !== -1) {
        this.lines.push(this.buf.slice(0, i).replace(/\r$/, ''));
        this.buf = this.buf.slice(i + 1);
      }
      this.poke();
    });
    socket.on('error', (err) => {
      this.error = err;
      this.poke();
    });
    socket.on('close', () => {
      this.closed = true;
      this.poke();
    });
  }

  poke() {
    if (!this.wake) return;
    const w = this.wake;
    this.wake = null;
    w();
  }

  detach() {
    this.socket.removeAllListeners('data');
    this.socket.removeAllListeners('error');
    this.socket.removeAllListeners('close');
  }

  nextLine() {
    return new Promise((resolve, reject) => {
      const check = () => {
        if (this.lines.length) return resolve(this.lines.shift());
        if (this.error) return reject(this.error);
        if (this.closed) return reject(new Error('SMTP connection closed unexpectedly'));
        this.wake = check;
      };
      check();
    });
  }

  async readReply() {
    const lines = [];
    for (;;) {
      const line = await this.nextLine();
      lines.push(line);
      const m = /^(\d{3})([ -]?)/.exec(line);
      if (!m) throw new Error('Bad SMTP reply: ' + line);
      if (m[2] !== '-') return { code: Number(m[1]), text: lines.join('\n') };
    }
  }

  async cmd(line, expect) {
    this.socket.write(line + '\r\n');
    const reply = await this.readReply();
    if (expect && !expect.includes(reply.code)) {
      throw new Error('SMTP error after ' + line.split(' ')[0] + ': ' + reply.text);
    }
    return reply;
  }
}

function base64Lines(text) {
  const b64 = Buffer.from(text, 'utf8').toString('base64');
  return b64.replace(/.{1,76}/g, '$&\r\n').replace(/\r\n$/, '');
}

function encodeWord(text) {
  // Keep ASCII subjects as-is; encode anything else as RFC 2047 UTF-8.
  if (/^[\x20-\x7e]*$/.test(text)) return text;
  return '=?UTF-8?B?' + Buffer.from(text, 'utf8').toString('base64') + '?=';
}

function buildMessage({ from, to, subject, text, html, date, host }) {
  const boundary = 'digest_' + randomUUID().replace(/-/g, '');
  const domain = (from.split('@')[1] || 'localhost').replace(/[^a-z0-9.-]/gi, '') || 'localhost';
  const headers = [
    'From: ' + from,
    'To: ' + to.join(', '),
    'Subject: ' + encodeWord(subject),
    'Date: ' + date.toUTCString(),
    'Message-ID: <' + randomUUID() + '@' + domain + '>',
    'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary="' + boundary + '"',
  ];
  const body = [
    '--' + boundary,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    base64Lines(text),
    '--' + boundary,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    base64Lines(html),
    '--' + boundary + '--',
  ];
  return headers.join('\r\n') + '\r\n\r\n' + body.join('\r\n') + '\r\n';
}

export async function sendMail({ config, subject, text, html, now = new Date() }) {
  const { host, port, user, pass, from, to, secure } = config;
  const socket = await openSocket({ host, port, secure });
  let session = new Session(socket);
  try {
    let greeting = await session.readReply();
    if (greeting.code !== 220) throw new Error('SMTP greeting failed: ' + greeting.text);

    await session.cmd('EHLO digester.local', [250]);

    if (!secure) {
      const starttls = await session.cmd('STARTTLS', [220, 502]);
      if (starttls.code === 220) {
        session.detach();
        const secured = await new Promise((resolve, reject) => {
          const tlsSocket = tls.connect({ socket, servername: host }, () => resolve(tlsSocket));
          tlsSocket.once('error', reject);
        });
        tlsSocketSetTimeout(secured);
        session = new Session(secured);
        await session.cmd('EHLO digester.local', [250]);
      }
    }

    await session.cmd('AUTH LOGIN', [334]);
    await session.cmd(Buffer.from(user, 'utf8').toString('base64'), [334]);
    await session.cmd(Buffer.from(pass, 'utf8').toString('base64'), [235]);

    await session.cmd('MAIL FROM:<' + from + '>', [250]);
    for (const rcpt of to) await session.cmd('RCPT TO:<' + rcpt + '>', [250, 251]);
    await session.cmd('DATA', [354]);

    const message = buildMessage({ from, to, subject, text, html, date: now, host });
    const stuffed = message
      .split('\r\n')
      .map((line) => (line.startsWith('.') ? '.' + line : line))
      .join('\r\n');
    session.socket.write(stuffed + '\r\n.\r\n');
    const done = await session.readReply();
    if (done.code !== 250) throw new Error('SMTP did not accept the message: ' + done.text);

    try {
      await session.cmd('QUIT', [221]);
    } catch {
      // The message is already accepted; a failed QUIT is not an error.
    }
  } finally {
    try {
      session.socket.end();
    } catch {
      // ignore close errors
    }
  }
}

function tlsSocketSetTimeout(socket) {
  socket.setTimeout(25000, () => socket.destroy(new Error('SMTP timed out')));
}
