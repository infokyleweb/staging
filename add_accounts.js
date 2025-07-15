const bcrypt = require('bcryptjs');

// Hash the password 'lawyer123' with the same salt rounds as the system
const hashPassword = async (password) => {
  return await bcrypt.hash(password, 12);
};

// Generate hashed passwords for all accounts
const generateHashes = async () => {
  const adminPassword = await hashPassword('admin123');
  const lawyerPassword = await hashPassword('lawyer123');
  
  console.log('Admin password hash:', adminPassword);
  console.log('Lawyer password hash:', lawyerPassword);
  
  return { adminPassword, lawyerPassword };
};

generateHashes().then(hashes => {
  console.log('Hash generation complete');
  console.log('Use these hashes in your SQL inserts');
});