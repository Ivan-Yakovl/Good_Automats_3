// В конструкторе - изменить ограничение итераций
constructor(axiom = 'F', rules = {}, angle = 25, iterations = 4) {
    this.axiom = axiom;
    this.rules = rules;
    this.angle = angle;
    this.iterations = Math.min(Math.max(1, iterations), 15); // ИЗМЕНЕНО: было 8, стало 15
    this.currentIteration = 0;
    this.generatedString = '';
    
    this.generationCache = new Map();
    this.isGenerating = false;
    this.generationComplete = false;
    this.shouldStop = false;
    
    this.MAX_STRING_LENGTH = 100000; // ИЗМЕНЕНО: было 50000, стало 100000
    
    this.reset();
}

// В методе setParameters - обновить ограничение
setParameters(axiom, rules, angle, iterations) {
    this.axiom = axiom || 'F';
    this.rules = typeof rules === 'string' ? this.parseRules(rules) : (rules || {});
    this.angle = typeof angle === 'number' ? angle : 25;
    this.iterations = Math.min(Math.max(1, iterations || 4), 15); // ИЗМЕНЕНО: было 8, стало 15
    this.reset();
}

// В методе validate - обновить проверку итераций
validate() {
    const errors = [];
    const warnings = [];

    // ... остальная валидация ...

    // Проверка итераций - ОБНОВЛЕНО
    if (typeof this.iterations !== 'number' || isNaN(this.iterations) || 
        this.iterations < 1 || this.iterations > 15) { // ИЗМЕНЕНО: было 10, стало 15
        errors.push('Количество итераций должно быть целым числом от 1 до 15');
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings
    };
}

// Добавить новый метод для быстрой генерации
generateFast() {
    this.reset();
    this.shouldStop = false;
    
    let currentString = this.axiom;
    this.generationCache.set(0, currentString);
    
    for (let i = 1; i <= this.iterations; i++) {
        if (this.shouldStop || currentString.length > this.MAX_STRING_LENGTH) break;
        
        let newString = '';
        for (let j = 0; j < currentString.length; j++) {
            const char = currentString[j];
            newString += this.rules[char] || char;
            
            if (newString.length > this.MAX_STRING_LENGTH) {
                newString = newString.substring(0, this.MAX_STRING_LENGTH);
                break;
            }
        }
        
        currentString = newString;
        this.generationCache.set(i, currentString);
        this.currentIteration = i;
    }
    
    this.generatedString = currentString;
    this.generationComplete = this.currentIteration >= this.iterations;
    return this.generatedString;
}