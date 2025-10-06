// js/app.js
/**
 * Главный класс приложения L-систем с работающим пошаговым режимом
 */
class LSystemsApp {
    constructor() {
        this.lSystem = null;
        this.parser = null;
        this.renderer2D = null;
        this.renderer3D = null;
        this.themeManager = null;
        this.controlPanel = null;
        
        this.state = {
            currentRenderMode: '2d',
            isSimulationRunning: false,
            currentSpeed: 5, // Изменено с 50 на 5
            currentSettings: null,
            isInitialized: false,
            currentPreset: 'koch',
            currentStep: 0,
            useStepByStep: false,
            animationProgress: 0 // Для постепенной отрисовки в 3D
        };
        
        this.animationFrameId = null;
        this.lastRenderTime = 0;
        this.startTime = 0;
        
        // Привязка контекста
        this.handleThemeChange = this.handleThemeChange.bind(this);
        this.handleSettingsApply = this.handleSettingsApply.bind(this);
        this.handleSimulationStart = this.handleSimulationStart.bind(this);
        this.handleSimulationStop = this.handleSimulationStop.bind(this);
        this.handleSimulationStep = this.handleSimulationStep.bind(this);
        this.handleSimulationReset = this.handleSimulationReset.bind(this);
        this.handleSpeedChange = this.handleSpeedChange.bind(this);
        this.handlePresetChange = this.handlePresetChange.bind(this);
        this.handleRenderModeChange = this.handleRenderModeChange.bind(this);

        this.init();
    }

    async init() {
        try {
            console.log('🚀 Инициализация приложения L-систем...');
            
            this.createBasicModules();
            this.initThemeManager();
            this.initCoreModules();
            this.initRenderers();
            this.initControlPanel();
            this.loadInitialPreset();
            
            this.state.isInitialized = true;
            console.log('✅ Приложение L-систем успешно инициализировано');
            this.showWelcomeMessage();
            
        } catch (error) {
            console.error('❌ Ошибка инициализации приложения:', error);
            this.showError('Ошибка инициализации приложения', error.message);
            this.state.isInitialized = true;
        }
    }

