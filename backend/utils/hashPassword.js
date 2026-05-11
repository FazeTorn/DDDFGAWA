const bcrypt = require('bcrypt');

const password = process.argv[2];

if (!password) {
  console.log('Dark says: Please provide a password!');
  console.log('Usage: node hashPassword.js <your-password>');
  process.exit(1);
}

const saltRounds = 10;

bcrypt.hash(password, saltRounds, (err, hash) => {
  if (err) {
    console.error('Error generating hash:', err);
    process.exit(1);
  }
  console.log('\nDark generated your password hash:\n');
  console.log(hash);
  console.log('\nPaste this into your backend/.env as ADMIN_PASSWORD_HASH');
});
