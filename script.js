/*******************************
 * 百家樂 AI（持久化 + 暖啟動 + 下注建議 + 匯入匯出 + 分段訓練）
 * + 後端多機器人（Enhanced RandomForestAI / Statistical Pattern RecognitionAI / Big Road AnalysisAI / Fusion）
 * 前端僅呼叫後端 API，不再進行本地 AI 預測與融合。
 *******************************/

// ==== UI 元素取得 ====
const loginContainer = document.querySelector('.login-container');
const passwordInput  = document.getElementById('password-input');
const loginBtn       = document.getElementById('login-btn');
const loginStatusEl  = document.getElementById('login-status');
const appContainer   = document.querySelector('.app-container');

const historyEl    = document.getElementById('history');
const probBEl      = document.getElementById('prob-B');
const probPEl      = document.getElementById('prob-P');
const probTEl      = document.getElementById('prob-T');
const suggestionEl = document.getElementById('suggestion');

const btnB = document.getElementById('btn-B');
const btnP = document.getElementById('btn-P');
const btnT = document.getElementById('btn-T');
const btnUndo = document.getElementById('btn-undo');
const btnReset = document.getElementById('btn-reset');

const currentCapitalEl = document.getElementById('current-capital');
const currentStakeEl   = document.getElementById('current-stake');
const lossStreakEl     = document.getElementById('loss-streak');

const setCapital5000Btn  = document.getElementById('set-capital-5000');
const setCapital10000Btn = document.getElementById('set-capital-10000');
const setCapital20000Btn = document.getElementById('set-capital-20000');
const setCapital30000Btn = document.getElementById('set-capital-30000');
const setCapital40000Btn = document.getElementById('set-capital-40000');
const setCapital50000Btn = document.getElementById('set-capital-50000');

const btnWin  = document.getElementById('btn-win');
const btnLose = document.getElementById('btn-lose');

// 匯入/匯出
const historyInputTextarea = document.getElementById('history-input-textarea');
const btnImportText = document.getElementById('btn-import-text');
const btnImportFile = document.getElementById('btn-import-file');
const fileInput      = document.getElementById('file-input');
const btnExportHistory = document.getElementById('btn-export-history');
const btnExportFull    = document.getElementById('btn-export-full');

// 模擬/重訓
const btnSimulate = document.getElementById('btn-simulate');
const btnRetrain  = document.getElementById('btn-retrain');

// ==== 全域狀態 ====
let gameHistory = [];
let initialCapital = 10000;
let currentCapital = initialCapital;
let baseStake = 0;
let lastStake = 0;
let lossStreak = 0;
let isReadyToPredict = false; // 此旗標主要用於提示後端模型是否準備好
let trainingAbort = false; // 此旗標現在僅用於模擬訓練流程的取消

// 新增旗標以避免重複顯示警告訊息
let isPredictionMinHistoryWarningActive = false; // 用於控制預測時歷史數據不足的警告
let isObservationWarningActive = false;          // 用於控制初期建議觀望的警告
let isTrainingMinHistoryWarningActive = false;   // 用於控制訓練時歷史數據不足的警告


// ==== 常數 ====
const THRESHOLD_BP = 0.07; // 你原本的門檻（只看莊/閒差距≥7%）

// 後端 API URL
const BACKEND_URL = 'https://past-lena-3a88888789-85a23257.koyeb.app'; // <--- 已修正為你提供的正確網址

// localStorage Keys
const LS = {
  HISTORY: 'bacc_ai_history_v1',
  // MODEL 和 META 不再直接儲存本地 brain.js 模型狀態，而是用於表示後端模型狀態
  BACKEND_MODEL_READY: 'bacc_ai_backend_model_ready',
};

