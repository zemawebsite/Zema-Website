'use client'

import { useState } from 'react'
import { createQuiz } from '@/lib/actions/quiz'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea' // Assuming I have this or will default to standard textarea
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Question, QuestionType } from '@/types/quiz'
import { QuestionForm } from './QuestionForm'
import { Trash2, Edit, Plus } from 'lucide-react'

// Basic Textarea if UI component missing
function SimpleTextarea(props: any) {
    return <textarea {...props} className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />
}

export function QuizEditor() {
    const [questions, setQuestions] = useState<Question[]>([])
    const [isAdding, setIsAdding] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)

    const handleAddQuestion = (q: Question) => {
        if (editingId) {
            setQuestions(questions.map(existing => existing.id === editingId ? q : existing))
            setEditingId(null)
        } else {
            setQuestions([...questions, q])
        }
        setIsAdding(false)
    }

    const handleDelete = (id: string) => {
        setQuestions(questions.filter(q => q.id !== id))
    }

    const handleEdit = (q: Question) => {
        setEditingId(q.id)
        setIsAdding(true)
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left: Quiz Details & Form */}
            <div className="space-y-6">
                <form action={createQuiz} className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Quiz Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="title">Title</Label>
                                <Input id="title" name="title" required placeholder="e.g. Algebra 101" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Description</Label>
                                <SimpleTextarea id="description" name="description" placeholder="Instructions for students..." />
                            </div>

                            {/* Hidden input to pass questions JSON to server action */}
                            <input type="hidden" name="questions" value={JSON.stringify(questions)} />
                        </CardContent>
                    </Card>

                    <Button type="submit" className="w-full" size="lg" disabled={questions.length === 0}>
                        Save Quiz
                    </Button>
                </form>
            </div>

            {/* Right: Questions List */}
            <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <h2 className="text-xl font-semibold">Questions ({questions.length})</h2>
                    <Button onClick={() => { setEditingId(null); setIsAdding(true); }} variant="outline">
                        <Plus className="w-4 h-4 mr-2" /> Add Question
                    </Button>
                </div>

                {isAdding && (
                    <Card className="border-blue-200 shadow-md">
                        <CardHeader>
                            <CardTitle>{editingId ? 'Edit Question' : 'New Question'}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <QuestionForm
                                onSave={handleAddQuestion}
                                onCancel={() => setIsAdding(false)}
                                initialData={editingId ? questions.find(q => q.id === editingId) : undefined}
                            />
                        </CardContent>
                    </Card>
                )}

                <div className="space-y-4">
                    {questions.map((q, idx) => (
                        <Card key={q.id} className="relative group">
                            <CardContent className="p-4">
                                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button size="icon" variant="ghost" onClick={() => handleEdit(q)}>
                                        <Edit className="w-4 h-4" />
                                    </Button>
                                    <Button size="icon" variant="ghost" onClick={() => handleDelete(q.id)} className="text-red-500 hover:text-red-600">
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                                <div className="flex items-start gap-3">
                                    <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-mono mt-1">
                                        {idx + 1}
                                    </span>
                                    <div>
                                        <p className="font-medium">{q.text}</p>
                                        <p className="text-sm text-muted-foreground capitalize mt-1">
                                            Type: {q.type === 'mc' ? 'Multiple Choice' : q.type}
                                        </p>
                                        {q.type === 'mc' && (
                                            <ul className="mt-2 space-y-1 text-sm">
                                                {q.options.map((opt, i) => (
                                                    <li key={i} className={opt === q.correctAnswer ? 'text-green-600 font-medium' : 'text-gray-500'}>
                                                        • {opt}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                        {q.type === 'short' && (
                                            <p className="text-sm mt-2 text-green-600">
                                                Answers: {q.correctAnswers.join(', ')}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    )
}
