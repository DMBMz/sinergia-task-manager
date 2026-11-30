const fs = require('fs');
const path = require('path');

// 1. BACKEND REPOSITORY.TS
const repoPath = path.resolve('backend/src/database/repository.ts');
let repo = fs.readFileSync(repoPath, 'utf8');

const newGetActiveRepo = 
`  getActiveTeamCall(team?: string, userName?: string): any | null {
    if (!team) return null;
    const tLower = team.trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    if (!call) return null;

    const now = Date.now();
    // Atualiza heartbeat do usuario se informado
    if (userName && Array.isArray(call.participants)) {
      const p = call.participants.find((x: any) => x.name === userName);
      if (p) p.lastSeen = now;
    }

    // Prune participantes inativos ha mais de 25 segundos
    if (Array.isArray(call.participants)) {
      call.participants = call.participants.filter((p: any) => {
        const lastSeen = p.lastSeen || (new Date(p.joinedAt).getTime());
        return (now - lastSeen) < 25000;
      });
    }

    // Se nao ha mais participantes ativos, encerra chamada e grava historico
    if (!call.participants || call.participants.length === 0) {
      this.recordCallHistory(call);
      this.activeTeamCalls.delete(tLower);
      this.callSignals.delete(tLower);
      return null;
    }

    return call;
  }`;

repo = repo.replace(
  /getActiveTeamCall\s*\(\s*team\?:\s*string\s*\)\s*:\s*any\s*\|\s*null\s*\{[\s\S]*?return call \|\| null;\s*\}/,
  newGetActiveRepo
);

repo = repo.replace(
  /participants:\s*\[\{\s*name:\s*data\.callerName \|\| 'Membro da Equipe',\s*avatar:\s*data\.callerAvatar \|\| '',\s*joinedAt:\s*new Date\(\)\s*\}\]/,
  `participants: [{
        name: data.callerName || 'Membro da Equipe',
        avatar: data.callerAvatar || '',
        joinedAt: new Date(),
        lastSeen: Date.now()
      }]`
);

const newJoin = 
`    let participant = call.participants.find((p: any) => p.name === userName);
    if (!participant) {
      participant = {
        name: userName,
        avatar: userAvatar || '',
        isMuted: false,
        isSpeaking: false,
        joinedAt: new Date(),
        lastSeen: Date.now()
      };
      call.participants.push(participant);
    } else {
      participant.lastSeen = Date.now();
      if (userAvatar) participant.avatar = userAvatar;
    }`;

repo = repo.replace(
  /let participant = call\.participants\.find\(\(p: any\) => p\.name === userName\);[\s\S]*?if \(userAvatar\) participant\.avatar = userAvatar;\s*\}/,
  newJoin
);

const newLeave = 
`  leaveTeamCall(team: string, userName: string): any {
    const tLower = (team || 'Professores').trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    if (!call) return { isLive: false, remaining: 0 };

    call.participants = call.participants.filter((p: any) => p.name !== userName);
    const isCaller = String(call.callerName || '').trim().toLowerCase() === userName.trim().toLowerCase();

    // Se o criador/admin saiu OU nao restou ninguem, encerra a chamada imediatamente
    if (call.participants.length === 0 || isCaller) {
      this.recordCallHistory(call);
      this.activeTeamCalls.delete(tLower);
      this.callSignals.delete(tLower);
      return { isLive: false, remaining: 0 };
    }

    return { isLive: true, remaining: call.participants.length, call };
  }`;

repo = repo.replace(
  /leaveTeamCall\s*\(\s*team:\s*string,\s*userName:\s*string\s*\)\s*:\s*any\s*\{[\s\S]*?return\s*\{\s*isLive:\s*true,\s*remaining:\s*call\.participants\.length,\s*call\s*\};\s*\}/,
  newLeave
);

fs.writeFileSync(repoPath, repo, 'utf8');
console.log('Backend repository.ts updated successfully!');

// 2. BACKEND APP.TS
const appPath = path.resolve('backend/src/app.ts');
let app = fs.readFileSync(appPath, 'utf8');
const newAppCallStatus = 
`  app.get('/api/v1/team/call/status', (req, res) => {
    const team = (req.query.team as string) || '';
    const user = (req.query.userName as string) || (req.query.user as string) || '';
    const call = repository.getActiveTeamCall(team, user);
    return res.json({ isLive: !!call, call: call || null });
  });`;

app = app.replace(
  /app\.get\('\/api\/v1\/team\/call\/status',\s*\(req,\s*res\)\s*=>\s*\{[\s\S]*?return res\.json\(\{\s*isLive:\s*!!call,\s*call:\s*call\s*\|\|\s*null\s*\}\);\s*\}\);/,
  newAppCallStatus
);
fs.writeFileSync(appPath, app, 'utf8');
console.log('Backend app.ts updated successfully!');

