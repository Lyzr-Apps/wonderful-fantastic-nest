'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { MessageCircle, X, Send, ChevronDown, Minimize2, Maximize2, User } from 'lucide-react'

// Types
interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: Date
  status?: 'sending' | 'sent' | 'failed'
}

interface AgentResponse {
  response: string
  status: 'success' | 'error' | 'escalation_needed'
  confidence: number
  sources_used: string[]
  requires_escalation: boolean
  metadata: {
    processing_time: string
    knowledge_base_searched: boolean
    conversation_context_maintained: boolean
    timestamp: string
  }
}

// Sample conversation data for empty state
const SAMPLE_MESSAGES: Message[] = [
  {
    id: '1',
    type: 'agent',
    content: 'Hello! Welcome to our support center. I\'m here to help answer any questions about our products, services, policies, or documentation. What can I assist you with today?',
    timestamp: new Date(Date.now() - 60000),
  },
  {
    id: '2',
    type: 'user',
    content: 'What are your business hours?',
    timestamp: new Date(Date.now() - 45000),
  },
  {
    id: '3',
    type: 'agent',
    content: 'Our business hours are Monday-Friday 9AM-6PM EST, and we offer limited weekend support on Saturdays 10AM-2PM EST. We\'re closed on Sundays and major holidays. Is there anything else you\'d like to know?',
    timestamp: new Date(Date.now() - 30000),
  },
]

// Quick action buttons
const QUICK_ACTIONS = [
  'Pricing',
  'Getting Started',
  'Return Policy',
  'Account Help',
  'Contact Support'
]

// Message Bubble Component
function MessageBubble({ message }: { message: Message }) {
  const isAgent = message.type === 'agent'

  return (
    <div className={`flex gap-3 mb-4 ${isAgent ? 'justify-start' : 'justify-end'}`}>
      {isAgent && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
          <MessageCircle className="w-4 h-4 text-white" />
        </div>
      )}
      <div
        className={`flex flex-col gap-1 max-w-xs ${
          isAgent
            ? 'bg-gray-100 text-gray-900 rounded-lg rounded-tl-none'
            : 'bg-blue-600 text-white rounded-lg rounded-tr-none'
        } px-4 py-2`}
      >
        <p className="text-sm leading-relaxed break-words">{message.content}</p>
        <span className={`text-xs ${isAgent ? 'text-gray-500' : 'text-blue-100'}`}>
          {message.timestamp.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
      {!isAgent && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center">
          <User className="w-4 h-4 text-gray-700" />
        </div>
      )}
    </div>
  )
}

// Typing Indicator Component
function TypingIndicator() {
  return (
    <div className="flex gap-3 mb-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
        <MessageCircle className="w-4 h-4 text-white" />
      </div>
      <div className="bg-gray-100 text-gray-900 rounded-lg rounded-tl-none px-4 py-3 flex gap-2">
        <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
        <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
      </div>
    </div>
  )
}