// 內建預載牌路 (仍保留用於初次填充歷史)
const PRELOADED_HISTORY_DATA = `P P T B T B P B P P B B T B B P B B P B B T P B B T P B P B P B B T P T B B P P B P B P T P B B B P B B B B P P P B P B P B P B T P B B P B P T B B P B B P T T B P B B P P B P B P T P B P B P T T B P B B P B B P T T B P B B B B B P P B P B B P P P P P P B B T B T B P P P B P B P B P B T P B B P B B B P P B B P B B T P T B B P B P B P B B P B P T T B B B B P B B B P B T P P B B B P P P B P B P P P B P T B P B T B P B P P P P B P B P B T T B P B B P P P B P B T B P B P B P T P B B P B B P T B P T B B B P T B B P B B P T B B P B P B T B B P P B B P T P P B P B B B B P B P B B T P B P B T T B P P B P P B B P B P T P P P P B B B B B P B P B P B B P B P P B B T P B P B P B B B P B P B P T B P B P T B B P B B P P P B B P B T B T B P B P T P B B P P P B P B P B B T P B P B P B B B B P B B B B B P P P P P B P P P P P B P P B P B B P T B P B P P T P B B T B P T P B P B B P B B T P P P P T P T B B P B B P P P B P B P T P P T P P B P P B P P B P P T B P B
P P B B B B T T T B B B B B B P P P T P T B P P T P B P P B P P P P B P B P P B B P B B B B P P P P P T P B P P B T B B B B P B B B B B B P B P P B P P B P B B P B P B P P T P B P B B P P T B B P P B T T B P B B B T T B B P B T P B P B P P P B P B P P B P P P P B B P P T P B B P P B T B B P P P T P B T P B B P B B T T B B P B B P P P P B B P P T P B B P P B T B B P P P T P B T P B B P B B T T B B P B B B P P P P B B P P T P B B P P B T B B P P P T P B T P B B P B B T T B B P B B B B B B P B T T P B B B P B B P B P B P B P P P P P P P B B B P T P B T B B B B T B P B B B B B B P B P B B P P B P P P P P B B B B B T B B P B P T P B P B B P B B B P P P B P P B P P B B P P B P B B B B B B B B P T P B P B P P B B P B P P T B B P P B B P B B T P P B T P B B P B P B P B B B B B P P P B B P P B T P P B T B P P P B B P B B B P B P P B B B B B P P T B B P P B P B P P P P B B P P B P P T P P P B P P P B B B P P B P B B P T B P P T P P P B B P P T P T B T P B P P B B P P P B B P P B P T P P P B B P P B P B P B B P T B P T T P T B T P T P T P P B B P P P P P`;

// ==== 小工具 ====
const setStatus = (msg) => (suggestionEl.innerHTML = msg);
const log = (...a) => console.log('[AI]', ...a);

