const { addUsuario, getUsuarios } = require('./lib/usuarios');

addUsuario({ username: "test@test.com", password: "123", role: "admin", nombre: "Test" });
console.log(getUsuarios());
