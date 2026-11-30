const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('docs/index.html');
let content = fs.readFileSync(targetFile, 'utf8');

// 1. Fix head script tag
const badHeadScript = `  <script src="qrcode.min.js">    // Checagem periódica automática de prazos e tarefas atrasadas (US01 / Alertas)
    setInterval(() => {
      checkProgressiveDeadlines();
    }, 15000);
  </script>`;

const cleanHeadScript = `  <script src="qrcode.min.js"></script>`;

if (content.includes(badHeadScript)) {
  content = content.replace(badHeadScript, cleanHeadScript);
  console.log('Fixed bad head script tag');
}

// 2. Fix openInviteModal and add fallbackInviteCode and renderInviteQRCode
const badOpenInvite = `    async function openInviteModal(isRoleChange = false) {
      const db = getDB();
      document.getElementById('modalInvite').style.display = 'flex';
      const codeEl = document.getElementById('inviteTokenDisplay');
      const linkEl = document.getElementById('inviteLinkText');
      const subEl = document.getElementById('inviteTeamSubtitle');
      if (subEl) subEl.innerText = \`Convidar para: \${db.currentTeam || 'Time Sinergia'}\`;
      if (codeEl) codeEl.innerText = 'Gerando convite no PostgreSQL...';
      if (linkEl) linkEl.innerText = 'Gerando link...';

    }`;

const completeOpenInvite = `    async function openInviteModal(isRoleChange = false) {
      const db = getDB();
      document.getElementById('modalInvite').style.display = 'flex';
      const codeEl = document.getElementById('inviteTokenDisplay');
      const linkEl = document.getElementById('inviteLinkText');
      const subEl = document.getElementById('inviteTeamSubtitle');
      if (subEl) subEl.innerText = \`Convidar para: \${db.currentTeam || 'Time Sinergia'}\`;
      if (codeEl) codeEl.innerText = 'Gerando convite...';
      if (linkEl) linkEl.innerText = 'Gerando link...';

      document.querySelectorAll('#inviteRoleSelector .invite-role-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.role === currentInviteRole);
      });

      const headers = { 'Content-Type': 'application/json' };
      if (db.authToken) headers['Authorization'] = \`Bearer \${db.authToken}\`;

      try {
        const res = await apiFetch('/invites', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            projectId: db.currentTeamId,
            teamName: db.currentTeam,
            createdById: db.currentUser?.id,
            role: currentInviteRole,
            expiresInHours: 48
          })
        });
        const data = await res.json();
        if (data && data.success && data.data && data.data.token) {
          activeInviteToken = data.data.token;
          activeInviteLink = \`\${getInviteBaseUrl()}/?invite=\${data.data.token}\`;
          if (codeEl) codeEl.innerText = activeInviteToken;
          if (linkEl) linkEl.innerText = activeInviteLink;
          renderInviteQRCode(activeInviteLink);
        } else {
          fallbackInviteCode();
        }
      } catch (e) {
        console.warn('[Invite] Falha remota ao obter convite, usando fallback local:', e);
        fallbackInviteCode();
      }
    }

    function fallbackInviteCode() {
      const db = getDB();
      const codeEl = document.getElementById('inviteTokenDisplay');
      const linkEl = document.getElementById('inviteLinkText');
      const safeTeamSlug = (db.currentTeam || 'time').toLowerCase().replace(/[^a-z0-9]/g, '');
      const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      activeInviteToken = \`sinergia-\${safeTeamSlug}-\${currentInviteRole.toLowerCase()}-\${randomSuffix}\`;
      activeInviteLink = \`\${getInviteBaseUrl()}/?invite=\${activeInviteToken}\`;
      if (codeEl) codeEl.innerText = activeInviteToken;
      if (linkEl) linkEl.innerText = activeInviteLink;
      renderInviteQRCode(activeInviteLink);
    }

    function renderInviteQRCode(text) {
      const container = document.getElementById('inviteQrCodeContainer');
      if (!container) return;
      container.innerHTML = '';

      if (typeof QRCode !== 'undefined') {
        try {
          qrcodeInstance = new QRCode(container, {
            text: text,
            width: 170,
            height: 170,
            colorDark: '#0F172A',
            colorLight: '#FFFFFF',
            correctLevel: QRCode.CorrectLevel.M
          });
          return;
        } catch (e) {
          console.error('[QRCode Error]', e);
        }
      }

      // Fallback visual se QRCode library não estiver disponível
      container.innerHTML = \`
        <div style="width: 170px; height: 170px; border: 2px dashed #CBD5E1; border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 12px; text-align: center; background: #F8FAFC;">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2" style="margin-bottom: 8px;">
            <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
          </svg>
          <span style="font-size: 10px; font-weight: 700; color: #1E293B; word-break: break-all;">\${text}</span>
        </div>
      \`;
    }`;

if (!content.includes(badOpenInvite)) {
  console.error('badOpenInvite string not found!');
  process.exit(1);
}

content = content.replace(badOpenInvite, completeOpenInvite);
fs.writeFileSync(targetFile, content, 'utf8');
console.log('Successfully fixed openInviteModal and QR code generation!');
