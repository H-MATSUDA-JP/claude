const ftp = require('basic-ftp');
const path = require('node:path');
const fs = require('node:fs');
require('dotenv').config();

const games = ['tetris', 'mc', 'invader', 'headon', 'twinbee'];
const upload = ['index.html', 'common', ...games];
async function uploadPath(client, local, remote) {
  const stat = fs.statSync(local);
  if (stat.isDirectory()) {
    await client.ensureDir(remote);
    for (const name of fs.readdirSync(local)) await uploadPath(client, path.join(local, name), path.posix.join(remote, name));
  } else {
    await client.ensureDir(path.posix.dirname(remote));
    await client.uploadFrom(local, remote);
    console.log('uploaded: ' + remote);
  }
}
async function deploy() {
  const { FTP_HOST: host, FTP_USER: user, FTP_PASS: password, FTP_REMOTE_DIR: dir, FTP_MODE: mode = 'implicit' } = process.env;
  if (!host || !user || !password || !dir || !dir.startsWith('/')) throw new Error('FTP_HOST, FTP_USER, FTP_PASS and absolute FTP_REMOTE_DIR are required');
  if (!['implicit', 'explicit'].includes(mode)) throw new Error('FTP_MODE must be implicit or explicit');
  const client = new ftp.Client();
  try {
    await client.access({ host, user, password, secure: mode === 'implicit' ? 'implicit' : true, port: mode === 'implicit' ? 990 : 21, secureOptions: { rejectUnauthorized: true } });
    // Shared assets first, game pages next, navigation last. Never delete remote-only games.
    for (const name of ['common', ...games, 'index.html']) await uploadPath(client, path.join(__dirname, name), path.posix.join(dir, name));
    console.log('Deploy complete (verified FTPS)');
  } finally { client.close(); }
}
deploy().catch(error => { console.error('Deploy failed:', error.message); process.exitCode = 1; });
