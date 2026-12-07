export type QuestionType = 'mc' | 'short' | 'matching'

export interface BaseQuestion {
    id: string
    text: string
    type: QuestionType
    explanation?: string
    points?: number
}

export interface MCQuestion extends BaseQuestion {
    type: 'mc'
    options: string[]
    correctAnswer: string // matches one of the options
}

export interface ShortAnswerQuestion extends BaseQuestion {
    type: 'short'
    correctAnswers: string[] // array of acceptable variations (e.g. ["4", "four"])
}

export interface MatchingQuestion extends BaseQuestion {
    type: 'matching'
    pairs: { left: string; right: string }[]
}

export type Question = MCQuestion | ShortAnswerQuestion | MatchingQuestion

export interface Quiz {
    id: string
    teacher_id: string
    title: string
    description?: string | null
    questions: Question[]
    is_public: boolean
    created_at: string
    updated_at: string
}
