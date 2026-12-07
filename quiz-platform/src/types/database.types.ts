export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export interface Database {
    public: {
        Tables: {
            profiles: {
                Row: {
                    id: string
                    role: 'student' | 'teacher'
                    full_name: string | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id: string
                    role?: 'student' | 'teacher'
                    full_name?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    role?: 'student' | 'teacher'
                    full_name?: string | null
                    created_at?: string
                    updated_at?: string
                }
            }
            classes: {
                Row: {
                    id: string
                    teacher_id: string
                    name: string
                    description: string | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    teacher_id: string
                    name: string
                    description?: string | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    teacher_id?: string
                    name?: string
                    description?: string | null
                    created_at?: string
                }
            }
            quizzes: {
                Row: {
                    id: string
                    teacher_id: string
                    title: string
                    type: 'procedural' | 'custom'
                    topic: string | null
                    settings: Json
                    questions: Json
                    created_at: string
                }
                Insert: {
                    id?: string
                    teacher_id: string
                    title: string
                    type?: 'procedural' | 'custom'
                    topic?: string | null
                    settings?: Json
                    questions?: Json
                    created_at?: string
                }
                Update: {
                    id?: string
                    teacher_id?: string
                    title?: string
                    type?: 'procedural' | 'custom'
                    topic?: string | null
                    settings?: Json
                    questions?: Json
                    created_at?: string
                }
            }
            assignments: {
                Row: {
                    id: string
                    quiz_id: string
                    class_id: string
                    code: string
                    options: Json
                    created_at: string
                }
                Insert: {
                    id?: string
                    quiz_id: string
                    class_id: string
                    code: string
                    options?: Json
                    created_at?: string
                }
                Update: {
                    id?: string
                    quiz_id?: string
                    class_id?: string
                    code?: string
                    options?: Json
                    created_at?: string
                }
            }
            attempts: {
                Row: {
                    id: string
                    assignment_id: string | null
                    user_id: string | null
                    student_name: string | null
                    score: number | null
                    answers: Json
                    completed_at: string
                }
                Insert: {
                    id?: string
                    assignment_id?: string | null
                    user_id?: string | null
                    student_name?: string | null
                    score?: number | null
                    answers?: Json
                    completed_at?: string
                }
                Update: {
                    id?: string
                    assignment_id?: string | null
                    user_id?: string | null
                    student_name?: string | null
                    score?: number | null
                    answers?: Json
                    completed_at?: string
                }
            }
        }
        Views: {
            [_ in never]: never
        }
        Functions: {
            [_ in never]: never
        }
        Enums: {
            [_ in never]: never
        }
    }
}