    createBasicModules() {
        if (!this.lSystem) {
            class BasicLSystem {
                constructor(axiom = 'F', rules = {}, angle = 25, iterations = 4) {
                    this.axiom = axiom;
                    this.rules = rules;
                    this.angle = angle;
                    this.iterations = iterations;
                    this.currentIteration = 0;
                    this.generatedString = axiom;
                    this.generationComplete = false;
                }
                
                setParameters(axiom, rules, angle, iterations) {
                    this.axiom = axiom;
                    this.rules = this.parseRules(rules);
                    this.angle = angle;
                    this.iterations = iterations;
                    this.reset();
                }
                
                parseRules(rules) {
                    if (typeof rules === 'string') {
                        const result = {};
                        const lines = rules.split('\n');
                        for (const line of lines) {
                            if (line.includes('->')) {
                                const [key, value] = line.split('->');
                                if (key && value) {
                                    result[key.trim()] = value.trim();
                                }
                            }
                        }
                        return result;
                    }
                    return rules;
                }
                
                generateAll() { 
                    this.reset();
                    for (let i = 0; i < this.iterations; i++) {
                        this.iterate();
                    }
                    return this.generatedString; 
                }
                
                iterate() {
                    if (this.currentIteration >= this.iterations) {
                        this.generationComplete = true;
                        return this.generatedString;
                    }
                    
                    let result = '';
                    for (let i = 0; i < this.generatedString.length; i++) {
                        const char = this.generatedString[i];
                        result += this.rules[char] || char;
                    }
                    this.generatedString = result;
                    this.currentIteration++;
                    this.generationComplete = this.currentIteration >= this.iterations;
                    return this.generatedString;
                }
                
                reset() {
                    this.currentIteration = 0;
                    this.generatedString = this.axiom;
                    this.generationComplete = false;
                }
                
                getStats() { 
                    return { 
                        currentIteration: this.currentIteration, 
                        stringLength: this.generatedString.length,
                        generationComplete: this.generationComplete
                    }; 
                }
                
                static createPreset(name) {
                    const presets = {
                        koch: { 
                            axiom: 'F', 
                            rules: {'F': 'F+F--F+F'}, 
                            angle: 60, 
                            iterations: 4
                        },
                        plant: { 
                            axiom: 'X', 
                            rules: {'X': 'F[+X]F[-X]+X', 'F': 'FF'}, 
                            angle: 25, 
                            iterations: 5
                        },
                        dragon: {
                            axiom: 'FX',
                            rules: {'X': 'X+YF+', 'Y': '-FX-Y'},
                            angle: 90,
                            iterations: 10
                        },
                        tree: {
                            axiom: 'F',
                            rules: {'F': 'F[+F]F[-F]F'},
                            angle: 25.7,
                            iterations: 5
                        },
                        sierpinski: {
                            axiom: 'F-G-G',
                            rules: {'F': 'F-G+F+G-F', 'G': 'GG'},
                            angle: 120,
                            iterations: 5
                        },
                        // Новые предустановки
                        bush: {
                            axiom: 'F',
                            rules: {'F': 'FF+[+F-F-F]-[-F+F+F]'},
                            angle: 22.5,
                            iterations: 4
                        },
                        fractalTree: {
                            axiom: 'F',
                            rules: {'F': 'F[+FF][-FF]F[-F][+F]F'},
                            angle: 35,
                            iterations: 4
                        },
                        weed: {
                            axiom: 'F',
                            rules: {'F': 'FF-[-F+F+F]+[+F-F-F]'},
                            angle: 22.5,
                            iterations: 4
                        }
                    };
                    return presets[name] || null;
                }
            }
            this.lSystem = new BasicLSystem();
        }

        if (!this.parser) {
            class BasicParser {
                constructor(angle = 25, stepLength = 10, width = 2) {
                    this.angle = angle;
                    this.stepLength = stepLength;
                    this.width = width;
                    this.commands = [];
                }
                
                setParameters(angle, length, width) {
                    this.angle = angle;
                    this.stepLength = length;
                    this.width = width;
                }
                
                parse(lString, is3D = false) {
                    this.commands = [];
                    let x = 0, y = 0, angle = -90;
                    const stack = [];
                    let depth = 0;
                    
                    for (let i = 0; i < lString.length; i++) {
                        const char = lString[i];
                        if (char === 'F' || char === 'G' || char === '0' || char === '1') {
                            const newX = x + this.stepLength * Math.cos(angle * Math.PI / 180);
                            const newY = y + this.stepLength * Math.sin(angle * Math.PI / 180);
                            
                            // Определяем цвет на основе глубины
                            const colors = ['#4CAF50', '#45a049', '#3d8b40', '#357638', '#2d6230'];
                            const colorIndex = Math.min(depth, colors.length - 1);
                            
                            this.commands.push({
                                type: 'draw',
                                from: { x, y, z: 0, width: this.width, color: colors[colorIndex], depth },
                                to: { x: newX, y: newY, z: 0, width: this.width, color: colors[colorIndex], depth }
                            });
                            x = newX;
                            y = newY;
                        } else if (char === '+') {
                            angle += this.angle;
                        } else if (char === '-') {
                            angle -= this.angle;
                        } else if (char === '[') {
                            stack.push({ x, y, angle, depth });
                            depth++;
                        } else if (char === ']') {
                            const state = stack.pop();
                            if (state) {
                                x = state.x;
                                y = state.y;
                                angle = state.angle;
                                depth = state.depth;
                            }
                        }
                    }
                    return this.commands;
                }
            }
            this.parser = new BasicParser();
        }
    }

    initThemeManager() {
        try {
            if (typeof ThemeManager !== 'undefined') {
                this.themeManager = new ThemeManager();
                document.addEventListener('themeChanged', this.handleThemeChange);
                console.log('✅ ThemeManager инициализирован');
            } else {
                this.createBasicThemeManager();
            }
        } catch (error) {
            this.createBasicThemeManager();
        }
    }

    createBasicThemeManager() {
        class BasicThemeManager {
            constructor() {
                this.currentTheme = 'dark';
                this.setupThemeToggle();
            }
            setupThemeToggle() {
                const themeToggle = document.getElementById('themeToggle');
                if (themeToggle) {
                    themeToggle.addEventListener('click', () => {
                        this.currentTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
                        document.body.setAttribute('data-theme', this.currentTheme);
                        themeToggle.textContent = this.currentTheme === 'dark' ? '🌙 Тёмная тема' : '🌞 Светлая тема';
                    });
                }
                document.body.setAttribute('data-theme', this.currentTheme);
            }
        }
        this.themeManager = new BasicThemeManager();
    }

