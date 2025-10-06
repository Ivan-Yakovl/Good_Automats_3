// js/ui/ControlPanel.js
/**
 * Класс для управления элементами ввода и взаимодействием с пользователем
 */
class ControlPanel {
    /**
     * Конструктор класса панели управления
     * @param {Object} callbacks - Объект с callback функциями для взаимодействия с приложением
     */
    constructor(callbacks = {}) {
        // Callback функции для взаимодействия с основным приложением
        this.callbacks = {
            onSettingsApply: callbacks.onSettingsApply || (() => {}),
            onSimulationStart: callbacks.onSimulationStart || (() => {}),
            onSimulationStop: callbacks.onSimulationStop || (() => {}),
            onSimulationStep: callbacks.onSimulationStep || (() => {}),
            onSimulationReset: callbacks.onSimulationReset || (() => {}),
            onSpeedChange: callbacks.onSpeedChange || (() => {}),
            onPresetChange: callbacks.onPresetChange || (() => {}),
            onRenderModeChange: callbacks.onRenderModeChange || (() => {})
        };

        // Элементы DOM
        this.elements = {};
        
        // Состояние панели управления
        this.state = {
            currentPreset: 'koch',
            isSimulationRunning: false,
            currentIteration: 0,
            stringLength: 0,
            executionTime: 0,
            currentSpeed: 50
        };

        // Предустановки L-систем
        this.presets = this.initializePresets();

        // Флаг инициализации
        this.initialized = false;

        // Привязка контекста для обработчиков событий
        this.handleSettingsApply = this.handleSettingsApply.bind(this);
        this.handlePresetChange = this.handlePresetChange.bind(this);
        this.handleSimulationControl = this.handleSimulationControl.bind(this);
        this.handleSpeedChange = this.handleSpeedChange.bind(this);
        this.handleRenderModeChange = this.handleRenderModeChange.bind(this);
        this.handleInputChange = this.handleInputChange.bind(this);

        // Инициализация
        this.init();
    }

    /**
     * Инициализация панели управления
     */
    init() {
        this.findDOMElements();
        this.setupEventListeners();
        this.loadInitialPreset();
        this.updateUIState();
        
        this.initialized = true;
        console.log('✅ ControlPanel инициализирован');
    }

    /**
     * Поиск элементов DOM
     */
    findDOMElements() {
        // Основные элементы управления
        this.elements = {
            // Настройки системы
            axiomInput: document.getElementById('axiomInput'),
            rulesInput: document.getElementById('rulesInput'),
            angleInput: document.getElementById('angleInput'),
            iterationsInput: document.getElementById('iterationsInput'),
            
            // Предустановки
            presetSelect: document.getElementById('presetSelect'),
            
            // Управление анимацией
            speedSlider: document.getElementById('speedSlider'),
            stepCounter: document.getElementById('stepCounter'),
            timerDisplay: document.getElementById('timerDisplay'),
            
            // Кнопки управления
            startBtn: document.getElementById('startBtn'),
            stopBtn: document.getElementById('stopBtn'),
            stepBtn: document.getElementById('stepBtn'),
            resetBtn: document.getElementById('resetBtn'),
            
            // Визуализация
            visualizationTabs: document.querySelectorAll('.tab-button'),
            
            // Ошибки
            errorDisplay: document.getElementById('errorDisplay')
        };

        // Установка максимального значения итераций
        if (this.elements.iterationsInput) {
            this.elements.iterationsInput.max = 15;
        }

        this.validateDOMElements();
    }

    /**
     * Проверка наличия всех необходимых DOM элементов
     */
    validateDOMElements() {
        const missingElements = [];
        
        Object.entries(this.elements).forEach(([key, element]) => {
            if (!element && key !== 'visualizationTabs' && key !== 'errorDisplay') {
                missingElements.push(key);
            }
        });
        
        if (missingElements.length > 0) {
            console.warn('Не найдены DOM элементы:', missingElements.join(', '));
        }
    }

