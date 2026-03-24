const fs = require('fs');
const path = require('path');
const { DATA_DIR, log } = require('../config');

// Requerir const log de utilidades si es necesario, pero utilidades lo exige.
// Configurar logger simple
function logMsg(level, msg) {
  console.log(`[${new Date().toISOString()}] [${level}] ${msg}`);
}

const USUARIOS_FILE = path.join(DATA_DIR, 'usuarios.json');

// [{ id: '123', username: 'jsmith', password: '123', role: 'user', nombre: 'John Smith' }]
let usuarios = [];

function loadUsuarios() {
  try {
    if (fs.existsSync(USUARIOS_FILE)) {
      const data = fs.readFileSync(USUARIOS_FILE, 'utf8');
      usuarios = JSON.parse(data);
      logMsg('INFO', `📂 Usuarios cargados: ${usuarios.length}`);
    } else {
      saveUsuarios(); // Save empty array
    }
  } catch (err) {
    logMsg('ERROR', `Error cargando usuarios: ${err.message}`);
  }
}

function saveUsuarios() {
  try {
    fs.writeFileSync(USUARIOS_FILE, JSON.stringify(usuarios, null, 2));
  } catch (err) {
    logMsg('ERROR', `Error guardando usuarios: ${err.message}`);
  }
}

function getUsuarios() {
  return usuarios;
}

function validarLogin(username, password) {
  return usuarios.find(u => u.username === username && u.password === password);
}

function addUsuario(user) {
  user.id = Date.now().toString();
  usuarios.push(user);
  saveUsuarios();
  return user;
}

function updateUsuario(id, data) {
  const index = usuarios.findIndex(u => u.id === id);
  if (index !== -1) {
    usuarios[index] = { ...usuarios[index], ...data };
    saveUsuarios();
    return true;
  }
  return false;
}

function deleteUsuario(id) {
  const initLen = usuarios.length;
  usuarios = usuarios.filter(u => u.id !== id);
  if (usuarios.length !== initLen) {
    saveUsuarios();
    return true;
  }
  return false;
}

module.exports = {
  loadUsuarios,
  getUsuarios,
  validarLogin,
  addUsuario,
  updateUsuario,
  deleteUsuario
};
