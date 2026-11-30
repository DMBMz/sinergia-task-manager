const fs = require('fs');
const path = require('path');

// 1. UPDATE backend/src/database/repository.ts
const repoPath = path.resolve('backend/src/database/repository.ts');
let repoContent = fs.readFileSync(repoPath, 'utf8');

const oldRepoHistory = `  getTeamCallHistory(team?: string): any[] {
    if (!team) return this.teamCallHistory;
    const tLower = team.trim().toLowerCase();
    return this.teamCallHistory.filter(h => !h.team || h.team.trim().toLowerCase() === tLower);
  }`;

const newRepoHistory = `  getTeamCallHistory(team?: string, userName?: string): any[] {
    let list = this.teamCallHistory;
    if (team) {
      const tLower = team.trim().toLowerCase();
      list = list.filter(h => !h.team || h.team.trim().toLowerCase() === tLower);
    }
    if (userName) {
      const uLower = userName.trim().toLowerCase();
      list = list.filter(h => {
        const isCaller = String(h.callerName || '').trim().toLowerCase() === uLower;
        const inParts = Array.isArray(h.participants) && h.participants.some((p: any) => String(p.name || '').trim().toLowerCase() === uLower);
        return isCaller || inParts;
      });
    }
    return list;
  }`;

if (repoContent.includes(oldRepoHistory)) {
  repoContent = repoContent.replace(oldRepoHistory, newRepoHistory);
  fs.writeFileSync(repoPath, repoContent, 'utf8');
  console.log('Updated repository.ts getTeamCallHistory');
}

// 2. UPDATE backend/src/app.ts
const appPath = path.resolve('backend/src/app.ts');
let appContent = fs.readFileSync(appPath, 'utf8');

const oldAppHistoryRoute = `  app.get('/api/v1/team/call/history', (req, res) => {
    const team = (req.query.team as string) || undefined;
    const history = repository.getTeamCallHistory(team);
    return res.json({ success: true, history });
  });`;

const newAppHistoryRoute = `  app.get('/api/v1/team/call/history', (req, res) => {
    const team = (req.query.team as string) || undefined;
    const user = (req.query.user as string) || undefined;
    const history = repository.getTeamCallHistory(team, user);
    return res.json({ success: true, history });
  });`;

if (appContent.includes(oldAppHistoryRoute)) {
  appContent = appContent.replace(oldAppHistoryRoute, newAppHistoryRoute);
  fs.writeFileSync(appPath, appContent, 'utf8');
  console.log('Updated app.ts /team/call/history route');
}

// 3. UPDATE docs/index.html
const indexPath = path.resolve('docs/index.html');
let indexContent = fs.readFileSync(indexPath, 'utf8');

// A. Add CSS for Full Screen Call Modal
const cssTarget = '/* Bottom Sheets no Mobile com Drag Handle */';
const fullScreenCallCss = `    /* Chamada WebRTC Full Screen Nativa */
    #modalWebRtcCall {
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      height: 100dvh !important;
      max-height: 100vh !important;
      padding: 0 !important;
      margin: 0 !important;
      align-items: stretch !important;
      justify-content: stretch !important;
      background: #070B14 !important;
      z-index: 10000 !important;
    }
    #modalWebRtcCall .modal-card {
      width: 100% !important;
      max-width: 100% !important;
      height: 100% !important;
      max-height: 100% !important;
      border-radius: 0 !important;
      margin: 0 !important;
      padding: 16px 14px 24px 14px !important;
      box-shadow: none !important;
      border: none !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      animation: none !important;
      background: #070B14 !important;
    }
    #modalWebRtcCall .modal-card::before {
      display: none !important;
    }

    /* Bottom Sheets no Mobile com Drag Handle */`;

if (indexContent.includes(cssTarget) && !indexContent.includes('#modalWebRtcCall {')) {
  indexContent = indexContent.replace(cssTarget, fullScreenCallCss);
  console.log('Added full-screen call CSS');
}

// B. Update HTML of #webrtcParticipantsGrid to include #webrtcExtraPeersContainer and responsive grid
const oldGridHtml = `<div id="webrtcParticipantsGrid" style="display: flex; justify-content: center; align-items: center; gap: 8px; margin-bottom: 14px; min-height: 190px; width: 100%; transition: all 0.3s ease;">`;
const newGridHtml = `<div id="webrtcParticipantsGrid" style="display: grid; grid-template-columns: 1fr; align-content: center; justify-content: center; gap: 8px; margin-bottom: 12px; width: 100%; flex: 1; min-height: 200px; max-height: calc(100vh - 160px); overflow-y: auto; transition: all 0.3s ease;">`;

