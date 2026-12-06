// Checks a MongoDB connection string without printing the password.
// Usage (from the backend folder):  node scripts/check-mongo.js
// Paste the string when asked; what you type stays hidden.
import readline from 'node:readline';
import mongoose from 'mongoose';

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  let muted = false;
  rl._writeToOutput = (s) => { if (!muted) rl.output.write(s); };
  return new Promise((resolve) => {
    rl.question(question, (answer) => { rl.close(); process.stdout.write('\n'); resolve(answer); });
    muted = true;
  });
}

const raw = (await ask('Paste MONGO_URI (hidden) and press Enter: ')).trim();
const problems = [];

if (raw.startsWith('MONGO_URI=')) problems.push('Starts with "MONGO_URI=": paste only the value after the = sign.');
if (/^["']|["']$/.test(raw)) problems.push('Has quotes around it: remove them.');
if (/\s/.test(raw)) problems.push('Contains a space or line break.');
if (/[<>]/.test(raw)) problems.push('Contains < or >: remove the angle brackets around the password.');

let url;
try {
  url = new URL(raw.replace(/^MONGO_URI=/, '').replace(/^["']|["']$/g, ''));
} catch {
  console.log('\n✖ This is not a valid connection string. It must start with mongodb+srv://');
  process.exit(1);
}

const user = decodeURIComponent(url.username);
let password = '';
try { password = decodeURIComponent(url.password); } catch { problems.push('Password has a % that is not URL-encoded.'); }

console.log('\nWhat I read (password hidden):');
console.log('  scheme   :', url.protocol);
console.log('  username :', user || '(missing!)');
console.log('  password :', password ? `${password.length} characters` : '(missing!)');
console.log('  host     :', url.host);
console.log('  database :', url.pathname.slice(1) || '(none, add /bookstore)');
if (/PASSWORD|db_password/i.test(password)) problems.push('The password still looks like a placeholder.');
if (/[@:/?#[\]]/.test(url.password)) problems.push('Password has special characters that must be URL-encoded.');

if (problems.length) {
  console.log('\nProblems found:');
  problems.forEach((p) => console.log('  •', p));
}

console.log('\nTrying to log in to Atlas…');
try {
  await mongoose.connect(url.toString(), { serverSelectionTimeoutMS: 15000 });
  console.log('✔ Success! This exact string works. Paste the same string into Render.');
  await mongoose.disconnect();
} catch (err) {
  const msg = err.message || String(err);
  if (/bad auth|authentication failed/i.test(msg)) {
    console.log('✖ Atlas rejected the username or password (bad auth).');
    console.log('  Check in Atlas → Database Access that this exact username exists, and reset its password.');
  } else if (/timed out|ENOTFOUND|Server selection/i.test(msg)) {
    console.log('✖ Could not reach the cluster. Check the host name, and Network Access (your own IP or 0.0.0.0/0).');
  } else {
    console.log('✖', msg.replace(/\/\/[^@]*@/, '//***@'));
  }
  process.exit(1);
}
