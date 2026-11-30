const fs = require('fs');
const path = require('path');

// 1. UPDATE backend/src/database/repository.ts
const repoPath = path.resolve('backend/src/database/repository.ts');
let repoContent = fs.readFileSync(repoPath, 'utf8');

// Update getActiveTeamCall to prune stale participants (> 25s) and empty calls
const oldGetActive = `  getActiveTeamCall(team?: string): any | null {
    if (!team) return null;
    const tLower = team.trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    return call || null;
  }`;

const newGetActive = `  getActiveTeamCall(team?: string, userName?: string): any | null {
    if (!team) return null;
    const tLower = team.trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    if (!call) return null;

    const now = Date.now();
    // Atualiza heartbeat do usuário atual se informado
    if (userName && Array.isArray(call.participants)) {
      const p = call.participants.find((x: any) => x.name === userName);
      if (p) p.lastSeen = now;
    }

    // Prune participantes inativos há mais de 25 segundos
    if (Array.isArray(call.participants)) {
      call.participants = call.participants.filter((p: any) => {
        const lastSeen = p.lastSeen || (new Date(p.joinedAt).getTime());
        return (now - lastSeen) < 25000;
      });
    }

    // Se não há participantes ativos na chamada, encerra e grava histórico
    if (!call.participants || call.participants.length === 0) {
      this.recordCallHistory(call);
      this.activeTeamCalls.delete(tLower);
      this.callSignals.delete(tLower);
      return null;
    }

    return call;
  }`;

if (repoContent.includes(oldGetActive)) {
  repoContent = repoContent.replace(oldGetActive, newGetActive);
  console.log('Updated repository.ts getActiveTeamCall with heartbeat TTL');
}

// Update leaveTeamCall to auto-end call if caller/admin leaves or no one left
const oldLeaveTeamCall = `  leaveTeamCall(team: string, userName: string): any {
    const tLower = (team || 'Professores').trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    if (!call) return { isLive: false, remaining: 0 };

    call.participants = call.participants.filter((p: any) => p.name !== userName);

    if (call.participants.length === 0) {
      this.recordCallHistory(call);
      this.activeTeamCalls.delete(tLower);
      this.callSignals.delete(tLower);
      return { isLive: false, remaining: 0 };
    }

    return { isLive: true, remaining: call.participants.length, call };
  }`;

const newLeaveTeamCall = `  leaveTeamCall(team: string, userName: string): any {
    const tLower = (team || 'Professores').trim().toLowerCase();
    const call = this.activeTeamCalls.get(tLower);
    if (!call) return { isLive: false, remaining: 0 };

    call.participants = call.participants.filter((p: any) => p.name !== userName);
    const isCaller = String(call.callerName || '').trim().toLowerCase() === userName.trim().toLowerCase();

    // Se o anfitrião/admin saiu OU não sobrou ninguém, encerra a chamada para não deixar participantes fantasmas
    if (call.participants.length === 0 || isCaller) {
      this.recordCallHistory(call);
      this.activeTeamCalls.delete(tLower);
      this.callSignals.delete(tLower);
      return { isLive: false, remaining: 0 };
    }

    return { isLive: true, remaining: call.participants.length, call };
  }`;

if (repoContent.includes(oldLeaveTeamCall)) {
  repoContent = repoContent.replace(oldLeaveTeamCall, newLeaveTeamCall);
  console.log('Updated repository.ts leaveTeamCall to auto-end on caller leave');
}

fs.writeFileSync(repoPath, repoContent, 'utf8');

// 2. UPDATE backend/src/app.ts
const appPath = path.resolve('backend/src/app.ts');
let appContent = fs.readFileSync(appPath, 'utf8');

const oldAppCallStatus = `  app.get('/api/v1/team/call/status', (req, res) => {
    const team = (req.query.team as string) || '';
    const call = repository.getActiveTeamCall(team);
    return res.json({ isLive: !!call, call: call || null });
  });`;

const newAppCallStatus = `  app.get('/api/v1/team/call/status', (req, res) => {
    const team = (req.query.team as string) || '';
    const user = (req.query.userName as string) || (req.query.user as string) || '';
    const call = repository.getActiveTeamCall(team, user);
    return res.json({ isLive: !!call, call: call || null });
  });`;