    /**
     * Настройка обработчиков событий
     */
    setupEventListeners() {
        // Обработчики для вкладок визуализации
        if (this.elements.visualizationTabs) {
            this.elements.visualizationTabs.forEach(tab => {
                tab.addEventListener('click', (e) => {
                    const tabName = e.target.dataset.tab;
                    this.handleRenderModeChange(tabName);
                });
            });
        }

        // Обработчики для предустановок
        if (this.elements.presetSelect) {
            this.elements.presetSelect.addEventListener('change', this.handlePresetChange);
        }

        // Обработчики для кнопок управления
        if (this.elements.startBtn) {
            this.elements.startBtn.addEventListener('click', () => this.handleSimulationControl('start'));
        }
        
        if (this.elements.stopBtn) {
            this.elements.stopBtn.addEventListener('click', () => this.handleSimulationControl('stop'));
        }
        
        if (this.elements.stepBtn) {
            this.elements.stepBtn.addEventListener('click', () => this.handleSimulationControl('step'));
        }
        
        if (this.elements.resetBtn) {
            this.elements.resetBtn.addEventListener('click', () => this.handleSimulationControl('reset'));
        }

        // Обработчик скорости
        if (this.elements.speedSlider) {
            this.elements.speedSlider.addEventListener('input', this.handleSpeedChange);
            this.elements.speedSlider.value = this.state.currentSpeed;
        }

        // Автоматическое применение изменений при вводе
        this.setupAutoApply();
    }

    /**
     * Настройка автоматического применения изменений
     */
    setupAutoApply() {
        const inputs = [
            this.elements.axiomInput,
            this.elements.rulesInput,
            this.elements.angleInput,
            this.elements.iterationsInput
        ];

        inputs.forEach(input => {
            if (input) {
                input.addEventListener('input', this.handleInputChange);
            }
        });
    }

    /**
     * Инициализация предустановленных L-систем
     * @returns {Object} Объект с предустановками
     */
    initializePresets() {
        return {
            custom: {
                name: 'Пользовательская',
                axiom: '',
                rules: '',
                angle: 25,
                iterations: 4,
                description: 'Пользовательская конфигурация'
            },
            koch: {
                name: '❄️ Снежинка Коха',
                axiom: 'F',
                rules: 'F->F+F--F+F',
                angle: 60,
                iterations: 4,
                description: 'Классическая снежинка Коха'
            },
            plant: {
                name: '🌿 Ветка растения',
                axiom: 'X',
                rules: 'X->F[+X]F[-X]+X\nF->FF',
                angle: 25,
                iterations: 5,
                description: 'Модель роста растения'
            },
            dragon: {
                name: '🐉 Дракон Хартера-Хейтуэя',
                axiom: 'FX',
                rules: 'X->X+YF+\nY->-FX-Y',
                angle: 90,
                iterations: 10,
                description: 'Фрактальная кривая дракона'
            },
            tree: {
                name: '🌳 Бинарное дерево',
                axiom: '0',
                rules: '1->11\n0->1[0]0',
                angle: 45,
                iterations: 6,
                description: 'Фрактальное бинарное дерево'
            },
            sierpinski: {
                name: '🔺 Треугольник Серпинского',
                axiom: 'F-G-G',
                rules: 'F->F-G+F+G-F\nG->GG',
                angle: 120,
                iterations: 5,
                description: 'Треугольник Серпинского'
            }
        };
    }

    /**
     * Загрузка начальной предустановки
     */
    loadInitialPreset() {
        this.loadPreset('koch');
    }

    /**
     * Обработчик применения настроек
     */
    handleSettingsApply() {
        const settings = this.getCurrentSettings();
        this.state.lastAppliedSettings = settings;
        this.callbacks.onSettingsApply(settings);
    }

    /**
     * Обработчик изменения предустановки
     * @param {Event} event - Событие изменения
     */
    handlePresetChange(event) {
        const presetName = event.target.value;
        this.loadPreset(presetName);
        this.callbacks.onPresetChange(presetName);
    }

    /**
     * Обработчик управления симуляцией
     * @param {string} action - Действие (start, stop, step, reset)
     */
    handleSimulationControl(action) {
        switch (action) {
            case 'start':
                this.state.isSimulationRunning = true;
                this.callbacks.onSimulationStart();
                break;
            case 'stop':
                this.state.isSimulationRunning = false;
                this.callbacks.onSimulationStop();
                break;
            case 'step':
                this.callbacks.onSimulationStep();
                break;
            case 'reset':
                this.state.isSimulationRunning = false;
                this.state.currentIteration = 0;
                this.callbacks.onSimulationReset();
                break;
        }
        
        this.updateUIState();
    }