// 3. FRONTEND DOCS/INDEX.HTML
const indexPath = path.resolve('docs/index.html');
let index = fs.readFileSync(indexPath, 'utf8');

// Refined updateParticipantsGridLayout
const newUpdateGridFunc = 
`    // D. Atualização do Layout Dinâmico dos Participantes (Suporte Simultâneo Real a 1, 2, 3, 4+ participantes)
    function updateParticipantsGridLayout(otherParticipantsList = null) {
      const grid = document.getElementById('webrtcParticipantsGrid');
      const selfCard = document.getElementById('webrtcSelfCard');
      const peerCard = document.getElementById('webrtcPeerCard');
      const extraContainer = document.getElementById('webrtcExtraPeersContainer');
      const bannerText = document.getElementById('callConnectingText');
      if (!grid || !selfCard) return;

      if (extraContainer) extraContainer.style.display = 'none';

      // Determina lista de peers válidos
      let peers = [];
      if (Array.isArray(otherParticipantsList)) {
        peers = otherParticipantsList;
      } else if (currentCallData && Array.isArray(currentCallData.participants)) {
        const myName = (getDB().currentUser?.name) || 'Você';
        peers = currentCallData.participants.filter(p => p.name !== myName);
      } else if (currentPeerParticipant) {
        peers = [currentPeerParticipant];
      }

      const count = peers.length;

      if (count === 0) {
        grid.style.display = 'flex';
        grid.style.justifyContent = 'center';
        grid.style.alignItems = 'center';
        selfCard.style.width = '100%';
        selfCard.style.maxWidth = '460px';
        selfCard.style.height = '100%';
        selfCard.style.minHeight = '220px';
        selfCard.style.maxHeight = '360px';

        if (peerCard) peerCard.style.display = 'none';
        grid.querySelectorAll('.webrtc-dynamic-peer-card').forEach(el => el.remove());
        if (bannerText) bannerText.innerText = 'Aguardando colegas entrarem na chamada...';
        return;
      }

      // Configuração de grid com 2 colunas para todos os membros
      grid.style.display = 'grid';
      grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
      grid.style.gap = '8px';

      const tileMinH = count >= 2 ? '135px' : '160px';
      const tileMaxH = count >= 2 ? '210px' : '280px';

      selfCard.style.width = '100%';
      selfCard.style.maxWidth = 'none';
      selfCard.style.height = '100%';
      selfCard.style.minHeight = tileMinH;
      selfCard.style.maxHeight = tileMaxH;

      // Primeiro colega usa o webrtcPeerCard nativo
      if (peerCard) {
        peerCard.style.display = 'flex';
        peerCard.style.width = '100%';
        peerCard.style.maxWidth = 'none';
        peerCard.style.height = '100%';
        peerCard.style.minHeight = tileMinH;
        peerCard.style.maxHeight = tileMaxH;

        const firstPeer = peers[0];
        const peerNameEl = document.getElementById('webrtcPeerName');
        const peerBadgeName = document.getElementById('webrtcPeerBadgeName');
        const peerAvatar = document.getElementById('webrtcPeerAvatar');
        const peerMicStatus = document.getElementById('webrtcPeerMicStatus');
        const peerStatusLabel = document.getElementById('webrtcPeerStatusLabel');
        if (peerNameEl) peerNameEl.innerText = firstPeer.name;
        if (peerBadgeName) peerBadgeName.innerText = firstPeer.name;
        if (peerAvatar) peerAvatar.src = resolveUserPhoto(firstPeer.name, firstPeer.avatar);
        if (peerMicStatus) peerMicStatus.innerHTML = firstPeer.isMuted ? ICONS.micOff(13, '#EF4444') : ICONS.mic(13);
        if (peerStatusLabel) peerStatusLabel.innerHTML = '<span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #10B981; margin-right: 4px; box-shadow: 0 0 6px #10B981; vertical-align: middle;"></span>Conectado';
      }

      if (bannerText) {
        bannerText.innerHTML = \`<span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #10B981; margin-right: 4px; box-shadow: 0 0 6px #10B981; vertical-align: middle;"></span>\${count + 1} participantes conectados na chamada\`;
      }

      // Participantes adicionais (> 2 participantes no total)
      const extraPeers = peers.slice(1);
      const existingCards = Array.from(grid.querySelectorAll('.webrtc-dynamic-peer-card'));

      // Remove cards que não estão mais presentes
      existingCards.forEach(card => {
        const pName = card.dataset.peerName;
        if (!extraPeers.some(p => p.name === pName)) {
          card.remove();
        }
      });

      // Atualiza ou insere novos cards diretamente no grid
      extraPeers.forEach((p, idx) => {
        const isMuted = !!p.isMuted;
        const isSpeaking = !!p.isSpeaking;
        const avatarSrc = resolveUserPhoto(p.name, p.avatar);
        const isLastOdd = (count === 2) && (idx === extraPeers.length - 1);

        let card = grid.querySelector(\`.webrtc-dynamic-peer-card[data-peer-name="\${p.name}"]\`);
        if (!card) {
          card = document.createElement('div');
          card.className = 'webrtc-dynamic-peer-card';
          card.dataset.peerName = p.name;
          grid.appendChild(card);
        }

        card.style.cssText = \`
          position: relative;
          width: 100%;
          height: 100%;
          min-height: \${tileMinH};
          max-height: \${tileMaxH};
          background: #131B2E;
          border-radius: 14px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border: 2px solid \${isSpeaking ? '#10B981' : '#1E293B'};
          box-shadow: \${isSpeaking ? '0 0 14px rgba(16,185,129,0.5)' : 'none'};
          transition: all 0.25s ease;
          \${isLastOdd ? 'grid-column: span 2;' : ''}
        \`;

        card.innerHTML = \`
          <div style="position: relative;">
            <img src="\${avatarSrc}" style="width: 48px; height: 48px; border-radius: 50%; object-fit: cover; border: 2px solid \${isSpeaking ? '#10B981' : '#2563EB'};">
            <span style="position: absolute; bottom: 0; right: 0; width: 11px; height: 11px; border-radius: 50%; background: #10B981; border: 2px solid #131B2E;"></span>
          </div>
          <strong style="font-size: 11.5px; color: #F8FAFC; margin-top: 5px; max-width: 90%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">\${escapeHtml(p.name)}</strong>
          <span style="font-size: 9px; color: \${isSpeaking ? '#10B981' : '#64748B'};">\${isSpeaking ? 'Falando...' : (isMuted ? 'Mudo' : 'Conectado')}</span>

          <div style="position: absolute; bottom: 6px; left: 6px; background: rgba(0,0,0,0.75); padding: 2px 7px; border-radius: 6px; font-size: 9.5px; color: #FFF; display: flex; align-items: center; gap: 4px; z-index: 10;">
            <span>\${isMuted ? ICONS.micOff(11, '#EF4444') : ICONS.mic(11)}</span>
            <span style="max-width: 75px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">\${escapeHtml(p.name)}</span>
            \${isSpeaking ? '<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#10B981;margin-left:2px;"></span>' : ''}
          </div>

          <div style="position: absolute; top: 6px; right: 6px; display: flex; gap: 4px; z-index: 10;">
            <button type="button" onclick="adminMutePeerByName('\${escapeHtml(p.name)}', \${!isMuted})" title="Mutar/Desmutar" style="background: rgba(15,23,42,0.85); border: 1px solid #475569; color: \${isMuted ? '#10B981' : '#EF4444'}; border-radius: 6px; padding: 3px 6px; font-size: 10px; cursor: pointer;">
              \${isMuted ? 'Desmutar' : 'Mutar'}
            </button>
            <button type="button" onclick="adminKickPeerByName('\${escapeHtml(p.name)}')" title="Expulsar" style="background: rgba(220,38,38,0.9); border: none; color: #FFF; border-radius: 6px; padding: 3px 6px; font-size: 10px; cursor: pointer;">
              \${ICONS.x(10, '#FFF')}
            </button>
          </div>
        \`;
      });
    }`;