if (appContent.includes(oldAppCallStatus)) {
  appContent = appContent.replace(oldAppCallStatus, newAppCallStatus);
  fs.writeFileSync(appPath, appContent, 'utf8');
  console.log('Updated app.ts /team/call/status with user heartbeat');
}

// 3. UPDATE docs/index.html
const indexPath = path.resolve('docs/index.html');
let indexContent = fs.readFileSync(indexPath, 'utf8');

// Replace updateParticipantsGridLayout with direct child DOM injection (no display: contents bug)
const oldUpdateGrid = `    // D. Atualização do Layout Dinâmico dos Participantes (Suporte a 1, 2, 3, 4+ participantes)
    function updateParticipantsGridLayout(otherParticipantsList = []) {
      const grid = document.getElementById('webrtcParticipantsGrid');
      const selfCard = document.getElementById('webrtcSelfCard');
      const peerCard = document.getElementById('webrtcPeerCard');
      const extraContainer = document.getElementById('webrtcExtraPeersContainer');
      const bannerText = document.getElementById('callConnectingText');
      if (!grid || !selfCard) return;

      const peers = Array.isArray(otherParticipantsList) ? otherParticipantsList : (currentPeerParticipant ? [currentPeerParticipant] : []);
      const count = peers.length;

      if (count === 0) {
        grid.style.display = 'flex';
        grid.style.justifyContent = 'center';
        grid.style.alignItems = 'center';
        selfCard.style.width = '100%';
        selfCard.style.maxWidth = '460px';
        selfCard.style.height = '260px';

        if (peerCard) peerCard.style.display = 'none';
        if (extraContainer) extraContainer.innerHTML = '';
        if (bannerText) bannerText.innerText = 'Aguardando colegas entrarem na chamada...';
        return;
      }

      // 1 colega (2 pessoas no total)
      if (count === 1) {
        grid.style.display = 'grid';
        grid.style.gridTemplateColumns = '1fr 1fr';
        grid.style.gap = '8px';
        selfCard.style.width = '100%';
        selfCard.style.maxWidth = 'none';
        selfCard.style.height = '100%';
        selfCard.style.minHeight = '150px';
        selfCard.style.maxHeight = '280px';

        if (peerCard) {
          peerCard.style.display = 'flex';
          peerCard.style.height = '100%';
          peerCard.style.minHeight = '150px';
          peerCard.style.maxHeight = '280px';
        }
        if (extraContainer) extraContainer.innerHTML = '';
        if (bannerText) {
          bannerText.innerHTML = \`<span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #10B981; margin-right: 4px; box-shadow: 0 0 6px #10B981; vertical-align: middle;"></span>Conectado com \${escapeHtml(peers[0].name)}\`;
        }
        return;
      }

      // 2 ou mais colegas (3+ pessoas na chamada se encaixando)
      grid.style.display = 'grid';
      grid.style.gridTemplateColumns = count >= 3 ? '1fr 1fr' : '1fr 1fr';
      grid.style.gap = '8px';
      selfCard.style.width = '100%';
      selfCard.style.maxWidth = 'none';
      selfCard.style.height = '100%';
      selfCard.style.minHeight = '140px';
      selfCard.style.maxHeight = '210px';

      if (peerCard) {
        peerCard.style.display = 'flex';
        peerCard.style.height = '100%';
        peerCard.style.minHeight = '140px';
        peerCard.style.maxHeight = '210px';
      }

      if (bannerText) {
        bannerText.innerHTML = \`<span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #10B981; margin-right: 4px; box-shadow: 0 0 6px #10B981; vertical-align: middle;"></span>\${count + 1} participantes conectados na chamada\`;
      }

      // Renderiza os participantes adicionais (> 2)
      if (extraContainer) {
        const extraPeers = peers.slice(1);
        extraContainer.innerHTML = extraPeers.map(p => {
          const isMuted = !!p.isMuted;
          const isSpeaking = !!p.isSpeaking;
          const avatarSrc = resolveUserPhoto(p.name, p.avatar);
          return \`
            <div class="webrtc-peer-tile" style="position: relative; width: 100%; height: 100%; min-height: 140px; max-height: 210px; background: #131B2E; border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px solid \${isSpeaking ? '#10B981' : '#1E293B'}; box-shadow: \${isSpeaking ? '0 0 12px rgba(16,185,129,0.45)' : 'none'}; transition: all 0.25s ease;">
              <div style="position: relative;">
                <img src="\${avatarSrc}" style="width: 48px; height: 48px; border-radius: 50%; object-fit: cover; border: 2px solid \${isSpeaking ? '#10B981' : '#2563EB'};">
                <span style="position: absolute; bottom: 0; right: 0; width: 11px; height: 11px; border-radius: 50%; background: #10B981; border: 2px solid #131B2E;"></span>
              </div>
              <strong style="font-size: 11px; color: #F8FAFC; margin-top: 5px; max-width: 90%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">\${escapeHtml(p.name)}</strong>
              <span style="font-size: 8.5px; color: \${isSpeaking ? '#10B981' : '#64748B'};">\${isSpeaking ? 'Falando...' : (isMuted ? 'Mudo' : 'Conectado')}</span>

              <div style="position: absolute; bottom: 6px; left: 6px; background: rgba(0,0,0,0.7); padding: 2px 6px; border-radius: 6px; font-size: 9px; color: #FFF; display: flex; align-items: center; gap: 4px; z-index: 10;">
                <span>\${isMuted ? ICONS.micOff(11, '#EF4444') : ICONS.mic(11)}</span>
                <span style="max-width: 60px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">\${escapeHtml(p.name)}</span>
              </div>

              <div style="position: absolute; top: 6px; right: 6px; display: flex; gap: 4px; z-index: 10;">
                <button type="button" onclick="adminMutePeerByName('\${escapeHtml(p.name)}', \${!isMuted})" title="Mutar/Desmutar" style="background: rgba(15,23,42,0.85); border: 1px solid #475569; color: \${isMuted ? '#10B981' : '#EF4444'}; border-radius: 6px; padding: 2px 5px; font-size: 9.5px; cursor: pointer;">
                  \${isMuted ? 'Desmutar' : 'Mutar'}
                </button>
                <button type="button" onclick="adminKickPeerByName('\${escapeHtml(p.name)}')" title="Expulsar" style="background: rgba(220,38,38,0.9); border: none; color: #FFF; border-radius: 6px; padding: 2px 5px; font-size: 9.5px; cursor: pointer;">
                  \${ICONS.x(10, '#FFF')}
                </button>
              </div>
            </div>
          \`;
        }).join('');
      }
    }`;

