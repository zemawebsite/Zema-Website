import { Header } from '@/components/Header'
import { TopicGrid } from '@/components/TopicGrid'
import { TestCodeInput } from '@/components/TestCodeInput'

export default function Home() {
    return (
        <div className="min-h-screen flex flex-col">
            <Header />

            <main className="flex-1 container mx-auto px-4 py-12">
                <div className="text-center mb-12">
                    <h1 className="text-5xl font-bold mb-4">Practice Your Math Skills</h1>
                    <p className="text-xl text-muted-foreground">
                        Choose a topic below to start practicing, or enter a test code
                    </p>
                </div>

                <div className="mb-12">
                    <TestCodeInput />
                </div>

                <div className="mb-8">
                    <h2 className="text-3xl font-semibold mb-6">Practice Topics</h2>
                    <TopicGrid />
                </div>
            </main>

            <footer className="border-t py-6">
                <div className="container mx-auto px-4 text-center text-muted-foreground">
                    <p>&copy; 2026 Quiz Platform. All rights reserved.</p>
                </div>
            </footer>
        </div>
    )
}
