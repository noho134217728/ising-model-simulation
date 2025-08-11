document.addEventListener('DOMContentLoaded', () => {
    // ---- DOM要素の取得 ----
    const canvas = document.getElementById('isingCanvas');
    const ctx = canvas.getContext('2d');
    const tempSlider = document.getElementById('tempSlider');
    const tempValue = document.getElementById('tempValue');
    const jSlider = document.getElementById('jSlider');
    const jValue = document.getElementById('jValue');
    const startButton = document.getElementById('startButton');
    const stopButton = document.getElementById('stopButton');
    const resetButton = document.getElementById('resetButton');
    const criticalTempButton = document.getElementById('criticalTempButton');

    // ---- シミュレーション設定 ----
    const L = 80;
    canvas.width = 400;
    canvas.height = 400;
    const cellSize = canvas.width / L;
    let spins = [];
    let T = parseFloat(tempSlider.value);
    let J = parseFloat(jSlider.value);

    let simulationId = null;
    let timeStep = 0;
    
    // ---- 物理量計算用 ----
    let energyHistory = [];

    // ---- Chart.jsの初期化 ----
    const createChart = (elementId) => {
        const chartCtx = document.getElementById(elementId).getContext('2d');
        return new Chart(chartCtx, {
            type: 'line',
            data: { labels: [], datasets: [{ label: '', data: [], tension: 0.1, pointRadius: 0 }] },
            options: { 
                scales: { 
                    x: { 
                        title: { display: true, text: 'Time Step' } 
                    } 
                },
                animation: {
                    duration: 0 // アニメーションを無効化してパフォーマンスを向上
                }
            }
        });
    };
    const magnetizationChart = createChart('magnetizationChart');
    const energyChart = createChart('energyChart');
    const specificHeatChart = createChart('specificHeatChart');

    /** スピン配列を初期化 */
    const initializeSpins = () => {
        spins = Array.from({ length: L }, () =>
            Array.from({ length: L }, () => (Math.random() > 0.5 ? 1 : -1))
        );
    };
    
    /** スピンをキャンバスに描画 */
    const drawSpins = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < L; i++) {
            for (let j = 0; j < L; j++) {
                ctx.fillStyle = spins[i][j] === 1 ? '#333' : '#eee';
                ctx.fillRect(i * cellSize, j * cellSize, cellSize, cellSize);
            }
        }
    };

    /** モンテカルロ・ステップ */
    const monteCarloStep = () => {
        for (let k = 0; k < L * L; k++) {
            const i = Math.floor(Math.random() * L);
            const j = Math.floor(Math.random() * L);
            const spin = spins[i][j];
            
            const top    = spins[i][(j - 1 + L) % L];
            const bottom = spins[i][(j + 1) % L];
            const left   = spins[(i - 1 + L) % L][j];
            const right  = spins[(i + 1) % L][j];
            
            const neighborsSum = top + bottom + left + right;
            const deltaE = 2 * J * spin * neighborsSum;
            
            if (deltaE < 0 || Math.random() < Math.exp(-deltaE / T)) {
                spins[i][j] *= -1;
            }
        }
    };

    /** 物理量を計算してグラフを更新 */
    const updatePhysics = (isInitialStep = false) => {
        let M = 0;
        let E = 0;
        for (let i = 0; i < L; i++) {
            for (let j = 0; j < L; j++) {
                M += spins[i][j];
                const neighborsSum = spins[i][(j + 1) % L] + spins[(i + 1) % L][j];
                E -= J * spins[i][j] * neighborsSum;
            }
        }

        if (!isInitialStep) {
            energyHistory.push(E);
            if (energyHistory.length > 100) {
                energyHistory.shift();
            }
        }
        const n = energyHistory.length;
        const currentAvgE = n > 0 ? energyHistory.reduce((a, b) => a + b, 0) / n : 0;
        const currentAvgESq = n > 0 ? energyHistory.reduce((a, b) => a + b * b, 0) / n : 0;
        const C = (T > 0.1 && n > 1) ? (currentAvgESq - currentAvgE * currentAvgE) / (T * T) : 0;

        const addData = (chart, label, data) => {
            chart.data.labels.push(timeStep);
            chart.data.datasets[0].label = label;
            chart.data.datasets[0].data.push(data);
            
            // 以下の古いデータを削除する処理をコメントアウトまたは削除します
            /*
            if(chart.data.labels.length > 100) { 
                chart.data.labels.shift();
                chart.data.datasets[0].data.shift();
            }
            */

            // 'lazy' はChart.js 3.x以降で、描画負荷を軽減するオプションです
            chart.update('lazy');
        };
        
        addData(magnetizationChart, 'Magnetization', M / (L * L));
        addData(energyChart, 'Energy', E / (L*L));
        addData(specificHeatChart, 'Specific Heat', C / (L*L));

        if (!isInitialStep) {
            timeStep++;
        }
    };
    
    /** シミュレーションループ */
    const simulationLoop = () => {
        monteCarloStep();
        if (timeStep % 5 === 0) { // 描画は数ステップに一回でOK
            drawSpins();
            updatePhysics();
        } else {
             updatePhysics(); // 物理量計算は毎ステップ
        }
        simulationId = requestAnimationFrame(simulationLoop);
    };

    /** グラフと状態をリセットする関数 */
    const resetSimulation = () => {
        if (simulationId) {
            cancelAnimationFrame(simulationId);
            simulationId = null;
        }
        const clearChart = (chart) => {
            chart.data.labels = [];
            chart.data.datasets[0].data = [];
            chart.update('none');
        };
        clearChart(magnetizationChart);
        clearChart(energyChart);
        clearChart(specificHeatChart);
        
        timeStep = 0;
        energyHistory = [];
        initializeSpins();
        drawSpins();

        updatePhysics(true); // ステップ0の物理量をプロット
    };

    // ---- イベントリスナーの設定 ----
    startButton.addEventListener('click', () => {
        if (!simulationId) {
            if (timeStep === 0) {
                 timeStep++;
            }
            simulationLoop();
        }
    });

    stopButton.addEventListener('click', () => {
        if (simulationId) {
            cancelAnimationFrame(simulationId);
            simulationId = null;
        }
    });

    resetButton.addEventListener('click', resetSimulation);

    tempSlider.addEventListener('input', (e) => {
        T = parseFloat(e.target.value);
        tempValue.textContent = T.toFixed(2);
    });

    jSlider.addEventListener('input', (e) => {
        J = parseFloat(e.target.value);
        jValue.textContent = J.toFixed(1);
    });
    
    criticalTempButton.addEventListener('click', () => {
        const criticalT = 2.269 * Math.abs(J);
        T = criticalT > 5 ? 5 : criticalT; // スライダーの最大値を超えないように
        tempSlider.value = T;
        tempValue.textContent = T.toFixed(2);
    });

    // ---- 初期化処理 ----
    resetSimulation();
    tempValue.textContent = T.toFixed(2);
    jValue.textContent = J.toFixed(1);
});