    initCoreModules() {
        try {
            if (typeof LSystem !== 'undefined') {
                this.lSystem = new LSystem('F', { 'F': 'F+F--F+F' }, 60, 4);
            }
            if (typeof Parser !== 'undefined') {
                this.parser = new Parser(60, 8, 2);
            }
        } catch (error) {
            console.warn('Основные модули не загружены:', error);
        }
    }

    initRenderers() {
        try {
            const canvas2D = document.getElementById('canvas2d');
            const container3D = document.getElementById('container3d');
            
            if (!canvas2D) {
                throw new Error('Не найден canvas2d элемент');
            }
            
            if (typeof Renderer2D !== 'undefined') {
                this.renderer2D = new Renderer2D(canvas2D);
                console.log('✅ 2D рендерер инициализирован');
            } else {
                this.createBasicRenderer2D(canvas2D);
            }
            
            if (container3D && typeof THREE !== 'undefined') {
                try {
                    if (typeof Renderer3D !== 'undefined') {
                        this.renderer3D = new Renderer3D('container3d');
                        console.log('✅ 3D рендерер инициализирован');
                    }
                } catch (error) {
                    console.warn('Ошибка инициализации 3D рендерера:', error);
                }
            }
            
            this.activateRenderMode('2d');
            
        } catch (error) {
            console.error('Ошибка инициализации рендереров:', error);
            const canvas2D = document.getElementById('canvas2d');
            if (canvas2D) {
                this.createBasicRenderer2D(canvas2D);
            }
        }
    }

    createBasicRenderer2D(canvas) {
        class BasicRenderer2D {
            constructor(canvas) {
                this.canvas = canvas;
                this.ctx = canvas.getContext('2d');
                this.commands = [];
                this.setupCanvas();
            }
            
            setupCanvas() {
                this.canvas.width = this.canvas.offsetWidth || 800;
                this.canvas.height = this.canvas.offsetHeight || 600;
            }
            
            setCommands(commands) { 
                this.commands = commands; 
                this.draw();
            }
            
            draw() { 
                this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
                
                const centerX = this.canvas.width / 2;
                const centerY = this.canvas.height / 2;
                const scale = Math.min(this.canvas.width, this.canvas.height) / 300;
                
                for (const cmd of this.commands) {
                    if (cmd.type === 'draw') {
                        this.ctx.strokeStyle = cmd.from.color || '#4CAF50';
                        this.ctx.lineWidth = Math.max(1, (cmd.from.width || 2) * scale * 0.5);
                        this.ctx.lineCap = 'round';
                        
                        this.ctx.beginPath();
                        this.ctx.moveTo(centerX + cmd.from.x * scale, centerY - cmd.from.y * scale);
                        this.ctx.lineTo(centerX + cmd.to.x * scale, centerY - cmd.to.y * scale);
                        this.ctx.stroke();
                    }
                }
            }
            
            reset() { 
                this.commands = []; 
                this.draw();
            }
            
            startAnimation() {}
            stopAnimation() {}
            setAnimationSpeed() {}
            step() { return false; }
        }
        this.renderer2D = new BasicRenderer2D(canvas);
    }

    initControlPanel() {
        try {
            const callbacks = {
                onSettingsApply: this.handleSettingsApply,
                onSimulationStart: this.handleSimulationStart,
                onSimulationStop: this.handleSimulationStop,
                onSimulationStep: this.handleSimulationStep,
                onSimulationReset: this.handleSimulationReset,
                onSpeedChange: this.handleSpeedChange,
                onPresetChange: this.handlePresetChange,
                onRenderModeChange: this.handleRenderModeChange
            };

            if (typeof ControlPanel !== 'undefined') {
                this.controlPanel = new ControlPanel(callbacks);
            } else {
                this.createBasicControlPanel(callbacks);
            }
            
        } catch (error) {
            this.createBasicControlPanel(callbacks);
        }
    }

