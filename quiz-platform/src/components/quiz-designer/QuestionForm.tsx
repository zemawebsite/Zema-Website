'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Question, QuestionType, MCQuestion, ShortAnswerQuestion, MatchingQuestion } from '@/types/quiz'
import { Plus, X } from 'lucide-react'

interface QuestionFormProps {
    onSave: (q: Question) => void
    onCancel: () => void
    initialData?: Question
}

export function QuestionForm({ onSave, onCancel, initialData }: QuestionFormProps) {
    const [type, setType] = useState<QuestionType>(initialData?.type || 'mc')
    const [text, setText] = useState(initialData?.text || '')
    const [explanation, setExplanation] = useState(initialData?.explanation || '')

    // MC State
    const [options, setOptions] = useState<string[]>(
        initialData?.type === 'mc' ? initialData.options : ['', '', '', '']
    )
    const [correctAnswer, setCorrectAnswer] = useState(
        initialData?.type === 'mc' ? initialData.correctAnswer : ''
    )

    // Short Answer State
    const [shortAnswers, setShortAnswers] = useState<string[]>(
        initialData?.type === 'short' ? initialData.correctAnswers : ['']
    )

    // Matching State
    const [pairs, setPairs] = useState<{ left: string, right: string }[]>(
        initialData?.type === 'matching' ? initialData.pairs : [{ left: '', right: '' }, { left: '', right: '' }]
    )

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        const base = {
            id: initialData?.id || Math.random().toString(36).substr(2, 9),
            text,
            explanation,
            points: 1
        }

        if (type === 'mc') {
            onSave({
                ...base,
                type: 'mc',
                options: options.filter(o => o.trim() !== ''),
                correctAnswer
            } as MCQuestion)
        } else if (type === 'short') {
            onSave({
                ...base,
                type: 'short',
                correctAnswers: shortAnswers.filter(a => a.trim() !== '')
            } as ShortAnswerQuestion)
        } else if (type === 'matching') {
            onSave({
                ...base,
                type: 'matching',
                pairs: pairs.filter(p => p.left.trim() !== '' && p.right.trim() !== '')
            } as MatchingQuestion)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label>Question Type</Label>
                <Select value={type} onValueChange={(v: QuestionType) => setType(v)}>
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="mc">Multiple Choice</SelectItem>
                        <SelectItem value="short">Short Answer</SelectItem>
                        <SelectItem value="matching">Matching</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-2">
                <Label>Question Text</Label>
                <Input value={text} onChange={e => setText(e.target.value)} required placeholder="e.g. What is 2+2?" />
            </div>

            {/* Multiple Choice Editor */}
            {type === 'mc' && (
                <div className="space-y-3 border p-4 rounded bg-slate-50">
                    <Label>Options</Label>
                    {options.map((opt, i) => (
                        <div key={i} className="flex gap-2 items-center">
                            <input
                                type="radio"
                                name="correct"
                                checked={correctAnswer === opt && opt !== ''} // Check if matches option text
                                onChange={() => setCorrectAnswer(opt)}
                                disabled={!opt}
                                className="w-4 h-4"
                            />
                            <Input
                                value={opt}
                                onChange={e => {
                                    const newOpts = [...options]
                                    newOpts[i] = e.target.value
                                    setOptions(newOpts)
                                    if (correctAnswer === opt) setCorrectAnswer(e.target.value) // Update correct answer reference
                                }}
                                placeholder={`Option ${i + 1}`}
                                required={i < 2} // Require at least 2 options
                            />
                            {options.length > 2 && (
                                <Button type="button" variant="ghost" size="icon" onClick={() => setOptions(options.filter((_, idx) => idx !== i))}>
                                    <X className="w-4 h-4" />
                                </Button>
                            )}
                        </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" onClick={() => setOptions([...options, ''])}>
                        <Plus className="w-4 h-4 mr-2" /> Add Option
                    </Button>
                    {!correctAnswer && <p className="text-xs text-red-500">Please select a correct answer</p>}
                </div>
            )}

            {/* Short Answer Editor */}
            {type === 'short' && (
                <div className="space-y-3 border p-4 rounded bg-slate-50">
                    <Label>Acceptable Answers</Label>
                    <p className="text-xs text-muted-foreground">Add all valid variations (e.g. "4", "four", "Four")</p>
                    {shortAnswers.map((ans, i) => (
                        <div key={i} className="flex gap-2">
                            <Input
                                value={ans}
                                onChange={e => {
                                    const newAns = [...shortAnswers]
                                    newAns[i] = e.target.value
                                    setShortAnswers(newAns)
                                }}
                                required={i === 0}
                            />
                            {shortAnswers.length > 1 && (
                                <Button type="button" variant="ghost" size="icon" onClick={() => setShortAnswers(shortAnswers.filter((_, idx) => idx !== i))}>
                                    <X className="w-4 h-4" />
                                </Button>
                            )}
                        </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" onClick={() => setShortAnswers([...shortAnswers, ''])}>
                        <Plus className="w-4 h-4 mr-2" /> Add Variation
                    </Button>
                </div>
            )}

            {/* Matching Editor */}
            {type === 'matching' && (
                <div className="space-y-3 border p-4 rounded bg-slate-50">
                    <Label>Matching Pairs</Label>
                    <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-muted-foreground mb-1">
                        <span>Left Item</span>
                        <span>Right Item (Match)</span>
                    </div>
                    {pairs.map((pair, i) => (
                        <div key={i} className="flex gap-2 items-center">
                            <Input
                                value={pair.left}
                                onChange={e => {
                                    const newPairs = [...pairs]
                                    newPairs[i].left = e.target.value
                                    setPairs(newPairs)
                                }}
                                placeholder="Term"
                                required={i < 2}
                            />
                            <Input
                                value={pair.right}
                                onChange={e => {
                                    const newPairs = [...pairs]
                                    newPairs[i].right = e.target.value
                                    setPairs(newPairs)
                                }}
                                placeholder="Definition"
                                required={i < 2}
                            />
                            {pairs.length > 2 && (
                                <Button type="button" variant="ghost" size="icon" onClick={() => setPairs(pairs.filter((_, idx) => idx !== i))}>
                                    <X className="w-4 h-4" />
                                </Button>
                            )}
                        </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" onClick={() => setPairs([...pairs, { left: '', right: '' }])}>
                        <Plus className="w-4 h-4 mr-2" /> Add Pair
                    </Button>
                </div>
            )}

            <div className="space-y-2">
                <Label>Explanation (Optional)</Label>
                <Input value={explanation} onChange={e => setExplanation(e.target.value)} placeholder="Explain why the answer is correct..." />
            </div>

            <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
                <Button type="submit">Save Question</Button>
            </div>
        </form>
    )
}
