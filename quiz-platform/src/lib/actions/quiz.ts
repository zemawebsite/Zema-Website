'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { Question } from '@/types/quiz'

export async function createQuiz(formData: FormData) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: 'Not authenticated' }
    }

    const title = formData.get('title') as string
    const description = formData.get('description') as string
    const questionsJson = formData.get('questions') as string

    // Parse questions to validate JSON structure if needed, or trust client
    // In a real app, use Zod to validate 'questionsJson' matches Question[] schema
    let questions: Question[] = []
    try {
        questions = JSON.parse(questionsJson)
    } catch (e) {
        return { error: 'Invalid questions format' }
    }

    const { error } = await supabase.from('quizzes').insert({
        teacher_id: user.id,
        title,
        description,
        questions: questions, // Supabase handles JSON types
        is_public: false, // Default to private until published
    })

    if (error) {
        console.error('Create quiz error:', error)
        return { error: error.message }
    }

    revalidatePath('/dashboard/design')
    redirect('/dashboard/design')
}

export async function deleteQuiz(quizId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: 'Not authenticated' }

    const { error } = await supabase
        .from('quizzes')
        .delete()
        .eq('id', quizId)
        .eq('teacher_id', user.id) // Ensure ownership

    if (error) {
        return { error: error.message }
    }

    revalidatePath('/dashboard/design')
}

export async function getTeacherQuizzes() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return []

    const { data, error } = await supabase
        .from('quizzes')
        .select('*')
        .eq('teacher_id', user.id)
        .order('created_at', { ascending: false })

    if (error) {
        console.error('Fetch quizzes error:', error)
        return []
    }

    return data
}