    createBasicControlPanel(callbacks) {
        class BasicControlPanel {
            constructor(callbacks) {
                this.callbacks = callbacks;
                this.setupEventListeners();
            }
            
            setupEventListeners() {
                const startBtn = document.getElementById('startBtn');
                const stopBtn = document.getElementById('stopBtn');
                const stepBtn = document.getElementById('stepBtn');
                const resetBtn = document.getElementById('resetBtn');
                const speedSlider = document.getElementById('speedSlider');
                const presetSelect = document.getElementById('presetSelect');
                
                if (startBtn) startBtn.addEventListener('click', this.callbacks.onSimulationStart);
                if (stopBtn) stopBtn.addEventListener('click', this.callbacks.onSimulationStop);
                if (stepBtn) stepBtn.addEventListener('click', this.callbacks.onSimulationStep);
                if (resetBtn) resetBtn.addEventListener('click', this.callbacks.onSimulationReset);
                if (speedSlider) speedSlider.addEventListener('input', (e) => 
                    this.callbacks.onSpeedChange(parseInt(e.target.value)));
                if (presetSelect) presetSelect.addEventListener('change', (e) => 
                    this.callbacks.onPresetChange(e.target.value));
                
                const vizTabs = document.querySelectorAll('.tab-button');
                vizTabs.forEach(tab => {
                    tab.addEventListener('click', (e) => {
                        const tabName = e.target.dataset.tab;
                        this.callbacks.onRenderModeChange(tabName);
                    });
                });

                // Автоматическое применение настроек при изменении
                const inputs = ['axiomInput', 'rulesInput', 'angleInput', 'iterationsInput'];
                inputs.forEach(inputId => {
                    const input = document.getElementById(inputId);
                    if (input) {
                        input.addEventListener('change', () => {
                            this.callbacks.onSettingsApply(this.getSettings());
                        });
                    }
                });
            }
            
            getSettings() {
                const axiom = document.getElementById('axiomInput')?.value || 'F';
                const rules = document.getElementById('rulesInput')?.value || 'F->F+F--F+F';
                const angle = parseInt(document.getElementById('angleInput')?.value) || 60;
                const iterations = parseInt(document.getElementById('iterationsInput')?.value) || 4;
                
                return { axiom, rules, angle, iterations, length: 10, width: 2 };
            }
            
            updateSimulationStats(stats) {
                const stepCounter = document.getElementById('stepCounter');
                const timerDisplay = document.getElementById('timerDisplay');
                
                if (stepCounter) stepCounter.textContent = stats.currentIteration || 0;
                if (timerDisplay) timerDisplay.textContent = `${stats.executionTime || 0}мс`;
            }
            
            updateUIState(isRunning, currentIteration, totalIterations) {
                const startBtn = document.getElementById('startBtn');
                const stopBtn = document.getElementById('stopBtn');
                const stepBtn = document.getElementById('stepBtn');
                
                if (startBtn) startBtn.disabled = isRunning;
                if (stopBtn) stopBtn.disabled = !isRunning;
                if (stepBtn) stepBtn.disabled = isRunning || currentIteration >= totalIterations;
            }
        }
        this.controlPanel = new BasicControlPanel(callbacks);
    }

    loadInitialPreset() {
        try {
            const preset = this.lSystem.constructor.createPreset('koch');
            if (preset) {
                this.applyPreset(preset);
            } else {
                this.handleSettingsApply({
                    axiom: 'F',
                    rules: 'F->F+F--F+F',
                    angle: 60,
                    iterations: 4,
                    length: 8,
                    width: 2
                });
            }
        } catch (error) {
            console.error('Ошибка загрузки начальной предустановки:', error);
        }
    }

    handleThemeChange(event) {
        console.log('Тема изменена:', event.detail.theme);
    }

    handleSettingsApply(settings) {
        try {
            console.log('Применение настроек:', settings);
            
            this.lSystem.setParameters(
                settings.axiom,
                settings.rules,
                settings.angle,
                settings.iterations
            );
            
            this.parser.setParameters(
                settings.angle,
                settings.length || 10,
                settings.width || 2
            );
            
            // При изменении настроек сбрасываем состояние и показываем полную генерацию
            this.state.useStepByStep = false;
            this.state.animationProgress = 0;
            this.generateAndRender();
            this.state.currentSettings = settings;
            
        } catch (error) {
            console.error('Ошибка применения настроек:', error);
        }
    }

