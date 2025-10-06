// js/core/Parser.js
/**
 * Класс для преобразования строк L-систем в команды Turtle Graphics
 * Обрабатывает символы: F, +, -, [, ] и другие
 */
class Parser {
    /**
     * Конструктор парсера
     * @param {number} angle - Угол поворота в градусах
     * @param {number} stepLength - Длина шага
     * @param {number} lineWidth - Толщина линии
     */
    constructor(angle = 60, stepLength = 10, lineWidth = 2) {
        this.angle = angle;
        this.stepLength = stepLength;
        this.lineWidth = lineWidth;
        this.commands = [];
        
        // Цветовая схема по глубине
        this.colorScheme = [
            '#4CAF50', '#2196F3', '#FF9800', '#E91E63', 
            '#9C27B0', '#3F51B5', '#00BCD4', '#FF5722'
        ];
        
        console.log('✅ Parser инициализирован');
    }

    /**
     * Установка параметров парсера
     * @param {number} angle - Угол поворота
     * @param {number} stepLength - Длина шага
     * @param {number} lineWidth - Толщина линии
     */
    setParameters(angle, stepLength, lineWidth) {
        this.angle = angle;
        this.stepLength = stepLength;
        this.lineWidth = lineWidth;
    }

    /**
     * Парсинг строки L-системы в команды Turtle Graphics
     * @param {string} lString - Строка L-системы
     * @param {boolean} is3D - Флаг для 3D режима
     * @returns {Array} Массив команд для отрисовки
     */
    parse(lString, is3D = false) {
        this.commands = [];
        
        if (!lString || typeof lString !== 'string') {
            console.warn('Пустая строка для парсинга');
            return this.commands;
        }

        // Начальное состояние черепашки
        let state = {
            x: 0,
            y: 0,
            z: 0,
            angle: -90, // Начальный угол (смотрит вверх)
            width: this.lineWidth,
            depth: 0
        };

        const stack = [];
        let stepCount = 0;

        try {
            for (let i = 0; i < lString.length; i++) {
                const char = lString[i];
                
                switch (char) {
                    case 'F': // Движение вперед с рисованием
                    case 'G': // Движение вперед с рисованием (альтернатива)
                        this.handleForward(state, is3D);
                        stepCount++;
                        break;
                        
                    case 'f': // Движение вперед без рисования
                        this.handleMove(state, is3D);
                        break;
                        
                    case '+': // Поворот налево
                        state.angle += this.angle;
                        this.commands.push({
                            type: 'rotate',
                            rotationType: 'turnLeft',
                            angle: this.angle,
                            currentAngle: state.angle
                        });
                        break;
                        
                    case '-': // Поворот направо
                        state.angle -= this.angle;
                        this.commands.push({
                            type: 'rotate',
                            rotationType: 'turnRight',
                            angle: this.angle,
                            currentAngle: state.angle
                        });
                        break;
                        
                    case '&': // Pitch down (для 3D)
                        if (is3D) {
                            state.z -= this.angle;
                        }
                        break;
                        
                    case '^': // Pitch up (для 3D)
                        if (is3D) {
                            state.z += this.angle;
                        }
                        break;
                        
                    case '\\': // Roll left (для 3D)
                    case '/': // Roll right (для 3D)
                        // Базовая поддержка 3D поворотов
                        if (is3D) {
                            this.commands.push({
                                type: 'rotate3D',
                                rotationType: char,
                                angle: this.angle,
                                state: {...state}
                            });
                        }
                        break;
                        
                    case '|': // Разворот на 180 градусов
                        state.angle += 180;
                        this.commands.push({
                            type: 'rotate', 
                            rotationType: 'turnAround',
                            angle: 180,
                            currentAngle: state.angle
                        });
                        break;
                        
                    case '[': // Сохранить состояние
                        stack.push({
                            x: state.x,
                            y: state.y, 
                            z: state.z,
                            angle: state.angle,
                            width: state.width,
                            depth: state.depth
                        });
                        this.commands.push({
                            type: 'pushState',
                            state: {...state},
                            depth: state.depth
                        });
                        state.depth++;
                        break;
                        
                    case ']': // Восстановить состояние
                        if (stack.length > 0) {
                            const savedState = stack.pop();
                            state.x = savedState.x;
                            state.y = savedState.y;
                            state.z = savedState.z;
                            state.angle = savedState.angle;
                            state.width = savedState.width;
                            state.depth = savedState.depth;
                            
                            this.commands.push({
                                type: 'popState',
                                state: {...state},
                                depth: state.depth
                            });
                        }
                        break;
                        
                    default:
                        // Игнорируем неизвестные символы
                        break;
                }
                
                // Нормализация угла
                state.angle = state.angle % 360;
                if (state.angle < 0) state.angle += 360;
            }
            
            console.log(`✅ Парсинг завершен: ${stepCount} шагов, ${this.commands.length} команд`);
            
        } catch (error) {
            console.error('❌ Ошибка парсинга:', error);
        }
        
        return this.commands;
    }

