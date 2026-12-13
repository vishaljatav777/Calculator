const display = document.getElementById('display');
const expressionDisplay = document.getElementById('expression');
const angleModeButton = document.getElementById('angleMode');
let expression = '';
let angleMode = 'DEG';
let justCalculated = false;

function updateDisplay() {
    expressionDisplay.textContent = expression;
    display.textContent = expression || '0';
}

function appendInput(value) {
    if (justCalculated && /[\dπe.(a-z]/i.test(value)) expression = '';
    justCalculated = false;
    expression += value;
    updateDisplay();
}

function deleteLast() {
    expression = expression.slice(0, -1);
    justCalculated = false;
    updateDisplay();
}

function clearDisplay() {
    expression = '';
    justCalculated = false;
    updateDisplay();
}

function formatResult(value) {
    if (!Number.isFinite(value)) throw new Error('Invalid result');
    return Number((Math.abs(value) < 1e-12 ? 0 : value).toPrecision(12)).toString();
}

function factorial(value) {
    if (!Number.isInteger(value) || value < 0 || value > 170) throw new Error('Invalid factorial');
    let result = 1;
    for (let i = 2; i <= value; i += 1) result *= i;
    return result;
}

function evaluate(input) {
    const compact = input.replace(/\s/g, '');
    const tokens = compact.match(/(?:\d+(?:\.\d*)?|\.\d+|[a-z]+|π|[()+\-*/^%!])/gi);
    if (!tokens || tokens.join('') !== compact) throw new Error('Invalid input');
    let position = 0;
    const peek = () => tokens[position];
    const take = () => tokens[position++];

    function primary() {
        const token = take();
        if (!token) throw new Error('Incomplete expression');
        if (token === '(') {
            const value = addSub();
            if (take() !== ')') throw new Error('Missing parenthesis');
            return value;
        }
        if (/^(?:\d|\.)/.test(token)) return Number(token);
        if (token === 'π') return Math.PI;
        if (token.toLowerCase() === 'e') return Math.E;
        if (/^[a-z]+$/i.test(token)) {
            const value = primary();
            const radians = angleMode === 'DEG' ? value * Math.PI / 180 : value;
            switch (token.toLowerCase()) {
                case 'sin': return Math.sin(radians);
                case 'cos': return Math.cos(radians);
                case 'tan': return Math.tan(radians);
                case 'ln': return Math.log(value);
                case 'log': return Math.log10(value);
                case 'sqrt': return Math.sqrt(value);
                default: throw new Error('Unknown function');
            }
        }
        throw new Error('Unknown value');
    }

    function unary() {
        if (peek() === '+') { take(); return unary(); }
        if (peek() === '-') { take(); return -unary(); }
        return primary();
    }

    function power() {
        const left = unary();
        if (peek() === '^') { take(); return left ** power(); }
        return left;
    }

    function postfix() {
        let value = power();
        while (peek() === '!' || peek() === '%') value = take() === '!' ? factorial(value) : value / 100;
        return value;
    }

    function multiply() {
        let value = postfix();
        while (peek() === '*' || peek() === '/') {
            const operator = take();
            const right = postfix();
            value = operator === '*' ? value * right : value / right;
        }
        return value;
    }

    function addSub() {
        let value = multiply();
        while (peek() === '+' || peek() === '-') {
            const operator = take();
            const right = multiply();
            value = operator === '+' ? value + right : value - right;
        }
        return value;
    }

    const result = addSub();
    if (position < tokens.length || !Number.isFinite(result)) throw new Error('Invalid expression');
    return result;
}

function calculateResult() {
    if (!expression) return;
    try {
        const original = expression;
        expression = formatResult(evaluate(expression));
        expressionDisplay.textContent = `${original} =`;
        display.textContent = expression;
        justCalculated = true;
    } catch {
        expressionDisplay.textContent = 'Error';
        display.textContent = 'Invalid expression';
        expression = '';
        justCalculated = true;
    }
}

document.querySelectorAll('[data-value]').forEach(button => button.addEventListener('click', () => appendInput(button.dataset.value)));
document.querySelector('[data-action="clear"]').addEventListener('click', clearDisplay);
document.querySelector('[data-action="delete"]').addEventListener('click', deleteLast);
document.querySelector('[data-action="calculate"]').addEventListener('click', calculateResult);
angleModeButton.addEventListener('click', () => {
    angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
    angleModeButton.textContent = angleMode;
});
document.addEventListener('keydown', event => {
    if (/^[0-9.]$/.test(event.key) || ['+', '-', '*', '/', '^', '%', '(', ')'].includes(event.key)) appendInput(event.key);
    else if (event.key === 'Enter' || event.key === '=') calculateResult();
    else if (event.key === 'Backspace') deleteLast();
    else if (event.key === 'Escape') clearDisplay();
});
updateDisplay();