    handleSimulationStart() {
        if (this.state.isSimulationRunning) return;
        
        this.state.isSimulationRunning = true;
        this.state.useStepByStep = false;
        this.state.animationProgress = 0;
        this.startTime = performance.now();
        console.log('Запуск симуляции');
        
        this.lSystem.reset();
        this.startAnimationLoop();
        
        if (this.controlPanel) {
            this.controlPanel.updateUIState(true, 0, this.lSystem.iterations);
        }
    }

    handleSimulationStop() {
        if (!this.state.isSimulationRunning) return;
        
        this.state.isSimulationRunning = false;
        console.log('Остановка симуляции');
        
        this.stopAnimationLoop();
        
        if (this.controlPanel) {
            this.controlPanel.updateUIState(false, this.lSystem.currentIteration, this.lSystem.iterations);
        }
    }

    handleSimulationStep() {
        if (this.state.isSimulationRunning) return;
        
        console.log('Пошаговое выполнение');
        
        if (this.lSystem.currentIteration < this.lSystem.iterations) {
            // Выполняем одну итерацию
            const startTime = performance.now();
            this.lSystem.iterate();
            
            // Генерируем и отображаем результат
            this.renderCurrentState();
            
            const endTime = performance.now();
            const executionTime = Math.round(endTime - startTime);
            
            // Обновляем UI
            if (this.controlPanel) {
                this.controlPanel.updateUIState(
                    false, 
                    this.lSystem.currentIteration, 
                    this.lSystem.iterations
                );
                this.controlPanel.updateSimulationStats({
                    ...this.lSystem.getStats(),
                    executionTime
                });
            }
        } else {
            console.log('Достигнуто максимальное количество итераций');
        }
    }

    handleSimulationReset() {
        console.log('Сброс симуляции');
        
        this.handleSimulationStop();
        this.lSystem.reset();
        this.state.animationProgress = 0;
        this.renderCurrentState();
        
        if (this.controlPanel) {
            this.controlPanel.updateUIState(false, 0, this.lSystem.iterations);
            this.controlPanel.updateSimulationStats(this.lSystem.getStats());
        }
    }

    handleSpeedChange(speed) {
        this.state.currentSpeed = speed; // Теперь от 1 до 10
        console.log('Изменение скорости:', speed);
    }

    handlePresetChange(presetId) {
        console.log('Изменение предустановки:', presetId);
        
        const preset = this.lSystem.constructor.createPreset(presetId);
        if (preset) {
            this.state.currentPreset = presetId;
            this.applyPreset(preset);
        }
    }

    handleRenderModeChange(mode) {
        console.log('Изменение режима рендеринга:', mode);
        this.activateRenderMode(mode);
    }

    activateRenderMode(mode) {
        const canvas2D = document.getElementById('canvas2d');
        const container3D = document.getElementById('container3d');
        const tabButtons = document.querySelectorAll('.tab-button');
        
        tabButtons.forEach(button => {
            button.classList.toggle('active', button.dataset.tab === mode);
        });
        
        if (canvas2D) {
            canvas2D.style.display = mode === '2d' ? 'block' : 'none';
        }
        if (container3D) {
            container3D.style.display = mode === '3d' ? 'block' : 'none';
        }
        
        this.state.currentRenderMode = mode;
        
        // Перерисовываем текущее состояние в новом режиме
        if (this.state.useStepByStep) {
            this.renderCurrentState();
        } else {
            this.generateAndRender();
        }
    }

    applyPreset(preset) {
        const axiomInput = document.getElementById('axiomInput');
        const rulesInput = document.getElementById('rulesInput');
        const angleInput = document.getElementById('angleInput');
        const iterationsInput = document.getElementById('iterationsInput');
        const presetSelect = document.getElementById('presetSelect');
        
        if (axiomInput) axiomInput.value = preset.axiom;
        if (rulesInput) rulesInput.value = this.rulesObjectToString(preset.rules);
        if (angleInput) angleInput.value = preset.angle;
        if (iterationsInput) iterationsInput.value = preset.iterations;
        if (presetSelect) presetSelect.value = this.state.currentPreset;
        
        this.handleSettingsApply({
            axiom: preset.axiom,
            rules: this.rulesObjectToString(preset.rules),
            angle: preset.angle,
            iterations: preset.iterations,
            length: 8,
            width: 2
        });
    }