    /**
     * Обработка движения вперед с рисованием
     * @param {Object} state - Текущее состояние черепашки
     * @param {boolean} is3D - Флаг 3D режима
     */
    handleForward(state, is3D) {
        const angleRad = state.angle * Math.PI / 180;
        
        // Вычисляем новую позицию
        const newX = state.x + this.stepLength * Math.cos(angleRad);
        const newY = state.y + this.stepLength * Math.sin(angleRad);
        const newZ = is3D ? state.z : 0;

        // Создаем команду рисования
        const drawCommand = {
            type: 'draw',
            from: {
                x: state.x,
                y: state.y,
                z: state.z,
                width: Math.max(1, this.lineWidth - state.depth * 0.5),
                color: this.getColorByDepth(state.depth),
                depth: state.depth
            },
            to: {
                x: newX,
                y: newY,
                z: newZ,
                width: Math.max(1, this.lineWidth - state.depth * 0.5),
                color: this.getColorByDepth(state.depth),
                depth: state.depth
            },
            length: this.stepLength
        };

        this.commands.push(drawCommand);

        // Обновляем состояние
        state.x = newX;
        state.y = newY;
        state.z = newZ;
    }

    /**
     * Обработка движения вперед без рисования
     * @param {Object} state - Текущее состояние черепашки
     * @param {boolean} is3D - Флаг 3D режима
     */
    handleMove(state, is3D) {
        const angleRad = state.angle * Math.PI / 180;
        state.x += this.stepLength * Math.cos(angleRad);
        state.y += this.stepLength * Math.sin(angleRad);
        
        this.commands.push({
            type: 'move',
            to: {
                x: state.x,
                y: state.y, 
                z: state.z,
                color: this.getColorByDepth(state.depth),
                depth: state.depth
            },
            depth: state.depth
        });
    }

    /**
     * Получение цвета по глубине ветвления
     * @param {number} depth - Глубина ветвления
     * @returns {string} HEX код цвета
     */
    getColorByDepth(depth) {
        return this.colorScheme[depth % this.colorScheme.length] || '#4CAF50';
    }

    /**
     * Сброс парсера
     */
    reset() {
        this.commands = [];
    }

    /**
     * Получение статистики парсинга
     * @returns {Object} Объект со статистикой
     */
    getStats() {
        const drawCommands = this.commands.filter(cmd => cmd.type === 'draw').length;
        const moveCommands = this.commands.filter(cmd => cmd.type === 'move').length;
        const rotateCommands = this.commands.filter(cmd => cmd.type === 'rotate').length;
        const pushCommands = this.commands.filter(cmd => cmd.type === 'pushState').length;
        const popCommands = this.commands.filter(cmd => cmd.type === 'popState').length;
        
        return {
            totalCommands: this.commands.length,
            drawCommands,
            moveCommands,
            rotateCommands,
            pushCommands,
            popCommands,
            maxDepth: this.commands.length > 0 ? 
                Math.max(...this.commands.map(cmd => cmd.depth || 0)) : 0
        };
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Parser;
} else {
    window.Parser = Parser;
}