if (indexContent.includes(oldGridHtml)) {
  indexContent = indexContent.replace(oldGridHtml, newGridHtml);
  console.log('Updated webrtcParticipantsGrid style to grid');
}

// Add #webrtcExtraPeersContainer right after #webrtcPeerCard
const peerCardEnd = `              <div style="position: absolute; bottom: 6px; left: 6px; background: rgba(0,0,0,0.7); padding: 2px 6px; border-radius: 6px; font-size: 9px; color: #FFF; display: flex; align-items: center; gap: 4px; z-index: 10;">
                <span id="webrtcPeerMicStatus"><svg class="svg-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style=""><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></span>
                <span id="webrtcPeerBadgeName">Equipe</span>
                <span id="webrtcPeerSpeakingPill" style="display: none; color: #10B981; font-weight: bold; margin-left: 2px;"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#10B981;margin-right:4px;box-shadow:0 0 6px #10B981;vertical-align:middle;"></span>Falando</span>
              </div>
            </div>`;

const extraPeersContainerHtml = `              <div style="position: absolute; bottom: 6px; left: 6px; background: rgba(0,0,0,0.7); padding: 2px 6px; border-radius: 6px; font-size: 9px; color: #FFF; display: flex; align-items: center; gap: 4px; z-index: 10;">
                <span id="webrtcPeerMicStatus"><svg class="svg-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style=""><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></span>
                <span id="webrtcPeerBadgeName">Equipe</span>
                <span id="webrtcPeerSpeakingPill" style="display: none; color: #10B981; font-weight: bold; margin-left: 2px;"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#10B981;margin-right:4px;box-shadow:0 0 6px #10B981;vertical-align:middle;"></span>Falando</span>
              </div>
            </div>
            <!-- Container Dinâmico para Participantes Extras (> 2 usuários na chamada) -->
            <div id="webrtcExtraPeersContainer" style="display: contents;"></div>`;

if (indexContent.includes(peerCardEnd) && !indexContent.includes('webrtcExtraPeersContainer')) {
  indexContent = indexContent.replace(peerCardEnd, extraPeersContainerHtml);
  console.log('Added webrtcExtraPeersContainer');
}

// C. Add Lightbox Modal HTML at the end of body
const lightboxHtml = `
      <!-- MODAL LIGHTBOX FOTOS/ARQUIVOS (FECHÁVEL COM UM TOQUE) -->
      <div id="modalImageLightbox" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.94); z-index: 30000; flex-direction: column; align-items: center; justify-content: center; padding: 16px;" onclick="closeImagePreview()">
        <div style="position: absolute; top: 16px; left: 16px; right: 16px; display: flex; justify-content: space-between; align-items: center; z-index: 30001;" onclick="event.stopPropagation()">
          <span id="lightboxTitle" style="color: #F8FAFC; font-size: 13px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 65%;">Foto</span>
          <button type="button" onclick="closeImagePreview()" style="background: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.35); color: #FFFFFF; border-radius: 20px; padding: 7px 16px; font-size: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 6px;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            Fechar
          </button>
        </div>
        <img id="lightboxImage" src="" style="max-width: 96%; max-height: 80vh; object-fit: contain; border-radius: 10px; box-shadow: 0 10px 40px rgba(0,0,0,0.9);" onclick="event.stopPropagation()">
      </div>
`;

if (!indexContent.includes('id="modalImageLightbox"')) {
  indexContent = indexContent.replace('</body>', lightboxHtml + '\n</body>');
  console.log('Added modalImageLightbox HTML');
}

// D. Replace openImagePreview with in-app Lightbox functions
const oldOpenImagePreview = `    function openImagePreview(url, title = 'Imagem') {
      if (!url) return;
      const win = window.open();
      if (win) {
        win.document.write(\`<html><head><title>\${escapeHtml(title)}</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#000;display:flex;align-items:center;justify-content:center;height:100vh;"><img src="\${url}" style="max-width:100%;max-height:100%;object-fit:contain;"></body></html>\`);
      }
    }`;

const newOpenImagePreview = `    function openImagePreview(url, title = 'Imagem') {
      if (!url) return;
      const overlay = document.getElementById('modalImageLightbox');
      if (!overlay) return;
      const imgEl = document.getElementById('lightboxImage');
      const titleEl = document.getElementById('lightboxTitle');
      if (imgEl) imgEl.src = url;
      if (titleEl) titleEl.innerText = title;
      overlay.style.display = 'flex';
      triggerHaptic(10);
    }

    function closeImagePreview() {
      const overlay = document.getElementById('modalImageLightbox');
      if (overlay) overlay.style.display = 'none';
      triggerHaptic(10);
    }`;

