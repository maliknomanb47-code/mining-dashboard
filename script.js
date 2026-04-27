// Login Check
if (localStorage.getItem("isLoggedIn") !== "true") {
  window.location.href = "dashboard.html";
}

/* SOUND SYSTEM */
let soundEnabled = localStorage.getItem("soundEnabled") !== "false";
const soundBtn = document.getElementById("soundToggleBtn");

function toggleSound() {
  soundEnabled = !soundEnabled;
  localStorage.setItem("soundEnabled", soundEnabled);
  if (soundBtn) soundBtn.innerText = soundEnabled ? "Sound: ON" : "Sound: OFF";
  playSound("click");
}

if (soundBtn) soundBtn.innerText = soundEnabled ? "Sound: ON" : "Sound: OFF";

function playSound(type) {
  if (!soundEnabled) return;

  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.frequency.value =
    type === "success" ? 700 :
    type === "error" ? 200 :
    type === "mine" ? 500 : 400;

  osc.type = "sine";
  gain.gain.setValueAtTime(0.2, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

  osc.start();
  osc.stop(ctx.currentTime + 0.2);
}

// Plan Data
const planRates = {
  basic: 0.00000001,
  pro: 0.00000005,
  premium: 0.00000010
};

const planNames = {
  basic: "Basic",
  pro: "Pro",
  premium: "Premium"
};

const planSpeeds = {
  basic: "Slow",
  pro: "Medium",
  premium: "Fast"
};

const planPower = {
  basic: 35,
  pro: 65,
  premium: 100
};

// Load Data
let balance = parseFloat(localStorage.getItem("balance")) || 0;
let earning = parseFloat(localStorage.getItem("earning")) || 0;
let activePlan = localStorage.getItem("activePlan") || "basic";
let history = JSON.parse(localStorage.getItem("history")) || [];
let isMining = localStorage.getItem("isMining") === "true";
let miningStartTime = parseInt(localStorage.getItem("miningStartTime")) || null;
let totalMiningSeconds = parseFloat(localStorage.getItem("totalMiningSeconds")) || 0;

let totalDeposits = parseFloat(localStorage.getItem("totalDeposits")) || 0;
let totalWithdrawals = parseFloat(localStorage.getItem("totalWithdrawals")) || 0;
let totalClaimed = parseFloat(localStorage.getItem("totalClaimed")) || 0;
let miningSessions = parseInt(localStorage.getItem("miningSessions")) || 0;

let savedWithdrawAddress = localStorage.getItem("withdrawAddress") || "";
let chartData = JSON.parse(localStorage.getItem("chartData")) || [];
let lastChartUpdate = 0;

// Elements
const balanceEl = document.getElementById("balance");
const earningEl = document.getElementById("earning");
const activePlanText = document.getElementById("activePlanText");
const planSpeed = document.getElementById("planSpeed");
const historyList = document.getElementById("historyList");
const userName = document.getElementById("userName");
const miningStatusEl = document.getElementById("miningStatus");
const miningAnimation = document.getElementById("miningAnimation");
const progressFill = document.getElementById("progressFill");
const progressPercent = document.getElementById("progressPercent");
const miningTimerEl = document.getElementById("miningTimer");
const totalMiningTimeEl = document.getElementById("totalMiningTime");
const miningLevelEl = document.getElementById("miningLevel");
const statsMiningLevelEl = document.getElementById("statsMiningLevel");
const withdrawAddressInput = document.getElementById("withdrawAddress");
const earningsChart = document.getElementById("earningsChart");
const notificationBox = document.getElementById("notificationBox");

const currentBoostText = document.getElementById("currentBoostText");
const currentBoostTextAlt = document.getElementById("currentBoostTextAlt");
const levelRewardText = document.getElementById("levelRewardText");

const levelProgressFill = document.getElementById("levelProgressFill");
const levelProgressPercent = document.getElementById("levelProgressPercent");
const levelProgressText = document.getElementById("levelProgressText");

const basicPlanCard = document.getElementById("basicPlanCard");
const proPlanCard = document.getElementById("proPlanCard");
const premiumPlanCard = document.getElementById("premiumPlanCard");

const totalDepositsEl = document.getElementById("totalDeposits");
const totalWithdrawalsEl = document.getElementById("totalWithdrawals");
const totalClaimedEl = document.getElementById("totalClaimed");
const miningSessionsEl = document.getElementById("miningSessions");

if (userName) userName.innerText = localStorage.getItem("username") || "User";
if (withdrawAddressInput) withdrawAddressInput.value = savedWithdrawAddress;

// Notifications
function showNotification(message, type = "success") {
  if (!notificationBox) return;

  const notification = document.createElement("div");
  notification.className = `notification ${type}`;
  notification.innerText = message;

  notificationBox.appendChild(notification);

  setTimeout(() => {
    notification.style.opacity = "0";
    notification.style.transform = "translateX(120%)";
  }, 2500);

  setTimeout(() => notification.remove(), 3000);
}

// Save Data
function saveData() {
  localStorage.setItem("balance", balance);
  localStorage.setItem("earning", earning);
  localStorage.setItem("activePlan", activePlan);
  localStorage.setItem("history", JSON.stringify(history));
  localStorage.setItem("isMining", isMining);
  localStorage.setItem("miningStartTime", miningStartTime);
  localStorage.setItem("totalMiningSeconds", totalMiningSeconds);
  localStorage.setItem("totalDeposits", totalDeposits);
  localStorage.setItem("totalWithdrawals", totalWithdrawals);
  localStorage.setItem("totalClaimed", totalClaimed);
  localStorage.setItem("miningSessions", miningSessions);
  localStorage.setItem("withdrawAddress", savedWithdrawAddress);
  localStorage.setItem("chartData", JSON.stringify(chartData));
}

function formatTime(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

// Level System
function getMiningLevel(seconds) {
  if (seconds >= 600) return 5;
  if (seconds >= 300) return 4;
  if (seconds >= 180) return 3;
  if (seconds >= 60) return 2;
  return 1;
}

function getLevelProgress(seconds) {
  let current = 0;
  let next = 60;

  if (seconds >= 600) {
    return { percent: 100, text: "Max Level Reached" };
  }

  if (seconds >= 300) {
    current = 300;
    next = 600;
  } else if (seconds >= 180) {
    current = 180;
    next = 300;
  } else if (seconds >= 60) {
    current = 60;
    next = 180;
  }

  return {
    percent: Math.min(100, Math.max(0, ((seconds - current) / (next - current)) * 100)),
    text: "Level Progress"
  };
}

// Boost System
function getLevelBoostMultiplier(level) {
  if (level >= 5) return 1.75;
  if (level >= 4) return 1.45;
  if (level >= 3) return 1.25;
  if (level >= 2) return 1.10;
  return 1;
}

function getLevelRewardText(level) {
  if (level >= 5) return "+75% Speed Boost";
  if (level >= 4) return "+45% Speed Boost";
  if (level >= 3) return "+25% Speed Boost";
  if (level >= 2) return "+10% Speed Boost";
  return "No Boost Yet";
}

function getBoostedMiningRate(seconds) {
  const level = getMiningLevel(seconds);
  return planRates[activePlan] * getLevelBoostMultiplier(level);
}

function getCurrentSessionSeconds() {
  if (!isMining || !miningStartTime) return 0;
  return (Date.now() - miningStartTime) / 1000;
}

function calculateEarning() {
  if (!isMining || !miningStartTime) return earning;

  const seconds = getCurrentSessionSeconds();
  const liveTotalSeconds = totalMiningSeconds + seconds;
  return earning + seconds * getBoostedMiningRate(liveTotalSeconds);
}

// Blockchain
function updateBlockchainAnimation() {
  const blocks = document.querySelectorAll(".block");
  const lines = document.querySelectorAll(".chain-line");
  const status = document.getElementById("blockchainStatus");

  if (!status) return;

  if (isMining) {
    status.innerText = "Blockchain validating ...";

    blocks.forEach((block, index) => {
      setTimeout(() => {
        block.classList.add("mining");
        const small = block.querySelector("small");
        if (small) small.innerText = "Mining...";
      }, index * 250);
    });

    lines.forEach((line, index) => {
      setTimeout(() => line.classList.add("active"), index * 250 + 150);
    });
  } else {
    status.innerText = "Blockchain idle";

    blocks.forEach(block => {
      block.classList.remove("mining");
      const small = block.querySelector("small");
      if (small) small.innerText = "Waiting...";
    });

    lines.forEach(line => line.classList.remove("active"));
  }
}

// Chart
function updateChartData(realEarning) {
  const now = Date.now();
  if (!isMining || now - lastChartUpdate < 3000) return;

  lastChartUpdate = now;

  chartData.push({
    time: new Date().toLocaleTimeString(),
    value: parseFloat(realEarning.toFixed(8))
  });

  if (chartData.length > 20) chartData.shift();

  saveData();
}

function drawEarningsChart() {
  if (!earningsChart) return;

  const ctx = earningsChart.getContext("2d");
  const width = earningsChart.clientWidth;
  const height = earningsChart.clientHeight;

  earningsChart.width = width;
  earningsChart.height = height;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 1;

  for (let i = 0; i <= 5; i++) {
    const y = (height / 5) * i;
    ctx.beginPath();
    ctx.moveTo(40, y + 10);
    ctx.lineTo(width - 10, y + 10);
    ctx.stroke();
  }

  ctx.fillStyle = "#94a3b8";
  ctx.font = "13px Arial";

  if (chartData.length === 0) {
    ctx.fillText("Start mining to generate earnings chart", 25, height / 2);
    return;
  }

  const values = chartData.map(item => item.value);
  const maxValue = Math.max(...values);
  const minValue = Math.min(...values);
  const range = maxValue - minValue || 1;

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.beginPath();

  chartData.forEach((item, index) => {
    const x = 45 + (index / Math.max(chartData.length - 1, 1)) * (width - 70);
    const y = height - 35 - ((item.value - minValue) / range) * (height - 70);

    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.stroke();

  chartData.forEach((item, index) => {
    const x = 45 + (index / Math.max(chartData.length - 1, 1)) * (width - 70);
    const y = height - 35 - ((item.value - minValue) / range) * (height - 70);

    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#94a3b8";
  ctx.fillText("ETH Earnings", 15, 20);
  ctx.fillText(maxValue.toFixed(8), 45, 35);
  ctx.fillText(minValue.toFixed(8), 45, height - 15);
}

function clearChart() {
  chartData = [];
  localStorage.removeItem("chartData");
  saveData();
  drawEarningsChart();
  showNotification("Chart cleared", "success");
  playSound("click");
}

// UI
function updateUI() {
  const realEarning = calculateEarning();
  const currentSessionSeconds = getCurrentSessionSeconds();
  const liveTotalMiningSeconds = totalMiningSeconds + currentSessionSeconds;
  const level = getMiningLevel(liveTotalMiningSeconds);
  const levelProgress = getLevelProgress(liveTotalMiningSeconds);
  const currentBoost = getLevelBoostMultiplier(level);

  if (balanceEl) balanceEl.innerText = balance.toFixed(8);
  if (earningEl) earningEl.innerText = realEarning.toFixed(8);

  if (activePlanText) activePlanText.innerText = planNames[activePlan];
  if (planSpeed) planSpeed.innerText = `${planSpeeds[activePlan]} • ${currentBoost.toFixed(2)}x Boost`;

  if (currentBoostText) currentBoostText.innerText = `${currentBoost.toFixed(2)}x`;
  if (currentBoostTextAlt) currentBoostTextAlt.innerText = `${currentBoost.toFixed(2)}x`;
  if (levelRewardText) levelRewardText.innerText = getLevelRewardText(level);

  if (miningStatusEl) miningStatusEl.innerText = isMining ? "Running" : "Stopped";

  if (miningAnimation) {
    miningAnimation.classList.toggle("running", isMining);
  }

  if (miningTimerEl) miningTimerEl.innerText = isMining ? formatTime(currentSessionSeconds) : "00:00:00";
  if (totalMiningTimeEl) totalMiningTimeEl.innerText = formatTime(liveTotalMiningSeconds);

  if (miningLevelEl) miningLevelEl.innerText = "Level " + level;
  if (statsMiningLevelEl) statsMiningLevelEl.innerText = "Level " + level;

  if (progressFill) progressFill.style.width = planPower[activePlan] + "%";
  if (progressPercent) progressPercent.innerText = planPower[activePlan] + "%";

  if (levelProgressFill) levelProgressFill.style.width = levelProgress.percent + "%";
  if (levelProgressPercent) levelProgressPercent.innerText = Math.floor(levelProgress.percent) + "%";
  if (levelProgressText) levelProgressText.innerText = levelProgress.text;

  if (totalDepositsEl) totalDepositsEl.innerText = totalDeposits.toFixed(8);
  if (totalWithdrawalsEl) totalWithdrawalsEl.innerText = totalWithdrawals.toFixed(8);
  if (totalClaimedEl) totalClaimedEl.innerText = totalClaimed.toFixed(8);
  if (miningSessionsEl) miningSessionsEl.innerText = miningSessions;

  updateActivePlanHighlight();
  updateBlockchainAnimation();
  updateChartData(realEarning);
  drawEarningsChart();
  renderHistory();
}

function renderHistory() {
  if (!historyList) return;

  historyList.innerHTML = "";

  if (history.length === 0) {
    historyList.innerHTML = "<li>No transaction history found</li>";
    return;
  }

  history.slice().reverse().forEach(item => {
    const li = document.createElement("li");
    li.innerText = item;
    historyList.appendChild(li);
  });
}

function updateActivePlanHighlight() {
  if (!basicPlanCard || !proPlanCard || !premiumPlanCard) return;

  basicPlanCard.classList.remove("active-plan");
  proPlanCard.classList.remove("active-plan");
  premiumPlanCard.classList.remove("active-plan");

  if (activePlan === "basic") basicPlanCard.classList.add("active-plan");
  if (activePlan === "pro") proPlanCard.classList.add("active-plan");
  if (activePlan === "premium") premiumPlanCard.classList.add("active-plan");
}

// Actions
function startMining() {
  if (isMining) {
    showNotification("Mining is already running", "warning");
    playSound("error");
    return;
  }

  isMining = true;
  miningStartTime = Date.now();
  miningSessions++;

  addHistory("Ethereum Mining Started");
  saveData();
  updateUI();

  showNotification("Mining started", "success");
  playSound("mine");
}

function stopMining() {
  if (!isMining) {
    showNotification("Mining is already stopped", "warning");
    playSound("error");
    return;
  }

  earning = calculateEarning();
  totalMiningSeconds += getCurrentSessionSeconds();

  isMining = false;
  miningStartTime = null;

  addHistory("Ethereum Mining Stopped");
  saveData();
  updateUI();

  showNotification("Mining stopped", "success");
  playSound("click");
}

function claimProfit() {
  const realEarning = calculateEarning();

  if (realEarning <= 0) {
    showNotification("No mining profit available", "error");
    playSound("error");
    return;
  }

  balance += realEarning;
  totalClaimed += realEarning;
  addHistory(`Claimed ${realEarning.toFixed(8)} ETH`);

  earning = 0;

  if (isMining) {
    totalMiningSeconds += getCurrentSessionSeconds();
    miningStartTime = Date.now();
  }

  saveData();
  updateUI();

  showNotification("Profit claimed", "success");
  playSound("success");
}

function depositAmount() {
  const amountInput = document.getElementById("amountInput");
  const amount = parseFloat(amountInput.value);

  if (!amount || amount <= 0) {
    showNotification("Invalid amount", "error");
    playSound("error");
    return;
  }

  balance += amount;
  totalDeposits += amount;

  addHistory(`Deposited ${amount.toFixed(8)} ETH`);

  amountInput.value = "";
  saveData();
  updateUI();

  showNotification("Deposit success", "success");
  playSound("success");
}

function withdrawAmount() {
  const amountInput = document.getElementById("amountInput");
  const amount = parseFloat(amountInput.value);
  const address = withdrawAddressInput ? withdrawAddressInput.value.trim() : "";

  if (!amount || amount <= 0) {
    showNotification("Invalid amount", "error");
    playSound("error");
    return;
  }

  if (amount > balance) {
    showNotification("Insufficient balance", "error");
    playSound("error");
    return;
  }

  if (!address.startsWith("0x") || address.length < 10) {
    showNotification("Invalid Ethereum address", "error");
    playSound("error");
    return;
  }

  balance -= amount;
  totalWithdrawals += amount;
  savedWithdrawAddress = address;

  addHistory(`Withdrawn ${amount.toFixed(8)} ETH to ${address}`);

  amountInput.value = "";
  saveData();
  updateUI();

  showNotification("Withdraw success", "success");
  playSound("success");
}

function selectPlan(plan) {
  earning = calculateEarning();

  if (isMining) {
    totalMiningSeconds += getCurrentSessionSeconds();
    miningStartTime = Date.now();
  }

  activePlan = plan;

  addHistory(`${planNames[plan]} plan activated`);

  saveData();
  updateUI();

  showNotification(`${planNames[plan]} plan activated`, "success");
  playSound("click");
}

// History
function addHistory(text) {
  const date = new Date().toLocaleString();
  history.push(`${text} - ${date}`);
  saveData();
}

function clearHistory() {
  history = [];
  saveData();
  updateUI();

  showNotification("History cleared", "success");
  playSound("click");
}

// Reset
function resetDashboard() {
  if (!confirm("Reset dashboard?")) return;

  balance = 0;
  earning = 0;
  activePlan = "basic";
  history = [];
  isMining = false;
  miningStartTime = null;
  totalMiningSeconds = 0;
  totalDeposits = 0;
  totalWithdrawals = 0;
  totalClaimed = 0;
  miningSessions = 0;
  savedWithdrawAddress = "";
  chartData = [];

  if (withdrawAddressInput) withdrawAddressInput.value = "";

  localStorage.removeItem("withdrawAddress");
  localStorage.removeItem("chartData");

  saveData();
  updateUI();

  showNotification("Dashboard reset", "success");
  playSound("success");
}

// Logout
function logoutUser() {
  localStorage.setItem("isLoggedIn", "false");
  window.location.href = "login.html";
}

// Loop
setInterval(updateUI, 1000);

// Initial Load
updateUI();