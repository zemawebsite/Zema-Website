export type Difficulty = 'easy' | 'medium' | 'hard'
export type QuestionType = 'mc' | 'short'

export interface Question {
    id: string
    text: string
    answer: string | number
    options?: string[]
    type: QuestionType
    explanation?: string
}

export function generateQuestion(topic: string, difficulty: Difficulty): Question {
    switch (topic.toLowerCase()) {
        case 'integers':
            return generateInteger(difficulty)
        case 'fractions':
            return generateFraction(difficulty)
        case 'geometry':
            return generateGeometry(difficulty) // Placeholder logic
        default:
            return generateInteger(difficulty)
    }
}

// --- Integers Generator ---

function generateInteger(difficulty: Difficulty): Question {
    const ops = ['+', '-']
    if (difficulty !== 'easy') ops.push('*')
    // if (difficulty === 'hard') ops.push('/') // Division usually requires clean numbers

    const op = ops[Math.floor(Math.random() * ops.length)]
    let a = 0, b = 0

    switch (difficulty) {
        case 'easy': // 1-20, no negatives
            a = Math.floor(Math.random() * 20) + 1
            b = Math.floor(Math.random() * 20) + 1;
            if (op === '-' && b > a) [a, b] = [b, a]; // Keep positive for easy
            break
        case 'medium': // -50 to 50
            a = Math.floor(Math.random() * 100) - 50
            b = Math.floor(Math.random() * 100) - 50
            break
        case 'hard': // -100 to 100
            a = Math.floor(Math.random() * 200) - 100
            b = Math.floor(Math.random() * 200) - 100
            break
    }

    let answer: number
    switch (op) {
        case '+': answer = a + b; break;
        case '-': answer = a - b; break;
        case '*': answer = a * b; break;
        default: answer = 0;
    }

    const text = `${a} ${op} ${b} = ?`

    // 50% chance of MCQ vs Short Answer
    const isMC = Math.random() > 0.5

    if (isMC) {
        const options = new Set<string>()
        options.add(answer.toString())
        while (options.size < 4) {
            // Generate close wrong answers
            const offset = Math.floor(Math.random() * 10) - 5
            if (offset !== 0) options.add((answer + offset).toString())
        }
        return {
            id: Math.random().toString(36).substr(2, 9),
            text,
            answer,
            options: Array.from(options).sort(() => Math.random() - 0.5),
            type: 'mc'
        }
    }

    return {
        id: Math.random().toString(36).substr(2, 9),
        text,
        answer,
        type: 'short'
    }
}

// --- Fractions Generator ---

function gcd(a: number, b: number): number {
    return b === 0 ? a : gcd(b, a % b)
}

function generateFraction(difficulty: Difficulty): Question {
    // Simple fraction generation: a/b op c/d
    let d1 = 0, d2 = 0

    switch (difficulty) {
        case 'easy': // Same denominator
            d1 = Math.floor(Math.random() * 8) + 2
            d2 = d1
            break
        case 'medium': // Simple different denominators
            d1 = Math.floor(Math.random() * 10) + 2
            d2 = Math.floor(Math.random() * 10) + 2
            break
        case 'hard': // Larger denominators
            d1 = Math.floor(Math.random() * 20) + 5
            d2 = Math.floor(Math.random() * 20) + 5
            break
    }

    const n1 = Math.floor(Math.random() * (d1 - 1)) + 1
    const n2 = Math.floor(Math.random() * (d2 - 1)) + 1

    const op = Math.random() > 0.5 ? '+' : '-'

    // Calculate answer
    let ansN = 0, ansD = 0
    if (op === '+') {
        ansN = n1 * d2 + n2 * d1
        ansD = d1 * d2
    } else {
        ansN = n1 * d2 - n2 * d1
        ansD = d1 * d2
    }

    // Simplify
    const common = Math.abs(gcd(ansN, ansD))
    ansN /= common
    ansD /= common

    const answerStr = `${ansN}/${ansD}`
    const text = `${n1}/${d1} ${op} ${n2}/${d2} = ?`

    // Generate options for MCQ
    const options = new Set<string>()
    options.add(answerStr)

    while (options.size < 4) {
        const wrongN = ansN + (Math.floor(Math.random() * 5) - 2)
        const wrongD = ansD + (Math.floor(Math.random() * 5) - 2)
        if (wrongD !== 0) options.add(`${wrongN}/${wrongD}`)
    }

    return {
        id: Math.random().toString(36).substr(2, 9),
        text,
        answer: answerStr,
        options: Array.from(options).sort(() => Math.random() - 0.5),
        type: 'mc', // Fractions easier as MCQ for input formatting
        explanation: `Result simplified: ${ansN}/${ansD}`
    }
}

// --- Geometry Placeholder ---
function generateGeometry(difficulty: Difficulty): Question {
    // Basic area/perimeter placeholder
    const w = Math.floor(Math.random() * 10) + 1
    const h = Math.floor(Math.random() * 10) + 1
    const isArea = Math.random() > 0.5

    return {
        id: Math.random().toString(36).substr(2, 9),
        text: `Find the ${isArea ? 'area' : 'perimeter'} of a rectangle with width ${w} and height ${h}.`,
        answer: isArea ? w * h : 2 * (w + h),
        type: 'short',
        explanation: isArea ? `Area = width * height = ${w} * ${h}` : `Perimeter = 2 * (width + height) = 2 * (${w} + ${h})`
    }
}