    /**
     * Обработчик изменения скорости
     * @param {Event} event - Событие изменения
     */
    handleSpeedChange(event) {
        const speed = parseInt(event.target.value);
        this.state.currentSpeed = speed;
        this.callbacks.onSpeedChange(speed);
    }

    /**
     * Обработчик изменения режима рендеринга
     * @param {string} mode - Режим рендеринга ('2d' или '3d')
     */
    handleRenderModeChange(mode) {
        this.callbacks.onRenderModeChange(mode);
    }

    /**
     * Обработчик изменения ввода
     */
    handleInputChange() {
        this.updatePresetToCustom();
        // Мгновенное применение изменений
        this.handleSettingsApply();
    }

    /**
     * Получение текущих настроек из формы
     * @returns {Object} Объект с настройками
     */
    getCurrentSettings() {
        return {
            axiom: this.elements.axiomInput ? this.elements.axiomInput.value.trim() : 'F',
            rules: this.elements.rulesInput ? this.elements.rulesInput.value.trim() : '',
            angle: this.elements.angleInput ? parseFloat(this.elements.angleInput.value) : 25,
            iterations: this.elements.iterationsInput ? parseInt(this.elements.iterationsInput.value) : 4
        };
    }

    /**
     * Загрузка предустановки в форму
     * @param {string} presetName - Название предустановки
     */
    loadPreset(presetName) {
        const preset = this.presets[presetName];
        if (!preset) {
            console.error('Предустановка не найдена:', presetName);
            return;
        }

        this.state.currentPreset = presetName;

        // Заполнение формы значениями предустановки
        if (this.elements.presetSelect) {
            this.elements.presetSelect.value = presetName;
        }
        
        if (this.elements.axiomInput) {
            this.elements.axiomInput.value = preset.axiom;
        }
        
        if (this.elements.rulesInput) {
            this.elements.rulesInput.value = preset.rules;
        }
        
        if (this.elements.angleInput) {
            this.elements.angleInput.value = preset.angle;
        }
        
        if (this.elements.iterationsInput) {
            this.elements.iterationsInput.value = preset.iterations;
        }

        // Автоматическое применение предустановки
        this.handleSettingsApply();
        
        console.log('Загружена предустановка:', preset.name);
    }

    /**
     * Обновление UI в соответствии с текущим состоянием
     */
    updateUIState() {
        // Обновление состояния кнопок симуляции
        if (this.elements.startBtn) {
            this.elements.startBtn.disabled = this.state.isSimulationRunning;
        }
        
        if (this.elements.stopBtn) {
            this.elements.stopBtn.disabled = !this.state.isSimulationRunning;
        }
        
        if (this.elements.stepBtn) {
            this.elements.stepBtn.disabled = this.state.isSimulationRunning;
        }

        // Обновление информации
        if (this.elements.stepCounter) {
            this.elements.stepCounter.textContent = this.state.currentIteration;
        }
        
        if (this.elements.timerDisplay) {
            this.elements.timerDisplay.textContent = `${this.state.executionTime}мс`;
        }
    }

    /**
     * Обновление статистики симуляции
     * @param {Object} stats - Объект со статистикой
     */
    updateSimulationStats(stats) {
        this.state.currentIteration = stats.currentIteration || 0;
        this.state.stringLength = stats.stringLength || 0;
        this.state.executionTime = stats.executionTime || 0;
        
        this.updateUIState();
    }

    /**
     * Установка предустановки в "пользовательская"
     */
    updatePresetToCustom() {
        if (this.state.currentPreset !== 'custom') {
            this.state.currentPreset = 'custom';
            if (this.elements.presetSelect) {
                this.elements.presetSelect.value = 'custom';
            }
        }
    }

    /**
     * Получение состояния панели управления
     * @returns {Object} Объект с состоянием
     */
    getState() {
        return {
            initialized: this.initialized,
            currentPreset: this.state.currentPreset,
            isSimulationRunning: this.state.isSimulationRunning,
            currentSpeed: this.state.currentSpeed,
            simulationStats: {
                currentIteration: this.state.currentIteration,
                stringLength: this.state.stringLength,
                executionTime: this.state.executionTime
            },
            lastAppliedSettings: this.state.lastAppliedSettings
        };
    }

    /**
     * Уничтожение панели управления
     */
    destroy() {
        this.initialized = false;
        console.log('✅ ControlPanel уничтожен');
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ControlPanel;
} else {
    window.ControlPanel = ControlPanel;
}