function debounce(fn, ms = 300){
  let t = null;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// ==== 資本控制 ====
function setInitialCapital(amount){
  initialCapital = amount;
  currentCapital = initialCapital;
  baseStake = initialCapital * 0.05;
  lastStake = baseStake;
  lossStreak = 0;
  updateUI();
}
function calculateStake(){
  const stakes = [0.05, 0.15, 0.3, 0.5];
  return lossStreak < stakes.length ? initialCapital * stakes[lossStreak] : 0;
}

// ==== 下注建議（保留你原本的 7% 差距規則與輸出樣式） ====
function renderAiBetSuggestion(probB, probP, probT, opts = {}){
  const stake = typeof opts.stake === 'number' ? opts.stake : null;
  const diff  = Math.abs(probB - probP);

  const pctB = (probB*100).toFixed(2);
  const pctP = (probP*100).toFixed(2);
  const pctT = (probT*100).toFixed(2);

  if (!(probB + probP + probT > 0)){
    suggestionEl.innerHTML = '輸出過低，暫以均分（觀望）';
    return;
  }

  if (diff >= THRESHOLD_BP){
    const side = probB > probP ? '莊' : '閒';
    const gap = (diff*100).toFixed(2);
    const sidePct = (Math.max(probB,probP)*100).toFixed(2);
    suggestionEl.innerHTML = `
      <div>莊家 ${pctB}% / 閒家 ${pctP}% / 和局 ${pctT}%</div>
      <div style="margin-top:6px;font-weight:700;">
        下注建議：<span style="padding:2px 8px;border-radius:10px;box-shadow:0 0 10px rgba(0,255,231,.55);">${side}</span>
        （優勢 ${gap}%｜${side} 機率 ${sidePct}%）
        ${stake !== null ? `｜建議下注金額：${stake.toFixed(2)}` : ''}
      </div>
    `;
  } else {
    suggestionEl.innerHTML = `
      <div>莊家 ${pctB}% / 閒家 ${pctP}% / 和局 ${pctT}%</div>
      <div style="margin-top:6px;font-weight:700;">下注建議：觀望（莊/閒差距 < 7%）</div>
    `;
  }
}

// ==== 預測 (現在只呼叫後端 API) ====
async function predictNextResult(){ // <-- 函式設為非同步
    // 後端預測最低要求為 100 筆歷史紀錄
    const MIN_HISTORY_FOR_BACKEND_PREDICT = 100;

    lastStake = calculateStake();
    currentStakeEl.textContent = lastStake.toFixed(2);

    // --- 邏輯 1: 歷史數據不足 100 筆，無法啟用 AI 預測 ---
    if (gameHistory.length < MIN_HISTORY_FOR_BACKEND_PREDICT){
        probBEl.textContent = probPEl.textContent = probTEl.textContent = '—';
        // 只有當警告狀態從非激活變為激活，或狀態訊息有變化時才更新
        const newWarningMessage = `請累積至少 ${MIN_HISTORY_FOR_BACKEND_PREDICT} 局紀錄以啟用 AI 預測（目前 ${gameHistory.length} 局）。後端模型需要更多數據。`;
        if (!isPredictionMinHistoryWarningActive || suggestionEl.innerHTML !== newWarningMessage) { 
            setStatus(newWarningMessage);
            isPredictionMinHistoryWarningActive = true;
            isObservationWarningActive = false; // 如果這個警告激活，則觀望警告應非激活
        }
        return;
    } else {
        isPredictionMinHistoryWarningActive = false; // 歷史數據足夠，重置警告旗標
    }

    // --- 邏輯 2: 歷史數據在 16 到 99 之間，建議觀望 ---
    // （如果達到 100 筆，此邏輯不會觸發，會直接進入後端預測）
    if (gameHistory.length <= 15){ 
        probBEl.textContent = probPEl.textContent = probTEl.textContent = '—';
        // 只有當警告狀態從非激活變為激活，或狀態訊息有變化時才更新
        const newObservationMessage = `累計局數 ${gameHistory.length} 局，建議觀望`;
        if (!isObservationWarningActive || suggestionEl.innerHTML !== newObservationMessage) { 
            setStatus(newObservationMessage);
            isObservationWarningActive = true;
            isPredictionMinHistoryWarningActive = false; // 如果這個警告激活，則預測警告應非激活
        }
        return;
    } else {
        isObservationWarningActive = false; // 歷史數據超過觀望範圍，重置警告旗標
    }

    // 如果執行到這裡，表示歷史數據足以進行後端預測 (>= 100 且 > 15)
    setStatus('AI 預測中... (呼叫後端綜合分析)');
    try {
        const response = await fetch(`${BACKEND_URL}/predict`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ history: gameHistory }),
        });

        if (!response.ok) {
            console.error('Backend API error:', response.status, response.statusText);
            setStatus('後端預測失敗，請檢查網路或後端服務。');
            return;
        }

        const data = await response.json();
        if (data.error) {
            console.error('Backend API returned error:', data.error);
            setStatus(`後端預測錯誤: ${data.error}`);
            return;
        }
        
        // 使用後端返回的融合機率
        const probB = data.probB;
        const probP = data.probP;
        const probT = data.probT;

        probBEl.textContent = (probB*100).toFixed(2);
        probPEl.textContent = (probP*100).toFixed(2);
        probTEl.textContent = (probT*100).toFixed(2);
        
        renderAiBetSuggestion(probB, probP, probT, { stake: lastStake });

    } catch (e) {
        console.error('Error fetching from backend:', e);
        setStatus('連線後端失敗，請檢查網路。');
    }
}

// ==== UI 操作 ====
function handleWin(){ currentCapital += lastStake; lossStreak = 0; lastStake = calculateStake(); updateUI(); }
function handleLose(){ currentCapital -= lastStake; lossStreak++;    lastStake = calculateStake(); updateUI(); }

