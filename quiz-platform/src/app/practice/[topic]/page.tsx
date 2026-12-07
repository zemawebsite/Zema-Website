'use client'

import { useState, use, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Header } from '@/components/Header'
import { generateQuestion, Difficulty, Question } from '@/lib/generators/math' // Adjust import path if needed

export default function PracticePage({ params }: { params: Promise<{ topic: string }> }) {
    const { topic } = use(params)
    const [status, setStatus] = useState<'setup' | 'playing' | 'summary'>('setup')

    // Config
    const [difficulty, setDifficulty] = useState<Difficulty>('easy')
    const [length, setLength] = useState(10)
    const [isTimed, setIsTimed] = useState(false)

    // Game State
    const [questions, setQuestions] = useState<Question[]>([])
    const [currentIndex, setCurrentIndex] = useState(0)
    const [userAnswer, setUserAnswer] = useState('')
    const [results, setResults] = useState<{ question: Question; correct: boolean; userIds: string }[]>([])
    const [feedback, setFeedback] = useState<{ text: string; correct: boolean } | null>(null)
    const [startTime, setStartTime] = useState<number>(0)
    const [elapsed, setElapsed] = useState(0)

    // Timer
    useEffect(() => {
        let timer: any
        if (status === 'playing' && isTimed) {
            setStartTime(Date.now())
            timer = setInterval(() => {
                setElapsed(Math.floor((Date.now() - startTime) / 1000))
            }, 1000)
        }
        return () => clearInterval(timer)
    }, [status, isTimed, startTime])

    const startQuiz = () => {
        const newQuestions: Question[] = []
        for (let i = 0; i < length; i++) {
            newQuestions.push(generateQuestion(topic, difficulty))
        }
        setQuestions(newQuestions)
        setCurrentIndex(0)
        setResults([])
        setStatus('playing')
        setFeedback(null)
        setElapsed(0)
        setStartTime(Date.now()) // Reset start time
    }

    const handleAnswerSubmit = (e?: React.FormEvent) => {
        e?.preventDefault()
        if (!userAnswer && feedback === null) return

        if (feedback) {
            // Move to next question
            if (currentIndex < questions.length - 1) {
                setCurrentIndex(currentIndex + 1)
                setUserAnswer('')
                setFeedback(null)
            } else {
                setStatus('summary')
            }
            return
        }

        const currentQ = questions[currentIndex]
        let isCorrect = false

        if (currentQ.type === 'mc') {
            isCorrect = userAnswer === currentQ.answer.toString()
        } else {
            // Loose equality for numbers, trim for strings
            // eslint-disable-next-line eqeqeq
            isCorrect = userAnswer.trim() == currentQ.answer.toString()
        }

        setResults([...results, { question: currentQ, correct: isCorrect, userIds: userAnswer }])
        setFeedback({
            text: isCorrect ? 'Correct!' : `Wrong! Answer: ${currentQ.answer} ${currentQ.explanation ? `(${currentQ.explanation})` : ''}`,
            correct: isCorrect
        })
    }

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60)
        const s = seconds % 60
        return `${m}:${s.toString().padStart(2, '0')}`
    }

    const getScore = () => {
        return results.filter(r => r.correct).length
    }

    const progress = ((currentIndex) / length) * 100

    return (
        <div className="min-h-screen flex flex-col bg-slate-50">
            <Header />

            <main className="flex-1 container mx-auto px-4 py-8 flex items-center justify-center">
                {status === 'setup' && (
                    <Card className="w-full max-w-md">
                        <CardHeader>
                            <CardTitle className="capitalize text-2xl text-center">Practice {topic}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label>Difficulty</Label>
                                <Select value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="easy">Easy</SelectItem>
                                        <SelectItem value="medium">Medium</SelectItem>
                                        <SelectItem value="hard">Hard</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Number of Questions ({length})</Label>
                                <Input
                                    type="range"
                                    min="5"
                                    max="50"
                                    step="5"
                                    value={length}
                                    onChange={(e) => setLength(parseInt(e.target.value))}
                                />
                            </div>

                            <div className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    id="timer"
                                    checked={isTimed}
                                    onChange={(e) => setIsTimed(e.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                <Label htmlFor="timer">Enable Timer</Label>
                            </div>

                            <Button onClick={startQuiz} className="w-full text-lg">Start Practice</Button>
                        </CardContent>
                    </Card>
                )}

                {status === 'playing' && questions[currentIndex] && (
                    <Card className="w-full max-w-2xl">
                        <CardHeader className="border-b bg-slate-100 flex flex-row justify-between items-center py-4">
                            <div className="text-sm font-medium">Question {currentIndex + 1} / {length}</div>
                            {isTimed && <div className="font-mono text-lg font-bold">{formatTime(isTimed ? Math.floor((Date.now() - startTime) / 1000) : 0)}</div>}
                        </CardHeader>
                        <div className="h-2 bg-slate-200 w-full">
                            <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${progress}%` }}></div>
                        </div>

                        <CardContent className="p-8 space-y-8">
                            <div className="text-center text-4xl font-bold font-mono py-8">
                                {questions[currentIndex].text}
                            </div>

                            <form onSubmit={handleAnswerSubmit} className="space-y-6">
                                {questions[currentIndex].type === 'mc' ? (
                                    <div className="grid grid-cols-1 gap-4">
                                        {questions[currentIndex].options?.map((opt, i) => (
                                            <Button
                                                key={i}
                                                type="button"
                                                variant={userAnswer === opt ? (feedback ? (opt === questions[currentIndex].answer.toString() ? 'default' : 'destructive') : 'default') : 'outline'}
                                                className={`text-xl py-8 justify-start px-6 ${feedback && opt === questions[currentIndex].answer.toString() ? 'bg-green-600 hover:bg-green-700 text-white border-transparent' : ''
                                                    } ${feedback && userAnswer === opt && opt !== questions[currentIndex].answer.toString() ? 'bg-red-500 hover:bg-red-600 text-white' : ''
                                                    }`}
                                                onClick={() => {
                                                    if (feedback) return
                                                    setUserAnswer(opt)
                                                }}
                                                disabled={!!feedback}
                                            >
                                                <span className="bg-slate-200 w-8 h-8 rounded-full flex items-center justify-center mr-4 text-sm text-slate-700 font-bold">{String.fromCharCode(65 + i)}</span>
                                                {opt}
                                            </Button>
                                        ))}
                                    </div>
                                ) : (
                                    <Input
                                        type="text"
                                        placeholder="Enter your answer"
                                        value={userAnswer}
                                        onChange={(e) => setUserAnswer(e.target.value)}
                                        className="text-center text-2xl py-6"
                                        autoFocus
                                        disabled={!!feedback}
                                    />
                                )}

                                {feedback && (
                                    <div className={`p-4 rounded-lg text-center font-bold text-lg ${feedback.correct ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                        {feedback.text}
                                    </div>
                                )}

                                {!feedback ? (
                                    <Button type="submit" className="w-full text-lg py-6" disabled={!userAnswer}>
                                        Submit Answer
                                    </Button>
                                ) : (
                                    <Button onClick={handleAnswerSubmit} className="w-full text-lg py-6">
                                        Next Question
                                    </Button>
                                )}
                            </form>
                        </CardContent>
                    </Card>
                )}

                {status === 'summary' && (
                    <Card className="w-full max-w-md text-center">
                        <CardHeader>
                            <CardTitle className="text-3xl">Practice Complete!</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6 py-8">
                            <div className="text-6xl font-bold text-blue-600">
                                {Math.round((getScore() / length) * 100)}%
                            </div>
                            <div className="text-xl text-muted-foreground">
                                You got {getScore()} out of {length} correct
                            </div>
                            {isTimed && (
                                <div className="text-lg">
                                    Time: {formatTime(elapsed)}
                                </div>
                            )}

                            <div className="space-y-2 pt-6">
                                <Button onClick={() => setStatus('setup')} className="w-full size-lg text-lg">
                                    Try Again
                                </Button>
                                <Button variant="outline" asChild className="w-full">
                                    <Link href="/">Back to Home</Link>
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </main>
        </div>
    )
}