    rulesObjectToString(rules) {
        return Object.entries(rules)
            .map(([key, value]) => `${key}->${value}`)
            .join('\n');
    }

    generateAndRender() {
        try {
            const startTime = performance.now();
            
            // Генерируем полную строку
            const lString = this.lSystem.generateAll();
            const is3D = this.state.currentRenderMode === '3d';
            const commands = this.parser.parse(lString, is3D);
            
            if (this.state.currentRenderMode === '2d' && this.renderer2D) {
                this.renderer2D.setCommands(commands);
            } else if (this.state.currentRenderMode === '3d' && this.renderer3D) {
                this.renderer3D.render(commands);
            }
            
            const endTime = performance.now();
            const executionTime = Math.round(endTime - startTime);
            
            const stats = {
                ...this.lSystem.getStats(),
                executionTime
            };
            
            if (this.controlPanel) {
                this.controlPanel.updateSimulationStats(stats);
                this.controlPanel.updateUIState(
                    false, 
                    this.lSystem.currentIteration, 
                    this.lSystem.iterations
                );
            }
            
        } catch (error) {
            console.error('Ошибка генерации и отрисовки:', error);
        }
    }

    renderCurrentState() {
        try {
            const startTime = performance.now();
            
            // Используем текущее состояние системы (для пошагового режима)
            const lString = this.lSystem.generatedString;
            const is3D = this.state.currentRenderMode === '3d';
            const commands = this.parser.parse(lString, is3D);
            
            if (this.state.currentRenderMode === '2d' && this.renderer2D) {
                this.renderer2D.setCommands(commands);
            } else if (this.state.currentRenderMode === '3d' && this.renderer3D) {
                // Для 3D рендеринга передаем также прогресс анимации
                this.renderer3D.render(commands, this.state.animationProgress);
            }
            
            const endTime = performance.now();
            const executionTime = Math.round(endTime - startTime);
            
            const stats = {
                ...this.lSystem.getStats(),
                executionTime
            };
            
            if (this.controlPanel) {
                this.controlPanel.updateSimulationStats(stats);
            }
            
        } catch (error) {
            console.error('Ошибка отрисовки текущего состояния:', error);
        }
    }

    startAnimationLoop() {
        if (this.animationFrameId) return;
        
        const animate = (currentTime) => {
            if (!this.state.isSimulationRunning) return;
            
            const deltaTime = currentTime - this.lastRenderTime;
            // Уменьшена скорость анимации в 10 раз
            const minFrameTime = 10000 / (1 + this.state.currentSpeed); // Было 1000 / (1 + speed)
            
            if (deltaTime > minFrameTime) {
                this.lastRenderTime = currentTime;
                
                if (this.lSystem.currentIteration < this.lSystem.iterations) {
                    this.lSystem.iterate();
                    // Увеличиваем прогресс анимации для 3D
                    this.state.animationProgress = this.lSystem.currentIteration / this.lSystem.iterations;
                    this.renderCurrentState();
                    
                    if (this.controlPanel) {
                        this.controlPanel.updateUIState(
                            true,
                            this.lSystem.currentIteration,
                            this.lSystem.iterations
                        );
                        this.controlPanel.updateSimulationStats(this.lSystem.getStats());
                    }
                } else {
                    this.handleSimulationStop();
                }
            }
            
            this.animationFrameId = requestAnimationFrame(animate);
        };
        
        this.lastRenderTime = performance.now();
        this.animationFrameId = requestAnimationFrame(animate);
    }

    stopAnimationLoop() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }

    showWelcomeMessage() {
        console.log(`
Добро пожаловать в генератор L-систем!
Готов к созданию фракталов и моделей роста растений.
        `);
    }

    showError(title, message) {
        console.error(`❌ ${title}: ${message}`);
    }
}

// Инициализация приложения
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.lSystemsApp = new LSystemsApp();
    });
} else {
    window.lSystemsApp = new LSystemsApp();
}

window.LSystemsApp = LSystemsApp;