index = index.replace(
  /\/\/ D\. Atualização do Layout Dinâmico dos Participantes[\s\S]*?grid\.appendChild\(card\);\s*\}\);\s*\}/,
  newUpdateGridFunc
);

// Add pagehide handler to auto leave/end if user minimizes/closes app while in active call
if (!index.includes('window.addEventListener(\'pagehide\'')) {
  const pageHideHook = 
`  // Auto-leave or end call if app is closed/hidden during active call
  window.addEventListener('pagehide', function() {
    if (typeof isCurrentlyInCall !== 'undefined' && isCurrentlyInCall) {
      try {
        const db = typeof getDB === 'function' ? getDB() : null;
        const curUser = db && db.currentUser ? db.currentUser.name : '';
        const team = db && db.currentTeam ? db.currentTeam : 'Professores';
        const isCaller = typeof currentCallData !== 'undefined' && currentCallData && (currentCallData.callerName === curUser);
        const endpoint = isCaller ? '/api/v1/team/call/end' : '/api/v1/team/call/leave';
        const payload = JSON.stringify({ team, userName: curUser });
        if (navigator.sendBeacon) {
          navigator.sendBeacon(endpoint, payload);
        }
      } catch (e) {}
    }
  });
`;
  index = index.replace('</head>', pageHideHook + '\n</head>');
}

fs.writeFileSync(indexPath, index, 'utf8');
console.log('docs/index.html updated successfully!');