function handleResult(result){
  gameHistory.push(result);
  saveHistoryDebounced();
  updateUI();
  // 每添加一局就觸發後端訓練 (如果歷史長度達到要求)
  sendHistoryToBackendForTraining(gameHistory); 
}
function handleUndo(){
  if (gameHistory.length){
    gameHistory.pop();
    saveHistoryDebounced();
    updateUI();
    // 撤銷後也觸發後端訓練，讓模型適應新的歷史
    sendHistoryToBackendForTraining(gameHistory);
  }
}
function handleReset(){
  gameHistory = [];
  lossStreak = 0;
  currentCapital = initialCapital;
  lastStake = baseStake;
  saveHistoryDebounced();
  updateUI();
  // 重置後也觸發後端訓練 (清空歷史或使用預設虛擬數據)
  sendHistoryToBackendForTraining(gameHistory); 
}
function updateUI(){
  historyEl.textContent = gameHistory.length ? gameHistory.join(' ') : '—';
  currentCapitalEl.textContent = currentCapital.toFixed(2);
  lossStreakEl.textContent = lossStreak;
  predictNextResult(); // 此處呼叫 predictNextResult 會等待其完成
}
function handleCapitalButtonClick(e){
  document.querySelectorAll('.button-group.capital-buttons .neon-btn').forEach(btn => btn.classList.remove('active'));
  e.target.classList.add('active');
  setInitialCapital(parseInt(e.target.textContent.replace(/,/g,''),10));
}

// ==== 匯入 ====
function importHistory(newHistoryArray){
  const clean = newHistoryArray.filter(x => ['B','P','T'].includes(x));
  const combined = [...gameHistory, ...clean];
  gameHistory = combined.slice(-10000); // 限制歷史長度
  saveHistoryDebounced();
  // 匯入後觸發後端訓練
  sendHistoryToBackendForTraining(gameHistory); 
  updateUI();
  setStatus(`已成功匯入 ${newHistoryArray.length} 筆牌路數據，並已通知後端訓練。`); // 更新狀態提示，使用 newHistoryArray.length 顯示實際匯入數量
}
function handleImportText(){
  const text = historyInputTextarea.value.toUpperCase().trim();
  const arr = text.split(/\s+|(?=[BPT])/).filter(Boolean);
  if (arr.length){
    importHistory(arr);
    historyInputTextarea.value = '';
    // 狀態提示已在 importHistory 中處理
  } else setStatus('請輸入有效的牌路數據（例如：B P B T）');
}
function handleImportFile(e){
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (ev) => { // 設為 async 以使用 await
    try{
      const data = JSON.parse(ev.target.result);
      if (data.history && Array.isArray(data.history)){ // 現在只匯入歷史，不涉及本地模型
          gameHistory = data.history || [];
          saveHistory(); 
          setStatus('已成功匯入歷史數據。正在通知後端訓練...');
          await sendHistoryToBackendForTraining(gameHistory); // 等待後端訓練完成
          updateUI();
          setStatus(`已從檔案成功匯入 ${gameHistory.length} 筆牌路數據，後端訓練完成。`);
      } else if (Array.isArray(data)){ // 如果只是純歷史陣列
          importHistory(data);
          // 狀態提示已在 importHistory 中處理
      } else {
          setStatus('檔案格式不正確，請匯入有效的 JSON 陣列或包含歷史的資料檔。');
      }
    } catch(err){
      log('File read error:', err);
      setStatus('檔案讀取失敗或格式錯誤，請檢查檔案。');
    }
  };
  reader.readAsText(file);
}

// ==== 持久化 ====
function saveHistory(){
  try{ localStorage.setItem(LS.HISTORY, JSON.stringify(gameHistory.slice(-10000))); }
  catch(e){ log('saveHistory error', e); }
}
const saveHistoryDebounced = debounce(saveHistory, 300);

// 不再保存本地模型，但保留一個標示後端模型是否準備好的機制
async function checkBackendModelStatus() {
    try {
        const response = await fetch(`${BACKEND_URL}/health`);
        const data = await response.json();
        if (response.ok && data.ml_model_loaded) {
            isReadyToPredict = true;
            localStorage.setItem(LS.BACKEND_MODEL_READY, 'true');
            setStatus('後端 AI 模型已就緒。');
            updateUI(); // 模型就緒後立即更新UI以顯示預測
        } else {
            isReadyToPredict = false;
            localStorage.removeItem(LS.BACKEND_MODEL_READY);
            setStatus('後端 AI 模型尚未準備好。');
        }
    } catch (e) {
        isReadyToPredict = false;
        localStorage.removeItem(LS.BACKEND_MODEL_READY);
        setStatus('無法連線後端 AI 模型。');
        console.error('無法連線後端健康檢查:', e);
    }
}


