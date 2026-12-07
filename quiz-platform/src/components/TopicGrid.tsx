import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

const topics = [
    {
        id: 'integers',
        title: 'Integers',
        description: 'Addition, subtraction, multiplication, division',
        color: 'bg-blue-100 hover:bg-blue-200',
    },
    {
        id: 'fractions',
        title: 'Fractions',
        description: 'Operations with fractions and mixed numbers',
        color: 'bg-green-100 hover:bg-green-200',
    },
    {
        id: 'geometry',
        title: 'Geometry',
        description: 'Shapes, area, perimeter, and angles',
        color: 'bg-purple-100 hover:bg-purple-200',
    },
    {
        id: 'algebra',
        title: 'Algebra',
        description: 'Variables, equations, and expressions',
        color: 'bg-orange-100 hover:bg-orange-200',
    },
    {
        id: 'decimals',
        title: 'Decimals',
        description: 'Decimal operations and conversions',
        color: 'bg-pink-100 hover:bg-pink-200',
    },
    {
        id: 'measurement',
        title: 'Measurement',
        description: 'Units, conversions, and estimation',
        color: 'bg-yellow-100 hover:bg-yellow-200',
    },
]

export function TopicGrid() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {topics.map((topic) => (
                <Link key={topic.id} href={`/practice/${topic.id}`}>
                    <Card className={`cursor-pointer transition-all hover:shadow-lg ${topic.color}`}>
                        <CardHeader>
                            <CardTitle className="text-2xl">{topic.title}</CardTitle>
                            <CardDescription className="text-gray-700">
                                {topic.description}
                            </CardDescription>
                        </CardHeader>
                    </Card>
                </Link>
            ))}
        </div>
    )
}