const newUpdateGrid = `    // D. Atualização do Layout Dinâmico dos Participantes (Suporte Simultâneo Real a 1, 2, 3, 4+ participantes)
    function updateParticipantsGridLayout(otherParticipantsList = null) {
      const grid = document.getElementById('webrtcParticipantsGrid');
      const selfCard = document.getElementById('webrtcSelfCard');
      const bannerText = document.getElementById('callConnectingText');
      if (!grid || !selfCard) return;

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

      // Remove peer cards dinâmicos anteriores
      const existingDynamic = grid.querySelectorAll('.webrtc-dynamic-peer-card');
      existingDynamic.forEach(el => el.remove());

      const oldPeerCard = document.getElementById('webrtcPeerCard');
      if (oldPeerCard) oldPeerCard.style.display = 'none';

      const extraContainer = document.getElementById('webrtcExtraPeersContainer');
      if (extraContainer) extraContainer.innerHTML = '';

      if (count === 0) {
        grid.style.display = 'flex';
        grid.style.justifyContent = 'center';
        grid.style.alignItems = 'center';
        selfCard.style.width = '100%';
        selfCard.style.maxWidth = '460px';
        selfCard.style.height = '100%';
        selfCard.style.minHeight = '220px';
        selfCard.style.maxHeight = '360px';
        if (bannerText) bannerText.innerText = 'Aguardando colegas entrarem na chamada...';
        return;
      }

      // Configuração de grid com 2 colunas para todos os membros
      grid.style.display = 'grid';
      grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
      grid.style.gap = '8px';

      const tileMinH = count >= 3 ? '130px' : '160px';
      const tileMaxH = count >= 3 ? '210px' : '280px';

      selfCard.style.width = '100%';
      selfCard.style.maxWidth = 'none';
      selfCard.style.height = '100%';
      selfCard.style.minHeight = tileMinH;
      selfCard.style.maxHeight = tileMaxH;

      if (bannerText) {
        bannerText.innerHTML = \`<span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #10B981; margin-right: 4px; box-shadow: 0 0 6px #10B981; vertical-align: middle;"></span>\${count + 1} participantes conectados na chamada\`;
      }

      // Adiciona cada colega como elemento DIRETO no CSS Grid
      peers.forEach((p, idx) => {
        const isMuted = !!p.isMuted;
        const isSpeaking = !!p.isSpeaking;
        const avatarSrc = resolveUserPhoto(p.name, p.avatar);
        const isLastOdd = (count % 2 === 0) && (idx === count - 1);

        const card = document.createElement('div');
        card.className = 'webrtc-dynamic-peer-card';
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
            <img src="\${avatarSrc}" style="width: 52px; height: 52px; border-radius: 50%; object-fit: cover; border: 2px solid \${isSpeaking ? '#10B981' : '#2563EB'};">
            <span style="position: absolute; bottom: 0; right: 0; width: 12px; height: 12px; border-radius: 50%; background: #10B981; border: 2px solid #131B2E;"></span>
          </div>
          <strong style="font-size: 11.5px; color: #F8FAFC; margin-top: 6px; max-width: 90%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">\${escapeHtml(p.name)}</strong>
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

        grid.appendChild(card);
      });
    }`;