if (indexContent.includes(oldOpenImagePreview)) {
  indexContent = indexContent.replace(oldOpenImagePreview, newOpenImagePreview);
  console.log('Replaced openImagePreview with in-app lightbox');
}

// E. Replace updateParticipantsGridLayout with dynamic multi-peer fitting
const oldGridFunction = `    // D. Atualização do Layout Dinâmico dos Participantes (Agrupa/Desagrupa dinamicamente)
    function updateParticipantsGridLayout() {
      const grid = document.getElementById('webrtcParticipantsGrid');
      const selfCard = document.getElementById('webrtcSelfCard');
      const peerCard = document.getElementById('webrtcPeerCard');
      const bannerText = document.getElementById('callConnectingText');
      if (!grid || !selfCard) return;

      if (!currentPeerParticipant) {
        // Apenas o próprio usuário (1 pessoa na chamada)
        // Agrupa em destaque centralizado e expandido
        grid.style.display = 'flex';
        grid.style.justifyContent = 'center';
        grid.style.alignItems = 'center';
        selfCard.style.width = '100%';
        selfCard.style.maxWidth = '420px';
        selfCard.style.height = '230px';

        // Oculta completamente o quadrado do colega para não sobrar na chamada
        if (peerCard) {
          peerCard.style.display = 'none';
        }
        if (bannerText) {
          bannerText.innerText = 'Aguardando colegas entrarem na chamada...';
        }
      } else {
        // Colega entrou (2 pessoas na chamada)
        // Desagrupa em 2 quadrados lado a lado perfeitamente divididos
        grid.style.display = 'grid';
        grid.style.gridTemplateColumns = '1fr 1fr';
        grid.style.gap = '8px';
        selfCard.style.width = '100%';
        selfCard.style.maxWidth = 'none';
        selfCard.style.height = '160px';

        // Exibe o quadrado do colega
        if (peerCard) {
          peerCard.style.display = 'flex';
          peerCard.style.height = '160px';
        }
        if (bannerText) {
          bannerText.innerHTML = \`<span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #10B981; margin-right: 4px; box-shadow: 0 0 6px #10B981; vertical-align: middle;"></span>Conectado com \${currentPeerParticipant.name}\`;
        }
      }
    }`;

const newGridFunction = `    // D. Atualização do Layout Dinâmico dos Participantes (Suporte a 1, 2, 3, 4+ participantes)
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
    }

    async function adminMutePeerByName(targetName, isMuted) {
      const db = getDB();
      const teamName = db.currentTeam || 'Professores';
      const curUserName = (db.currentUser && db.currentUser.name) || 'Você';
      try {
        await apiFetch('/team/call/mute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ team: teamName, targetName, requestedBy: curUserName, isMuted })
        });
        showToast(\`\${targetName} foi \${isMuted ? 'mutado' : 'desmutado'}.\`);
      } catch (e) {}
    }

    async function adminKickPeerByName(targetName) {
      if (!confirm(\`Deseja remover \${targetName} da chamada?\`)) return;
      const db = getDB();
      const teamName = db.currentTeam || 'Professores';
      const curUserName = (db.currentUser && db.currentUser.name) || 'Você';
      try {
        await apiFetch('/team/call/kick', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ team: teamName, targetName, requestedBy: curUserName })
        });
        showToast(\`\${targetName} foi removido da chamada.\`);
      } catch (e) {}
    }`;

if (indexContent.includes(oldGridFunction)) {
  indexContent = indexContent.replace(oldGridFunction, newGridFunction);
  console.log('Replaced updateParticipantsGridLayout with multi-peer dynamic grid');
}

// F. Pass otherParticipants to updateParticipantsGridLayout in pollTeamLiveSync
const oldPollCallUpdate = `                  // Atualizar o layout agrupado/desagrupado
                  updateParticipantsGridLayout();`;

const newPollCallUpdate = `                  // Atualizar o layout com todos os participantes
                  updateParticipantsGridLayout(otherParticipants);`;

if (indexContent.includes(oldPollCallUpdate)) {
  indexContent = indexContent.replace(oldPollCallUpdate, newPollCallUpdate);
  console.log('Updated pollTeamLiveSync call to updateParticipantsGridLayout');
}

// G. Ensure leaveActiveCall saves local history immediately
const oldLeaveActiveCall = `      if (!wasKicked) {
        try {
          await apiFetch('/team/call/leave', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ team: teamName, userName: curUserName })
          });
        } catch (e) {}
        showToast('Você saiu da chamada.');
      }

      setTimeout(() => loadTeamMeetingHistory(), 600);`;