// Chat Widget Component
function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [messages, setMessages] = useState<Message[]>(SAMPLE_MESSAGES)
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to latest message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  // Handle message send
  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault()

    if (!inputValue.trim()) return

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: inputValue,
      timestamp: new Date(),
      status: 'sending',
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      // Call the AI Agent API
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          agent_id: '691c973f8909926a9de5e9a4',
          conversation_history: messages.map((m) => `${m.type === 'user' ? 'Customer' : 'Agent'}: ${m.content}`),
        }),
      })

      const data = await response.json()

      // Parse agent response
      let agentResponseText = ''
      if (data.success && data.response) {
        if (typeof data.response === 'string') {
          agentResponseText = data.response
        } else if (data.response.response) {
          agentResponseText = data.response.response
        } else {
          agentResponseText = JSON.stringify(data.response)
        }
      } else {
        agentResponseText =
          'I apologize, but I encountered an issue processing your request. Please try again or contact our support team directly.'
      }

      // Add agent message
      const agentMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: agentResponseText,
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, agentMessage])
    } catch (error) {
      console.error('Error sending message:', error)

      // Add error message
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: 'I apologize, but I encountered an error. Please try again or contact our support team.',
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  // Handle quick action click
  function handleQuickAction(action: string) {
    setInputValue(action)
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {/* Chat Widget Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-full p-4 shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center group relative"
          aria-label="Open chat widget"
        >
          <MessageCircle className="w-6 h-6" />
          <span className="absolute -top-10 right-0 bg-gray-800 text-white text-xs px-3 py-2 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
            Need help? Chat with us
          </span>
        </button>
      )}

      {/* Chat Widget Panel */}
      {isOpen && !isMinimized && (
        <Card className="w-96 h-96 shadow-2xl flex flex-col bg-white border border-gray-200">
          {/* Header */}
          <CardHeader className="border-b border-gray-200 pb-4 flex flex-row items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                <MessageCircle className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-gray-900">Customer Support</h2>
                <p className="text-xs text-gray-500">We typically reply instantly</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setIsMinimized(true)}
                className="p-1 hover:bg-gray-100 rounded transition-colors"
                aria-label="Minimize"
              >
                <Minimize2 className="w-4 h-4 text-gray-600" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-gray-100 rounded transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          </CardHeader>

          {/* Messages Area */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 bg-white">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            {isLoading && <TypingIndicator />}
          </div>

          {/* Quick Actions */}
          {messages.length === 1 && (
            <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
              <p className="text-xs text-gray-600 mb-2">Quick questions:</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_ACTIONS.map((action, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleQuickAction(action)}
                    className="text-xs px-3 py-1.5 bg-white border border-gray-300 rounded-full hover:bg-blue-50 hover:border-blue-400 text-gray-700 transition-colors"
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Area */}
          <form onSubmit={handleSendMessage} className="border-t border-gray-200 p-4 bg-white">
            <div className="flex gap-2">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type your question..."
                disabled={isLoading}
                className="flex-1 text-sm"
              />
              <Button
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
            {inputValue.length > 0 && (
              <p className="text-xs text-gray-500 mt-2">{inputValue.length} characters</p>
            )}
          </form>
        </Card>
      )}

      {/* Minimized State */}
      {isOpen && isMinimized && (
        <Card className="w-72 shadow-lg bg-white border border-gray-200">
          <CardHeader className="pb-3 border-b border-gray-200 flex flex-row items-center justify-between cursor-pointer hover:bg-gray-50"
            onClick={() => setIsMinimized(false)}
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center">
                <MessageCircle className="w-3 h-3 text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-900">Customer Support</p>
                <p className="text-xs text-gray-500">Click to expand</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setIsOpen(false)
                }}
                className="p-1 hover:bg-gray-100 rounded transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="p-3">
            <p className="text-xs text-gray-600">
              {messages[messages.length - 1]?.type === 'agent'
                ? messages[messages.length - 1]?.content.substring(0, 50) + '...'
                : 'Chat with us for support'}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Sample Website Section (for demo purposes)
function SampleWebsite() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Lyra Support</h1>
          </div>
          <nav className="flex gap-8 text-sm">
            <a href="#" className="text-gray-600 hover:text-gray-900">
              Products
            </a>
            <a href="#" className="text-gray-600 hover:text-gray-900">
              Pricing
            </a>
            <a href="#" className="text-gray-600 hover:text-gray-900">
              Documentation
            </a>
            <a href="#" className="text-gray-600 hover:text-gray-900">
              Contact
            </a>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">Customer Support Powered by AI</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Get instant answers to your questions. Our AI assistant is available 24/7 to help with products, services, policies, and more.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {[
            {
              title: 'Instant Responses',
              description: 'Get answers to common questions immediately without waiting for human support',
            },
            {
              title: 'Knowledge Base Powered',
              description: 'Accurate information directly from our official documentation and policies',
            },
            {
              title: '24/7 Availability',
              description: 'Support whenever you need it, day or night, weekends and holidays',
            },
          ].map((feature, idx) => (
            <Card key={idx} className="p-6">
              <h3 className="font-semibold text-gray-900 mb-2">{feature.title}</h3>
              <p className="text-sm text-gray-600">{feature.description}</p>
            </Card>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="bg-white border border-gray-200 rounded-lg p-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Frequently Asked Questions</h3>
          <div className="space-y-4">
            {[
              { q: 'What are your business hours?', a: 'We operate Monday-Friday 9AM-6PM EST with limited weekend support.' },
              { q: 'How do I reset my password?', a: 'Visit the account settings page and click "Forgot Password".' },
              { q: 'What is your return policy?', a: 'We offer a 30-day money-back guarantee on all purchases.' },
              { q: 'Can I upgrade my plan anytime?', a: 'Yes, you can upgrade or downgrade your plan at any time.' },
            ].map((faq, idx) => (
              <div key={idx} className="border-b border-gray-200 pb-4 last:border-b-0">
                <h4 className="font-semibold text-gray-900 mb-2">{faq.q}</h4>
                <p className="text-sm text-gray-600">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-16 bg-blue-600 text-white rounded-lg p-8 text-center">
          <h3 className="text-2xl font-bold mb-4">Have a Question?</h3>
          <p className="mb-4">Click the chat icon in the bottom-right corner to start a conversation with our support team.</p>
          <p className="text-sm text-blue-100">Our AI assistant will provide instant answers based on our knowledge base.</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-gray-50 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-8 text-center text-sm text-gray-600">
          <p>© 2025 Lyra Support. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}

// Main Page
export default function HomePage() {
  return (
    <>
      <SampleWebsite />
      <ChatWidget />
    </>
  )
}
