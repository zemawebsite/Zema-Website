import { QuizEditor } from '@/components/quiz-designer/QuizEditor'

export default function NewQuizPage() {
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">Create New Quiz</h1>
            <QuizEditor />
        </div>
    )
}