function loadHistory(){
  try{
    const raw = localStorage.getItem(LS.HISTORY);
    gameHistory = raw ? JSON.parse(raw) : [];
  }catch(e){
    gameHistory = []; log('loadHistory error', e);
  }
}

// ==== 初始化/訓練 (現在主要負責協調後端訓練) ====
async function initializeSystem(){
  setInitialCapital(initialCapital);
  loadHistory();
  updateUI(); // 初次更新UI，可能會顯示「歷史不足」

  // 檢查後端模型狀態
  await checkBackendModelStatus(); 

  // 如果後端模型未就緒，嘗試發送現有歷史進行初始訓練
  // 注意：後端訓練需要至少 100 筆數據
  const MIN_HISTORY_FOR_INITIAL_BACKEND_TRAIN = 100;

  if (!isReadyToPredict && gameHistory.length >= MIN_HISTORY_FOR_INITIAL_BACKEND_TRAIN) {
      setStatus('後端模型未載入，正在用現有歷史觸發後端初始訓練...');
      await sendHistoryToBackendForTraining(gameHistory);
  } else if (!isReadyToPredict && gameHistory.length < MIN_HISTORY_FOR_INITIAL_BACKEND_TRAIN) {
      // 如果歷史數據不足，嘗試用預載數據訓練後端
      setStatus('後端模型未載入且歷史數據不足，正在用預載數據觸發後端初始訓練...');
      const preloadedHistory = PRELOADED_HISTORY_DATA.trim().split(/\s+/).filter(Boolean);
      await sendHistoryToBackendForTraining(preloadedHistory);
  }
  // 再次檢查狀態，因為訓練可能已完成
  await checkBackendModelStatus();
}

async function sendHistoryToBackendForTraining(history) {
    // 後端訓練要求至少 100 筆紀錄
    const MIN_HISTORY_FOR_BACKEND_TRAIN = 100; 

    if (history.length < MIN_HISTORY_FOR_BACKEND_TRAIN) {
        // 只有當警告狀態從非激活變為激活，或狀態訊息有變化時才更新
        const newTrainingWarningMessage = `歷史數據不足 ${MIN_HISTORY_FOR_BACKEND_TRAIN} 筆（目前 ${history.length} 局），暫不訓練後端模型。`;
        if (!isTrainingMinHistoryWarningActive || suggestionEl.innerHTML !== newTrainingWarningMessage) { 
            console.warn(newTrainingWarningMessage);
            setStatus(newTrainingWarningMessage);
            isTrainingMinHistoryWarningActive = true;
        }
        return;
    } else {
        isTrainingMinHistoryWarningActive = false; // 歷史數據足夠，重置警告旗標
    }
    setStatus('正在將歷史數據發送至後端進行訓練...'); // 這個會覆蓋之前的警告狀態
    try {
        const response = await fetch(`${BACKEND_URL}/train`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ history: history }),
        });
        const data = await response.json();
        if (response.ok) {
            setStatus(`後端訓練完成：${data.message}`);
            isReadyToPredict = true; // 訓練成功，標記為就緒
            localStorage.setItem(LS.BACKEND_MODEL_READY, 'true');
        } else {
            console.error('後端訓練錯誤:', data.message);
            setStatus(`後端訓練失敗：${data.message}`);
            isReadyToPredict = false;
            localStorage.removeItem(LS.BACKEND_MODEL_READY);
        }
    } catch (e) {
        console.error('連線後端訓練失敗:', e);
        setStatus('連線後端訓練失敗。');
        isReadyToPredict = false;
        localStorage.removeItem(LS.BACKEND_MODEL_READY);
    }
    updateUI(); // 訓練或失敗後更新 UI
}

// 現在增量訓練直接觸發後端訓練
function incrementalTrainWithSession(){
    const combined = gameHistory.slice();
    // 後端訓練要求至少 100 筆紀錄
    sendHistoryToBackendForTraining(combined); 
}

