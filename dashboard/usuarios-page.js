const { getCSS } = require('./css');

function getUsuariosPage() {
    return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARIZAR IA — Administrador de Usuarios</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
<style>
${getCSS()}
/* Premium design components */
.card-section { padding: 20px; background: var(--glass); border-radius: var(--radius); border: 1px solid rgba(139,92,246,0.1); margin-bottom: 24px; box-shadow: 0 4px 20px rgba(0,0,0,0.3); }
.users-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
.users-table th { text-align: left; padding: 12px; background: rgba(0,0,0,0.4); border-bottom: 2px solid rgba(139,92,246,0.2); font-size: 0.8rem; text-transform: uppercase; color: var(--text3); }
.users-table td { padding: 12px; border-bottom: 1px solid rgba(139,92,246,0.05); }
.users-table tr:hover { background: rgba(139,92,246,0.05); }
.form-input { width: 100%; padding: 10px; margin-bottom: 10px; background: rgba(0,0,0,0.3); border: 1px solid rgba(139,92,246,0.2); border-radius: var(--radius-sm); color: white; display: block; box-sizing: border-box; }
.btn-primary { padding: 10px 15px; background: linear-gradient(135deg, var(--purple), var(--blue)); color: white; border: none; border-radius: var(--radius-sm); cursor: pointer; font-weight: bold; }
.btn-primary:hover { filter: brightness(1.2); }
.btn-danger { padding: 6px 10px; background: rgba(239, 68, 68, 0.2); color: var(--red); border: 1px solid var(--red); border-radius: 4px; cursor: pointer; font-size: 0.8rem; }
.btn-danger:hover { background: var(--red); color: white; }
</style>
</head><body>

<!-- SIDEBAR -->
<aside class="sidebar" id="sidebar">
  <div class="sb-header"><img src="https://arizar-ia.cloud/logo-dark.png" alt="ARIZAR IA" class="sb-logo"></div>
  <div class="sb-section-label">PRINCIPAL</div>
  <nav class="sb-nav">
    <a href="/" class="sb-link" data-section="dashboard"><span class="sb-text">Dashboard</span></a>
    <a href="/sync" class="sb-link" data-section="sync"><span class="sb-text">Sincronizar</span></a>
    <a href="/usuarios" class="sb-link active" data-section="usuarios"><span class="sb-text">Usuarios</span></a>
  </nav>
  <div class="sb-footer">
    <a href="/logout" class="sb-logout"><span class="sb-text">Cerrar Sesión</span></a>
  </div>
</aside>

<!-- MAIN WRAPPER -->
<div class="app-wrapper" id="appWrapper">
  <header class="topbar">
    <div class="topbar-left">
      <h1 class="page-title">👥 Administrador de Usuarios</h1>
    </div>
  </header>

  <div class="main-content">
    <div class="grid-layout" style="display:grid;grid-template-columns:2fr 1fr;gap:20px;">
      
      <div class="card-section">
        <h2>Listado de Usuarios</h2>
        <table class="users-table">
            <thead><tr><th>Nombre</th><th>Usuario (Email)</th><th>Rol</th><th>Acciones</th></tr></thead>
            <tbody id="usersList"></tbody>
        </table>
      </div>

      <div class="card-section">
        <h2>Crear Nuevo Usuario</h2>
        <form id="createUserForm" onsubmit="createUser(event)">
            <label>Nombre Completo</label>
            <input type="text" id="nombre" class="form-input" required>
            
            <label>Correo Electrónico / Usuario</label>
            <input type="email" id="username" class="form-input" required>
            
            <label>Contraseña</label>
            <input type="password" id="password" class="form-input" required>
            
            <label>Rol</label>
            <select id="role" class="form-input">
                <option value="admin">Administrador</option>
                <option value="user" selected>Usuario</option>
            </select>
            
            <button type="submit" class="btn-primary" style="width:100%">+ Agregar Usuario</button>
        </form>
      </div>

    </div>
  </div>
</div>

<script>
async function loadUsers() {
    const res = await fetch('/api/usuarios');
    const data = await res.json();
    const tbody = document.getElementById('usersList');
    tbody.innerHTML = '';
    
    // Add default admin to table visually
    tbody.innerHTML += \`<tr>
            <td>Administrador Principal</td>
            <td style="color:var(--cyan)">admin</td>
            <td><span style="background:rgba(255,255,255,0.1);padding:4px 8px;border-radius:4px;font-size:0.8rem;">root</span></td>
            <td><span style="color:gray;font-size:0.8rem">Intocable</span></td>
        </tr>\`;
        
    data.forEach(u => {
        tbody.innerHTML += \`<tr>
            <td>\${u.nombre}</td>
            <td style="color:var(--cyan)">\${u.username}</td>
            <td><span style="background:rgba(255,255,255,0.1);padding:4px 8px;border-radius:4px;font-size:0.8rem;">\${u.role}</span></td>
            <td><button class="btn-danger" onclick="deleteUser('\${u.id}')">Eliminar</button></td>
        </tr>\`;
    });
}

async function createUser(e) {
    e.preventDefault();
    const nombre = document.getElementById('nombre').value;
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;
    
    const res = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, username, password, role })
    });
    
    if (res.ok) {
        document.getElementById('createUserForm').reset();
        loadUsers();
    } else {
        alert('Error al crear usuario');
    }
}

async function deleteUser(id) {
    if (!confirm('¿Estás seguro de eliminar este usuario?')) return;
    const res = await fetch('/api/usuarios/' + id, { method: 'DELETE' });
    if (res.ok) loadUsers();
}

window.onload = loadUsers;
</script>
</body></html>`;
}

module.exports = { getUsuariosPage };
