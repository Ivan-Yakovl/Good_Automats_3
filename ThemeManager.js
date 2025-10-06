// js/ui/ThemeManager.js
/**
 * Класс для управления темами оформления приложения
 */
class ThemeManager {
    /**
     * Конструктор менеджера тем
     */
    constructor() {
        // Текущая активная тема
        this.currentTheme = 'dark'; // По умолчанию тёмная тема
        
        // Элементы DOM
        this.themeToggle = null;
        
        // Инициализация
        this.init();
    }

    /**
     * Инициализация менеджера тем
     */
    init() {
        this.findDOMElements();
        this.loadThemeFromStorage();
        this.setupEventListeners();
        this.applyTheme(this.currentTheme);
        
        console.log('✅ ThemeManager инициализирован');
    }

    /**
     * Поиск необходимых DOM элементов
     */
    findDOMElements() {
        this.themeToggle = document.getElementById('themeToggle');
        
        if (!this.themeToggle) {
            console.warn('Не найден переключатель темы');
        }
    }

    /**
     * Настройка обработчиков событий
     */
    setupEventListeners() {
        if (this.themeToggle) {
            this.themeToggle.addEventListener('click', () => {
                this.toggleTheme();
            });
        }
        
        // Обработка системных предпочтений темы
        this.handleSystemThemePreference();
    }

    /**
     * Переключение темы
     */
    toggleTheme() {
        const newTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
        this.switchTheme(newTheme);
    }

    /**
     * Загрузка темы из localStorage
     */
    loadThemeFromStorage() {
        try {
            const savedTheme = localStorage.getItem('l-system-theme');
            if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark')) {
                this.currentTheme = savedTheme;
            }
        } catch (error) {
            console.warn('Не удалось загрузить тему из localStorage:', error);
        }
    }

    /**
     * Сохранение темы в localStorage
     */
    saveThemeToStorage() {
        try {
            localStorage.setItem('l-system-theme', this.currentTheme);
        } catch (error) {
            console.warn('Не удалось сохранить тему в localStorage:', error);
        }
    }

    /**
     * Переключение темы
     * @param {string} newTheme - Новая тема ('light' или 'dark')
     */
    switchTheme(newTheme) {
        if (newTheme !== 'light' && newTheme !== 'dark') {
            console.warn('Некорректное название темы:', newTheme);
            return;
        }

        if (this.currentTheme === newTheme) {
            return; // Тема уже активна
        }

        this.currentTheme = newTheme;
        this.applyTheme(newTheme);
        this.saveThemeToStorage();
        this.updateToggleState();
        
        // Отправка события о смене темы
        this.dispatchThemeChangeEvent();
        
        console.log(`🎨 Тема изменена на: ${newTheme}`);
    }

    /**
     * Применение темы к документу
     * @param {string} theme - Название темы
     */
    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        this.updateToggleText();
    }

    /**
     * Обновление текста переключателя
     */
    updateToggleText() {
        if (this.themeToggle) {
            this.themeToggle.textContent = this.currentTheme === 'light' 
                ? '🌞 Светлая тема' 
                : '🌙 Тёмная тема';
        }
    }

    /**
     * Обновление состояния переключателя
     */
    updateToggleState() {
        // Для кнопки не нужно обновлять checked состояние
        this.updateToggleText();
    }

    /**
     * Обработка системных предпочтений темы
     */
    handleSystemThemePreference() {
        // Проверка предпочтений системы
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
            // Если пользователь предпочитает светлую тему и тема не была явно задана
            if (!localStorage.getItem('l-system-theme')) {
                this.switchTheme('light');
            }
        }

        // Слушатель изменений системных предпочтений
        window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
            if (!localStorage.getItem('l-system-theme')) {
                // Меняем тему только если пользователь не выбирал её явно
                this.switchTheme(e.matches ? 'light' : 'dark');
            }
        });
    }

    /**
     * Отправка события о смене темы
     */
    dispatchThemeChangeEvent() {
        const event = new CustomEvent('themeChanged', {
            detail: {
                theme: this.currentTheme
            }
        });
        document.dispatchEvent(event);
    }

    /**
     * Получение текущей темы
     * @returns {string} Текущая тема
     */
    getCurrentTheme() {
        return this.currentTheme;
    }

    /**
     * Получение состояния менеджера тем
     * @returns {Object} Объект с состоянием
     */
    getState() {
        return {
            currentTheme: this.currentTheme,
            themeToggleExists: !!this.themeToggle
        };
    }

    /**
     * Уничтожение менеджера тем
     */
    destroy() {
        if (this.themeToggle) {
            this.themeToggle.removeEventListener('click', () => {});
        }
        console.log('✅ ThemeManager уничтожен');
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ThemeManager;
} else {
    window.ThemeManager = ThemeManager;
}