// 匯出功能仍導出前端歷史，不再涉及本地模型
function downloadFile(filename, data){
  const blob = new Blob([data], { type:'application/json' });
  const url  = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}
function exportCurrentHistory(){
  const data = JSON.stringify(gameHistory, null, 2);
  const date = new Date().toISOString().slice(0,10);
  downloadFile(`牌路歷史_${date}.json`, data);
  setStatus('已匯出當前牌路歷史。');
}
function exportFullModel(){
  // 現在「匯出完整模型」僅匯出歷史，不再有本地模型數據
  const exportData = { history: gameHistory };
  const data = JSON.stringify(exportData, null, 2);
  const date = new Date().toISOString().slice(0,10);
  downloadFile(`百家樂AI_歷史數據_${date}.json`, data);
  setStatus('已匯出歷史數據 (模型已移至後端)。');
}

// 隨機模擬 & 重訓
function simulateRandomGame(){
  const probs = [{r:'B', p:0.4586}, {r:'P', p:0.4462}, {r:'T', p:0.0952}];
  // 調整生成數量，確保單次點擊通常能達到 100 筆
  const hands = Math.floor(Math.random()*(200-100+1))+100; // 生成 100 到 200 局
  const newHistory = [];
  for (let i=0;i<hands;i++){
    const rand = Math.random(); let sum = 0;
    for (const prob of probs){ sum += prob.p; if (rand <= sum){ newHistory.push(prob.r); break; } }
  }
  gameHistory = [];
  importHistory(newHistory); // importHistory 會觸發後端訓練
  setStatus(`已生成 ${hands} 局隨機牌路，正在通知後端重新訓練 AI。`);
}

async function retrainAI(isFromSimulate = false){
  trainingAbort = true; // 停止可能的本地訓練（如果還有用到）
  localStorage.removeItem(LS.BACKEND_MODEL_READY); // 標記後端模型為未就緒

  if (!isFromSimulate) {
    handleReset(); // 如果不是模擬，則重置歷史 (會觸發後端訓練)
    setStatus('正在重置牌路並通知後端重新訓練...');
  } else {
    // simulateRandomGame 會呼叫 importHistory，後者會觸發訓練
    setStatus('正在生成隨機牌路並通知後端重新訓練...');
  }
  // 重新初始化時會檢查並訓練後端模型
  await initializeSystem();
}

// ==== 登入（保留你的密碼） ====
const validPasswords = ['pp0213','pp021115','pp03561','pp078954','pp09548'];
function checkPassword(){
  const entered = passwordInput.value.trim();
  if (validPasswords.includes(entered)){
    loginContainer.style.display = 'none';
    appContainer.style.display = 'flex';
    initializeSystem();
  } else {
    loginStatusEl.textContent = '密碼錯誤，請重新輸入';
    loginStatusEl.style.color = '#ff6347';
  }
}

// ==== 事件繫結 ====
loginBtn.addEventListener('click', checkPassword);
passwordInput.addEventListener('keypress', e => { if (e.key === 'Enter') checkPassword(); });

btnB.addEventListener('click', () => handleResult('B'));
btnP.addEventListener('click', () => handleResult('P'));
btnT.addEventListener('click', () => handleResult('T'));
btnUndo.addEventListener('click', handleUndo);
btnReset.addEventListener('click', handleReset);
btnWin.addEventListener('click', handleWin);
btnLose.addEventListener('click', handleLose);

[
  setCapital5000Btn,setCapital10000Btn,setCapital20000Btn,
  setCapital30000Btn,setCapital40000Btn,setCapital50000Btn
].forEach(btn => btn && btn.addEventListener('click', handleCapitalButtonClick));

btnImportText.addEventListener('click', handleImportText);
btnImportFile.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', handleImportFile);
btnExportHistory.addEventListener('click', exportCurrentHistory);
btnExportFull.addEventListener('click', exportFullModel);

btnSimulate.addEventListener('click', simulateRandomGame);
btnRetrain.addEventListener('click', () => retrainAI(false));

// 頁面卸載前保險保存
window.addEventListener('beforeunload', () => { try{ saveHistory(); }catch(_){} });