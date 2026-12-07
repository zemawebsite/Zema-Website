import Link from 'next/link'
import { getTeacherQuizzes, deleteQuiz } from '@/lib/actions/quiz'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Edit, Trash2, Plus, Share2 } from 'lucide-react'

export default async function DesignPage() {
    const quizzes = await getTeacherQuizzes()

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">My Quizzes</h1>
                <Button asChild>
                    <Link href="/dashboard/design/new">
                        <Plus className="w-4 h-4 mr-2" />
                        New Custom Quiz
                    </Link>
                </Button>
            </div>

            {quizzes.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-lg border border-dashed">
                    <p className="text-muted-foreground mb-4">You haven't created any quizzes yet.</p>
                    <Button asChild variant="outline">
                        <Link href="/dashboard/design/new">Create Your First Quiz</Link>
                    </Button>
                </div>
            ) : (
                <div className="grid gap-4">
                    {quizzes.map((quiz: any) => (
                        <Card key={quiz.id} className="flex flex-row items-center justify-between p-6">
                            <div>
                                <h3 className="text-xl font-semibold hover:text-blue-600 transition-colors">
                                    <Link href={`/dashboard/design/${quiz.id}`}>{quiz.title}</Link>
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                    {quiz.questions?.length || 0} Questions • Created {new Date(quiz.created_at).toLocaleDateString()}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="ghost" size="icon" asChild>
                                    <Link href={`/dashboard/design/${quiz.id}/edit`}>
                                        <Edit className="w-4 h-4" />
                                    </Link>
                                </Button>
                                <form action={async () => {
                                    'use server'
                                    await deleteQuiz(quiz.id)
                                }}>
                                    <Button variant="ghost" size="icon" type="submit" className="text-red-500 hover:text-red-600 hover:bg-red-50">
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </form>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