if (indexContent.includes(oldUpdateGrid)) {
  indexContent = indexContent.replace(oldUpdateGrid, newUpdateGrid);
  console.log('Replaced updateParticipantsGridLayout with direct child DOM injection');
}

// In confirmAndJoinCall: updateParticipantsGridLayout immediately with response data
const oldConfirmJoinEnd = `      // 9. Atualizar visibilidade dos controles de Administrador e layout agrupado
      currentPeerParticipant = null;
      updateParticipantsGridLayout();
      updateAdminControlsUI();
    }`;

const newConfirmJoinEnd = `      // 9. Atualizar visibilidade dos controles de Administrador e layout agrupado imediatamente
      currentPeerParticipant = null;
      if (currentCallData && Array.isArray(currentCallData.participants)) {
        const others = currentCallData.participants.filter(p => p.name !== curUser.name);
        updateParticipantsGridLayout(others);
      } else {
        updateParticipantsGridLayout([]);
      }
      updateAdminControlsUI();
    }`;

if (indexContent.includes(oldConfirmJoinEnd)) {
  indexContent = indexContent.replace(oldConfirmJoinEnd, newConfirmJoinEnd);
  console.log('Updated confirmAndJoinCall with immediate layout rendering');
}

// In pollTeamLiveSync: send curUserName in query param for heartbeat
const oldPollStatus = `const callRes = await apiFetch('/team/call/status?team=' + encodeURIComponent(teamName));`;
const newPollStatus = `const callRes = await apiFetch('/team/call/status?team=' + encodeURIComponent(teamName) + '&userName=' + encodeURIComponent(curUserName));`;

if (indexContent.includes(oldPollStatus)) {
  indexContent = indexContent.replace(oldPollStatus, newPollStatus);
  console.log('Added userName to /team/call/status in pollTeamLiveSync');
}

// In leaveActiveCall: auto-end call for everyone if current user is caller/admin
const oldLeaveCallerCheck = `      if (!wasKicked) {
        try {
          await apiFetch('/team/call/leave', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ team: teamName, userName: curUserName })
          });
        } catch (e) {}
        showToast('Você saiu da chamada.');
      }`;

const newLeaveCallerCheck = `      const isCaller = currentCallData && (currentCallData.callerName === curUserName);
      if (!wasKicked) {
        try {
          if (isCaller) {
            // Se o criador/admin saiu, encerra a chamada para o time todo para não deixar participantes fantasmas
            await apiFetch('/team/call/end', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ team: teamName })
            });
            showToast('Você saiu e a chamada foi finalizada para a equipe.');
          } else {
            await apiFetch('/team/call/leave', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ team: teamName, userName: curUserName })
            });
            showToast('Você saiu da chamada.');
          }
        } catch (e) {}
      }`;

if (indexContent.includes(oldLeaveCallerCheck)) {
  indexContent = indexContent.replace(oldLeaveCallerCheck, newLeaveCallerCheck);
  console.log('Updated leaveActiveCall with caller auto-end logic');
}

fs.writeFileSync(indexPath, indexContent, 'utf8');
console.log('All updates applied successfully to docs/index.html!');