const newLeaveActiveCall = `      // Salva localmente no histórico da reunião antes de resetar os dados
      if (currentCallData) {
        const endedAt = new Date();
        const started = new Date(currentCallData.startedAt || callStartTime || Date.now());
        const durationSeconds = Math.max(1, Math.round((endedAt.getTime() - started.getTime()) / 1000));
        const allParts = Array.isArray(currentCallData.allParticipants) && currentCallData.allParticipants.length > 0
          ? [...currentCallData.allParticipants]
          : (Array.isArray(currentCallData.participants) ? [...currentCallData.participants] : []);
        
        if (!allParts.some(p => p.name === curUserName)) {
          allParts.push({ name: curUserName, avatar: db.currentUser?.avatar || '' });
        }

        const localHistoryItem = {
          id: currentCallData.id || ('call-' + Date.now()),
          team: currentCallData.team || teamName,
          meetingTitle: currentCallData.meetingTitle || 'Reunião de Equipe',
          callerName: currentCallData.callerName || curUserName,
          callerAvatar: currentCallData.callerAvatar || '',
          startedAt: started.toISOString(),
          endedAt: endedAt.toISOString(),
          durationSeconds: durationSeconds,
          participants: allParts,
          messages: Array.isArray(callChatMessages) ? [...callChatMessages] : []
        };

        if (!Array.isArray(db.meetingHistory)) db.meetingHistory = [];
        db.meetingHistory = db.meetingHistory.filter(h => h.id !== localHistoryItem.id);
        db.meetingHistory.unshift(localHistoryItem);
        saveDB(db, false);
      }

      if (!wasKicked) {
        try {
          await apiFetch('/team/call/leave', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ team: teamName, userName: curUserName })
          });
        } catch (e) {}
        showToast('Você saiu da chamada.');
      }

      setTimeout(() => loadTeamMeetingHistory(), 300);`;

if (indexContent.includes(oldLeaveActiveCall)) {
  indexContent = indexContent.replace(oldLeaveActiveCall, newLeaveActiveCall);
  console.log('Updated leaveActiveCall with immediate local history recording');
}

// H. Filter meeting history by current user in renderMeetingHistoryList and loadTeamMeetingHistory
const oldLoadMeetingHistory = `    async function loadTeamMeetingHistory() {
      const db = getDB();
      const teamName = db.currentTeam || 'Professores';
      let history = db.meetingHistory || [];

      try {
        const res = await apiFetch(\`/team/call/history?team=\${encodeURIComponent(teamName)}\`);
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.history) && data.history.length > 0) {
            history = data.history;
            db.meetingHistory = history;
            saveDB(db, false);
          }
        }
      } catch (e) {}

      renderMeetingHistoryList(history);
    }`;

const newLoadMeetingHistory = `    async function loadTeamMeetingHistory() {
      const db = getDB();
      const teamName = db.currentTeam || 'Professores';
      const curUserName = (db.currentUser && db.currentUser.name) || '';
      let history = Array.isArray(db.meetingHistory) ? [...db.meetingHistory] : [];

      try {
        const url = \`/team/call/history?team=\${encodeURIComponent(teamName)}\${curUserName ? '&user=' + encodeURIComponent(curUserName) : ''}\`;
        const res = await apiFetch(url);
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.history)) {
            // Mescla histórico remoto preservando histórico local
            const remoteHistory = data.history;
            const map = new Map();
            remoteHistory.forEach(h => map.set(h.id, h));
            history.forEach(h => { if (!map.has(h.id)) map.set(h.id, h); });
            history = Array.from(map.values()).sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
            db.meetingHistory = history;
            saveDB(db, false);
          }
        }
      } catch (e) {}

      // Filtra para exibir apenas reuniões em que o usuário participou
      if (curUserName) {
        history = history.filter(m => {
          const isCaller = String(m.callerName || '').trim().toLowerCase() === curUserName.toLowerCase();
          const inParts = Array.isArray(m.participants) && m.participants.some(p => String(p.name || '').trim().toLowerCase() === curUserName.toLowerCase());
          return isCaller || inParts;
        });
      }

      renderMeetingHistoryList(history);
    }`;

if (indexContent.includes(oldLoadMeetingHistory)) {
  indexContent = indexContent.replace(oldLoadMeetingHistory, newLoadMeetingHistory);
  console.log('Updated loadTeamMeetingHistory with user scoping');
}

fs.writeFileSync(indexPath, indexContent, 'utf8');
console.log('Successfully applied all changes to docs/index.html!');
